// Procesa el logo original y las fotos: AVIF y WebP en varios anchos, sin metadatos y con caché.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const VERSION = 6;
const huella = (...partes) => {
  const h = createHash('sha256');
  for (const p of partes) h.update(typeof p === 'string' || Buffer.isBuffer(p) ? p : JSON.stringify(p));
  return h.digest('hex').slice(0, 10);
};

export function crearProcesador({ cache, salida }) {
  const dirWeb = path.join(salida, 'activos', 'img');

  async function guardar(nombre, clave, ext, generar) {
    const archivo = `${nombre}.${clave}.${ext}`;
    const enCache = path.join(cache, archivo);
    await mkdir(cache, { recursive: true });
    await mkdir(dirWeb, { recursive: true });
    if (!existsSync(enCache)) await writeFile(enCache, await generar());
    await copyFile(enCache, path.join(dirWeb, archivo));
    return `/activos/img/${archivo}`;
  }

  /** Devuelve las versiones de una imagen; nunca amplía por encima del original salvo que se pida. */
  async function versiones(entrada, nombre, anchos, { calidad = 62 } = {}) {
    const buffer = Buffer.isBuffer(entrada) ? entrada : await readFile(entrada);
    const base = await sharp(buffer).rotate().toBuffer({ resolveWithObject: true });
    const { width, height } = base.info;
    const lista = [...new Set(anchos.map((a) => Math.min(a, width)))].sort((a, b) => a - b);
    const clave = huella(buffer, { calidad, VERSION });
    const formatos = { avif: [], webp: [] };
    await Promise.all(lista.flatMap((ancho) => [
      ['avif', (s) => s.avif({ quality: calidad, effort: 6 })],
      ['webp', (s) => s.webp({ quality: calidad + 16, effort: 6, alphaQuality: 80 })],
    ].map(async ([ext, codificar]) => {
      const url = await guardar(`${nombre}-${ancho}`, clave, ext, () => codificar(sharp(base.data).resize({ width: ancho })).toBuffer());
      formatos[ext].push({ ancho, url });
    })));
    for (const f of Object.values(formatos)) f.sort((a, b) => a.ancho - b.ancho);
    return { ancho: width, alto: height, ...formatos };
  }

  return { versiones, guardar };
}

// Recortes exactos sobre el logo original (1254 × 1254). Las proporciones no se tocan.
const RECORTES = {
  leon: { left: 316, top: 139, width: 612, height: 682 },
  palabra: { left: 217, top: 818, width: 822, height: 128 },
  completo: { left: 205, top: 139, width: 846, height: 972 },
};

/** Convierte el fondo negro del logo en transparencia conservando cada tono dorado. */
async function sinFondo(archivo, recorte, { desde = 44, hasta = 98, escala = 1 } = {}) {
  let img = sharp(archivo).extract(recorte);
  if (escala !== 1) {
    img = sharp(await img.toBuffer()).resize({ width: Math.round(recorte.width * escala), kernel: 'lanczos3' }).sharpen({ sigma: 0.8, m1: 0, m2: 1.1 });
  }
  const { data, info } = await img.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // La silueta se calcula sobre una copia suavizada para no arrastrar el grano de la textura del fondo.
  const suave = await sharp(data, { raw: info }).blur(1.3 * escala).raw().toBuffer();
  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
    const max = Math.max(suave[i], suave[i + 1], suave[i + 2]);
    const min = Math.min(suave[i], suave[i + 1], suave[i + 2]);
    // El oro tiene color incluso en sombra; la pared iluminada del fondo es parda y apagada.
    const metal = Math.max((max - min) * 1.3, max - 62);
    const t = Math.min(1, Math.max(0, (metal - desde) / (hasta - desde)));
    const a = t * t * (3 - 2 * t);
    // Sobre negro el resultado es idéntico al original: el color se compensa por la transparencia.
    const f = a > 0 ? 1 / Math.max(a, 0.35) : 0;
    rgba[j] = Math.min(255, data[i] * f);
    rgba[j + 1] = Math.min(255, data[i + 1] * f);
    rgba[j + 2] = Math.min(255, data[i + 2] * f);
    rgba[j + 3] = Math.round(a * 255);
  }
  return sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

export async function prepararMarca(archivo, procesador, salida) {
  const [leon, palabra, completo] = await Promise.all([
    sinFondo(archivo, RECORTES.leon, { escala: 1.8 }),
    sinFondo(archivo, RECORTES.palabra),
    sinFondo(archivo, RECORTES.completo),
  ]);
  const original = await readFile(archivo);
  const clave = huella(original, String(VERSION));
  const icono = async (lado, margen) => {
    const dentro = Math.round(lado * (1 - margen * 2));
    const pieza = await sharp(leon).resize({ width: dentro, height: dentro, fit: 'contain', background: '#0000' }).png().toBuffer();
    return sharp({ create: { width: lado, height: lado, channels: 3, background: '#050505' } }).composite([{ input: pieza }]).png({ compressionLevel: 9 }).toBuffer();
  };
  const [i32, i180, i192, i512] = await Promise.all([icono(32, 0.02), icono(180, 0.1), icono(192, 0.08), icono(512, 0.14)]);
  await Promise.all([
    writeFile(path.join(salida, 'favicon.ico'), ico(i32)),
    writeFile(path.join(salida, 'apple-touch-icon.png'), i180),
    writeFile(path.join(salida, 'icono-192.png'), i192),
    writeFile(path.join(salida, 'icono-512.png'), i512),
  ]);
  const social = await procesador.guardar('chemy-social', clave, 'jpg', async () => {
    const pieza = await sharp(completo).resize({ height: 520 }).toBuffer();
    return sharp({ create: { width: 1200, height: 630, channels: 3, background: '#050505' } }).composite([{ input: pieza }]).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  });
  // Silueta liviana para que el reflejo de luz solo caiga sobre el metal.
  const mascara = await procesador.guardar('silueta', clave, 'webp', async () => {
    const alfa = await sharp(leon).resize({ width: 306 }).extractChannel('alpha').toBuffer();
    const { width, height } = await sharp(alfa).metadata();
    return sharp({ create: { width, height, channels: 3, background: '#000' } }).joinChannel(alfa).webp({ quality: 1, alphaQuality: 45, effort: 6 }).toBuffer();
  });
  return {
    leon: await procesador.versiones(leon, 'leon', [420, 700, 1100], { calidad: 44 }),
    palabra: await procesador.versiones(palabra, 'chemy', [300, 600], { calidad: 58 }),
    completo: await procesador.versiones(completo, 'logo', [280, 560], { calidad: 50 }),
    social,
    mascara,
  };
}

// Contenedor ICO mínimo con un PNG de 32 px.
function ico(png) {
  const cab = Buffer.alloc(22);
  cab.writeUInt16LE(1, 2);
  cab.writeUInt16LE(1, 4);
  cab.writeUInt8(32, 6);
  cab.writeUInt8(32, 7);
  cab.writeUInt16LE(1, 10);
  cab.writeUInt16LE(32, 12);
  cab.writeUInt32LE(png.length, 14);
  cab.writeUInt32LE(22, 18);
  return Buffer.concat([cab, png]);
}
