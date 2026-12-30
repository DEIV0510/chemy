// Lee y valida el contenido editable. Un dato inválido detiene la construcción con un mensaje claro.
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const ESTADOS = {
  disponible: 'Disponible',
  agotado: 'Agotado',
  proximamente: 'Próximamente',
};
const TRAZOS = ['melena', 'cuchillas', 'malla'];

const leerJson = async (archivo) => {
  try {
    return JSON.parse(await readFile(archivo, 'utf8'));
  } catch (error) {
    throw new Error(`No se pudo leer ${archivo}: ${error.message}`);
  }
};

const texto = (v) => (typeof v === 'string' ? v.trim() : '');

export function validarTienda(datos, errores = []) {
  const t = { ...datos };
  t.url = texto(datos.url || process.env.SITE_URL || dominioDeVercel()).replace(/\/+$/, '');
  if (t.url && !/^https:\/\/[a-z0-9.-]+$/i.test(t.url)) errores.push('tienda.url debe ser https://tudominio.com, sin rutas.');
  t.whatsapp = texto(datos.whatsapp).replace(/[\s+()-]/g, '');
  if (t.whatsapp && !/^[1-9]\d{9,14}$/.test(t.whatsapp)) errores.push('tienda.whatsapp debe incluir el código del país, por ejemplo 57 y los 10 dígitos.');
  t.instagram = texto(datos.instagram).replace(/^@/, '');
  if (t.instagram && !/^[A-Za-z0-9._]{1,30}$/.test(t.instagram)) errores.push('tienda.instagram debe ser solo el usuario, por ejemplo chemy.co.');
  t.correo = texto(datos.correo);
  if (t.correo && !/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(t.correo)) errores.push('tienda.correo no parece un correo válido.');
  for (const c of ['ciudad', 'horario']) t[c] = texto(datos[c]);
  t.portada = { foto: texto(datos.portada?.foto), alt: texto(datos.portada?.alt) };
  if (t.portada.foto && !t.portada.alt) errores.push('tienda.portada.alt debe describir la foto de portada.');
  t.legal = Object.fromEntries(['razonSocial', 'nit', 'direccion', 'telefono', 'correoDatos', 'vigencia'].map((c) => [c, texto(datos.legal?.[c])]));
  t.envios = Object.fromEntries(['tiempoEntrega', 'costo', 'transportadora'].map((c) => [c, texto(datos.envios?.[c])]));
  return t;
}

const dominioDeVercel = () =>
  process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '';

export function validarProductos(lista, dirFotos, errores = []) {
  if (!Array.isArray(lista)) {
    errores.push('productos.json debe ser una lista.');
    return [];
  }
  const vistos = new Set();
  return lista.map((p, i) => {
    const quien = `Producto ${i + 1} (${p.nombre || 'sin nombre'})`;
    const slug = texto(p.slug);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) errores.push(`${quien}: slug solo admite minúsculas, números y guiones.`);
    if (vistos.has(slug)) errores.push(`${quien}: el slug "${slug}" está repetido.`);
    vistos.add(slug);
    if (!texto(p.nombre)) errores.push(`${quien}: falta el nombre.`);
    if (!ESTADOS[p.estado]) errores.push(`${quien}: estado debe ser ${Object.keys(ESTADOS).join(', ')}.`);
    const precio = p.precio ?? null;
    if (precio !== null && !(Number.isInteger(precio) && precio > 0)) errores.push(`${quien}: precio debe ser un número entero en pesos, sin puntos, o null.`);
    const fotos = (p.fotos ?? []).map((f) => ({ archivo: texto(f.archivo), alt: texto(f.alt) }));
    for (const f of fotos) {
      const ruta = path.resolve(dirFotos, f.archivo);
      if (!ruta.startsWith(path.resolve(dirFotos) + path.sep) || !existsSync(ruta)) errores.push(`${quien}: no existe la foto contenido/fotos/${f.archivo}.`);
      if (!f.alt) errores.push(`${quien}: la foto ${f.archivo} necesita un texto alt que la describa.`);
    }
    if (p.estado === 'disponible' && !fotos.length) errores.push(`${quien}: para venderlo necesita al menos una foto.`);
    const variantes = (p.variantes ?? []).map((v) => ({ nombre: texto(v.nombre), foto: Number.isInteger(v.foto) ? v.foto : null, agotada: v.agotada === true }));
    for (const v of variantes) {
      if (!v.nombre) errores.push(`${quien}: hay una variante sin nombre.`);
      if (v.foto !== null && !fotos[v.foto]) errores.push(`${quien}: la variante ${v.nombre} apunta a una foto que no existe.`);
    }
    const arte = { trazo: TRAZOS.includes(p.arte?.trazo) ? p.arte.trazo : TRAZOS[i % 3], semilla: p.arte?.semilla ?? 7 + i * 7, luz: p.arte?.luz ?? [0.6, 0.35] };
    return {
      slug, nombre: texto(p.nombre), estado: p.estado, etiquetaEstado: ESTADOS[p.estado], destacado: p.destacado === true, precio,
      resumen: texto(p.resumen), descripcion: texto(p.descripcion),
      caracteristicas: (p.caracteristicas ?? []).map(texto).filter(Boolean),
      accesorios: (p.accesorios ?? []).map(texto).filter(Boolean),
      variantes, fotos, arte,
    };
  });
}

