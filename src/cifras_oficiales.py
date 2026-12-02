"""Calcula las cifras oficiales del proyecto y las escribe en docs/cifras_oficiales.md.

Todas las cifras que aparecen en el dashboard, el informe, la presentación y el guion
salen de esta tabla, para que los productos digan lo mismo.

Uso (desde la carpeta del proyecto):  python src/cifras_oficiales.py
"""
from pathlib import Path
import pandas as pd

RAIZ = Path(__file__).resolve().parent.parent
PROC = RAIZ / "data" / "processed"
SALIDA = RAIZ / "docs" / "cifras_oficiales.md"

t = pd.read_csv(PROC / "titulos_limpios.csv")
pel = t[t.tipo == "Película"]
ser = t[t.tipo == "Serie"]
val = lambda d, u=9: d[(d.vote_count >= u) & d.vote_average.notna()]
P9, S9, P72 = val(pel), val(ser), val(pel, 72)
tiene = lambda d, g: d.generos_es.fillna("").str.split(", ").apply(lambda xs: g in xs)


def genero(d, g):
    s = d[tiene(d, g)]
    return s.popularity.median(), s.vote_average.mean(), (s.vote_average > d.vote_average.mean()).mean() * 100, len(s)


def num(x, dec=0):
    s = f"{x:,.{dec}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


filas = []
def add(grupo, cifra, valor, fuente):
    filas.append((grupo, cifra, valor, fuente))

add("Catálogo", "Títulos (2010–2025)", num(len(t)), "titulos_limpios.csv")
add("Catálogo", "Películas / series", f"{num(len(pel))} / {num(len(ser))}", "tipo")
add("Catálogo", "Películas con nota confiable (≥ 9 votos)", num(len(P9)), "vote_count ≥ 9")
add("Catálogo", "Series con nota confiable (≥ 9 votos)", num(len(S9)), "vote_count ≥ 9")
add("Catálogo", "Películas con menos de 9 votos", num((pel.vote_count < 9).mean() * 100, 1) + " %", "vote_count < 9")
add("Catálogo", "Títulos con nota 0 y ≥ 9 votos (nota 0 = sin votos)", num(((t.vote_average == 0) & (t.vote_count >= 9)).sum()), "se excluyen por el umbral")
add("Catálogo", "Nota media películas (≥ 9 votos)", num(P9.vote_average.mean(), 2), "vote_average")
add("Catálogo", "Atención mediana películas (≥ 9 votos)", num(P9.popularity.median(), 1), "popularity")
add("EDA", "Popularidad películas: mediana / media (todas)", f"{num(pel.popularity.median(), 1)} / {num(pel.popularity.mean(), 1)}", "asimetría")
add("EDA", "Spearman popularidad–nota (películas ≥ 9 votos)", num(P9.popularity.rank().corr(P9.vote_average.rank()), 2), "correlación de rangos")

for g in ["Animación", "Acción", "Drama", "Documental", "Música", "Aventura"]:
    pop, nota, sobre, n = genero(P9, g)
    add("Géneros (películas ≥ 9 votos)", f"{g}: atención · nota · % sobre la media · n", f"{num(pop, 1)} · {num(nota, 2)} · {num(sobre)} % · {num(n)}", "mediana / media")
for g in ["Animación", "Acción"]:
    add("Robustez", f"{g}: nota con ≥ 72 votos", num(genero(P72, g)[1], 2), "vote_count ≥ 72")

an_share = tiene(pel, "Animación").mean() * 100
add("Hallazgo", "Animación: % de las películas del catálogo", num(an_share, 1) + " %", "todas las películas")
top50 = pel.nlargest(50, "popularity")
add("Hallazgo", "Animación en el top 50 de popularidad", f"{tiene(top50, 'Animación').sum()} de 50 ({num(tiene(top50, 'Animación').mean() * 100)} %)", "top 50 por popularity")
add("Riesgos", "Top 50 estrenado en 2024–2025", f"{(top50.release_year >= 2024).sum()} de 50", "sesgo a lo reciente")
anios = range(2010, 2025)
sobre = sum(val(pel[pel.release_year == y]).pipe(lambda d: d[tiene(d, 'Animación')].vote_average.mean() > d.vote_average.mean()) for y in anios)
add("Hallazgo", "Años en que Animación supera la nota del catálogo", f"{sobre} de {len(anios)} (2010–2024)", "nota media anual")
for g in ["Drama", "Acción", "Animación"]:
    serie = [tiene(pel[pel.release_year == y], g).mean() * 100 for y in anios]
    add("Evolución", f"{g}: % de películas por año (mín–máx · promedio)", f"{num(min(serie))}–{num(max(serie))} % · {num(sum(serie) / len(serie))} %", "2010–2024")

