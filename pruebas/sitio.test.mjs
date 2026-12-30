import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { enlaceWhatsapp, formatoPrecio, validarProductos, validarTienda } from '../herramientas/catalogo.mjs';
import { cabeceras, GUION_INICIAL, vercel } from '../herramientas/cabeceras.mjs';
import { construir } from '../herramientas/construir.mjs';
import { servir } from '../herramientas/servidor.mjs';
import { crearTienda, DOMINIO, NUMERO, productosDePrueba, tiendaDePrueba } from './tienda-de-prueba.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const decodificar = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

async function paginas(dir) {
  const archivos = (await readdir(dir, { recursive: true })).filter((f) => f.endsWith('.html'));
  return Promise.all(archivos.map(async (f) => ({ archivo: f.replaceAll('\\', '/'), html: await readFile(path.join(dir, f), 'utf8') })));
}

const sitios = {};
before(async () => {
  const contenido = await crearTienda();
  const completa = await mkdtemp(path.join(os.tmpdir(), 'chemy-dist-'));
  const real = await mkdtemp(path.join(os.tmpdir(), 'chemy-dist-'));
  await construir({ contenido, salida: completa, silencio: true });
  const info = await construir({ salida: real, silencio: true });
  Object.assign(sitios, { contenido, completa, real, info });
});
after(() => Promise.all([sitios.contenido, sitios.completa, sitios.real].filter(Boolean).map((d) => rm(d, { recursive: true, force: true }))));

