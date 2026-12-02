"""Genera dashboard/datos/populares.js: las 200 películas más populares del catálogo.

El dashboard usa esta lista para:
  - la cifra «Animación en el top 50 de popularidad» (escena 2, Hallazgo);
  - la pestaña «Populares y bien valorados» de la tabla «Contenidos a priorizar» (escena 4).

Uso (desde la carpeta del proyecto):
    python src/generar_populares.py
Lee data/processed/titulos_limpios.csv (lo genera el notebook).
"""
import json
from pathlib import Path

import pandas as pd

RAIZ = Path(__file__).resolve().parent.parent
ENTRADA = RAIZ / "data" / "processed" / "titulos_limpios.csv"
SALIDA = RAIZ / "dashboard" / "datos" / "populares.js"
N = 200

df = pd.read_csv(ENTRADA)
pel = df[df["tipo"] == "Película"].nlargest(N, "popularity")
filas = [
    {
        "k": r.key,
        "ti": r.title,
        "a": int(r.release_year),
        "g": r.generos_es if isinstance(r.generos_es, str) else "",
        "p": round(float(r.popularity), 1),
        "v": round(float(r.vote_average), 2),
        "c": int(r.vote_count),
        "i": r.language,
    }
    for r in pel.itertuples()
]
SALIDA.parent.mkdir(parents=True, exist_ok=True)
SALIDA.write_text("window.POPULARES=" + json.dumps(filas, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
print(f"{len(filas)} películas escritas en {SALIDA}")