# ---------- Recomendación: regla «apuesta segura» ----------
# Atención y nota redondeadas a 2 decimales, igual que en el dashboard (datos.js).
# Atención (popularidad) sobre la mediana del
# catálogo (películas con >= 9 votos) y nota >= 7, contando solo películas con >= 72 votos.
POPR = pel.popularity.round(2)
MED = POPR[P9.index].median()
def segura(d, votos=72, nota=7):
    v = d[(d.vote_count >= votos) & d.vote_average.notna()]
    ok = (POPR[v.index] >= MED) & (v.vote_average.round(2) >= nota)
    return ok.mean() * 100, int(ok.sum()), len(v)
def ranking(votos=72, nota=7):
    filas_g = []
    for g in sorted({x for xs in pel.generos_es.dropna().str.split(", ") for x in xs}):
        r = segura(pel[tiene(pel, g)], votos, nota)
        if r[2] >= 100:
            filas_g.append((g,) + r)
    return sorted(filas_g, key=lambda x: -x[1])
cat = segura(pel); ani = segura(pel[tiene(pel, "Animación")])
add("Recomendación", "Regla apuesta segura", f"atención ≥ {num(MED, 2)} (mediana) y nota ≥ 7, con ≥ 72 votos", "películas")
add("Recomendación", "Películas con ≥ 72 votos (base de la regla)", num(cat[2]), "vote_count ≥ 72")
add("Recomendación", "Apuestas seguras en el catálogo", f"{num(cat[1])} de {num(cat[2])} ({num(cat[0], 1)} %)", "regla")
add("Recomendación", "Apuestas seguras en Animación", f"{num(ani[1])} de {num(ani[2])} ({num(ani[0], 1)} %)", "regla")
add("Recomendación", "Animación vs. catálogo", f"{num(ani[0] / cat[0], 1)} veces", "cociente de porcentajes")
rk = ranking()
add("Recomendación", "Segundo género", f"{rk[1][0]} {num(rk[1][1], 1)} % (n = {num(rk[1][3])})", "géneros con ≥ 100 películas")
add("Recomendación", "Drama · Acción", f"{num(segura(pel[tiene(pel, 'Drama')])[0], 1)} % · {num(segura(pel[tiene(pel, 'Acción')])[0], 1)} %", "regla")
for votos, nota in [(30, 7), (9, 7), (72, 6.5), (72, 7.5)]:
    r2 = ranking(votos, nota)
    add("Robustez de la regla", f"≥ {votos} votos y nota ≥ {num(nota, 1)}: 1.º género · catálogo", f"{r2[0][0]} {num(r2[0][1], 1)} % · {num(segura(pel, votos, nota)[0], 1)} %", "")
