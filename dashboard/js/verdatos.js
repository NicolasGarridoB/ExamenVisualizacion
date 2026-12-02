/* Botón «Ver datos del gráfico»: muestra, bajo cada gráfico, la tabla con los valores que se están dibujando. */
(function (root) {
  'use strict';
  const reg = {};
  let contador = 0;
  function asegurar(el) {
    if (!el || el.dataset.vd) return;
    el.dataset.vd = '1';
    if (!el.id) el.id = 'graf-' + (++contador);
    const id = el.id, caja = document.createElement('div'), b = document.createElement('button'), cont = document.createElement('div');
    caja.className = 'datos-grafico';
    b.type = 'button'; b.className = 'btn-peq'; b.textContent = 'Ver datos del gráfico';
    b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', id + '-datos');
    cont.id = id + '-datos'; cont.className = 'datos-tabla'; cont.hidden = true;
    b.addEventListener('click', () => {
      const abre = cont.hidden; cont.hidden = !abre;
      b.setAttribute('aria-expanded', String(abre)); b.textContent = abre ? 'Ocultar datos del gráfico' : 'Ver datos del gráfico';
      if (abre) pintar(id);
    });
    caja.appendChild(b); caja.appendChild(cont);
    el.insertAdjacentElement('afterend', caja);
  }
  function actualizar(id, tabla) {
    reg[id] = tabla;
    const cont = document.getElementById(id + '-datos');
    if (cont && !cont.hidden) pintar(id);
  }
  function pintar(id) {
    const t = reg[id], cont = document.getElementById(id + '-datos');
    if (!cont) return;
    cont.textContent = '';
    if (!t || t.mensaje) { const p = document.createElement('p'); p.className = 'nota-peq'; p.textContent = t && t.mensaje ? t.mensaje : 'Los datos aparecen cuando el gráfico se dibuja.'; cont.appendChild(p); return; }
    const env = document.createElement('div'), tabla = document.createElement('table'), cap = document.createElement('caption'), th = document.createElement('thead'), tb = document.createElement('tbody');
    env.className = 'tabla-envoltura'; tabla.className = 'tabla';
    cap.textContent = 'Datos del gráfico: ' + t.titulo; tabla.appendChild(cap);
    const fc = document.createElement('tr');
    t.cab.forEach(c => { const h = document.createElement('th'); h.scope = 'col'; h.textContent = c; fc.appendChild(h); });
    th.appendChild(fc); tabla.appendChild(th);
    t.filas.forEach(f => {
      const tr = document.createElement('tr');
      f.forEach((v, i) => { const c = document.createElement(i === 0 ? 'th' : 'td'); if (i === 0) c.scope = 'row'; c.textContent = v; tr.appendChild(c); });
      tb.appendChild(tr);
    });
    tabla.appendChild(tb); env.appendChild(tabla); cont.appendChild(env);
    if (t.pie) { const p = document.createElement('p'); p.className = 'nota-peq'; p.textContent = t.pie; cont.appendChild(p); }
  }
  function iniciar() { Array.from(document.querySelectorAll('.grafico')).forEach(asegurar); }
  root.VerDatos = { asegurar, actualizar, pintar, iniciar, _reg: reg };
})(typeof window !== 'undefined' ? window : globalThis);
