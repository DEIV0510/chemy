// Servidor local con las mismas cabeceras y compresión que en producción. Solo escucha en este equipo.
import { createServer } from 'node:http';
import { watch } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { brotliCompressSync, constants } from 'node:zlib';
import { cabeceras, CACHE_ACTIVOS } from './cabeceras.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const TEXTO = /text|javascript|xml|json/;

export function servir(dir, puerto) {
  const base = path.resolve(dir);
  const comprimidos = new Map();
  const servidor = createServer(async (req, res) => {
    const seguridad = cabeceras({ local: true });
    const responder = (estado, datos, extra = {}) => { res.writeHead(estado, { ...seguridad, ...extra }); res.end(req.method === 'HEAD' ? undefined : datos); };
    if (req.method !== 'GET' && req.method !== 'HEAD') return responder(405, '', { Allow: 'GET, HEAD' });
    let ruta;
    try { ruta = decodeURIComponent(new URL(req.url, 'http://local').pathname); } catch { return responder(400, ''); }
    let archivo = path.join(base, ruta);
    if (ruta.includes('\0') || (archivo !== base && !archivo.startsWith(base + path.sep))) return responder(400, '');
    let estado = 200;
    try {
      if ((await stat(archivo)).isDirectory()) {
        if (!ruta.endsWith('/')) return responder(308, '', { Location: `${ruta}/` });
        archivo = path.join(archivo, 'index.html');
        await stat(archivo);
      }
    } catch { estado = 404; archivo = path.join(base, '404.html'); }
    try {
      let datos = await readFile(archivo);
      const tipo = TIPOS[path.extname(archivo)] ?? 'application/octet-stream';
      const extra = { 'Content-Type': tipo, 'Cache-Control': ruta.startsWith('/activos/') && estado === 200 ? CACHE_ACTIVOS : 'no-cache' };
      if (TEXTO.test(tipo) || tipo === 'image/svg+xml') {
        extra.Vary = 'Accept-Encoding';
        if (/\bbr\b/.test(req.headers['accept-encoding'] ?? '')) {
          const clave = `${archivo}:${datos.length}:${(await stat(archivo)).mtimeMs}`;
          if (!comprimidos.has(clave)) comprimidos.set(clave, brotliCompressSync(datos, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }));
          datos = comprimidos.get(clave);
          extra['Content-Encoding'] = 'br';
        }
      }
      responder(estado, datos, { ...extra, 'Content-Length': datos.length });
    } catch { responder(500, ''); }
  });
  return new Promise((listo, error) => { servidor.once('error', error); servidor.listen(puerto, '127.0.0.1', () => listo(servidor)); });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { construir } = await import('./construir.mjs');
  const puerto = Number(process.env.PORT) || 4173;
  await construir().catch((e) => { console.error(e.message); process.exit(1); });
  await servir(path.join(RAIZ, 'dist'), puerto);
  console.log(`\nAbre http://localhost:${puerto}`);
  if (process.argv.includes('--vigilar')) {
    let espera;
    const rehacer = () => {
      clearTimeout(espera);
      // Las plantillas se cargan una vez por proceso: se construye en uno nuevo para tomar los cambios.
      espera = setTimeout(async () => {
        const { spawn } = await import('node:child_process');
        spawn(process.execPath, [path.join(RAIZ, 'herramientas', 'construir.mjs')], { stdio: 'inherit' });
      }, 150);
    };
    for (const d of ['contenido', 'fuente', 'marca']) watch(path.join(RAIZ, d), { recursive: true }, rehacer);
  }
}
