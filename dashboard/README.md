# Dashboard StreamView · Decision Brief para la Gerencia de Marketing

Dashboard interactivo en HTML + JavaScript + Plotly. Responde una sola pregunta: **¿qué contenidos priorizar en las próximas campañas promocionales?**

- **Versión publicada:** https://fabulous-starship-e4249c.netlify.app
- **Versión local (respaldo sin conexión):** doble clic en `index.html`. Funciona sin servidor ni internet. Lo único que necesita conexión son los pósters, que se cargan desde TMDB; sin internet se muestra el título en su lugar.

## Recorrido (Decision Brief)

| Escena | Pregunta | Qué muestra |
|---|---|---|
| Tráiler | Portada | Spoiler (la recomendación), la pregunta de Marketing y 3 cifras |
| 1. Contexto | ¿Qué situación analizamos? | Evolución del catálogo 2010–2024 (líneas), «Qué no medimos» y las tres fuentes integradas |
| 2. Hallazgo | ¿Qué revelan los datos? | La regla «apuesta segura» y tres comparaciones: % de apuestas seguras, presencia en el top 50 y nota media (≥ 72 votos) |
| 3. Evidencia | ¿Qué lo respalda? | 4 KPI, filtros (formato y mínimo de votos), barras de % de apuestas seguras por género y dispersión atención × nota |
| 4. Recomendación | ¿Qué hacemos? | Una sola acción (piloto de 4 semanas) con la lista de 10 películas de Animación, su reserva (pósters y tabla) y la meta de éxito |
| 5. Impacto | ¿Qué ganamos y qué arriesgamos? | Simulador de escenarios, comparación con otras formas de entrega y matriz de 5 riesgos con su dato y la comprobación «¿la ventaja viene de lo infantil?» |

Cada gráfico tiene un título que dice el hallazgo, un desplegable «¿Por qué este gráfico?» y, en los principales, el botón «Ver datos del gráfico» con la tabla de valores.

## Archivos

| Archivo | Contenido | Cómo se genera |
|---|---|---|
| `index.html` | Estructura de las escenas y estilos propios | A mano |
| `css/estilos.css` | Estilos base | A mano |
| `js/app.js` | Navegación, gráficos, textos con cifras calculadas | A mano |
| `js/calculos.js` | Funciones puras de filtro y estadística (mediana, media, Spearman) | A mano |
| `js/formato.js` | Formato numérico en español (coma decimal, punto de miles) | A mano |
| `js/verdatos.js` | Utilidad para tablas de datos de los gráficos | A mano |
| `js/plotly-cartesian.min.js` | Librería Plotly (local, para que funcione sin internet) | Descargada |
| `datos/datos.js` | Catálogo en formato columnar y agregados | `python src/generar_datos_dashboard.py` |
| `datos/populares.js` | Las 200 películas más populares | `python src/generar_populares.py` |
| `datos/posters.js` | Rutas de pósters de la API de TMDB | `python src/generar_datos_dashboard.py` (lee `data/processed/posters.csv`) |
| `pruebas/verificar_calculos.js` | Comprueba que las cifras del dashboard coinciden con el notebook y con `docs/cifras_oficiales.md` | `node pruebas/verificar_calculos.js` |

## Decisiones de cálculo

- **Atención** = popularidad de TMDB; por género se resume con la **mediana**, porque la distribución es muy asimétrica (media 20,4 vs. mediana 10,9 en películas).
- **Nota** = nota media de la audiencia; solo cuenta con al menos 9 votos (filtro de confianza: 9, 30 o 72). Una nota 0 significa «sin votos» y queda fuera por el umbral.
- **Apuesta segura** = película con atención sobre la mediana del catálogo (11,1) y nota ≥ 7, con al menos 72 votos. Es la regla de la recomendación (`apuestaSegura` en `js/calculos.js`).
- Ninguna cifra del texto está escrita a mano: los textos se arman con los valores calculados.

## Colores

Rojo `#e50914` = Animación (la recomendación) · Azul `#8ab4d6` = Drama y Acción (referencia) · Gris = contexto. El color nunca es el único código: cada elemento destacado lleva su nombre escrito.
