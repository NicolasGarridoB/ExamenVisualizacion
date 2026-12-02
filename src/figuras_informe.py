"""Genera las 4 figuras del análisis exploratorio que usan el informe y la presentación.

Cada figura tiene un título que dice el hallazgo, no solo el tema.
Uso (desde la carpeta del proyecto):  python src/figuras_informe.py
Salida: images/eft_01_*.png … images/eft_04_*.png (eft_04 = regla de la recomendación)
"""
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import FixedLocator, FixedFormatter, NullLocator, FuncFormatter

RAIZ = Path(__file__).resolve().parent.parent
IMG = RAIZ / "images"
ROJO, AZUL, GRIS = "#e50914", "#4a7fb0", "#9a9a9a"
plt.rcParams.update({"font.size": 11, "axes.spines.top": False, "axes.spines.right": False})
coma = lambda x, d=1: f"{x:.{d}f}".replace(".", ",")

t = pd.read_csv(RAIZ / "data" / "processed" / "titulos_limpios.csv")
pel = t[t.tipo == "Película"]
v = pel[(pel.vote_count >= 9) & pel.vote_average.notna()]
tiene = lambda d, g: d.generos_es.fillna("").str.split(", ").apply(lambda xs: g in xs)

TICKS, LABS = [5, 10, 20, 50, 100, 300, 1000, 3000], ["5", "10", "20", "50", "100", "300", "1.000", "3.000"]
def eje_log(ax):
    ax.set_xscale("log"); ax.xaxis.set_major_locator(FixedLocator(TICKS)); ax.xaxis.set_major_formatter(FixedFormatter(LABS)); ax.xaxis.set_minor_locator(NullLocator())

# 1. Asimetría de la popularidad
med, media = pel.popularity.median(), pel.popularity.mean()
fig, ax = plt.subplots(figsize=(8, 3.6))
ax.hist(pel.popularity, bins=np.logspace(np.log10(pel.popularity.min()), np.log10(pel.popularity.max()), 50), color=GRIS); eje_log(ax)
ax.axvline(med, color=ROJO, lw=2); ax.axvline(media, color=AZUL, lw=2, ls="--")
caja = dict(facecolor="white", edgecolor="none", pad=1.5)
ax.text(med * 1.06, ax.get_ylim()[1] * .82, f"Mediana {coma(med)}", color=ROJO, fontweight="bold", bbox=caja)
ax.text(media * 1.06, ax.get_ylim()[1] * .64, f"Media {coma(media)}", color=AZUL, fontweight="bold", bbox=caja)
ax.set_xlabel("Popularidad TMDB (escala logarítmica)"); ax.set_ylabel("N.º de películas")
ax.set_title(f"Pocos títulos concentran la popularidad: la media ({coma(media)}) casi duplica la mediana", loc="left", fontsize=11, fontweight="bold")
fig.tight_layout(); fig.savefig(IMG / "eft_01_popularidad_asimetrica.png", dpi=170); plt.close(fig)

# 2. Popularidad vs. nota
rho = v.popularity.rank().corr(v.vote_average.rank())
fig, ax = plt.subplots(figsize=(8, 3.8))
ax.hexbin(v.popularity, v.vote_average, xscale="log", gridsize=45, cmap="Greys", mincnt=1, bins="log"); eje_log(ax)
ax.text(.98, .06, f"Spearman ρ = {coma(rho, 2)} · n = {len(v):,}".replace(",", "."), transform=ax.transAxes, ha="right", color=ROJO, fontweight="bold")
ax.set_xlabel("Popularidad TMDB (escala logarítmica)"); ax.set_ylabel("Nota de la audiencia (0–10)")
ax.set_title("Popularidad y nota casi no se relacionan: hay que mirar las dos a la vez", loc="left", fontsize=11, fontweight="bold")
fig.tight_layout(); fig.savefig(IMG / "eft_02_popularidad_vs_nota.png", dpi=170); plt.close(fig)

# 3. Nota anual de Animación vs. catálogo
filas = []
for y in range(2010, 2025):
    s = v[v.release_year == y]; filas.append((y, s[tiene(s, "Animación")].vote_average.mean(), s.vote_average.mean()))
r = pd.DataFrame(filas, columns=["y", "an", "cat"])
fig, ax = plt.subplots(figsize=(8, 3.6))
ax.plot(r.y, r.cat, color=GRIS, lw=2.5, marker="o", ms=4); ax.plot(r.y, r.an, color=ROJO, lw=3, marker="o", ms=5)
ax.text(2024.3, r.an.iloc[-1], "Animación", color=ROJO, va="center", fontweight="bold"); ax.text(2024.3, r.cat.iloc[-1], "Catálogo", color="#666", va="center", fontweight="bold")
ax.set_xlim(2009.5, 2026.6); ax.set_xticks(range(2010, 2025, 2)); ax.set_ylabel("Nota media (≥ 9 votos)")
ax.yaxis.set_major_formatter(FuncFormatter(lambda x, _: coma(x)))
ax.set_title(f"Animación supera la nota del catálogo en {(r.an > r.cat).sum()} de {len(r)} años (2010–2024)", loc="left", fontsize=11, fontweight="bold")
fig.tight_layout(); fig.savefig(IMG / "eft_03_nota_animacion_por_anio.png", dpi=170); plt.close(fig)

# 4. Apuestas seguras por género (regla de la recomendación)
# Apuesta segura = atención >= mediana del catálogo (películas con >= 9 votos) y nota >= 7, con >= 72 votos.
# Atención y nota redondeadas a 2 decimales, igual que en el dashboard.
POPR, NOTR = pel.popularity.round(2), pel.vote_average.round(2)
MED = POPR[v.index].median()
b72 = pel[pel.vote_count >= 72]
ok = (POPR[b72.index] >= MED) & (NOTR[b72.index] >= 7)
filas = []
for g in sorted({x for xs in pel.generos_es.dropna().str.split(", ") for x in xs}):
    m = tiene(b72, g)
    if m.sum() >= 100:
        filas.append((g, ok[m].mean() * 100, int(m.sum())))
filas.sort(key=lambda x: x[1])
cat = ok.mean() * 100
fig, ax = plt.subplots(figsize=(8, 5.6))
cols = [ROJO if g == "Animación" else GRIS for g, _, _ in filas]
ax.barh([g for g, _, _ in filas], [x for _, x, _ in filas], color=cols)
for k, (g, x, n) in enumerate(filas):
    ax.text(x + .6, k, f"{coma(x, 0)} %", va="center", color=ROJO if g == "Animación" else "#555", fontweight="bold" if g == "Animación" else "normal")
ax.axvline(cat, color="#333", lw=1.2, ls="--")
ax.text(cat + .5, len(filas) - .4, f"Catálogo {coma(cat, 0)} %", fontsize=10, color="#333")
an = [x for g, x, _ in filas if g == "Animación"][0]
ax.set_xlabel(f"% de películas del género con atención ≥ {coma(MED)} y nota ≥ 7 (películas con ≥ 72 votos)")
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: f"{x:.0f} %"))
ax.set_title(f"Animación: {coma(an, 0)} % de apuestas seguras, {coma(an / cat)} veces el catálogo", loc="left", fontsize=11, fontweight="bold")
fig.tight_layout(); fig.savefig(IMG / "eft_04_apuestas_seguras_por_genero.png", dpi=170); plt.close(fig)
