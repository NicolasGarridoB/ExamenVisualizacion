"""
Obtiene las rutas de póster desde la API de TMDB para los títulos que muestra el dashboard.

Requisitos: Python 3.10+, `pip install requests pandas` y una API key gratuita de TMDB (https://www.themoviedb.org/settings/api).
Uso (desde la carpeta del proyecto):
    set TMDB_API_KEY=tu_clave        (Windows)   |   export TMDB_API_KEY=tu_clave   (Mac/Linux)
    python src/obtener_posters.py --dry-run        # solo muestra cuántos títulos consultaría
    python src/obtener_posters.py                  # consulta y guarda data/processed/posters.csv

Qué hace:
  - Selecciona los títulos clave del dashboard (joyas ocultas, mejores películas de Animación y los más populares por tipo).
  - Consulta /movie/{id} o /tv/{id} (se asume que `show_id` es el id de TMDB) y guarda `poster_path`.
  - Valida el mapeo comparando el título de TMDB con el del dataset (columna `coincide`). Usa solo pósters con coincide=True.
  - Es reanudable: si posters.csv ya existe, no vuelve a consultar lo hecho.
En el dashboard la imagen se arma como: https://image.tmdb.org/t/p/w185{poster_path}  (se enlaza, no se guarda en el repositorio).
Atribución requerida por TMDB: "Este producto usa la API de TMDB pero no está respaldado ni certificado por TMDB."
"""
import argparse, os, sys, time, re, unicodedata
from pathlib import Path
import pandas as pd

RAIZ = Path(__file__).resolve().parent.parent
PROC = RAIZ / 'data' / 'processed'
SALIDA = PROC / 'posters.csv'
BASE = 'https://api.themoviedb.org/3'

def norm(s):
    s = unicodedata.normalize('NFKD', str(s)).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()

def seleccionar(max_titulos):
    t = pd.read_csv(PROC / 'titulos_limpios.csv')
    gem = pd.read_csv(PROC / 'gemas_ocultas.csv')
    claves = list(gem.key)                                                        # 1) joyas ocultas (ya ordenadas por IRP ajustado)
    anim = t[(t.tipo == 'Película') & t.valido & t.genres.fillna('').str.contains('Animation') & (t.vote_count >= 50)]
    claves += list(anim.sort_values('WR', ascending=False).key.head(60))          # 2) mejores películas de Animación
    for tipo in ['Película', 'Serie']:                                            # 3) más populares por tipo
        claves += list(t[(t.tipo == tipo) & t.valido].sort_values('popularity', ascending=False).key.head(60))
    vistos, unicos = set(), []
    for k in claves:
        if k not in vistos: vistos.add(k); unicos.append(k)
    return t.set_index('key').loc[unicos[:max_titulos]].reset_index()[['key', 'tmdb_id', 'tipo', 'title']]

def consultar(sesion, api_key, tipo, tmdb_id):
    ruta = 'movie' if tipo == 'Película' else 'tv'
    for intento in range(4):
        r = sesion.get(f'{BASE}/{ruta}/{tmdb_id}', params={'api_key': api_key}, timeout=15)
        if r.status_code == 200: return r.json()
        if r.status_code == 404: return None
        if r.status_code == 429: time.sleep(2 * (intento + 1)); continue
        time.sleep(1)
    return None

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--max', type=int, default=1800, help='máximo de títulos a consultar')
    ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()
    obj = seleccionar(a.max)
    print(f'Títulos seleccionados: {len(obj)} ({obj.tipo.value_counts().to_dict()})')
    if a.dry_run: return
    api_key = os.environ.get('TMDB_API_KEY')
    if not api_key: sys.exit('Falta la variable de entorno TMDB_API_KEY')
    import requests
    hechos = pd.read_csv(SALIDA) if SALIDA.exists() else pd.DataFrame(columns=['key'])
    pendientes = obj[~obj.key.isin(hechos.key)]
    filas = hechos.to_dict('records'); s = requests.Session()
    for i, r in enumerate(pendientes.itertuples(), 1):
        d = consultar(s, api_key, r.tipo, r.tmdb_id)
        if d is None: filas.append(dict(key=r.key, tmdb_id=r.tmdb_id, poster_path='', titulo_tmdb='', coincide=False))
        else:
            tt = d.get('title') or d.get('name') or ''; to = d.get('original_title') or d.get('original_name') or ''
            ok = norm(r.title) in (norm(tt), norm(to))
            filas.append(dict(key=r.key, tmdb_id=r.tmdb_id, poster_path=d.get('poster_path') or '', titulo_tmdb=tt, coincide=ok))
        if i % 100 == 0: pd.DataFrame(filas).to_csv(SALIDA, index=False); print(f'  {i}/{len(pendientes)}')
        time.sleep(0.05)
    out = pd.DataFrame(filas); out.to_csv(SALIDA, index=False)
    print(f'Listo: {len(out)} filas | con póster: {(out.poster_path.fillna("") != "").sum()} | mapeo validado: {out.coincide.sum()}')

if __name__ == '__main__':
    main()
