// Plantillas con escape automático: todo valor interpolado se escapa salvo que se marque con crudo().
const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

class Crudo {
  constructor(valor) { this.valor = valor; }
  toString() { return this.valor; }
}

export const escapar = (valor) => String(valor).replace(/[&<>"']/g, (c) => MAPA[c]);
export const crudo = (valor) => new Crudo(String(valor));

function pintar(valor) {
  if (valor === null || valor === undefined || typeof valor === 'boolean') return '';
  if (valor instanceof Crudo) return valor.valor;
  if (Array.isArray(valor)) return valor.map(pintar).join('');
  return escapar(valor);
}

export function html(trozos, ...valores) {
  return new Crudo(trozos.reduce((todo, trozo, i) => todo + trozo + (i < valores.length ? pintar(valores[i]) : ''), ''));
}

// JSON seguro dentro de <script type="application/ld+json">.
export const datosEstructurados = (objeto) =>
  crudo(`<script type="application/ld+json">${JSON.stringify(objeto).replace(/</g, '\\u003c')}</script>`);
