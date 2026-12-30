import { html } from '../../herramientas/html.mjs';
import { pagina } from './base.mjs';

const dato = (valor, nombre) => valor || html`<mark>[Por completar: ${nombre}]</mark>`;

function documento(c, { ruta, titulo, descripcion, cuerpo }) {
  return pagina(c, {
    ruta,
    titulo: `${titulo} | CHEMY`,
    descripcion,
    contenido: html`<article class="legal"><h1>${titulo}</h1><p class="legal__fecha">Vigente desde: ${dato(c.tienda.legal.vigencia, 'fecha de vigencia')}</p>${cuerpo}</article>`,
  });
}

const responsable = ({ legal: l, correo, ciudad }) => html`<ul>
  <li>Razón social: ${dato(l.razonSocial, 'razón social')}</li>
  <li>NIT: ${dato(l.nit, 'NIT')}</li>
  <li>Dirección: ${dato(l.direccion, 'dirección')}${ciudad && `, ${ciudad}`}, Colombia</li>
  <li>Teléfono: ${dato(l.telefono, 'teléfono')}</li>
  <li>Correo: ${dato(l.correoDatos || correo, 'correo')}</li>
</ul>`;

const sic = html`<a href="https://www.sic.gov.co/" target="_blank" rel="noopener noreferrer">Superintendencia de Industria y Comercio</a>`;