for (const cual of ['real', 'completa']) {
  describe(`sitio ${cual}`, () => {
    test('todos los enlaces, imágenes y anclas internas existen', async () => {
      const docs = await paginas(sitios[cual]);
      const porRuta = new Map(docs.map((d) => [`/${d.archivo.replace(/index\.html$/, '')}`, d.html]));
      const fallos = [];
      for (const { archivo, html } of docs) {
        const urls = [...html.matchAll(/\s(?:href|src)="([^"]*)"/g)].map((m) => decodificar(m[1]));
        for (const m of html.matchAll(/\s(?:srcset|imagesrcset)="([^"]*)"/g)) urls.push(...decodificar(m[1]).split(', ').map((x) => x.split(' ')[0]));
        for (const u of urls) {
          if (!u.startsWith('/') && !u.startsWith('#')) continue;
          const [ruta, ancla] = u.split('#');
          const destino = ruta || `/${archivo.replace(/index\.html$/, '')}`;
          if (!existsSync(path.join(sitios[cual], destino.endsWith('/') ? `${destino}index.html` : destino))) fallos.push(`${archivo} → ${u}`);
          else if (ancla && !porRuta.get(destino)?.includes(`id="${ancla}"`)) fallos.push(`${archivo} → ancla ${u}`);
        }
      }
      assert.deepEqual(fallos, []);
    });

    test('cada página tiene un h1, título y descripción propios, y nada en línea que la CSP bloquee', async () => {
      const titulos = new Set();
      for (const { archivo, html } of await paginas(sitios[cual])) {
        assert.equal(html.match(/<h1[\s>]/g)?.length, 1, archivo);
        const titulo = html.match(/<title>([^<]+)<\/title>/)[1];
        assert.ok(!titulos.has(titulo), `título repetido: ${titulo}`);
        titulos.add(titulo);
        assert.ok(html.match(/<meta name="description" content="([^"]{20,})"/), archivo);
        assert.doesNotMatch(html, /\sstyle="|<style|\son[a-z]+="|javascript:/i, archivo);
        const enLinea = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
        assert.deepEqual(enLinea, [GUION_INICIAL], archivo);
        for (const img of html.match(/<img\b[^>]*>/g)) assert.match(img, /\salt="/, `${archivo}: ${img}`);
        const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
        assert.equal(new Set(ids).size, ids.length, `ids repetidos en ${archivo}`);
        for (const a of html.match(/<a\b[^>]*target="_blank"[^>]*>/g) ?? []) assert.match(a, /rel="noopener noreferrer"/);
      }
    });
  });
}

test('sin los datos obligatorios el sitio queda fuera de Google y no inventa ninguno', async () => {
  const html = await readFile(path.join(sitios.real, 'index.html'), 'utf8');
  if (sitios.info.borrador) assert.match(html, /name="robots" content="noindex"/);
  const tienda = JSON.parse(await readFile(path.join(RAIZ, 'contenido', 'tienda.json'), 'utf8'));
  if (!tienda.whatsapp) {
    assert.doesNotMatch(html, /wa\.me/);
    assert.match(html, /Por confirmar/);
  }
});

test('la tienda completa se indexa, con sitemap, canónicas y ficha estructurada solo donde hay datos', async () => {
  const leer = (r) => readFile(path.join(sitios.completa, r), 'utf8');
  const [inicio, mapa, robots, completa, sinPrecio, proxima] = await Promise.all(['index.html', 'sitemap.xml', 'robots.txt', 'modelos/prueba-completa/index.html', 'modelos/prueba-peligrosa/index.html', 'modelos/prueba-proxima/index.html'].map(leer));
  assert.match(inicio, /content="index, follow/);
  assert.match(inicio, new RegExp(`rel="canonical" href="${DOMINIO}/"`));
  assert.match(robots, new RegExp(`Sitemap: ${DOMINIO}/sitemap.xml`));
  assert.equal(mapa.match(/<loc>/g).length, 9);
  const datos = (html) => [...html.matchAll(/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const ficha = datos(completa).find((d) => d['@type'] === 'Product');
  assert.equal(ficha.offers.price, 189900);
  assert.equal(ficha.offers.priceCurrency, 'COP');
  assert.equal(datos(sinPrecio).some((d) => d['@type'] === 'Product'), false);
  assert.equal(datos(proxima).some((d) => d['@type'] === 'Product'), false);
  assert.match(inicio, /Comprar ahora/);
  assert.match(inicio, /Comprar por WhatsApp/);
});

test('cada botón de compra abre WhatsApp con su producto', async () => {
  const html = await readFile(path.join(sitios.completa, 'modelos', 'index.html'), 'utf8');
  const enlaces = [...html.matchAll(/<a[^>]*href="(https:\/\/wa\.me\/[^"]+)"[^>]*data-compra[^>]*>/g)].map((m) => new URL(decodificar(m[1])));
  const productos = productosDePrueba();
  assert.equal(enlaces.length, productos.length);
  enlaces.forEach((u, i) => {
    assert.equal(u.pathname, `/${NUMERO}`);
    const texto = u.searchParams.get('text');
    assert.ok(texto.includes(productos[i].nombre), texto);
    assert.ok(texto.includes(`${DOMINIO}/modelos/${productos[i].slug}/`), texto);
    assert.equal(texto.includes('quiero comprar'), productos[i].estado === 'disponible');
  });
});

test('el contenido editable no puede inyectar HTML', async () => {
  for (const { archivo, html } of await paginas(sitios.completa)) {
    assert.doesNotMatch(html, /<script>alert|<img src=x|<b>negrita|"\sonload=/, archivo);
  }
});

test('la validación rechaza datos inválidos con mensajes claros', () => {
  const casos = [
    [{ whatsapp: '3001234' }, /código del país/], [{ url: 'http://sin-seguridad.co' }, /https/], [{ url: 'https://x.co/ruta' }, /sin rutas/],
    [{ instagram: 'a b"><script>' }, /instagram/], [{ correo: 'no-es-correo' }, /correo/],
  ];
  for (const [cambio, esperado] of casos) {
    const errores = [];
    validarTienda({ ...tiendaDePrueba(), ...cambio }, errores);
    assert.match(errores.join('\n'), esperado);
  }
  const conError = (cambio) => {
    const errores = [];
    validarProductos([{ ...productosDePrueba()[0], ...cambio }], path.join(sitios.contenido, 'fotos'), errores);
    return errores.join('\n');
  };
  assert.equal(conError({}), '');
  assert.match(conError({ slug: '../fuera' }), /slug/);
  assert.match(conError({ precio: '189.900' }), /precio/);
  assert.match(conError({ estado: 'oferta' }), /estado/);
  assert.match(conError({ fotos: [] , variantes: [] }), /al menos una foto/);
  assert.match(conError({ fotos: [{ archivo: '../tienda.json', alt: 'x' }], variantes: [] }), /no existe la foto/);
  assert.match(conError({ fotos: [{ archivo: 'foto-0.png', alt: '' }], variantes: [] }), /texto alt/);
});

test('precio y enlace de WhatsApp', () => {
  assert.equal(formatoPrecio(189900), '$ 189.900');
  assert.equal(enlaceWhatsapp({ whatsapp: '' }, 'hola'), '/#contacto');
  assert.equal(enlaceWhatsapp({ whatsapp: NUMERO }, 'a&b ñ'), `https://wa.me/${NUMERO}?text=a%26b%20%C3%B1`);
});

test('vercel.json está al día con las cabeceras de seguridad', async () => {
  assert.deepEqual(JSON.parse(await readFile(path.join(RAIZ, 'vercel.json'), 'utf8')), JSON.parse(JSON.stringify(vercel())));
  const csp = cabeceras()['Content-Security-Policy'];
  for (const regla of ["default-src 'none'", "frame-ancestors 'none'", "base-uri 'none'", 'upgrade-insecure-requests']) assert.ok(csp.includes(regla));
  assert.doesNotMatch(csp, /unsafe|\*/);
});

test('el servidor aplica las cabeceras, responde 404 y no sale de su carpeta', async () => {
  const servidor = await servir(sitios.completa, 0);
  const { port } = servidor.address();
  const pedir = (ruta, method = 'GET') => new Promise((ok, mal) => {
    const req = http.request({ host: '127.0.0.1', port, path: ruta, method }, (res) => { let datos = ''; res.on('data', (d) => { datos += d; }); res.on('end', () => ok({ estado: res.statusCode, cab: res.headers, datos })); });
    req.on('error', mal);
    req.end();
  });
  try {
    const inicio = await pedir('/');
    assert.equal(inicio.estado, 200);
    for (const c of ['content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'permissions-policy']) assert.ok(inicio.cab[c], c);
    assert.equal((await pedir('/no-existe/')).estado, 404);
    assert.equal((await pedir('/modelos')).estado, 308);
    assert.equal((await pedir('/', 'POST')).estado, 405);
    for (const r of ['/../package.json', '/..%2f..%2fpackage.json', '/%2e%2e/package.json', '/..%5c..%5cpackage.json']) {
      const res = await pedir(r);
      assert.ok([400, 404].includes(res.estado), `${r}: ${res.estado}`);
      assert.doesNotMatch(res.datos, /"name": "chemy"/);
    }
  } finally {
    servidor.close();
  }
});
