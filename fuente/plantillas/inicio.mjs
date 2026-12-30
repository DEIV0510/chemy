import { html } from '../../herramientas/html.mjs';
import { boton, ICONOS, imagen, panel, precarga, WHATSAPP } from './piezas.mjs';
import { pagina, saludo } from './base.mjs';

const TAM_LEON = '(min-width: 900px) 56vw, 116vw';

const DIFERENCIALES = [
  ['Estilo', 'estilo', 'Modelos para destacar.'],
  ['Funcionalidad', 'funcionalidad', 'Opciones para diferentes actividades.'],
  ['Accesorios', 'accesorios', 'Complementos incluidos según el modelo.'],
  ['Envíos', 'envios', 'Cobertura nacional en Colombia.'],
];

const CONFIANZA = [
  ['Envíos a todo Colombia', 'Cobertura nacional, coordinada contigo por WhatsApp.'],
  ['Atención personalizada', 'Hablas con una persona, no con un formulario.'],
  ['Información transparente', 'Cada ficha dice qué es y qué incluye el modelo.'],
  ['Acompañamiento en tu compra', 'Te ayudamos a elegir y resolvemos tus dudas.'],
];

function portada(c) {
  const foto = c.portada;
  return html`<section class="portada${foto && ' portada--foto'}" data-portada>
  <div class="carga" aria-hidden="true"><span class="carga__linea" data-progreso></span></div>
  ${foto
    ? html`<div class="portada__foto">${imagen(foto, { alt: c.tienda.portada.alt, sizes: '100vw', prioridad: true, clase: 'portada__img' })}</div>`
    : html`<div class="leon" data-leon>${imagen(c.marca.leon, { alt: 'León dorado facetado, símbolo de CHEMY', sizes: TAM_LEON, prioridad: true, clase: 'leon__img' })}<span class="leon__luz" aria-hidden="true"></span></div>`}
  <div class="portada__sombra" aria-hidden="true"></div>
  <div class="portada__texto">
    <h1><span class="portada__calma">No sigas tendencias.</span> <span class="portada__fuerza">Marca tu estilo.</span></h1>
    <p>Gafas deportivas diseñadas para destacar dentro y fuera de cada recorrido.</p>
    <div class="acciones">${boton('Descubrir colección', '/#coleccion')}${boton(c.hayVenta ? 'Comprar por WhatsApp' : 'Escribir por WhatsApp', saludo(c), { tipo: 'linea', icono: WHATSAPP })}</div>
  </div>
</section>`;
}

const contacto = (c) => {
  const { tienda: t } = c;
  const fila = (nombre, valor) => html`<div><dt>${nombre}</dt><dd>${valor || html`<span class="pendiente">Por confirmar</span>`}</dd></div>`;
  return html`<section class="contacto" id="contacto" aria-labelledby="t-contacto">
  <h2 id="t-contacto">Hablemos</h2>
  <dl>
    ${fila('WhatsApp', t.whatsapp && html`<a href="${saludo(c)}" target="_blank" rel="noopener noreferrer">+${t.whatsapp}</a>`)}
    ${fila('Instagram', t.instagram && html`<a href="https://www.instagram.com/${t.instagram}/" target="_blank" rel="noopener noreferrer">@${t.instagram}</a>`)}
    ${t.correo && fila('Correo', html`<a href="mailto:${t.correo}">${t.correo}</a>`)}
    ${t.ciudad && fila('Ciudad', t.ciudad)}
    ${t.horario && fila('Horario', t.horario)}
  </dl>
</section>`;
};

export function inicio(c) {
  const destacados = c.productos.filter((p) => p.destacado).slice(0, 3);
  const { tienda: t } = c;
  const datos = t.url
    ? [{
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'Organization', '@id': `${t.url}/#marca`, name: 'CHEMY', url: `${t.url}/`, logo: `${t.url}/icono-512.png`, slogan: 'Conecta con tu estilo', ...(t.instagram && { sameAs: [`https://www.instagram.com/${t.instagram}/`] }) },
          { '@type': 'WebSite', url: `${t.url}/`, name: 'CHEMY', inLanguage: 'es-CO', publisher: { '@id': `${t.url}/#marca` } },
        ],
      }]
    : [];
  return pagina(c, {
    ruta: '/',
    clase: 'es-inicio',
    titulo: 'CHEMY | Gafas deportivas y accesorios en Colombia',
    descripcion: 'Gafas deportivas CHEMY para destacar dentro y fuera de cada recorrido. Atención por WhatsApp y envíos a todo Colombia.',
    cabeza: c.portada ? precarga(c.portada, '100vw') : precarga(c.marca.leon, TAM_LEON),
    guiones: ['inicio'],
    datos,
    contenido: html`${portada(c)}
<section class="coleccion" id="coleccion" aria-labelledby="t-coleccion">
  <div class="coleccion__titulo"><h2 id="t-coleccion">Elige el tuyo</h2><a class="enlace" href="/modelos/">Ver todos los modelos</a></div>
  <div class="paneles">${destacados.map((p) => panel(c, p))}</div>
</section>
<section class="diferenciales" aria-labelledby="t-dif">
  <h2 class="oculto" id="t-dif">Lo que hace diferente a CHEMY</h2>
  <ul>${DIFERENCIALES.map(([nombre, icono, texto]) => html`<li class="diferencial" data-revelar>${ICONOS[icono]}<h3>${nombre}</h3><p>${texto}</p></li>`)}</ul>
</section>
<section class="nosotros" id="nosotros" aria-labelledby="t-nosotros">
  <div class="nosotros__marca" data-revelar>
    <h2 id="t-nosotros">Conecta con tu estilo</h2>
    <p>CHEMY es gafas deportivas y accesorios con carácter propio: fuerza, rendimiento y confianza para quien no necesita parecerse a nadie.</p>
  </div>
  <ul class="nosotros__razones">${CONFIANZA.map(([t1, t2]) => html`<li data-revelar><h3>${t1}</h3><p>${t2}</p></li>`)}</ul>
</section>
<section class="llamado" aria-labelledby="t-llamado">
  <img class="llamado__arte" src="${c.arteLlamado}" width="1600" height="900" alt="" loading="lazy" decoding="async">
  <div class="llamado__texto">
    <h2 id="t-llamado">Tu estilo no pasa desapercibido</h2>
    <p>Encuentra el modelo que conecta contigo.</p>
    ${boton('Quiero el mío', '/modelos/', { tipo: 'negro' })}
  </div>
</section>
${contacto(c)}`,
  });
}
