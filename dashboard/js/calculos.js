/* Cálculos del dashboard: filtros y estadísticas sobre los datos columnares (window.DATOS).
   Funciones puras, sin DOM, para poder verificarlas contra el notebook. */
(function (root) {
  'use strict';
  const X_MIN = 0.3, X_MAX = 3.9;         // log10 de la popularidad: ≈ 2 a ≈ 8.000 (mínimo real 2,3; máximo 6.422)
  const UMBRALES = [9, 30, 72];

  function mediana(a) {
    if (!a.length) return NaN;
    const s = Float64Array.from(a).sort();
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function media(a) { if (!a.length) return NaN; let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
  function rangos(a) {                     // rangos promedio (empates) para Spearman
    const n = a.length, idx = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[i] - a[j]), r = new Float64Array(n);
    let i = 0;
    while (i < n) {
      let j = i;
      while (j + 1 < n && a[idx[j + 1]] === a[idx[i]]) j++;
      const rk = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) r[idx[k]] = rk;
      i = j + 1;
    }
    return r;
  }
  function pearson(x, y) {
    const n = x.length, mx = media(x), my = media(y);
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) { const dx = x[i] - mx, dy = y[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
    return sxx && syy ? sxy / Math.sqrt(sxx * syy) : NaN;
  }
  const spearman = (x, y) => (x.length < 3 ? NaN : pearson(rangos(x), rangos(y)));

  /* Filtro: f = {tipo:'Todos'|'Película'|'Serie', mercado:'Todos'|'Latam'|'Resto', desde, hasta, umbral, genero:null|índice}
     opt.validos: solo títulos con nota confiable (votos >= umbral y nota existente); opt.ignorarGenero: no aplicar el género activo */
  function seleccionar(D, f, opt) {
    opt = opt || {};
    const c = D.cols, n = c.t.length, out = [];
    const t = f.tipo === 'Película' ? 0 : f.tipo === 'Serie' ? 1 : -1;
    const m = f.mercado === 'Latam' ? 1 : f.mercado === 'Resto' ? 0 : -1;
    const mask = !opt.ignorarGenero && f.genero !== null && f.genero !== undefined ? (1 << f.genero) : 0;
    for (let i = 0; i < n; i++) {
      if (t >= 0 && c.t[i] !== t) continue;
      if (m >= 0 && c.m[i] !== m) continue;
      if (c.y[i] < f.desde || c.y[i] > f.hasta) continue;
      if (mask && !(c.g[i] & mask)) continue;
      if (opt.validos && !(c.c[i] >= f.umbral && c.v[i] >= 0)) continue;
      out.push(i);
    }
    return out;
  }

  function kpis(D, f) {
    const c = D.cols, idx = seleccionar(D, f, { validos: true });
    const pop = [], nota = [], irp = [];
    let joyas = 0;
    for (const i of idx) {
      pop.push(c.p[i]); nota.push(c.v[i]);
      if (c.p[i] > 0) irp.push(c.v[i] / c.p[i]);
      if (c.r[i]) joyas++;
    }
    return { n: idx.length, popMed: mediana(pop), popMedia: media(pop), notaMedia: media(nota), irpMed: mediana(irp), joyas, rho: spearman(pop, nota) };
  }

  function participacion(D, f) {           // sobre TODOS los títulos (oferta), sin aplicar el género activo
    const idx = seleccionar(D, f, { ignorarGenero: true }), G = D.generos.length, g = D.cols.g;
    const cnt = new Int32Array(G);
    let asign = 0;
    for (const i of idx) {
      const m = g[i];
      if (!m) continue;
      for (let b = 0; b < G; b++) if (m & (1 << b)) { cnt[b]++; asign++; }
    }
    const filas = [];
    for (let b = 0; b < G; b++) if (cnt[b]) filas.push({ i: b, nombre: D.generos[b], n: cnt[b], pct: idx.length ? cnt[b] / idx.length * 100 : NaN });
    filas.sort((a, b) => b.n - a.n);
    const top5 = filas.slice(0, 5).reduce((s, r) => s + r.n, 0);
    return { filas, nTitulos: idx.length, asignaciones: asign, top5Pct: asign ? top5 / asign * 100 : NaN };
  }

  function cuadrante(D, f, minN) {          // un punto por género: atención mediana, nota media, nº de títulos
    minN = minN || 30;
    const c = D.cols, G = D.generos.length, idx = seleccionar(D, f, { validos: true, ignorarGenero: true });
    const pops = Array.from({ length: G }, () => []), notas = Array.from({ length: G }, () => []), allp = [], alln = [];
    for (const i of idx) {
      allp.push(c.p[i]); alln.push(c.v[i]);
      const m = c.g[i];
      if (!m) continue;
      for (let b = 0; b < G; b++) if (m & (1 << b)) { pops[b].push(c.p[i]); notas[b].push(c.v[i]); }
    }
    const genes = [];
    for (let b = 0; b < G; b++) if (pops[b].length >= minN) genes.push({ i: b, nombre: D.generos[b], n: pops[b].length, pop: mediana(pops[b]), nota: media(notas[b]) });
    return { genes, popGlobal: mediana(allp), notaGlobal: media(alln) };
  }

  function densidad(D, f, nx, ny) {         // cuadrícula atención (log) × nota, para no dibujar miles de puntos
    nx = nx || 36; ny = ny || 40;
    const c = D.cols, idx = seleccionar(D, f, { validos: true });
    const z = Array.from({ length: ny }, () => new Array(nx).fill(0)), hist = new Array(nx).fill(0);
    const hx = (X_MAX - X_MIN) / nx, hy = 10 / ny;
    for (const i of idx) {
      let lx = Math.log10(Math.max(c.p[i], 1));
      lx = Math.min(Math.max(lx, X_MIN), X_MAX - 1e-9);
      const bx = Math.floor((lx - X_MIN) / hx), by = Math.min(ny - 1, Math.floor(c.v[i] / hy));
      z[by][bx]++; hist[bx]++;
    }
    return {
      z, hist, n: idx.length,
      xs: Array.from({ length: nx }, (_, k) => X_MIN + (k + 0.5) * hx),
      ys: Array.from({ length: ny }, (_, k) => (k + 0.5) * hy),
    };
  }


  /* Regla «apuesta segura»: atención sobre la mediana del catálogo (títulos con >= 9 votos)
     y nota >= notaMin, contando solo títulos con votos >= f.umbral. Devuelve el total y un valor por género. */
  function apuestaSegura(D, f, notaMin, minN) {
    notaMin = notaMin || 7; minN = minN || 100;
    const c = D.cols, G = D.generos.length;
    const ref = seleccionar(D, Object.assign({}, f, { umbral: 9 }), { validos: true, ignorarGenero: true });
    const med = mediana(ref.map(i => c.p[i]));
    const idx = seleccionar(D, f, { validos: true, ignorarGenero: true });
    const n = new Int32Array(G), ok = new Int32Array(G);
    let nt = 0, okt = 0;
    for (const i of idx) {
      const bueno = c.p[i] >= med && c.v[i] >= notaMin;
      nt++; if (bueno) okt++;
      const m = c.g[i];
      if (!m) continue;
      for (let b = 0; b < G; b++) if (m & (1 << b)) { n[b]++; if (bueno) ok[b]++; }
    }
    const genes = [];
    for (let b = 0; b < G; b++) if (n[b] >= minN) genes.push({ i: b, nombre: D.generos[b], n: n[b], ok: ok[b], pct: ok[b] / n[b] * 100 });
    genes.sort((a, b) => b.pct - a.pct);
    return { med, notaMin, total: { n: nt, ok: okt, pct: nt ? okt / nt * 100 : NaN }, genes };
  }

  /* La misma regla sobre un subgrupo: pred(i) decide qué títulos entran (por ejemplo, Animación sin Familiar). */
  function tasaRegla(D, f, pred, notaMin) {
    notaMin = notaMin || 7;
    const c = D.cols;
    const ref = seleccionar(D, Object.assign({}, f, { umbral: 9 }), { validos: true, ignorarGenero: true });
    const med = mediana(ref.map(i => c.p[i]));
    let n = 0, ok = 0;
    for (const i of seleccionar(D, f, { validos: true, ignorarGenero: true })) {
      if (!pred(i)) continue;
      n++; if (c.p[i] >= med && c.v[i] >= notaMin) ok++;
    }
    return { n, ok, pct: n ? ok / n * 100 : NaN };
  }

  const rankingIndice = (D, tipo, u) => D.indice.filter(r => r.tipo === tipo && r.u === u).sort((a, b) => a.rk - b.rk || b.ig - a.ig);
  const valoresIndice = (D, tipo, genero) => UMBRALES.map(u => { const r = D.indice.find(x => x.tipo === tipo && x.u === u && x.ge === genero); return r ? r.ig : NaN; });
  function joyasPorTipo(D) {
    const c = D.cols, out = [0, 0];
    for (let i = 0; i < c.t.length; i++) if (c.r[i]) out[c.t[i]]++;
    return { Película: out[0], Serie: out[1], total: out[0] + out[1] };
  }

  const api = { X_MIN, X_MAX, UMBRALES, mediana, media, spearman, seleccionar, kpis, participacion, cuadrante, densidad, apuestaSegura, tasaRegla, rankingIndice, valoresIndice, joyasPorTipo };
  root.Calculos = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