P72a = P72[tiene(P72, "Animación")]
add("Recomendación", "Nota media con ≥ 72 votos: Animación vs. catálogo", f"{num(P72a.vote_average.mean(), 2)} vs. {num(P72.vote_average.mean(), 2)}", "")
ser72 = ser[ser.vote_count >= 72]
POPS = ser.popularity.round(2); MEDS = POPS[S9.index].median()
okS = (POPS[ser72.index] >= MEDS) & (ser72.vote_average.round(2) >= 7)
gs = sorted(((g, okS[tiene(ser72, g)].mean() * 100, int(tiene(ser72, g).sum())) for g in ["Animación", "Familiar", "Acción"]), key=lambda x: -x[1])
add("Alcance", "Series (≥ 72 votos): apuesta segura por género", " · ".join(f"{g} {num(v, 1)} %" for g, v, n in gs), "Animación no lidera en series")
lista = pel[tiene(pel, "Animación") & (pel.vote_count >= 72) & (pel.vote_average.round(2) >= 7)].assign(pr=POPR).query("pr >= @MED").sort_values("popularity", ascending=False)
add("Recomendación", "Lista del piloto (10 con más atención que cumplen la regla)", ", ".join(f"{r.title} ({r.release_year})" for r in lista.head(10).itertuples()), "orden por atención")
add("Recomendación", "Lista del piloto: votos mínimos · nota mínima", f"{num(lista.head(10).vote_count.min())} · {num(lista.head(10).vote_average.min(), 2)}", "")
add("Recomendación", "Reserva (puestos 11 a 20)", ", ".join(f"{r.title} ({r.release_year})" for r in lista.iloc[10:20].itertuples()), "reemplazos si un título no está disponible")
anios_r = range(2010, 2025)
gana = sum(segura(pel[(pel.release_year == y) & tiene(pel, "Animación")])[0] > segura(pel[pel.release_year == y])[0] for y in anios_r)
add("Recomendación", "Años en que Animación supera al catálogo en % de apuestas seguras", f"{gana} de {len(anios_r)} (2010–2024)", "por año de estreno")
# ---------- Debilidades de la recomendación (con dato) ----------
b72 = pel[pel.vote_count >= 72]
okb = (POPR[b72.index] >= MED) & (b72.vote_average.round(2) >= 7)
A, F = tiene(b72, "Animación"), tiene(b72, "Familiar")
add("Debilidades", "Animación que también es Familiar", f"{num(int((A & F).sum()))} de {num(int(A.sum()))} ({num((A & F).sum() / A.sum() * 100)} %)", "≥ 72 votos")
add("Debilidades", "Apuesta segura: Animación sin Familiar · Animación con Familiar", f"{num(okb[A & ~F].mean() * 100, 1)} % · {num(okb[A & F].mean() * 100, 1)} %", "la ventaja no viene de lo familiar")
add("Debilidades", "Apuesta segura: Familiar sin Animación · catálogo", f"{num(okb[F & ~A].mean() * 100, 1)} % · {num(okb.mean() * 100, 1)} %", "")
pre = b72.release_year < 2020
add("Debilidades", "Apuesta segura antes de 2020: Animación · catálogo", f"{num(okb[A & pre].mean() * 100, 1)} % · {num(okb[pre].mean() * 100, 1)} %", "la ventaja no es solo reciente")
l10 = lista.head(10)
add("Debilidades", "Lista del piloto: estrenadas en 2024–2025 · en inglés", f"{int((l10.release_year >= 2024).sum())} de 10 · {int((l10.language == 'en').sum())} de 10", "concentración de la lista")
j = pel[pel.gema_robusta == True]
add("Fuera de alcance", "Joyas ocultas (películas)", f"{num(len(j))} (nota {num(j.vote_average.mean(), 2)}, atención {num(j.popularity.median(), 1)})", "mejora futura, no se recomienda ahora")
for nombre, m in [("Hoy", 0), ("Conservador", .05), ("Esperado", .10), ("Optimista", .20)]:
    add("Simulador (ejemplo: 10.000 USD, 20 USD por registro)", nombre, f"{num(10000 / (20 * (1 - m)))} registros", f"mejora {num(m * 100)} %")

lineas = ["# Cifras oficiales del proyecto StreamView", "",
          "Generado por `src/cifras_oficiales.py` desde `data/processed/`. **Toda cifra que aparezca en el dashboard, el informe, la presentación o el guion debe coincidir con esta tabla.**", "",
          "| Grupo | Cifra | Valor | Fuente / regla |", "|---|---|---|---|"]
lineas += [f"| {a} | {b} | {c} | {d} |" for a, b, c, d in filas]
SALIDA.parent.mkdir(parents=True, exist_ok=True)
SALIDA.write_text("\n".join(lineas) + "\n", encoding="utf-8")
print("\n".join(lineas))