export const legales = [
  {
    ruta: '/legal/privacidad/',
    crear: (c) => documento(c, {
      ruta: '/legal/privacidad/',
      titulo: 'Política de privacidad',
      descripcion: 'Cómo trata CHEMY los datos personales de sus clientes, según la Ley 1581 de 2012.',
      cuerpo: html`
<h2>Quién responde por tus datos</h2>
${responsable(c.tienda)}
<h2>Qué datos tratamos</h2>
<p>Este sitio no tiene formularios, no crea cuentas y no usa cookies de publicidad ni de medición. Solo guarda en tu navegador una marca temporal para no repetir la animación de entrada; se borra al cerrar la pestaña.</p>
<p>El proveedor de alojamiento puede registrar datos técnicos, como la dirección IP, para mantener el servicio seguro.</p>
<p>Cuando nos escribes por WhatsApp o Instagram recibimos tu nombre, tu número o usuario y lo que decidas contarnos. Si compras, te pediremos además los datos necesarios para entregar y facturar. Esas plataformas tratan tus datos según sus propias políticas.</p>
<h2>Para qué los usamos</h2>
<ul><li>Responder tus preguntas y gestionar tu compra.</li><li>Entregar tu pedido y atender cambios, garantías o reclamos.</li><li>Cumplir obligaciones contables, tributarias y legales.</li><li>Avisarte de novedades, solo si lo autorizas.</li></ul>
<h2>Tus derechos</h2>
<p>La Ley 1581 de 2012 te permite:</p>
<ul><li>Conocer, actualizar y rectificar tus datos.</li><li>Pedir prueba de la autorización que diste.</li><li>Saber qué uso les hemos dado.</li><li>Revocar la autorización o pedir que los eliminemos, cuando no haya un deber legal de conservarlos.</li><li>Consultarlos gratis.</li><li>Presentar quejas ante la ${sic}, después de haber tramitado tu solicitud con nosotros.</li></ul>
<h2>Cómo ejercerlos</h2>
<p>Escríbenos a ${dato(c.tienda.legal.correoDatos, 'correo para datos personales')}. Respondemos las consultas en un máximo de 10 días hábiles y los reclamos en un máximo de 15 días hábiles, prorrogables en los términos de la ley.</p>
<h2>Con quién los compartimos</h2>
<p>Solo con quienes intervienen en tu compra, como la transportadora, y con las autoridades cuando la ley lo exija. No vendemos tus datos.</p>
<h2>Cuánto tiempo los conservamos</h2>
<p>El necesario para las finalidades descritas y para cumplir los plazos legales.</p>`,
    }),
  },
  {
    ruta: '/legal/terminos/',
    crear: (c) => documento(c, {
      ruta: '/legal/terminos/',
      titulo: 'Términos y condiciones',
      descripcion: 'Condiciones de compra de CHEMY: precios, pedidos por WhatsApp, garantía legal y derechos del consumidor en Colombia.',
      cuerpo: html`
<h2>Quién vende</h2>
${responsable(c.tienda)}
<h2>Cómo se compra</h2>
<p>Este sitio muestra el catálogo. El botón de compra abre WhatsApp con el modelo que elegiste, pero no genera un pedido ni un cobro. La compra queda en firme cuando CHEMY te confirma por escrito el modelo, la disponibilidad, el valor total con envío y la forma de pago, y tú lo aceptas.</p>
<h2>Precios</h2>
<p>Los precios publicados están en pesos colombianos e incluyen los impuestos aplicables. El costo del envío se informa aparte, antes de que aceptes la compra.</p>
<h2>Productos</h2>
<p>Cada ficha describe las características y los accesorios incluidos. El color puede variar ligeramente según tu pantalla.</p>
<h2>Garantía legal</h2>
<p>Los productos tienen la garantía legal de la Ley 1480 de 2011. Para reclamarla, escríbenos con tu comprobante, una descripción de la falla y fotos.</p>
<h2>Retracto y reversión del pago</h2>
<p>Puedes retractarte de una compra a distancia en los plazos que explicamos en <a href="/legal/envios-y-devoluciones/">Envíos y devoluciones</a>. Si pagaste por un medio electrónico, también puedes pedir la reversión del pago en los casos que prevé la ley, como fraude, producto no recibido, equivocado o defectuoso.</p>
<h2>Uso del sitio</h2>
<p>La marca CHEMY, el león, los textos y las imágenes propias no pueden usarse con fines comerciales sin autorización escrita.</p>
<h2>Reclamos</h2>
<p>Escríbenos primero y buscamos la solución contigo. También puedes acudir a la ${sic}, autoridad de protección al consumidor. Estos términos se rigen por la ley colombiana.</p>`,
    }),
  },
  {
    ruta: '/legal/envios-y-devoluciones/',
    crear: (c) => documento(c, {
      ruta: '/legal/envios-y-devoluciones/',
      titulo: 'Envíos y devoluciones',
      descripcion: 'Envíos de CHEMY a todo Colombia, derecho de retracto, cambios y garantía.',
      cuerpo: html`
<h2>Envíos</h2>
<ul>
  <li>Cobertura: todo Colombia, según el alcance de la transportadora.</li>
  <li>Tiempo de entrega: ${dato(c.tienda.envios.tiempoEntrega, 'tiempo de entrega')}</li>
  <li>Costo: ${dato(c.tienda.envios.costo, 'costo de envío')}</li>
  ${c.tienda.envios.transportadora && html`<li>Transportadora: ${c.tienda.envios.transportadora}</li>`}
</ul>
<p>Revisa el paquete al recibirlo. Si llega golpeado o incompleto, toma fotos y escríbenos cuanto antes.</p>
<h2>Derecho de retracto</h2>
<p>Si compraste a distancia, tienes 5 días hábiles desde la entrega para arrepentirte, sin explicar el motivo. Devuelve el producto en las mismas condiciones en que lo recibiste, con sus accesorios y empaque. Los costos de transporte de la devolución corren por tu cuenta.</p>
<p>Te devolvemos todo el dinero que pagaste en un máximo de 15 días calendario desde que ejerces el retracto (artículo 47 de la Ley 1480 de 2011, modificado por la Ley 2439 de 2024).</p>
<h2>Producto equivocado o con falla</h2>
<p>Si recibiste otro modelo o el producto falla, aplica la garantía legal y nosotros asumimos el transporte. Escríbenos con tu comprobante y fotos.</p>
<h2>Cómo pedirlo</h2>
<p>Escríbenos a los canales de <a href="/#contacto">contacto</a> con tu nombre, el modelo y la fecha de compra. También puedes acudir a la ${sic}.</p>`,
    }),
  },
];
