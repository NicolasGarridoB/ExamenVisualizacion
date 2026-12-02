# StreamView Analytics · Examen Final Transversal

Proyecto de ADY1104 Visualización de Datos (DuocUC).
Equipo: Felipe Espinoza, Nicolás Garrido y Karen Manríquez.

## Pregunta de negocio

La Gerencia de Marketing de StreamView no tiene información consolidada para decidir qué contenidos priorizar en sus campañas (Problema 5 del caso).
Respondemos con un dashboard que sigue el Decision Brief: Contexto → Hallazgo → Evidencia → Recomendación → Impacto esperado.

**Hallazgo principal:** el 46 % de las películas de Animación son una «apuesta segura» (atención sobre la mediana del catálogo y nota ≥ 7, con al menos 72 votos), contra el 18 % del catálogo: 2,6 veces más. Animación es primera con cualquier mínimo de votos (9, 30 o 72) y en los 15 años analizados.

**Recomendación:** un piloto de 4 semanas con ~20 % de la pauta y las 10 películas de Animación con más atención que cumplen la regla, con grupo de control y meta de −10 % en el costo por registro. El impacto es esperado, no medido.

## Dashboard

- En línea: https://fabulous-starship-e4249c.netlify.app
- Sin internet: abrir `dashboard/index.html` con doble clic. Los datos vienen precalculados en `dashboard/datos/`, así que no necesita servidor.

## Estructura

| Carpeta | Contenido |
|---|---|
| `data/raw/` | Fuentes originales: películas y series de TMDB (CSV) |
| `data/processed/` | Datos limpios e integrados, KPIs por género, joyas ocultas, pósters |
| `notebooks/` | `eda_streamview_v4.ipynb`: limpieza, integración y análisis exploratorio |
| `src/` | Scripts que generan los datos del dashboard, las cifras oficiales y las figuras |
| `dashboard/` | Dashboard (HTML, CSS, JS y Plotly) y `pruebas/verificar_calculos.js` |
| `images/` | Figuras del EDA (01–11) y del informe (`eft_01`–`eft_04`; `eft_04` = apuestas seguras por género) |
| `docs/` | `cifras_oficiales.md` (fuente única de cifras), infografía (HTML, PNG, PDF), presentación (PPTX y PDF) e informe ejecutivo (PDF) |

## Fuentes e integración

1. `netflix_movies_detailed_up_to_2025.csv`: 15.963 películas.
2. `netflix_tv_shows_detailed_up_to_2025.csv`: 15.955 series.
3. API de TMDB: pósters de 1.473 títulos (`src/obtener_posters.py` → `data/processed/posters.csv`).

Las tres fuentes se unen por tipo + id de TMDB. El resultado es un catálogo único de 31.918 títulos.

## Cómo reproducir

Requiere Python 3.10 o superior (`pip install -r requirements.txt`) y Node.js para las pruebas. Ejecutar desde la raíz del proyecto, en este orden:

1. `notebooks/eda_streamview_v4.ipynb`: genera `data/processed/`.
2. `python src/generar_datos_dashboard.py`: genera `dashboard/datos/datos.js` y `posters.js`.
3. `python src/generar_populares.py`: genera `dashboard/datos/populares.js`.
4. `python src/cifras_oficiales.py`: genera `docs/cifras_oficiales.md`, la fuente única de todas las cifras.
5. `python src/figuras_informe.py`: genera `images/eft_*.png`.
6. `node dashboard/pruebas/verificar_calculos.js`: corre 46 pruebas que comprueban que el dashboard y las cifras oficiales coinciden.

El paso de pósters (`src/obtener_posters.py`) necesita una clave de la API de TMDB. No hace falta repetirlo, porque `posters.csv` ya está incluido.

## Decisiones de método

- **Atención** = `popularity` de TMDB, resumida con la **mediana** porque es muy asimétrica (media 20,4, mediana 10,9).
- **Nota** = `vote_average`, solo para títulos con 9 votos o más. Una nota 0 significa «sin votos». El hallazgo también se cumple con 30 y con 72 votos.
- **Apuesta segura** (regla de la recomendación): atención ≥ mediana del catálogo (11,1), nota ≥ 7 y al menos 72 votos. Se calcula igual en Python (`src/cifras_oficiales.py`) y en el dashboard (`apuestaSegura` en `dashboard/js/calculos.js`).
- **Límites**: atención no es audiencia, y no tenemos datos de usuarios ni de retención. Por eso el impacto se presenta como **esperado** y se propone medirlo con un piloto.
