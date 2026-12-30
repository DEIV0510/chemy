import { html, crudo, datosEstructurados } from '../../herramientas/html.mjs';
import { enlaceWhatsapp } from '../../herramientas/catalogo.mjs';
import { GUION_INICIAL } from '../../herramientas/cabeceras.mjs';
import { boton, imagen, WHATSAPP } from './piezas.mjs';

const SALUDO = 'Hola CHEMY, quiero conocer sus gafas deportivas.';
export const saludo = (c) => enlaceWhatsapp(c.tienda, SALUDO);

const NAV = [['Inicio', '/'], ['Colección', '/#coleccion'], ['Modelos', '/modelos/'], ['Nosotros', '/#nosotros'], ['Contacto', '/#contacto']];

const enlacesNav = (ruta) => NAV.map(([texto, href]) => html`<li><a href="${href}"${href === ruta && crudo(' aria-current="page"')}>${texto}</a></li>`);

function cabecera(c, ruta) {
  const cta = c.hayVenta ? 'Comprar ahora' : 'Ver modelos';
  return html`<header class="cabecera" data-cabecera>
  <div class="cabecera__fila">
    <a class="cabecera__logo" href="/" aria-label="CHEMY, inicio">${imagen(c.marca.palabra, { alt: '', sizes: '150px', prioridad: true })}</a>
    <nav class="cabecera__nav" aria-label="Principal"><ul>${enlacesNav(ruta)}</ul></nav>
    ${boton(cta, '/modelos/', { clase: 'cabecera__cta' })}
    <button class="cabecera__menu" type="button" aria-expanded="false" aria-controls="menu" data-menu><span class="oculto" data-menu-texto>Abrir menú</span><span class="cabecera__barras" aria-hidden="true"></span></button>
  </div>
</header>
<div class="menu" id="menu" data-panel-menu hidden>
  <nav aria-label="Menú móvil"><ul>${enlacesNav(ruta)}</ul></nav>
  <div class="acciones">${boton(cta, '/modelos/')}${boton('WhatsApp', saludo(c), { tipo: 'linea', icono: WHATSAPP })}</div>
</div>`;
}

function pie(c) {
  const { tienda: t } = c;
  return html`<footer class="pie">
  <div class="pie__fila">
    <a class="pie__logo" href="/" aria-label="CHEMY, conecta con tu estilo. Ir al inicio">${imagen(c.marca.completo, { alt: '', sizes: '200px' })}</a>
    <nav aria-labelledby="pie-nav"><h2 id="pie-nav">Navegación</h2><ul>${NAV.map(([x, h]) => html`<li><a href="${h}">${x}</a></li>`)}</ul></nav>
    <nav aria-labelledby="pie-cat"><h2 id="pie-cat">Catálogo</h2><ul>${c.productos.map((p) => html`<li><a href="/modelos/${p.slug}/">${p.nombre}</a></li>`)}</ul></nav>
    <div><h2>Contacto</h2><ul>
      <li>${t.whatsapp ? html`<a href="${saludo(c)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : html`<a href="/#contacto">WhatsApp</a>`}</li>
      <li>${t.instagram ? html`<a href="https://www.instagram.com/${t.instagram}/" target="_blank" rel="noopener noreferrer">Instagram</a>` : html`<a href="/#contacto">Instagram</a>`}</li>
      ${t.correo && html`<li><a href="mailto:${t.correo}">${t.correo}</a></li>`}
    </ul></div>
    <nav aria-labelledby="pie-leg"><h2 id="pie-leg">Legal</h2><ul>
      <li><a href="/legal/privacidad/">Política de privacidad</a></li>
      <li><a href="/legal/terminos/">Términos y condiciones</a></li>
      <li><a href="/legal/envios-y-devoluciones/">Envíos y devoluciones</a></li>
      <li><a href="https://www.sic.gov.co/" target="_blank" rel="noopener noreferrer">Superintendencia de Industria y Comercio</a></li>
    </ul></nav>
  </div>
  <p class="pie__cierre">© ${c.anio} CHEMY${t.legal.razonSocial && html`. ${t.legal.razonSocial}`}${t.legal.nit && html`, NIT ${t.legal.nit}`}</p>
</footer>`;
}

export function pagina(c, { ruta, titulo, descripcion, contenido, clase = '', guiones = [], cabeza = '', datos = [], flotante = true, indexar = true, social = '' }) {
  const { tienda: t, activos } = c;
  const absoluta = (u) => (t.url ? `${t.url}${u}` : u);
  const visible = indexar && !c.borrador;
  return html`<!doctype html>
<html lang="es-CO">
<head>
<meta charset="utf-8">
<script>${crudo(GUION_INICIAL)}</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${titulo}</title>
<meta name="description" content="${descripcion}">
<meta name="robots" content="${visible ? 'index, follow, max-image-preview:large' : 'noindex'}">
<meta name="theme-color" content="#050505">
<meta name="color-scheme" content="dark">
<meta name="format-detection" content="telephone=no">
${t.url && indexar && html`<link rel="canonical" href="${absoluta(ruta)}">`}
<link rel="preload" as="font" type="font/woff2" href="${activos.fuente}" crossorigin>
${cabeza}
<link rel="stylesheet" href="${activos.estilos}">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/icono-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="CHEMY">
<meta property="og:locale" content="es_CO">
<meta property="og:title" content="${titulo}">
<meta property="og:description" content="${descripcion}">
${t.url && html`<meta property="og:url" content="${absoluta(ruta)}">`}
<meta property="og:image" content="${absoluta(social || c.marca.social)}">
<meta name="twitter:card" content="summary_large_image">
${datos.map(datosEstructurados)}
<script type="module" src="${activos.comun}"></script>
${guiones.map((g) => html`<script type="module" src="${activos[g]}"></script>`)}
</head>
<body class="${clase}">
<a class="saltar" href="#contenido">Saltar al contenido</a>
${cabecera(c, ruta)}
<main id="contenido" tabindex="-1">
${contenido}
</main>
${pie(c)}
${flotante && html`<aside class="ayuda" aria-label="Ayuda por WhatsApp"><a class="flotante" href="${saludo(c)}"${t.whatsapp && crudo(' target="_blank" rel="noopener noreferrer"')} aria-label="Escribir a CHEMY por WhatsApp">${WHATSAPP}</a></aside>`}
</body>
</html>
`;
}