export async function cargarContenido(dir) {
  const errores = [];
  const tienda = validarTienda(await leerJson(path.join(dir, 'tienda.json')), errores);
  const productos = validarProductos(await leerJson(path.join(dir, 'productos.json')), path.join(dir, 'fotos'), errores);
  if (tienda.portada.foto && !existsSync(path.join(dir, 'fotos', tienda.portada.foto))) errores.push(`No existe la foto de portada contenido/fotos/${tienda.portada.foto}.`);
  if (errores.length) throw new Error(`Hay datos por corregir en contenido/:\n  - ${errores.join('\n  - ')}`);
  return { tienda, productos, pendientes: pendientes(tienda, productos) };
}

export function pendientes(t, productos) {
  const p = [];
  if (!t.url) p.push({ bloquea: true, que: 'Dominio (url)' });
  if (!t.whatsapp) p.push({ bloquea: true, que: 'Número de WhatsApp' });
  if (!productos.some((x) => x.estado === 'disponible')) p.push({ bloquea: false, que: 'Ningún producto está disponible todavía' });
  if (!t.instagram) p.push({ bloquea: false, que: 'Usuario de Instagram' });
  for (const [c, que] of [['razonSocial', 'Razón social'], ['nit', 'NIT'], ['direccion', 'Dirección'], ['telefono', 'Teléfono'], ['correoDatos', 'Correo para datos personales'], ['vigencia', 'Fecha de vigencia']]) {
    if (!t.legal[c]) p.push({ bloquea: true, que: `${que} (textos legales)` });
  }
  for (const [c, que] of [['tiempoEntrega', 'Tiempo de entrega'], ['costo', 'Costo de envío']]) if (!t.envios[c]) p.push({ bloquea: true, que });
  return p;
}

const pesos = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
export const formatoPrecio = (n) => pesos.format(n).replace(/\u00a0/g, ' ');

/** Enlace de WhatsApp con el mensaje escrito. Sin número configurado lleva a la sección de contacto. */
export function enlaceWhatsapp(tienda, mensaje) {
  return tienda.whatsapp ? `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(mensaje)}` : '/#contacto';
}

export function mensajeProducto(tienda, producto, variante = '') {
  const cual = variante ? `${producto.nombre} (${variante})` : producto.nombre;
  const enlace = tienda.url ? `\n${tienda.url}/modelos/${producto.slug}/` : '';
  return producto.estado === 'disponible'
    ? `Hola CHEMY, quiero comprar ${cual}. ¿Me confirman disponibilidad y envío?${enlace}`
    : `Hola CHEMY, avísenme cuando ${cual} esté disponible.${enlace}`;
}
