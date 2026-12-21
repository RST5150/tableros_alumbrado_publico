// Todo lo que venga de afuera (celdas del Sheet, respuestas de OSM) pasa por acá antes de
// insertarse como HTML: popups, tooltips y resultados del buscador. Sin esto, alguien que
// puede escribir en la planilla podría ejecutar código en el navegador de quien lo vea.
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);
}
