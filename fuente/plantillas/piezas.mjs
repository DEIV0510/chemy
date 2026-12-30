import { html, crudo } from '../../herramientas/html.mjs';
import { enlaceWhatsapp, formatoPrecio, mensajeProducto } from '../../herramientas/catalogo.mjs';

const srcset = (lista) => lista.map((v) => `${v.url} ${v.ancho}w`).join(', ');

export function imagen(v, { alt = '', sizes = '100vw', clase = '', prioridad = false, extra = '' } = {}) {
  const ultima = v.webp[v.webp.length - 1];
  return html`<picture><source type="image/avif" srcset="${srcset(v.avif)}" sizes="${sizes}"><img${clase && html` class="${clase}"`} src="${ultima.url}" srcset="${srcset(v.webp)}" sizes="${sizes}" width="${v.ancho}" height="${v.alto}" alt="${alt}" decoding="async"${prioridad ? crudo(' fetchpriority="high"') : crudo(' loading="lazy"')}${crudo(extra)}></picture>`;
}

export const precarga = (v, sizes) =>
  html`<link rel="preload" as="image" type="image/avif" imagesrcset="${srcset(v.avif)}" imagesizes="${sizes}" fetchpriority="high">`;

const trazo = (d) => crudo(`<svg class="icono" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" aria-hidden="true">${d}</svg>`);

export const ICONOS = {
  estilo: trazo('<path pathLength="1" d="M3 17h17l-2 11-8 4-6-5zM45 17H28l2 11 8 4 6-5z"/><path pathLength="1" d="M20 20h8M3 17l15 11M45 17L30 28"/>'),
  funcionalidad: trazo('<path pathLength="1" d="M5 12h30l-4 13-10 3-12-4z"/><path pathLength="1" d="M35 17h4l-4 13-10 3-9-3M39 22h4l-4 13-10 3-9-3"/>'),
  accesorios: trazo('<path pathLength="1" d="M4 24l8-11h24l8 11-8 11H12z"/><path pathLength="1" d="M4 24h40M20 24v5h8v-5"/>'),
  envios: trazo('<path pathLength="1" d="M24 4l18 9v21l-18 10L6 34V13z"/><path pathLength="1" d="M6 13l18 9 18-9M24 22v22M15 8.500l18 9v8"/>'),
};

export const WHATSAPP = crudo('<svg class="glifo" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>');

/** Botón con esquina facetada. Los enlaces a WhatsApp abren en otra pestaña. */
export function boton(texto, href, { tipo = 'oro', icono = '', clase = '', datos = '', describe = '' } = {}) {
  const externo = href.startsWith('https://');
  return html`<a class="boton boton--${tipo}${clase && ` ${clase}`}" href="${href}"${externo && crudo(' target="_blank" rel="noopener noreferrer"')}${crudo(datos)}><span class="boton__texto">${icono}${texto}${describe && html`<span class="oculto"> ${describe}</span>`}</span></a>`;
}

export function botonCompra(tienda, producto, opciones = {}) {
  const venta = producto.estado === 'disponible';
  const plantilla = mensajeProducto(tienda, { ...producto, nombre: '{cual}' });
  return boton(venta ? opciones.texto ?? 'Comprar' : 'Avísame', enlaceWhatsapp(tienda, mensajeProducto(tienda, producto)), {
    icono: WHATSAPP,
    describe: venta ? `${producto.nombre} por WhatsApp` : `cuando ${producto.nombre} esté disponible`,
    ...opciones,
    datos: html` data-compra data-plantilla="${plantilla}" data-producto="${producto.nombre}"`,
  });
}

export const precioOEstado = (p) => {
  if (p.estado !== 'disponible') return html`<p class="precio precio--estado">${p.etiquetaEstado}</p>`;
  return html`<p class="precio">${p.precio ? formatoPrecio(p.precio) : 'Consulta el precio'} <span class="precio__estado">${p.etiquetaEstado}</span></p>`;
};

/** Imagen de presentación: la primera foto real o, mientras no exista, el arte facetado de la marca. */
export function cubierta(c, p, { sizes, prioridad = false, clase = '' }) {
  const foto = c.fotos[p.slug]?.[0];
  if (foto) return imagen(foto, { alt: p.fotos[0].alt, sizes, prioridad, clase });
  return html`<img class="${clase}" src="${c.arte[p.slug]}" width="900" height="1200" alt="" decoding="async"${prioridad ? crudo(' fetchpriority="high"') : crudo(' loading="lazy"')}>`;
}

export function panel(c, p, { nivel = 'h3', sizes = '(min-width: 1000px) 40vw, 100vw' } = {}) {
  const t = crudo(nivel);
  return html`<article class="panel${!c.fotos[p.slug]?.length && ' panel--arte'} vt-${p.slug}">
  <div class="panel__arte">${cubierta(c, p, { sizes })}</div>
  <div class="panel__cuerpo">
    <${t} class="panel__nombre">${p.nombre}</${t}>
    <p class="panel__resumen">${p.resumen}</p>
    ${p.caracteristicas.length > 0 && html`<ul class="panel__rasgos">${p.caracteristicas.slice(0, 3).map((x) => html`<li>${x}</li>`)}</ul>`}
    ${precioOEstado(p)}
    <div class="acciones">${boton('Ver producto', `/modelos/${p.slug}/`, { tipo: 'linea', clase: 'panel__enlace', describe: p.nombre })}${botonCompra(c.tienda, p)}</div>
  </div>
</article>`;
}
