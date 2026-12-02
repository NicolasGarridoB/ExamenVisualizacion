/* Verifica que los cálculos del dashboard reproducen las cifras del notebook (eda_streamview_v4.ipynb).
   Uso (desde la carpeta dashboard/):  node pruebas/verificar_calculos.js
   Las cifras esperadas coinciden con docs/cifras_oficiales.md (src/cifras_oficiales.py). */
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
global.window = {};
eval(fs.readFileSync(path.join(raiz, 'datos', 'datos.js'), 'utf8').replace('window.DATOS=', 'global.DATOS='));
const C = require(path.join(raiz, 'js', 'calculos.js')), F = require(path.join(raiz, 'js', 'formato.js')), D = global.DATOS;
const base = { tipo: 'Todos', mercado: 'Todos', desde: D.meta.anio_min, hasta: D.meta.anio_max, umbral: 9, genero: null };
let fallos = 0;
function verificar(nombre, obtenido, esperado, tol) {
  const ok = typeof esperado === 'string' ? obtenido === esperado : Math.abs(obtenido - esperado) <= (tol || 0);
  if (!ok) fallos++;
  console.log((ok ? '✓' : '✗') + ' ' + nombre + ': ' + obtenido + (ok ? '' : ' (esperado ' + esperado + ')'));
}
const k = C.kpis(D, base), kp = C.kpis(D, { ...base, tipo: 'Película' }), ks = C.kpis(D, { ...base, tipo: 'Serie' });
verificar('títulos válidos (≥ 9 votos)', k.n, 20615);
verificar('joyas ocultas robustas', k.joyas, 1310);
verificar('joyas en series', C.joyasPorTipo(D).Serie, 1044);
verificar('Spearman películas', kp.rho, 0.23, 0.01);
verificar('Spearman series', ks.rho, 0.16, 0.01);
verificar('popularidad mediana películas', kp.popMed, 11.08, 0.01);
verificar('popularidad mediana series', ks.popMed, 40.27, 0.01);
const p = C.participacion(D, base);
verificar('títulos totales', p.nTitulos, 31918);
verificar('top 5 géneros (% de asignaciones)', p.top5Pct, 56.3, 0.05);
verificar('Drama (% de los títulos)', p.filas[0].pct, 46.2, 0.05);
const q = C.cuadrante(D, { ...base, tipo: 'Película' }), g = n => q.genes.find(x => x.nombre === n);
verificar('Animación en películas: atención mediana', g('Animación').pop, 14.06, 0.02);
verificar('Animación en películas: nota media', g('Animación').nota, 6.95, 0.01);
verificar('Acción en películas: nota media', g('Acción').nota, 6.24, 0.01);
verificar('Latam películas: nota media', C.kpis(D, { ...base, tipo: 'Película', mercado: 'Latam' }).notaMedia, 6.64, 0.01);
verificar('Latam series: nota media', C.kpis(D, { ...base, tipo: 'Serie', mercado: 'Latam' }).notaMedia, 7.33, 0.01);
verificar('líder películas (9 votos)', C.rankingIndice(D, 'Película', 9)[0].g, 'Animación');
verificar('Índice de Gancho Animación (9 votos)', C.rankingIndice(D, 'Película', 9)[0].ig, 86.8, 0.05);
verificar('formato 1.310', F.num(1310), '1.310');
verificar('formato 6,95', F.num(6.945, 2), '6,95');
// Cifras de la versión final (ver docs/cifras_oficiales.md)
eval(fs.readFileSync(path.join(raiz, 'datos', 'populares.js'), 'utf8').replace('window.POPULARES=', 'global.POPULARES='));
const top50 = global.POPULARES.slice(0, 50);
verificar('Animación en el top 50 de popularidad', top50.filter(x => x.g.split(', ').includes('Animación')).length, 12);
verificar('top 50 estrenado en 2024–2025', top50.filter(x => x.a >= 2024).length, 47);
const q72 = C.cuadrante(D, { ...base, tipo: 'Película', umbral: 72 }), g72 = n => q72.genes.find(x => x.nombre === n);
verificar('Animación con ≥ 72 votos: nota media', g72('Animación').nota, 7.03, 0.01);
verificar('Acción con ≥ 72 votos: nota media', g72('Acción').nota, 6.34, 0.01);
verificar('joyas en películas', D.tamano['Película'].joyas.n, 266);
verificar('películas Latam con nota confiable', D.tamano['Película'].latam.n_validos, 755);
verificar('películas con nota confiable', kp.n, 14217);
// Regla «apuesta segura» de la recomendación (atención >= mediana, nota >= 7, >= 72 votos)
const reg = u => C.apuestaSegura(D, { ...base, tipo: 'Película', umbral: u }, 7, 100), r72 = reg(72), an = r72.genes.find(x => x.nombre === 'Animación');
verificar('regla: atención mínima (mediana)', r72.med, 11.08, 0.001);
verificar('regla: películas con ≥ 72 votos', r72.total.n, 11029);
verificar('regla: apuestas seguras del catálogo', r72.total.ok, 1940);
verificar('regla: apuestas seguras en Animación', an.ok, 502);
verificar('regla: % Animación', an.pct, 45.7, 0.05);
verificar('regla: % catálogo', r72.total.pct, 17.6, 0.05);
verificar('regla: primer género', r72.genes[0].nombre, 'Animación');
verificar('regla: segundo género', r72.genes[1].nombre, 'Bélica');
verificar('regla con ≥ 30 votos: primer género', reg(30).genes[0].nombre, 'Animación');
verificar('regla con ≥ 9 votos: primer género', reg(9).genes[0].nombre, 'Animación');
const lista = global.POPULARES.filter(x => x.g.split(', ').includes('Animación') && x.c >= 72 && x.v >= 7 && x.p >= r72.med).sort((a, b) => b.p - a.p);
verificar('lista del piloto: 1.º título', lista[0].ti, 'Mufasa: The Lion King');
verificar('lista del piloto: 10.º título', lista[9].ti, 'Transformers One');
verificar('reserva: 11.º título', lista[10].ti, 'The Witcher: Sirens of the Deep');
// Debilidades de la recomendación (docs/cifras_oficiales.md, grupo «Debilidades»)
const c = D.cols, bit = nm => 1 << D.generos.indexOf(nm), BA = bit('Animación'), BF = bit('Familiar'), f72 = { ...base, tipo: 'Película', umbral: 72 };
const tr = pred => C.tasaRegla(D, f72, pred).pct;
verificar('apuesta segura: Animación sin Familiar', tr(i => (c.g[i] & BA) && !(c.g[i] & BF)), 54.9, 0.05);
verificar('apuesta segura: Animación con Familiar', tr(i => (c.g[i] & BA) && (c.g[i] & BF)), 38.8, 0.05);
verificar('apuesta segura: Familiar sin Animación', tr(i => (c.g[i] & BF) && !(c.g[i] & BA)), 18.6, 0.05);
verificar('apuesta segura antes de 2020: Animación', tr(i => (c.g[i] & BA) && c.y[i] < 2020), 38.0, 0.05);
verificar('apuesta segura antes de 2020: catálogo', tr(i => c.y[i] < 2020), 14.4, 0.05);
verificar('lista del piloto: de 2024–2025', lista.slice(0, 10).filter(x => x.a >= 2024).length, 10);
verificar('lista del piloto: en inglés', lista.slice(0, 10).filter(x => x.i === 'en').length, 8);
console.log(fallos ? '\n' + fallos + ' verificación(es) fallida(s)' : '\nTodas las verificaciones pasaron');
process.exit(fallos ? 1 : 0);
