/* Formato numérico en español: coma decimal y punto de miles (también para 4 cifras: 1.310).
   Implementación propia para no depender de los datos regionales del navegador (Intl no agrupa los miles de 4 cifras en español). */
(function (root) {
  'use strict';
  function num(x, dec) {
    if (x === null || x === undefined || Number.isNaN(x) || !Number.isFinite(x)) return '–';
    dec = dec === undefined ? 0 : dec;
    const s = Math.abs(x).toFixed(dec);
    const partes = s.split('.');
    const entera = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const signo = x < 0 && Number(s) !== 0 ? '−' : '';
    return signo + entera + (partes[1] ? ',' + partes[1] : '');
  }
  const pct = (x, dec) => (Number.isFinite(x) ? num(x, dec === undefined ? 1 : dec) + ' %' : '–');
  const api = { num, pct };
  root.Formato = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
