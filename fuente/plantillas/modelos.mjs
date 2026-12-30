import { html, crudo } from '../../herramientas/html.mjs';
import { formatoPrecio } from '../../herramientas/catalogo.mjs';
import { boton, botonCompra, cubierta, imagen, panel, precarga, precioOEstado } from './piezas.mjs';
import { pagina } from './base.mjs';

const migas = (t, tramos) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: tramos.map(([name, ruta], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${t.url}${ruta}` })),
});

export function modelos(c) {
  return pagina(c, {
    ruta: '/modelos/',
    titulo: 'Modelos de gafas deportivas | CHEMY',
    descripcion: 'Conoce todos los modelos de gafas deportivas CHEMY, sus características, accesorios y disponibilidad.',
    datos: c.tienda.url ? [migas(c.tienda, [['Inicio', '/'], ['Modelos', '/modelos/']])] : [],
    contenido: html`<div class="tope">
  <h1>Modelos</h1>
  <p>${c.hayVenta ? 'Elige el tuyo y cómpralo por WhatsApp.' : 'La colección está en camino. Escríbenos y te avisamos primero.'}</p>
</div>
<div class="catalogo">${c.productos.map((p) => panel(c, p, { nivel: 'h2', sizes: '(min-width: 1000px) 50vw, 100vw' }))}</div>`,
  });
}

const TAM_FICHA = '(min-width: 1000px) 60vw, 100vw';

function galeria(c, p) {
  const fotos = c.fotos[p.slug] ?? [];
  if (!fotos.length) {
    return html`<div class="galeria galeria--arte vt-${p.slug}">${cubierta(c, p, { sizes: TAM_FICHA, prioridad: true, clase: 'galeria__arte' })}</div>`;
  }
  const mayor = (v) => v.webp[v.webp.length - 1].url;
  return html`<div class="galeria" data-galeria>
  <div class="galeria__visor vt-${p.slug}">
    ${fotos.map((f, i) => html`<a class="galeria__foto" href="${mayor(f)}" data-foto="${i}"${i > 0 && crudo(' hidden')} aria-label="Ampliar foto ${i + 1} de ${fotos.length}: ${p.fotos[i].alt}">${imagen(f, { alt: p.fotos[i].alt, sizes: TAM_FICHA, prioridad: i === 0 })}</a>`)}
  </div>
  ${fotos.length > 1 && html`<div class="galeria__tiras" role="group" aria-label="Fotos de ${p.nombre}">${fotos.map((f, i) => html`<button type="button" data-tira="${i}" aria-pressed="${i === 0 ? 'true' : 'false'}" aria-label="Ver foto ${i + 1}: ${p.fotos[i].alt}">${imagen(f, { alt: '', sizes: '96px' })}</button>`)}</div>`}
</div>
<dialog class="lupa" data-lupa aria-label="Fotos ampliadas de ${p.nombre}">
  <div class="lupa__lienzo" data-lupa-lienzo tabindex="0"><img data-lupa-img alt="" src="${mayor(fotos[0])}" loading="lazy"></div>
  <div class="lupa__mandos">
    ${fotos.length > 1 && html`<button type="button" data-lupa-ir="-1">Anterior</button><button type="button" data-lupa-ir="1">Siguiente</button>`}
    <button type="button" data-lupa-zoom aria-pressed="false">Acercar</button>
    <button type="button" data-lupa-cerrar>Cerrar</button>
  </div>
</dialog>`;
}

const lista = (titulo, valores, clase = '') =>
  valores.length > 0 && html`<section class="ficha__bloque"><h2>${titulo}</h2><ul class="${clase}">${valores.map((v) => html`<li>${v}</li>`)}</ul></section>`;

export function producto(c, p, i) {
  const { tienda: t } = c;
  const fotos = c.fotos[p.slug] ?? [];
  const ruta = `/modelos/${p.slug}/`;
  const venta = p.estado === 'disponible';
  const otros = c.productos.length > 1
    ? [c.productos[(i - 1 + c.productos.length) % c.productos.length], c.productos[(i + 1) % c.productos.length]].filter((x, k, l) => x !== p && l.indexOf(x) === k)
    : [];
  const datos = t.url ? [migas(t, [['Inicio', '/'], ['Modelos', '/modelos/'], [p.nombre, ruta]])] : [];
  // Google exige precio, disponibilidad e imagen reales: si falta alguno, no se publica la ficha estructurada.
  if (t.url && p.precio && fotos.length && p.estado !== 'proximamente') {
    datos.push({
      '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, description: p.descripcion || p.resumen, sku: p.slug,
      brand: { '@type': 'Brand', name: 'CHEMY' },
      image: fotos.map((f) => `${t.url}${f.webp[f.webp.length - 1].url}`),
      offers: { '@type': 'Offer', url: `${t.url}${ruta}`, priceCurrency: 'COP', price: p.precio, itemCondition: 'https://schema.org/NewCondition', availability: `https://schema.org/${venta ? 'InStock' : 'OutOfStock'}` },
    });
  }
  return pagina(c, {
    ruta,
    clase: 'es-ficha',
    titulo: `${p.nombre} | Gafas deportivas CHEMY`,
    descripcion: `${p.resumen} ${p.precio && venta ? `${formatoPrecio(p.precio)}. ` : ''}${venta ? 'Compra por WhatsApp con envío a todo Colombia.' : `${p.etiquetaEstado}: escríbenos y te avisamos.`}`,
    cabeza: fotos.length ? precarga(fotos[0], TAM_FICHA) : '',
    social: fotos.length ? fotos[0].webp[fotos[0].webp.length - 1].url : '',
    guiones: fotos.length || p.variantes.length ? ['ficha'] : [],
    datos,
    flotante: false,
    contenido: html`<article class="ficha">
  ${galeria(c, p)}
  <div class="ficha__datos">
    <nav class="migas" aria-label="Ruta"><ol><li><a href="/">Inicio</a></li><li><a href="/modelos/">Modelos</a></li><li aria-current="page">${p.nombre}</li></ol></nav>
    <h1>${p.nombre}</h1>
    ${precioOEstado(p)}
    <p class="ficha__texto">${p.descripcion || p.resumen}</p>
    ${p.variantes.length > 0 && html`<fieldset class="variantes"><legend>Elige tu variante</legend>${p.variantes.map((v, k) => html`<label><input type="radio" name="variante" value="${v.nombre}"${v.foto !== null && html` data-foto="${v.foto}"`}${v.agotada && crudo(' disabled')}><span>${v.nombre}${v.agotada && ' (agotada)'}</span></label>`)}</fieldset>`}
    <div class="ficha__compra">${botonCompra(t, p, { texto: 'Comprar por WhatsApp' })}</div>
    ${lista('Características', p.caracteristicas, 'rasgos')}
    ${lista('Incluye', p.accesorios, 'rasgos')}
    <p class="ficha__nota">Envíos a todo Colombia. <a href="/legal/envios-y-devoluciones/">Envíos y devoluciones</a></p>
  </div>
</article>
${otros.length > 0 && html`<nav class="otros" aria-label="Otros modelos">${otros.map((o) => html`<a class="otro" href="/modelos/${o.slug}/">${cubierta(c, o, { sizes: '50vw', clase: 'otro__arte' })}<span>${o.nombre}</span></a>`)}</nav>`}
<div class="barra-compra"><div><strong>${p.nombre}</strong><span>${venta ? (p.precio ? formatoPrecio(p.precio) : 'Consulta el precio') : p.etiquetaEstado}</span></div>${botonCompra(t, p)}</div>`,
  });
}

export function noEncontrada(c) {
  return pagina(c, {
    ruta: '/404.html',
    titulo: 'Página no encontrada | CHEMY',
    descripcion: 'Esta página no existe o cambió de lugar.',
    indexar: false,
    contenido: html`<div class="tope tope--alto"><h1>Esta página no existe</h1><p>Puede que el enlace haya cambiado. Los modelos siguen aquí.</p>${boton('Ver modelos', '/modelos/')}</div>`,
  });
}
