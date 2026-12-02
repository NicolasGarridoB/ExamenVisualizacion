# Cifras oficiales del proyecto StreamView

Generado por `src/cifras_oficiales.py` desde `data/processed/`. **Toda cifra que aparezca en el dashboard, el informe, la presentación o el guion debe coincidir con esta tabla.**

| Grupo | Cifra | Valor | Fuente / regla |
|---|---|---|---|
| Catálogo | Títulos (2010–2025) | 31.918 | titulos_limpios.csv |
| Catálogo | Películas / series | 15.963 / 15.955 | tipo |
| Catálogo | Películas con nota confiable (≥ 9 votos) | 14.217 | vote_count ≥ 9 |
| Catálogo | Series con nota confiable (≥ 9 votos) | 6.398 | vote_count ≥ 9 |
| Catálogo | Películas con menos de 9 votos | 10,9 % | vote_count < 9 |
| Catálogo | Títulos con nota 0 y ≥ 9 votos (nota 0 = sin votos) | 0 | se excluyen por el umbral |
| Catálogo | Nota media películas (≥ 9 votos) | 6,34 | vote_average |
| Catálogo | Atención mediana películas (≥ 9 votos) | 11,1 | popularity |
| EDA | Popularidad películas: mediana / media (todas) | 10,9 / 20,4 | asimetría |
| EDA | Spearman popularidad–nota (películas ≥ 9 votos) | 0,23 | correlación de rangos |
| Géneros (películas ≥ 9 votos) | Animación: atención · nota · % sobre la media · n | 14,1 · 6,95 · 81 % · 1.498 | mediana / media |
| Géneros (películas ≥ 9 votos) | Acción: atención · nota · % sobre la media · n | 14,4 · 6,24 · 48 % · 3.073 | mediana / media |
| Géneros (películas ≥ 9 votos) | Drama: atención · nota · % sobre la media · n | 10,6 · 6,52 · 60 % · 6.156 | mediana / media |
| Géneros (películas ≥ 9 votos) | Documental: atención · nota · % sobre la media · n | 8,4 · 7,14 · 90 % · 711 | mediana / media |
| Géneros (películas ≥ 9 votos) | Música: atención · nota · % sobre la media · n | 10,0 · 6,97 · 81 % · 435 | mediana / media |
| Géneros (películas ≥ 9 votos) | Aventura: atención · nota · % sobre la media · n | 16,1 · 6,47 · 60 % · 1.697 | mediana / media |
| Robustez | Animación: nota con ≥ 72 votos | 7,03 | vote_count ≥ 72 |
| Robustez | Acción: nota con ≥ 72 votos | 6,34 | vote_count ≥ 72 |
| Hallazgo | Animación: % de las películas del catálogo | 9,9 % | todas las películas |
| Hallazgo | Animación en el top 50 de popularidad | 12 de 50 (24 %) | top 50 por popularity |
| Riesgos | Top 50 estrenado en 2024–2025 | 47 de 50 | sesgo a lo reciente |
| Hallazgo | Años en que Animación supera la nota del catálogo | 15 de 15 (2010–2024) | nota media anual |
| Evolución | Drama: % de películas por año (mín–máx · promedio) | 37–48 % · 44 % | 2010–2024 |
| Evolución | Acción: % de películas por año (mín–máx · promedio) | 17–24 % · 21 % | 2010–2024 |
| Evolución | Animación: % de películas por año (mín–máx · promedio) | 9–13 % · 10 % | 2010–2024 |
| Recomendación | Regla apuesta segura | atención ≥ 11,08 (mediana) y nota ≥ 7, con ≥ 72 votos | películas |
| Recomendación | Películas con ≥ 72 votos (base de la regla) | 11.029 | vote_count ≥ 72 |
| Recomendación | Apuestas seguras en el catálogo | 1.940 de 11.029 (17,6 %) | regla |
| Recomendación | Apuestas seguras en Animación | 502 de 1.099 (45,7 %) | regla |
| Recomendación | Animación vs. catálogo | 2,6 veces | cociente de porcentajes |
| Recomendación | Segundo género | Bélica 32,7 % (n = 309) | géneros con ≥ 100 películas |
| Recomendación | Drama · Acción | 21,2 % · 19,9 % | regla |
| Robustez de la regla | ≥ 30 votos y nota ≥ 7,0: 1.º género · catálogo | Animación 40,6 % · 15,9 % |  |
| Robustez de la regla | ≥ 9 votos y nota ≥ 7,0: 1.º género · catálogo | Animación 38,6 % · 15,4 % |  |
| Robustez de la regla | ≥ 72 votos y nota ≥ 6,5: 1.º género · catálogo | Animación 64,2 % · 30,8 % |  |
| Robustez de la regla | ≥ 72 votos y nota ≥ 7,5: 1.º género · catálogo | Animación 22,5 % · 7,1 % |  |
| Recomendación | Nota media con ≥ 72 votos: Animación vs. catálogo | 7,03 vs. 6,42 |  |
| Alcance | Series (≥ 72 votos): apuesta segura por género | Familiar 68,6 % · Acción 61,5 % · Animación 58,1 % | Animación no lidera en series |
| Recomendación | Lista del piloto (10 con más atención que cumplen la regla) | Mufasa: The Lion King (2024), Moana 2 (2024), Dog Man (2025), Memoir of a Snail (2024), Flow (2024), Despicable Me 4 (2024), The Wild Robot (2024), Inside Out 2 (2024), Miraculous World, London: At the Edge of Time (2024), Transformers One (2024) | orden por atención |
| Recomendación | Lista del piloto: votos mínimos · nota mínima | 132 · 7,06 |  |
| Recomendación | Reserva (puestos 11 a 20) | The Witcher: Sirens of the Deep (2025), Ne Zha 2 (2025), Wallace & Gromit: Vengeance Most Fowl (2024), Kung Fu Panda 4 (2024), The Lion King (2019), The Garfield Movie (2024), The Super Mario Bros. Movie (2023), Puss in Boots: The Last Wish (2022), Watchmen: Chapter II (2024), Encanto (2021) | reemplazos si un título no está disponible |
| Recomendación | Años en que Animación supera al catálogo en % de apuestas seguras | 15 de 15 (2010–2024) | por año de estreno |
| Debilidades | Animación que también es Familiar | 631 de 1.099 (57 %) | ≥ 72 votos |
| Debilidades | Apuesta segura: Animación sin Familiar · Animación con Familiar | 54,9 % · 38,8 % | la ventaja no viene de lo familiar |
| Debilidades | Apuesta segura: Familiar sin Animación · catálogo | 18,6 % · 17,6 % |  |
| Debilidades | Apuesta segura antes de 2020: Animación · catálogo | 38,0 % · 14,4 % | la ventaja no es solo reciente |
| Debilidades | Lista del piloto: estrenadas en 2024–2025 · en inglés | 10 de 10 · 8 de 10 | concentración de la lista |
| Fuera de alcance | Joyas ocultas (películas) | 266 (nota 7,72, atención 9,0) | mejora futura, no se recomienda ahora |
| Simulador (ejemplo: 10.000 USD, 20 USD por registro) | Hoy | 500 registros | mejora 0 % |
| Simulador (ejemplo: 10.000 USD, 20 USD por registro) | Conservador | 526 registros | mejora 5 % |
| Simulador (ejemplo: 10.000 USD, 20 USD por registro) | Esperado | 556 registros | mejora 10 % |
| Simulador (ejemplo: 10.000 USD, 20 USD por registro) | Optimista | 625 registros | mejora 20 % |
