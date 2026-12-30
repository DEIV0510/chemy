// Construye el sitio estático en dist/. Uso: node herramientas/construir.mjs [--contenido dir] [--salida dir]
import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cargarContenido } from './catalogo.mjs';
import { archivoHeaders, vercel } from './cabeceras.mjs';
import { facetas } from './facetas.mjs';
import { crearProcesador, prepararMarca } from './imagenes.mjs';
import { inicio } from '../fuente/plantillas/inicio.mjs';
import { modelos, noEncontrada, producto } from '../fuente/plantillas/modelos.mjs';
import { legales } from '../fuente/plantillas/legales.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fuente = (...p) => path.join(RAIZ, 'fuente', ...p);

const compactarCss = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};,])\s*/g, '$1').replace(/:\s+/g, ':').replace(/;}/g, '}').trim();

export async function construir({ contenido = path.join(RAIZ, 'contenido'), salida = path.join(RAIZ, 'dist'), silencio = false } = {}) {
  const inicioReloj = performance.now();
  const { tienda, productos, pendientes } = await cargarContenido(contenido);
  await rm(salida, { recursive: true, force: true });
  await mkdir(path.join(salida, 'activos'), { recursive: true });

  const activo = async (nombre, ext, datos) => {
    const archivo = `${nombre}.${createHash('sha256').update(datos).digest('hex').slice(0, 10)}.${ext}`;
    await writeFile(path.join(salida, 'activos', archivo), datos);
    return `/activos/${archivo}`;
  };

  const procesador = crearProcesador({ cache: path.join(RAIZ, '.cache', 'img'), salida });
  const marca = await prepararMarca(path.join(RAIZ, 'marca', 'logo-chemy-original.jpeg'), procesador, salida);
  const fotos = {};
  const arte = {};
  for (const p of productos) {
    fotos[p.slug] = await Promise.all(p.fotos.map((f, i) => procesador.versiones(path.join(contenido, 'fotos', f.archivo), `${p.slug}-${i + 1}`, [160, 480, 900, 1400, 2000])));
    if (!p.fotos.length) arte[p.slug] = await activo(`arte-${p.slug}`, 'svg', facetas({ ...p.arte, ancho: 900, alto: 1200 }));
  }

  const css = (await readFile(fuente('estilos', 'estilos.css'), 'utf8'))
    .replaceAll('__FUENTE__', await activo('saira', 'woff2', await readFile(fuente('tipografia', 'saira-chemy.woff2'))))
    .replaceAll('__LEON_MASCARA__', marca.mascara)
    + productos.map((p) => `.vt-${p.slug}{view-transition-name:modelo-${p.slug}}`).join('');
  const activos = { fuente: css.match(/\/activos\/saira\.[^"]+/)[0], estilos: await activo('estilos', 'css', compactarCss(css)) };
  for (const g of ['comun', 'inicio', 'ficha']) activos[g] = await activo(g, 'js', await readFile(fuente('scripts', `${g}.js`)));

  const c = {
    tienda, productos, marca, fotos, arte, activos,
    arteLlamado: await activo('arte-llamado', 'svg', facetas({ trazo: 'malla', semilla: 5, ancho: 1600, alto: 900, luz: [0.8, 0.3], brillo: 0.36, radio: 1.2, base: 0.68 })),
    portada: tienda.portada.foto ? await procesador.versiones(path.join(contenido, 'fotos', tienda.portada.foto), 'portada', [640, 1080, 1600, 2400]) : null,
    hayVenta: productos.some((p) => p.estado === 'disponible'),
    borrador: pendientes.some((p) => p.bloquea),
    anio: new Date().getFullYear(),
  };

  const rutas = [
    ['/', inicio(c)],
    ['/modelos/', modelos(c)],
    ...productos.map((p, i) => [`/modelos/${p.slug}/`, producto(c, p, i)]),
    ...legales.map((l) => [l.ruta, l.crear(c)]),
  ];
  for (const [ruta, doc] of rutas) {
    const dir = path.join(salida, ruta);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'index.html'), String(doc));
  }
  await writeFile(path.join(salida, '404.html'), String(noEncontrada(c)));

  await writeFile(path.join(salida, 'manifest.webmanifest'), JSON.stringify({
    name: 'CHEMY', short_name: 'CHEMY', description: 'Gafas deportivas y accesorios', lang: 'es-CO', start_url: '/', display: 'browser', background_color: '#050505', theme_color: '#050505',
    icons: [192, 512].map((n) => ({ src: `/icono-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
  }));
  await writeFile(path.join(salida, 'robots.txt'), `User-agent: *\nAllow: /\n${tienda.url ? `\nSitemap: ${tienda.url}/sitemap.xml\n` : ''}`);
  if (tienda.url) {
    await writeFile(path.join(salida, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rutas.map(([r]) => `  <url><loc>${tienda.url}${r}</loc></url>`).join('\n')}\n</urlset>\n`);
  }
  await writeFile(path.join(salida, '_headers'), archivoHeaders());

  if (!silencio) {
    console.log(`CHEMY: ${rutas.length + 1} páginas en ${Math.round(performance.now() - inicioReloj)} ms.`);
    if (pendientes.length) console.log(`\nPor completar en contenido/${c.borrador ? ' (mientras tanto Google no indexa el sitio)' : ''}:\n${pendientes.map((p) => `  - ${p.que}`).join('\n')}`);
  }
  return { rutas: rutas.map(([r]) => r), pendientes, borrador: c.borrador };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const opcion = (n) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : undefined; };
  try {
    const salida = opcion('--salida');
    await construir({ contenido: opcion('--contenido'), salida });
    if (!process.env.CI && !process.env.VERCEL && !salida) await writeFile(path.join(RAIZ, 'vercel.json'), `${JSON.stringify(vercel(), null, 2)}\n`);
  } catch (error) {
    console.error(`\n${error.message}\n`);
    process.exit(1);
  }
}
