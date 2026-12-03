/* Dashboard «Decision Brief» de StreamView para la Gerencia de Marketing. */
(function () {
  'use strict';
  const D = window.DATOS, C = window.Calculos, num = window.Formato.num;
  const POP = window.POPULARES || (typeof POPULARES !== 'undefined' ? POPULARES : []);
  const pct = (x, d) => window.Formato.pct(x, d).replace(' %', '\u00a0%');
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const PASOS = ['trailer', 'contexto', 'hallazgo', 'evidencia', 'recomendacion', 'impacto'];
  const COLOR = { rojo: '#e50914', azul: '#8ab4d6', gris: '#5f5f5f', grisTxt: '#c8c8c8', texto: '#f5f5f1', texto2: '#b3b3b3', grid: '#2c2c2c' };
  const DESTACADOS = { 'Animación': COLOR.rojo, 'Acción': COLOR.azul, 'Drama': COLOR.azul };
  const IDIOMAS = { lv: 'letón', en: 'inglés', ja: 'japonés', ko: 'coreano', es: 'español', pt: 'portugués', fr: 'francés', de: 'alemán', it: 'italiano', zh: 'chino', hi: 'hindi' };
  const ANIOS = { desde: D.meta.anio_min, hasta: D.meta.anio_max };
  const filtro = (tipo, umbral) => ({ tipo, mercado: 'Todos', desde: ANIOS.desde, hasta: ANIOS.hasta, umbral, genero: null });
  const st = { paso: 0, tipo: 'Película', umbral: 72, lista: 'piloto', listaActual: [], vistos: new Set([0]) };
  const fi = { lista: [], i: 0, tab: 'por' };
  const tablasDatos = {};

  /* ---------- Vincular claves y metadatos de pósters para POPULARES ---------- */
  function enriquecerClavesPopulares() {   // populares.js trae la clave k (tipo + id de TMDB) de cada título
    POP.forEach(p => { if (p.k && !p.tmdb) p.tmdb = String(p.k).replace(/^[PS]/, ''); });
  }

  /* Sin internet: si un póster no carga, se reemplaza por una tarjeta con el título */
  document.addEventListener('error', e => {
    const img = e.target;
    if (!img || img.tagName !== 'IMG' || !img.dataset.titulo) return;
    const div = document.createElement('div');
    div.className = 'ficha-poster-fallback';
    div.textContent = img.dataset.titulo;
    img.replaceWith(div);
  }, true);

  /* ---------- Plotly: tema común ---------- */
  const BASE = {
    paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)', separators: ',.',
    font: { family: 'Inter, Roboto, "Segoe UI", Arial, sans-serif', color: COLOR.texto, size: 14 },
    hoverlabel: { bgcolor: '#262626', bordercolor: '#555', font: { color: COLOR.texto, size: 14 } },
  };
  function dibujar(id, data, layout, alClic) {
    const el = document.getElementById(id);
    if (!el || !window.Plotly) return;
    Plotly.react(el, data, Object.assign({}, BASE, layout), { displayModeBar: false, responsive: true });
    if (alClic && !el._conClic) { el.on('plotly_click', alClic); el._conClic = true; }
  }

  /* ---------- Tráiler ---------- */
  function renderTrailer() {
    const k = C.kpis(D, filtro('Película', 9));
    $('#tr-titulos').textContent = num(regla('Película', 72).total.n);
    const r = regla('Película', 72), an = r.genes.find(g => g.nombre === 'Animación');
    $('#tr-seg-an').textContent = pct(an.pct, 0);
    $('#tr-seg-cat').textContent = pct(r.total.pct, 0);
  }

  /* Regla «apuesta segura»: atención >= mediana del catálogo y nota >= 7 (ver calculos.js) */
  const regla = (tipo, umbral) => C.apuestaSegura(D, filtro(tipo, umbral), 7, 100);
  function candidatos() {                   // películas de Animación que cumplen la regla, por atención
    const med = regla('Película', 72).med;
    return POP.filter(x => (x.g || '').split(', ').indexOf('Animación') >= 0 && x.c >= 72 && x.v >= 7 && x.p >= med)
      .sort((a, b) => b.p - a.p);
  }

  /* ---------- 1 · Contexto ---------- */
  function renderContexto() {
    const k = C.kpis(D, filtro('Película', 9));
    $('#c-titulos').textContent = num(k.n);
    $('#c-nota').textContent = num(k.notaMedia, 2);
    $('#c-aten').textContent = num(k.popMed, 1);
    const nTipo = [0, 0]; for (let i = 0; i < D.cols.t.length; i++) nTipo[D.cols.t[i]]++;
    if ($('#ctx-n-pel')) {
      $('#ctx-n-pel').textContent = num(nTipo[0]) + ' películas'; $('#ctx-n-ser').textContent = num(nTipo[1]) + ' series';
      $('#ctx-v-pel').textContent = num(D.tamano['Película'].n_validos); $('#ctx-v-ser').textContent = num(D.tamano['Serie'].n_validos);
    }

    const ev = evolucion(), anios = ev.anios, n = anios.length;
    const lineas = ['Drama', 'Acción', 'Animación'].map(nm => ({
      type: 'scatter', mode: 'lines+markers', name: nm, x: anios, y: ev.pct[nm],
      line: { color: DESTACADOS[nm], width: nm === 'Animación' ? 4 : 2.5, dash: nm === 'Acción' ? 'dash' : 'solid' }, marker: { size: nm === 'Animación' ? 7 : 5 },
      hovertemplate: nm + ' · %{x}: %{y:.1f} % de las películas<extra></extra>',
    }));
    dibujar('g-contexto', lineas, {
      margin: { l: 55, r: 95, t: 10, b: 40 }, height: 400, showlegend: false, hovermode: 'closest',
      xaxis: { gridcolor: COLOR.grid, zeroline: false, dtick: 2, range: [anios[0] - 0.3, anios[n - 1] + 0.3] },
      yaxis: { gridcolor: COLOR.grid, zeroline: false, ticksuffix: ' %', range: [0, 52], tickvals: [10, 20, 30, 40, 50], ticktext: ['10 %', '20 %', '30 %', '40 %', '50 %'] },
      annotations: ['Drama', 'Acción', 'Animación'].map(nm => ({
        x: anios[n - 1], y: ev.pct[nm][n - 1], xanchor: 'left', xshift: 10, showarrow: false,
        text: '<b>' + nm + '</b>', font: { color: DESTACADOS[nm], size: 14 }
      })),
    });

    const promC = nm => ev.pct[nm].reduce((a, b) => a + b, 0) / ev.anios.length, anC = ev.pct['Animación'];
    $('#t-graf-ctx').textContent = 'Animación lleva ' + ev.anios.length + ' años entre el ' + pct(Math.min(...anC), 0) + ' y el ' + pct(Math.max(...anC), 0) + ' de las películas, mientras Drama ronda el ' + pct(promC('Drama'), 0);
    const nAnio = ev.n || [];
    if (nAnio.length) $('#ctx-n-anio').textContent = 'entre ' + num(Math.min(...nAnio)) + ' y ' + num(Math.max(...nAnio));
    const nTipoF = [0, 0]; for (let i = 0; i < D.cols.t.length; i++) nTipoF[D.cols.t[i]]++;
    if ($('#f-n-pel')) { $('#f-n-pel').textContent = num(nTipoF[0]); $('#f-n-ser').textContent = num(nTipoF[1]); $('#f-n-tot').textContent = num(nTipoF[0] + nTipoF[1]); $('#f-n-pos').textContent = num(Object.keys(window.POSTERS || {}).length); }
    tablasDatos['g-contexto'] = {
      cab: ['Año', 'Drama (%)', 'Acción (%)', 'Animación (%)'],
      filas: anios.map((a, i) => [a, num(ev.pct['Drama'][i], 1) + ' %', num(ev.pct['Acción'][i], 1) + ' %', num(ev.pct['Animación'][i], 1) + ' %']),
    };

    const an = ev.pct['Animación'], mn = Math.min(...an), mx = Math.max(...an);
    const prom = nm => ev.pct[nm].reduce((a, b) => a + b, 0) / n;
    $('#lec-contexto').innerHTML = 'En ' + n + ' años la oferta casi no cambia: <span class="m-azul">Drama</span> está en cerca del ' + pct(prom('Drama'), 0) + ' de las películas y <span class="m-azul">Acción</span> en el ' + pct(prom('Acción'), 0) +
      '. <span class="m-rojo">Animación</span> se mantiene entre el ' + pct(mn, 0) + ' y el ' + pct(mx, 0) + ' cada año: <strong>su espacio en el catálogo no ha crecido</strong>.';
  }

  function evolucion() {
    const c = D.cols, anios = [], nArr = [], pct = { 'Drama': [], 'Acción': [], 'Animación': [] }, notaAn = [], notaCat = [];
    const bit = nm => 1 << D.generos.indexOf(nm);
    for (let y = D.meta.anio_min; y < D.meta.anio_max; y++) {
      let n = 0, sa = 0, na = 0, sc = 0, nc = 0; const k = { 'Drama': 0, 'Acción': 0, 'Animación': 0 };
      for (let i = 0; i < c.t.length; i++) {
        if (c.t[i] !== 0 || c.y[i] !== y) continue;
        n++; for (const nm in k) if (c.g[i] & bit(nm)) k[nm]++;
        if (c.c[i] >= 9 && c.v[i] >= 0) { sc += c.v[i]; nc++; if (c.g[i] & bit('Animación')) { sa += c.v[i]; na++; } }
      }
      anios.push(y); nArr.push(n); for (const nm in k) pct[nm].push(k[nm] / n * 100); notaAn.push(sa / na); notaCat.push(sc / nc);
    }
    return { anios, pct, notaAn, notaCat, n: nArr };
  }

  function top50() {
    const t = POP.slice(0, 50), tiene = g => t.filter(x => (x.g || '').split(', ').indexOf(g) >= 0).length;
    return { n: t.length, an: tiene('Animación'), recientes: t.filter(x => x.a >= 2024).length };
  }

  /* ---------- 2 · Hallazgo principal ---------- */
  function renderHallazgo() {
    const r = regla('Película', 72), an = r.genes.find(g => g.nombre === 'Animación'), seg = r.genes[1];
    $('#h-med').textContent = num(r.med, 1);
    $('#h-seg-an').textContent = pct(an.pct, 0);
    $('#h-seg-cat').textContent = pct(r.total.pct, 0);
    $('#h-veces').textContent = num(an.pct / r.total.pct, 1) + ' veces la proporción del total';
    const tp = top50(), pCat = C.participacion(D, filtro('Película', 9)).filas.find(x => x.nombre === 'Animación').pct;
    $('#h-top-an').textContent = tp.n ? pct(tp.an / tp.n * 100, 0) : '–';
    $('#h-cat-an').textContent = pct(pCat, 0);
    const q = C.cuadrante(D, filtro('Película', 72), 30), qa = q.genes.find(x => x.nombre === 'Animación');
    $('#h-nota-an').textContent = num(qa.nota, 2);
    $('#h-nota-cat').textContent = num(q.notaGlobal, 2);
    $('#h-nota-n').textContent = 'Animación (n = ' + num(qa.n) + ') vs. todas las películas con ≥ 72 votos (n = ' + num(C.kpis(D, filtro('Película', 72)).n) + ')';
    $('#h-mensaje').innerHTML = 'Si Marketing elige al azar una película de <span class="m-rojo">Animación</span>, casi la mitad de las veces es una apuesta segura; entre todas las películas con ≥ 72 votos, menos de 2 de cada 10. ' +
      'El segundo género, ' + seg.nombre + ', llega al ' + pct(seg.pct, 0) + '. Además, Animación es solo el ' + pct(pCat, 0) + ' del catálogo pero el ' + pct(tp.an / tp.n * 100, 0) + ' del top 50: <strong>es el género con más títulos listos para una campaña</strong>.';
    $('#h-base').textContent = 'Base: ' + num(r.total.n) + ' películas con al menos 72 votos (' + num(an.n) + ' de Animación, ' + num(an.ok) + ' de ellas son apuesta segura; ' + num(r.total.ok) + ' en todas). Top 50 = las 50 películas con mayor popularidad en TMDB.';
  }

  /* ---------- 3 · Evidencia ---------- */
  const POS_SERIES = { 'Animación': 'middle left', 'Acción': 'middle right', 'Drama': 'bottom right', 'Ciencia ficción': 'top left' };
  const POS_PELI = { 'Bélica': 'bottom center' };
  const posEtiqueta = n => (st.tipo === 'Serie' ? POS_SERIES[n] : POS_PELI[n]) || 'top center';

  function renderEvidencia() {
    const f = filtro(st.tipo, st.umbral), k = C.kpis(D, f), q = C.cuadrante(D, f, 100);
    const esPeli = st.tipo === 'Película';
    renderSegura(esPeli);
    $('#k-n').textContent = num(k.n);


    tablasDatos['g-evidencia'] = {
      cab: ['Género', 'Títulos', 'Atención mediana', 'Nota media'],
      filas: q.genes.slice().sort((a, b) => b.nota - a.nota).map(g => [g.nombre, num(g.n), num(g.pop, 1), num(g.nota, 2)]),
    };

    const xg = q.popGlobal, yg = q.notaGlobal;
    const zonaBuena = g => g.pop >= xg && g.nota >= yg;
    const otros = q.genes.filter(g => !DESTACADOS[g.nombre]);
    const hover = '<b>%{text}</b><br>Atención mediana: %{x:.1f}<br>Nota media: %{y:.2f}<br>%{customdata} títulos<extra></extra>';
    const traza = (gs, color, conTexto, tam, simbolo) => ({
      type: 'scatter', mode: conTexto ? 'markers+text' : 'markers', x: gs.map(g => g.pop), y: gs.map(g => g.nota),
      text: gs.map(g => g.nombre), customdata: gs.map(g => num(g.n)), hovertemplate: hover,
      textposition: gs.map(g => posEtiqueta(g.nombre)), textfont: { color: color === COLOR.gris ? COLOR.grisTxt : color, size: color === COLOR.gris ? 13 : 15 },
      marker: { size: tam, color, symbol: simbolo || 'circle', line: { color: '#141414', width: 1.5 } }, cliponaxis: false, showlegend: false,
    });
    const des = q.genes.filter(g => DESTACADOS[g.nombre]);
    const xs = q.genes.map(g => g.pop), ys = q.genes.map(g => g.nota);
    const xr = [Math.min(...xs), Math.max(...xs)], yr = [Math.min(...ys), Math.max(...ys)];
    const px = (xr[1] - xr[0]) * 0.08, py = (yr[1] - yr[0]) * 0.12;
    dibujar('g-evidencia', [
      traza(otros.filter(g => !zonaBuena(g) && g.nombre !== 'Documental'), COLOR.gris, false, 11),
      traza(otros.filter(g => zonaBuena(g) || g.nombre === 'Documental'), COLOR.gris, true, 11),
      ...des.map(g => traza([g], DESTACADOS[g.nombre], true, 17, g.nombre === 'Acción' ? 'diamond' : 'circle')),
    ], {
      margin: { l: 70, r: 30, t: 20, b: 60 }, height: 470, hovermode: 'closest',
      xaxis: { title: { text: 'Atención mediana (popularidad) →  más público', font: { size: 13, color: COLOR.texto2 } }, gridcolor: COLOR.grid, zeroline: false, range: [xr[0] - px, xr[1] + px] },
      yaxis: { title: { text: 'Nota media de la audiencia →  mejor valorado', font: { size: 13, color: COLOR.texto2 } }, gridcolor: COLOR.grid, zeroline: false, range: [yr[0] - py, yr[1] + py * 1.6], tickformat: '.1f' },
      shapes: [
        { type: 'rect', xref: 'x', yref: 'y', x0: xg, x1: xr[1] + px, y0: yg, y1: yr[1] + py * 1.6, fillcolor: 'rgba(229,9,20,0.07)', line: { width: 0 }, layer: 'below' },
        { type: 'line', xref: 'x', yref: 'paper', x0: xg, x1: xg, y0: 0, y1: 1, line: { color: '#777', width: 1, dash: 'dash' } },
        { type: 'line', xref: 'paper', yref: 'y', x0: 0, x1: 1, y0: yg, y1: yg, line: { color: '#777', width: 1, dash: 'dash' } },
      ],
      annotations: [
        { xref: 'paper', yref: 'paper', x: 1, y: 1, xanchor: 'right', yanchor: 'top', showarrow: false, text: 'Más atención y mejor nota', font: { color: '#ff6a71', size: 13 } },
        { xref: 'x', yref: 'paper', x: xg, y: 0, xanchor: 'left', yanchor: 'bottom', showarrow: false, text: ' mediana (≥ ' + st.umbral + ' votos) ' + num(xg, 1), font: { color: COLOR.texto2, size: 12 } },
        { xref: 'paper', yref: 'y', x: 0, y: yg, xanchor: 'left', yanchor: 'bottom', showarrow: false, text: 'media ' + num(yg, 2), font: { color: COLOR.texto2, size: 12 } },
      ],
    }, ev => {
      const t = ev.points && ev.points[0] && ev.points[0].text;
      const g = t && q.genes.find(x => x.nombre === t);
      if (g) $('#lec-evidencia').innerHTML = '<strong>' + g.nombre + '</strong>: atención mediana ' + num(g.pop, 1) + ' y nota media ' + num(g.nota, 2) + ' en ' + num(g.n) + ' títulos. ' +
        (zonaBuena(g) ? 'Está en la zona de más atención y mejor nota.' : 'No está en la zona de más atención y mejor nota.') + ' <button type="button" class="btn-link" id="lec-volver">Volver a la lectura general</button>';
      const v = $('#lec-volver'); if (v) v.addEventListener('click', () => lecturaEvidencia(q, zonaBuena));
    });
    lecturaEvidencia(q, zonaBuena);
    const ns = q.genes.map(g => g.n);
    $('#ev-n').textContent = 'Cada punto resume entre ' + num(Math.min(...ns)) + ' y ' + num(Math.max(...ns)) + ' títulos; se muestran los ' + q.genes.length + ' géneros con al menos 100 títulos (n de cada uno al pasar el cursor o en «Ver datos del gráfico»).';
    if (esPeli) {
      const zona = q.genes.filter(zonaBuena).sort((a, b) => b.nota - a.nota), lider = zona[0];
      $('#t-graf-ev').textContent = lider ? lider.nombre + ' tiene la mejor nota (' + num(lider.nota, 2) + ') entre los géneros con más atención que la mediana · películas con ≥ ' + st.umbral + ' votos' : 'Atención y nota por género';
    } else {
      $('#t-graf-ev').textContent = 'En series ningún género se separa con claridad: las notas están muy juntas · series con ≥ ' + st.umbral + ' votos';
    }
  }

  function renderSegura(esPeli) {
    const r = regla(st.tipo, st.umbral), gs = r.genes.slice().reverse();
    const an = r.genes.find(g => g.nombre === 'Animación'), pos = r.genes.indexOf(an) + 1, lider = r.genes[0];
    $('#k-seg').textContent = pct(r.total.pct, 1);
    $('#k-seg-an').textContent = an ? pct(an.pct, 1) : '–';
    $('#k-n-etq').textContent = (esPeli ? 'Películas' : 'Series') + ' en la base (≥ ' + st.umbral + ' votos)';
    $('#k-seg-an-cap').textContent = an ? (pos === 1 ? 'primer lugar entre ' + r.genes.length + ' géneros' : 'puesto ' + pos + ' de ' + r.genes.length) : '';
    $('#k-aten').textContent = num(r.med, 1);
    const tipoTxt = esPeli ? 'películas' : 'series';
    $('#sub-graf-seg').textContent = '% de las ' + tipoTxt + ' de cada género con atención ≥ ' + num(r.med, 1) + ' y nota ≥ 7 · ' + tipoTxt + ' con ≥ ' + st.umbral + ' votos · géneros con al menos 100 títulos';
    $('#t-graf-seg').textContent = pos === 1
      ? 'En ' + tipoTxt + ' con ≥ ' + st.umbral + ' votos, Animación es el género con más apuestas seguras: ' + num(an.pct, 1) + ' % vs. ' + num(r.total.pct, 1) + ' % del total (' + num(an.pct / r.total.pct, 1) + ' veces esa proporción)'
      : 'En ' + tipoTxt + ' Animación no lidera: ' + lider.nombre + ' tiene más apuestas seguras (' + pct(lider.pct, 0) + ' vs. ' + pct(an.pct, 0) + ')';
    $('#t-evidencia').textContent = esPeli
      ? 'Animación tiene la mayor proporción de apuestas seguras, y lo mantiene con cualquier mínimo de votos'
      : 'En series Animación no lidera: por eso la recomendación es solo para películas';
    dibujar('g-segura', [{
      type: 'bar', orientation: 'h', y: gs.map(g => g.nombre), x: gs.map(g => g.pct),
      marker: { color: gs.map(g => g.nombre === 'Animación' ? COLOR.rojo : COLOR.gris) },
      textposition: 'none',
      customdata: gs.map(g => [pct(g.pct, 1), num(g.ok) + ' de ' + num(g.n)]),
      hovertemplate: '<b>%{y}</b><br>Apuestas seguras: %{customdata[0]}<br>%{customdata[1]} títulos<extra></extra>',
    }], {
      height: Math.max(460, gs.length * 24 + 100), margin: { l: 130, r: 70, t: 30, b: 60 }, showlegend: false, bargap: 0.25,
      xaxis: { range: [0, Math.max(...gs.map(g => g.pct)) * 1.05], ticksuffix: ' %', gridcolor: COLOR.grid, zeroline: false, title: { text: (st.tipo === 'Película' ? 'Películas' : 'Series') + ' del género que son apuesta segura (%)', font: { size: 13, color: COLOR.texto2 } } },
      yaxis: { automargin: true, tickfont: { size: 13 } },
      shapes: [{ type: 'line', xref: 'x', yref: 'paper', layer: 'below', x0: r.total.pct, x1: r.total.pct, y0: 0, y1: 1, line: { color: '#bbb', width: 1.5, dash: 'dash' } }],
      annotations: [{ xref: 'x', yref: 'paper', x: r.total.pct, y: 1, yanchor: 'bottom', xanchor: 'left', showarrow: false, text: ' total de la base ' + pct(r.total.pct, 1), font: { color: COLOR.texto2, size: 12 } }]
        .concat(gs.map(g => ({ xref: 'paper', yref: 'y', x: 1.01, y: g.nombre, xanchor: 'left', showarrow: false, text: pct(g.pct, 0), font: { color: g.nombre === 'Animación' ? '#ff6a71' : COLOR.texto2, size: 13 } }))),
    });
    tablasDatos['g-segura'] = {
      cab: ['Género', 'Títulos', 'Apuestas seguras', '% del género'],
      filas: r.genes.map(g => [g.nombre, num(g.n), num(g.ok), num(g.pct, 1) + ' %']).concat([['Todo el catálogo', num(r.total.n), num(r.total.ok), num(r.total.pct, 1) + ' %']]),
    };
    $('#lec-segura').innerHTML = esPeli
      ? '<span class="m-rojo">Animación</span> ' + (pos === 1 ? 'es primera' : 'queda en el puesto ' + pos) + ' con ' + pct(an.pct, 0) + ' (' + num(an.ok) + ' de ' + num(an.n) + ' películas). El segundo, ' + r.genes[1].nombre + ', llega al ' + pct(r.genes[1].pct, 0) + ' y el catálogo al ' + pct(r.total.pct, 0) + '. ' +
        (st.umbral === 72 ? 'Prueba con ≥ 9 o ≥ 30 votos: Animación sigue primera.' : 'Con ≥ ' + st.umbral + ' votos Animación sigue primera: el resultado no depende del mínimo de votos.')
      : 'En series las apuestas seguras se reparten entre varios géneros y Animación no es primera. Por eso <strong>la recomendación se limita a películas</strong>.';
  }

  function lecturaEvidencia(q, zonaBuena) {
    const G = n => q.genes.find(x => x.nombre === n), an = G('Animación'), ac = G('Acción'), dr = G('Drama');
    let txt;
    if (st.tipo === 'Película') {
      const zona = q.genes.filter(zonaBuena).sort((a, b) => b.nota - a.nota);
      const pos = zona.findIndex(g => g.nombre === 'Animación') + 1;
      txt = (pos === 1 ? '<span class="m-rojo">Animación</span> es el género con mejor nota (' + num(an.nota, 2) + ') de la zona de más atención y mejor nota'
        : '<span class="m-rojo">Animación</span> está en el puesto ' + pos + ' por nota dentro de la zona de más atención y mejor nota') +
        '. <span class="m-azul">Acción</span> tiene una atención parecida (' + num(ac.pop, 1) + ' vs. ' + num(an.pop, 1) + ') pero queda ' + (ac.nota < q.notaGlobal ? 'bajo' : 'sobre') + ' la nota media; <span class="m-azul">Drama</span> queda ' + (dr.pop < q.popGlobal ? 'bajo' : 'sobre') + ' la atención mediana.' +
        (st.umbral > 9 ? ' Con ≥ ' + st.umbral + ' votos el resultado se mantiene.' : ' Prueba con ≥ 72 votos: el resultado se mantiene.');
    } else {
      const notas = q.genes.filter(g => g.n >= 200).map(g => g.nota);
      txt = 'En series <strong>no hay un ganador claro</strong>: la nota media de los géneros principales solo va de ' + num(Math.min(...notas), 2) + ' a ' + num(Math.max(...notas), 2) +
        ' y el género que lidera cambia al subir el mínimo de votos. Por eso la recomendación se limita a películas y en series proponemos probar antes de apostar.';
    }
    $('#lec-evidencia').innerHTML = txt;
  }

  /* ---------- 4 · Recomendación ---------- */
  function renderRecomendacion() {
    const r = regla('Película', 72), an = r.genes.find(g => g.nombre === 'Animación'), cand = candidatos(), diez = cand.slice(0, 10);
    $('#rec-como').innerHTML = 'Regla de <strong>apuesta segura</strong>: atención sobre la mediana del catálogo (' + num(r.med, 1) + ') y nota de 7 o más, con al menos 72 votos. De las ' + num(an.ok) + ' películas de Animación que la cumplen, tomamos las <strong>10 con más atención hoy</strong>. La regla exige 72 votos; de las diez, la que tiene menos tiene ' + num(Math.min(...diez.map(x => x.c))) + ', y la de menor atención tiene ' + num(Math.min(...diez.map(x => x.p)), 1) + ', muy sobre el mínimo de ' + num(r.med, 1) + '.';
    const tp = top50();
    $('#rec-porque').innerHTML = 'Es el género con más apuestas seguras: <strong>' + pct(an.pct, 0) + '</strong> de sus películas, contra ' + pct(r.total.pct, 0) + ' de todas las películas con ≥ 72 votos (' + num(an.pct / r.total.pct, 1) + ' veces esa proporción). Lo mantiene con cualquier mínimo de votos y en los 15 años analizados, y pone ' + num(tp.an) + ' películas en el top 50.';
    renderLista();
  }

  const LISTAS = {
    piloto: { desc: 'Las 10 películas de Animación con más atención que cumplen la regla. Son el material de las piezas del piloto.', rango: [0, 10], cap: 'Las 10 películas del piloto' },
    reserva: { desc: 'Los puestos 11 a 20: también cumplen la regla. Reemplazan a un título del piloto si no tiene derechos en algún país (R2).', rango: [10, 20], cap: 'Reserva: puestos 11 a 20' },
  };

  function buscarRutaPoster(j) {
    const POSTERS = window.POSTERS || {};
    return POSTERS[j.k] || POSTERS['P' + j.tmdb] || POSTERS['S' + j.tmdb] || POSTERS[j.id] || '';
  }

  function renderLista() {
    const L = LISTAS[st.lista], lista = candidatos().slice(L.rango[0], L.rango[1]);
    st.listaActual = lista;
    $('#desc-lista').textContent = L.desc;
    $('#cap-lista').textContent = L.cap;
    if (st.lista === 'piloto') {
      const minC = Math.min(...lista.map(x => x.c)), minV = Math.min(...lista.map(x => x.v));
      $('#t-lista').textContent = 'Las 10 películas del piloto cumplen la regla (≥ 72 votos, nota ≥ 7, atención ≥ mediana); la que menos votos tiene suma ' + num(minC);
    } else {
      $('#t-lista').textContent = 'Reserva: ' + lista.length + ' películas más que cumplen la regla, por si un título no está disponible';
    }
    const grid = $('#grid-posters');
    grid.innerHTML = lista.map((j, idx) => {
      const ruta = buscarRutaPoster(j);
      const imgHtml = ruta
        ? '<img src="https://image.tmdb.org/t/p/w342' + ruta + '" alt="Póster de ' + j.ti.replace(/"/g, '&quot;') + '" loading="lazy" data-titulo="' + j.ti.replace(/"/g, '&quot;') + '">'
        : '<div class="ficha-poster-fallback">' + j.ti + '</div>';
      return '<article class="poster-card" role="button" tabindex="0" data-idx="' + idx + '" aria-label="Ver detalles de ' + j.ti.replace(/"/g, '&quot;') + '">' +
        '<div class="poster-img-wrap">' + imgHtml + '<span class="poster-nota">★ ' + num(j.v, 1) + '</span><span class="poster-badge-ver">Ver detalles</span></div>' +
        '<div class="poster-info"><div class="poster-titulo">' + (L.rango[0] + idx + 1) + '. ' + j.ti + '</div>' +
        '<div class="poster-meta">' + j.a + ' · ' + (j.g || '–') + '</div></div></article>';
    }).join('');
    $$('.poster-card', grid).forEach(card => {
      const idx = parseInt(card.dataset.idx, 10);
      card.addEventListener('click', () => abrirFicha(st.listaActual, idx));
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirFicha(st.listaActual, idx); }
      });
    });
    const cuerpo = $('#tabla-joyas tbody');
    cuerpo.innerHTML = '';
    lista.forEach((j, idx) => {
      const tr = document.createElement('tr');
      tr.style.cursor = 'pointer';
      tr.addEventListener('click', () => abrirFicha(st.listaActual, idx));
      const th = document.createElement('th'); th.scope = 'row'; th.textContent = (L.rango[0] + idx + 1) + '. ' + j.ti; tr.appendChild(th);
      [[j.a, ''], [j.g || '–', ''], [num(j.v, 1), 'num'], [num(j.c), 'num'], [num(j.p, 1), 'num']].forEach(v => {
        const td = document.createElement('td'); td.textContent = v[0]; if (v[1]) td.className = v[1]; tr.appendChild(td);
      });
      cuerpo.appendChild(tr);
    });
  }

  function elegirLista(l, enfocar) {
    st.lista = l;
    $$('.tabs [role=tab]').forEach(b => {
      const on = b.dataset.lista === l;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && enfocar) b.focus();
    });
    renderLista();
  }

  /* ---------- Modal de detalle tipo Netflix (sin plan de campaña) ---------- */
  function abrirFicha(lista, i) {
    if (!lista || !lista.length) return;
    fi.lista = lista;
    fi.i = i;
    fi.tab = 'por';
    renderFicha();
    const dlg = $('#dlg-ficha');
    if (!dlg) return;
    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
  }

  function cerrarFicha() {
    const dlg = $('#dlg-ficha');
    if (!dlg) return;
    if (dlg.close) dlg.close(); else dlg.removeAttribute('open');
  }

  function mosaico(valor, etiqueta, detalle) {
    const m = document.createElement('div');
    m.className = 'mosaico';
    m.innerHTML = '<div class="mv">' + valor + '</div><div class="me">' + etiqueta + '</div><div class="mt">' + detalle + '</div>';
    return m;
  }

  function renderFicha() {
    const t = fi.lista[fi.i];
    if (!t) return;
    const T = D.tamano['Película'], g = T.generos;
    const wrVal = t.wr || ((t.c / (t.c + 50)) * t.v + (50 / (t.c + 50)) * T.nota_media);
    const orden = fi.lista.slice().sort((a, b) => {
      const wa = a.wr || ((a.c / (a.c + 50)) * a.v + (50 / (a.c + 50)) * T.nota_media);
      const wb = b.wr || ((b.c / (b.c + 50)) * b.v + (50 / (b.c + 50)) * T.nota_media);
      return wb - wa;
    });
    const puesto = orden.findIndex(x => x.ti === t.ti && x.a === t.a) + 1;
    const med = regla('Película', 72).med, cumple = t.c >= 72 && t.v >= 7 && t.p >= med;
    const veces = t.p / med;
    const difNota = t.v - T.nota_media;

    // Póster
    const contPoster = $('#ficha-poster');
    const ruta = buscarRutaPoster(t);
    contPoster.innerHTML = ruta
      ? '<img src="https://image.tmdb.org/t/p/w342' + ruta + '" alt="Póster de ' + t.ti.replace(/"/g, '&quot;') + '" data-titulo="' + t.ti.replace(/"/g, '&quot;') + '">'
      : '<div class="ficha-poster-fallback">' + t.ti + '</div>';

    // Encabezado
    const generoPrin = (t.g || '').split(', ')[0] || 'Película';
    const base = st.lista === 'reserva' ? 10 : 0;
    $('#ficha-pre').textContent = (st.lista === 'reserva' ? 'RESERVA' : 'PILOTO') + ' · PUESTO ' + (base + fi.i + 1) + ' POR ATENCIÓN · PELÍCULA DE ' + generoPrin.toUpperCase();
    $('#ficha-titulo').textContent = t.ti;
    $('#ficha-meta').textContent = t.a + '  ·  ★ ' + num(t.v, 1) + ' (' + num(t.c) + ' votos)  ·  idioma ' + (IDIOMAS[t.i] || t.i) + (t.g ? '  ·  ' + t.g : '');

    // Enlace TMDB
    const btnTmdb = $('#ficha-tmdb');
    const tmdbId = t.tmdb || String(t.k || '').replace(/^[PS]/, '');
    if (tmdbId) {
      btnTmdb.href = 'https://www.themoviedb.org/movie/' + tmdbId;
      btnTmdb.hidden = false;
    } else {
      btnTmdb.hidden = true;
    }

    // Sinopsis
    $('#ficha-sinopsis').textContent = t.d || '';
    $('#ficha-sinopsis').hidden = !t.d;
    const media72 = C.cuadrante(D, filtro('Película', 72), 30).notaGlobal, dif72 = t.v - media72;

    // Pestaña 1: Por qué es una buena apuesta
    const por = $('#fp-por');
    por.innerHTML = '';
    const fila = document.createElement('div');
    fila.className = 'mosaicos';
    fila.appendChild(mosaico(cumple ? 'Sí' : 'No', 'Cumple la regla', 'Atención ≥ ' + num(med, 1) + ', nota ≥ 7 y al menos 72 votos.'));
    fila.appendChild(mosaico('★ ' + num(t.v, 1), 'Nota de la audiencia', (dif72 >= 0 ? '+' : '') + num(dif72, 1) + ' puntos sobre la media de películas con ≥ 72 votos (' + num(media72, 2) + ').'));
    fila.appendChild(mosaico(num(t.p, 1), 'Atención del público', num(veces, veces < 10 ? 1 : 0) + ' veces la mediana del catálogo (' + num(med, 1) + ').'));
    fila.appendChild(mosaico(num(t.c), 'Votos', 'Más de 72: la nota es confiable.'));
    por.appendChild(fila);

    const pCamp = document.createElement('p');
    pCamp.className = 'ficha-campana';
    pCamp.textContent = 'Para la campaña: ' + (st.lista === 'reserva'
      ? 'queda en reserva; entra al piloto si un título de la lista no tiene derechos en algún país.'
      : 'es una de las 10 películas del piloto. Confirmar derechos por país antes de producir la pieza (R2).');
    por.appendChild(pCamp);

    // Pestaña 2: reemplazos posibles (si el título no tiene derechos en algún país)
    const mas = $('#fp-mas');
    mas.innerHTML = '';
    const cand = candidatos(), enPiloto = cand.slice(0, 10).some(x => x.k === t.k);
    const pool = enPiloto ? cand.slice(10, 20) : cand.slice(0, 10).filter(x => x.k !== t.k);
    const gs = (t.g || '').split(', ').filter(x => x && x !== 'Animación');
    const comunes = o => (o.g || '').split(', ').filter(x => gs.indexOf(x) >= 0);
    const reemplazos = pool.map(o => ({ o, c: comunes(o) })).sort((a, b) => b.c.length - a.c.length || b.o.p - a.o.p).slice(0, 4);
    const intro = document.createElement('p');
    intro.className = 'nota-peq';
    intro.textContent = enPiloto
      ? 'Si esta película no tiene derechos en algún país, estos títulos de la reserva cumplen la regla y comparten más géneros con ella:'
      : 'Esta película es de la reserva. Reemplazaría a títulos del piloto con géneros parecidos:';
    mas.appendChild(intro);
    const gridMas = document.createElement('div');
    gridMas.className = 'mas-grid';
    reemplazos.forEach(({ o, c }) => {
      const d = document.createElement('div');
      d.className = 'mas-item';
      const rMas = buscarRutaPoster(o);
      const imgMas = rMas ? '<img src="https://image.tmdb.org/t/p/w185' + rMas + '" alt="Póster de ' + o.ti.replace(/"/g, '&quot;') + '" loading="lazy" data-titulo="' + o.ti.replace(/"/g, '&quot;') + '">' : '<div class="ficha-poster-fallback" style="aspect-ratio:2/3;font-size:0.75rem;">' + o.ti + '</div>';
      d.innerHTML = imgMas + '<div class="mas-item-pie"><strong>' + o.ti + '</strong>' + o.a + ' · ★ ' + num(o.v, 1) + (c.length ? '<br>En común: ' + c.join(', ') : '') + '</div>';
      gridMas.appendChild(d);
    });
    mas.appendChild(gridMas);

    $$('#dlg-ficha [data-ftab]').forEach(b => {
      const sel = b.dataset.ftab === fi.tab;
      b.setAttribute('aria-selected', String(sel));
      b.tabIndex = sel ? 0 : -1;
    });
    por.hidden = fi.tab !== 'por';
    mas.hidden = fi.tab !== 'mas';
    $('#ficha-pos').textContent = (fi.i + 1) + ' de ' + fi.lista.length;
  }

  function moverFicha(delta) {
    fi.i = (fi.i + delta + fi.lista.length) % fi.lista.length;
    fi.tab = 'por';
    renderFicha();
    const dlg = $('#dlg-ficha');
    if (dlg) dlg.scrollTop = 0;
  }

  function iniciarFicha() {
    const dlg = $('#dlg-ficha');
    if (!dlg) return;
    $('#ficha-cerrar')?.addEventListener('click', cerrarFicha);
    $('#ficha-ant')?.addEventListener('click', () => moverFicha(-1));
    $('#ficha-sig')?.addEventListener('click', () => moverFicha(1));
    $$('#dlg-ficha [data-ftab]').forEach(b => {
      b.addEventListener('click', () => { fi.tab = b.dataset.ftab; renderFicha(); });
    });
    dlg.addEventListener('click', e => { if (e.target === dlg) cerrarFicha(); });
    dlg.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') moverFicha(1);
      else if (e.key === 'ArrowLeft') moverFicha(-1);
    });
  }

  /* ---------- 5 · Impacto esperado ---------- */
  function renderSimulador() {
    const P = parseFloat($('#sim-presupuesto').value), c = parseFloat($('#sim-costo').value), m = parseFloat($('#sim-mejora').value) / 100;
    const cuerpo = $('#sim-tabla tbody'); cuerpo.innerHTML = '';
    if (!(P >= 0) || !(c > 0) || !(m >= 0) || m > 0.45) {
      cuerpo.innerHTML = '<tr><td colspan="5">Ingresa un presupuesto, un costo por registro mayor que cero y una mejora entre 0 y 45 %.</td></tr>';
      $('#sim-titulo').textContent = 'Revisa los valores ingresados para calcular los escenarios';
      return;
    }
    const base = P / c;
    $('#sim-titulo').textContent = 'Con ' + pct(m * 100, 0) + ' menos de costo por registro, el mismo presupuesto capta ' + num(P / (c * (1 - m)) - base, 0) + ' registros más';
    [['Campaña actual (sin cambio)', 0], ['Conservador', m / 2], ['Esperado', m], ['Optimista', m * 2]].forEach((e, i) => {
      const costo = c * (1 - e[1]), regs = P / costo, tr = document.createElement('tr');
      if (i === 2) tr.className = 'destacada';
      const celdas = [e[0], pct(e[1] * 100, 1), num(costo, 2), num(regs, 0), (regs - base > 0.5 ? '+' : '') + num(regs - base, 0)];
      celdas.forEach((v, k) => {
        const el = document.createElement(k === 0 ? 'th' : 'td');
        if (k === 0) el.scope = 'row'; else el.className = 'num';
        el.textContent = v;
        tr.appendChild(el);
      });
      cuerpo.appendChild(tr);
    });
  }

  function renderImpacto() {
    renderSimulador();
    const tp = top50();
    renderDebilidades();
  }

  function renderDebilidades() {
    const c = D.cols, f = filtro('Película', 72), bit = nm => 1 << D.generos.indexOf(nm), A = bit('Animación'), F = bit('Familiar');
    const t = pred => C.tasaRegla(D, f, pred);
    const diez = candidatos().slice(0, 10), rec = diez.filter(x => x.a >= 2024).length, ing = diez.filter(x => x.i === 'en').length;
    const preA = t(i => (c.g[i] & A) && c.y[i] < 2020), preC = t(i => c.y[i] < 2020);
    $('#r3-dato').textContent = (rec === 10 ? 'Las 10 películas' : rec + ' de las 10 películas') + ' son de 2024 o 2025 y ' + ing + ' de 10 están en inglés: la popularidad de TMDB premia lo reciente';
    $('#r3-pre').textContent = pct(preA.pct, 0) + ' vs. ' + pct(preC.pct, 0) + ' del catálogo';
    const filas = [
      ['Animación sin Familiar', t(i => (c.g[i] & A) && !(c.g[i] & F)), COLOR.rojo],
      ['Animación con Familiar', t(i => (c.g[i] & A) && (c.g[i] & F)), COLOR.rojo],
      ['Familiar sin Animación', t(i => (c.g[i] & F) && !(c.g[i] & A)), COLOR.gris],
      ['Todo el catálogo', t(() => true), COLOR.gris],
    ];
    const inv = filas.slice().reverse();
    dibujar('g-familiar', [{
      type: 'bar', orientation: 'h', y: inv.map(r => r[0]), x: inv.map(r => r[1].pct), marker: { color: inv.map(r => r[2]) },
      text: inv.map(r => pct(r[1].pct, 0) + ' · n = ' + num(r[1].n)), textposition: 'outside', cliponaxis: false,
      textfont: { color: inv.map(r => r[2] === COLOR.rojo ? '#ff6a71' : COLOR.texto2), size: 13 },
      customdata: inv.map(r => num(r[1].ok) + ' de ' + num(r[1].n)),
      hovertemplate: '<b>%{y}</b><br>Apuestas seguras: %{x:.1f} %<br>%{customdata} películas<extra></extra>',
    }], {
      height: 240, margin: { l: 175, r: 50, t: 10, b: 35 }, showlegend: false, bargap: 0.3,
      xaxis: { range: [0, 80], ticksuffix: ' %', gridcolor: COLOR.grid, zeroline: false }, yaxis: { automargin: true, tickfont: { size: 13 } },
    });
    tablasDatos['g-familiar'] = { cab: ['Grupo', 'Películas', 'Apuestas seguras', '%'], filas: filas.map(r => [r[0], num(r[1].n), num(r[1].ok), num(r[1].pct, 1) + ' %']) };
    $('#t-graf-fam').textContent = '¿La ventaja viene de lo infantil? No: Animación sin contenido familiar tiene aún más apuestas seguras (' + pct(filas[0][1].pct, 0) + ')';
    $('#lec-familiar').innerHTML = 'Si la ventaja viniera de lo infantil, <strong>Familiar sin Animación</strong> también destacaría, pero llega al ' + pct(filas[2][1].pct, 0) + ', casi igual que el catálogo (' + pct(filas[3][1].pct, 0) + '). ' +
      '<span class="m-rojo">Animación sin Familiar</span> llega al ' + pct(filas[0][1].pct, 0) + ': la ventaja viene de la animación, no de lo familiar. Por eso no consideramos «parecer una plataforma infantil» un riesgo respaldado por los datos.';
  }

  /* ---------- Botones "Ver datos del gráfico" ---------- */
  function htmlTabla(t) {
    return '<div class="tabla-envoltura"><table class="tabla"><thead><tr>' +
      t.cab.map(c => '<th scope="col">' + c + '</th>').join('') +
      '</tr></thead><tbody>' +
      t.filas.map(f => '<tr>' + f.map((v, i) => (i === 0 ? '<th scope="row">' + v + '</th>' : '<td class="num">' + v + '</td>')).join('') + '</tr>').join('') +
      '</tbody></table></div>';
  }
  function refrescarTablas() {              // si una tabla está abierta, se vuelve a dibujar con los datos del filtro actual
    Object.keys(tablasDatos).forEach(id => {
      const panel = document.getElementById('datos-' + id);
      if (panel && !panel.hidden) panel.innerHTML = htmlTabla(tablasDatos[id]);
    });
  }
  function iniciarVerDatos() {
    $$('.btn-ver-datos[data-grafico]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idGraf = btn.dataset.grafico;
        const panel = document.getElementById('datos-' + idGraf);
        const t = tablasDatos[idGraf];
        if (!panel || !t) return;
        const abierto = !panel.hidden;
        if (!abierto) {
          panel.innerHTML = htmlTabla(t);
        }
        panel.hidden = abierto;
        btn.setAttribute('aria-expanded', String(!abierto));
        btn.textContent = abierto ? '📊 Ver datos del gráfico' : '🔽 Ocultar datos del gráfico';
      });
    });
  }

  /* ---------- Navegación ---------- */
  const RENDER = {
    trailer: renderTrailer,
    contexto: renderContexto,
    hallazgo: renderHallazgo,
    evidencia: renderEvidencia,
    recomendacion: renderRecomendacion,
    impacto: renderImpacto
  };

  function irA(i, enfocar) {
    st.paso = Math.max(0, Math.min(PASOS.length - 1, i));
    st.vistos.add(st.paso);
    PASOS.forEach((p, k) => { $('#v-' + p).hidden = k !== st.paso; });
    $$('.pasos button').forEach((b, k) => {
      if (k === st.paso) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('visto', st.vistos.has(k) && k !== st.paso);
    });
    $('#btn-ant').disabled = st.paso === 0;
    $('#btn-sig').textContent = st.paso < PASOS.length - 1 ? 'Siguiente: ' + $$('.pasos button')[st.paso + 1].textContent.replace(/^[\d▶]/, '') + ' ▶' : 'Volver al tráiler ↺';
    $('#pos-paso').textContent = st.paso === 0 ? 'Tráiler' : 'Escena ' + st.paso + ' de ' + (PASOS.length - 1);
    $('.navegacion').hidden = st.paso === 0;
    const r = RENDER[PASOS[st.paso]];
    if (r) r();
    if (window.Plotly) {
      $$('#v-' + PASOS[st.paso] + ' .grafico').forEach(g => { if (g.data) Plotly.Plots.resize(g); });
    }
    if (history.replaceState) history.replaceState(null, '', '#' + PASOS[st.paso]);
    if (enfocar) {
      window.scrollTo(0, 0);
      $('#t-' + PASOS[st.paso]).setAttribute('tabindex', '-1');
      $('#t-' + PASOS[st.paso]).focus({ preventScroll: true });
    }
  }

  function segmentado(id, alCambiar) {
    $$('#' + id + ' button').forEach(b => b.addEventListener('click', () => {
      $$('#' + id + ' button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      alCambiar(b.dataset.valor);
    }));
  }

  function iniciar() {
    enriquecerClavesPopulares();
    iniciarFicha();
    renderTrailer();
    renderContexto();
    renderHallazgo();
    renderRecomendacion();
    renderImpacto();
    iniciarVerDatos();
    $('#btn-ver').addEventListener('click', () => irA(1, true));
    $('#btn-saltar').addEventListener('click', () => irA(PASOS.indexOf('recomendacion'), true));
    $$('.pasos button').forEach((b, k) => b.addEventListener('click', () => irA(k, true)));
    $('#btn-ant').addEventListener('click', () => irA(st.paso - 1, true));
    $('#btn-sig').addEventListener('click', () => irA(st.paso < PASOS.length - 1 ? st.paso + 1 : 0, true));
    segmentado('seg-tipo', v => { st.tipo = v; renderEvidencia(); refrescarTablas(); });
    segmentado('seg-umbral', v => { st.umbral = parseInt(v, 10); renderEvidencia(); refrescarTablas(); });
    $$('.tabs [role=tab]').forEach(b => {
      b.addEventListener('click', () => elegirLista(b.dataset.lista));
      b.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          elegirLista(st.lista === 'piloto' ? 'reserva' : 'piloto', true);
        }
      });
    });
    ['sim-presupuesto', 'sim-costo', 'sim-mejora'].forEach(id => $('#' + id).addEventListener('input', renderSimulador));
    const ini = PASOS.indexOf((location.hash || '').slice(1));
    irA(ini >= 0 ? ini : 0, false);
  }

  document.addEventListener('DOMContentLoaded', iniciar);
})();