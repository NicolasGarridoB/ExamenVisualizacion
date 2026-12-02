"""
Genera dashboard/datos/datos.js a partir de data/processed/*.csv.

Por qué un .js y no un .json: si el dashboard se abre con doble clic (file://), el navegador bloquea fetch() de archivos locales.
Un <script src="datos/datos.js"> sí funciona sin servidor. Los datos van en formato columnar (un arreglo por variable) para ocupar poco.

Uso (desde la carpeta del proyecto):   python src/generar_datos_dashboard.py
"""
import json
from pathlib import Path
import numpy as np
import pandas as pd

RAIZ = Path(__file__).resolve().parent.parent
PROC = RAIZ / 'data' / 'processed'
SALIDA = RAIZ / 'dashboard' / 'datos' / 'datos.js'

def main():
    t = pd.read_csv(PROC / 'titulos_limpios.csv')
    gem = pd.read_csv(PROC / 'gemas_ocultas.csv')
    ind = pd.read_csv(PROC / 'indice_gancho.csv')

    # --- Géneros (en español, armonizados) -> máscara de bits, ordenados por frecuencia ---
    lista = t.generos_es.fillna('').str.split(', ').explode()
    lista = lista[lista != '']
    cuenta = lista.value_counts()
    generos = list(cuenta.index)
    assert len(generos) <= 30, 'demasiados géneros para una máscara de 31 bits'
    bit = {g: i for i, g in enumerate(generos)}
    def mascara(s):
        if pd.isna(s) or s == '': return 0
        m = 0
        for g in s.split(', '): m |= (1 << bit[g])
        return m

    cols = {
        't': (t.tipo == 'Serie').astype(int).tolist(),
        'y': t.release_year.astype(int).tolist(),
        'p': t.popularity.round(2).tolist(),
        'v': t.vote_average.round(2).fillna(-1).tolist(),
        'c': t.vote_count.astype(int).tolist(),
        'm': (t.mercado == 'Latam (es/pt)').astype(int).tolist(),
        'g': [mascara(s) for s in t.generos_es],
        'r': t.gema_robusta.astype(int).tolist(),
    }

    # --- Índice de Gancho (precalculado en el notebook) ---
    indice = [dict(tipo=r.tipo, u=int(r.umbral_votos), g=r.genero_es, ge=r.genero, ig=round(r.indice_gancho, 1), rk=int(r.ranking),
                   n=int(r.N), est=bool(r.lider_estable), rmin=int(r.ranking_min), rmax=int(r.ranking_max)) for r in ind.itertuples()]

    # --- Presupuesto por cuartiles (solo películas válidas con presupuesto e ingreso); no depende de los filtros ---
    mf = t[(t.tipo == 'Película') & t.valido & t.budget.notna() & t.revenue.notna()].copy()
    mf['q'] = pd.qcut(mf.budget, 4, labels=['Q1 bajo', 'Q2', 'Q3', 'Q4 alto'])
    def caja(s):
        q = s.quantile([.05, .25, .5, .75, .95]).round(2).tolist()
        return dict(lo=q[0], q1=q[1], med=q[2], q3=q[3], hi=q[4])
    presupuesto = dict(n=len(mf), tramos=[dict(q=str(k), n=len(d), budget_med=float(d.budget.median()), nota_media=round(float(d.vote_average.mean()), 2), ingreso=caja(d.revenue),
                                                atencion=caja(d.popularity), nota=caja(d.vote_average)) for k, d in mf.groupby('q', observed=True)])

    # --- Lista de joyas (para la Cartelera) ---
    joyas = [dict(k=r.key, tmdb=str(r.tmdb_id), t=r.tipo, ti=r.title, g=(r.generos_es if pd.notna(r.generos_es) else ''), i=r.language, a=int(r.release_year),
                  v=round(r.vote_average, 1), wr=round(r.WR, 2), c=int(r.vote_count), p=round(r.popularity, 1)) for r in gem.itertuples()]


    # --- Tamaño de la oportunidad por tipo (alimenta el texto de las recomendaciones) ---
    V = t[(t.vote_count >= 9) & t.vote_average.notna()].copy()
    fan = pd.read_csv(PROC / 'fandoms_candidatos.csv')
    fan['dom'] = np.where(fan.n_series > fan.n_peliculas, 'Serie', 'Película')        # tipo dominante del catálogo del grupo
    GENS = ['Animación', 'Acción', 'Drama', 'Comedia', 'Ciencia ficción', 'Familiar', 'Terror', 'Suspenso', 'Reality', 'Telenovela', 'Documental', 'Crimen', 'Música']
    LATAM = 'Latam (es/pt)'
    tamano = {}
    for tipo in ['Película', 'Serie']:
        d = V[V.tipo == tipo]; j = d[d.gema_robusta == 1]; todos = t[t.tipo == tipo]
        L = d[d.mercado == LATAM]; R = d[d.mercado != LATAM]
        ex = d.assign(g=d.generos_es.str.split(', ')).explode('g'); media = d.vote_average.mean()
        generos_t = {}
        for gn in GENS:
            s_ = ex[ex.g == gn]
            if len(s_) >= 30:
                generos_t[gn] = dict(n=int(len(s_)), pop=round(float(s_.popularity.median()), 1), nota=round(float(s_.vote_average.mean()), 2),
                                     dif=round(float(s_.vote_average.mean() - media), 2), pct_sobre=round(float((s_.vote_average > media).mean() * 100), 1),
                                     joyas=int(s_.gema_robusta.sum()))
        tg = j.generos_es.str.split(', ').explode().value_counts().head(5)
        fd = fan[fan.dom == tipo]
        tamano[tipo] = dict(
            n_validos=int(len(d)), nota_media=round(float(media), 2), pop_mediana=round(float(d.popularity.median()), 1),
            joyas=dict(n=int(len(j)), pct=round(len(j) / len(d) * 100, 1), nota=round(float(j.vote_average.mean()), 2), pop_med=round(float(j.popularity.median()), 1),
                       ratio=round(float(j.popularity.median() / d.popularity.median()), 2), top=[dict(g=k, n=int(v)) for k, v in tg.items()]),
            latam=dict(n_validos=int(len(L)), nota=round(float(L.vote_average.mean()), 2), nota_resto=round(float(R.vote_average.mean()), 2),
                       pop_med=round(float(L.popularity.median()), 1), pop_resto=round(float(R.popularity.median()), 1), joyas=int(L.gema_robusta.sum()),
                       pct_titulos=round(float((todos.mercado == LATAM).mean() * 100), 1)),
            generos=generos_t, fandoms=dict(n=int(len(fd)), por_tipo={k: int(v) for k, v in fd.tipo_fandom_sugerido.value_counts().items()}))

    # --- Fandoms candidatos (extra) ---
    fandoms = [dict(id=int(r.grupo_id), n=r.nombres, r=r.roles, nt=int(r.n_titulos), np=int(r.n_peliculas), ns=int(r.n_series), wr=round(float(r.WR_medio), 2),
                    pr=round(float(r.pop_relativa), 2), j=int(r.n_joyas_robustas), ge=r.generos_top_es, i=r.idioma, e=r.titulos_ejemplo, tf=r.tipo_fandom_sugerido,
                    dom=r.dom, sc=round(float(r.puntaje_fandom), 1)) for r in fan.itertuples()]

    # --- Películas de Animación mejor valoradas (para la franja de pósters del Estreno Animado) ---
    an = t[(t.tipo == 'Película') & t.valido & t.genres.fillna('').str.contains('Animation') & (t.vote_count >= 50)].sort_values('WR', ascending=False).head(12)
    animacion = [dict(k=r.key, tmdb=str(r.tmdb_id), ti=r.title, a=int(r.release_year), v=round(float(r.vote_average), 1), wr=round(float(r.WR), 2), c=int(r.vote_count),
                      g=(r.generos_es if pd.notna(r.generos_es) else '')) for r in an.itertuples()]

    # --- Pósters (opcional): solo los que el script obtener_posters.py validó ---
    pos = {}
    pp = PROC / 'posters.csv'
    if pp.exists():
        ps = pd.read_csv(pp)
        ps = ps[(ps.coincide == True) & ps.poster_path.fillna('').ne('')]
        pos = dict(zip(ps.key, ps.poster_path))

    datos = dict(
        meta=dict(n=len(t), n_validos9=int(((t.vote_count >= 9) & t.vote_average.notna()).sum()), n_joyas=int(t.gema_robusta.sum()),
                  anio_min=int(t.release_year.min()), anio_max=int(t.release_year.max()), generos_n=len(generos)),
        generos=generos, cols=cols, indice=indice, presupuesto=presupuesto, joyas=joyas, tamano=tamano, fandoms=fandoms, animacion=animacion)
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    (SALIDA.parent / 'posters.js').write_text('window.POSTERS=' + json.dumps(pos, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    SALIDA.write_text('window.DATOS=' + json.dumps(datos, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + ';\n', encoding='utf-8')
    print(f'Escrito {SALIDA} ({SALIDA.stat().st_size/1024:.0f} KB) | títulos: {len(t)} | géneros: {len(generos)} | joyas: {len(joyas)}')

if __name__ == '__main__':
    main()
