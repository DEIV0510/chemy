// Tienda ficticia y completa para probar todos los estados. Nada de esto se publica.
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

export const NUMERO = '570000000000';
export const DOMINIO = 'https://prueba.example';

const foto = (tono, forma) => {
  const cuerpo = [`<path d="M200 420h380l-40 210-150 60-150-90z"/><path d="M1000 420H620l40 210 150 60 150-90z"/><path d="M560 440h80v24h-80z"/>`, '<path d="M180 400h840l-60 240-300 40-60-90-60 90-300-40z"/>', '<circle cx="400" cy="540" r="170"/><circle cx="800" cy="540" r="170"/><path d="M560 500h80v24h-80z"/>'][forma];
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1200 900"><rect width="1200" height="900" fill="#e9e6e0"/><g fill="${tono}">${cuerpo}</g><text x="600" y="830" font-family="Arial" font-size="42" text-anchor="middle" fill="#777">IMAGEN DE PRUEBA</text></svg>`);
};

export const productosDePrueba = () => [
  {
    slug: 'prueba-completa', nombre: 'Prueba Completa', estado: 'disponible', destacado: true, precio: 189900,
    resumen: 'Ficha con todos los datos.', descripcion: 'Texto de prueba para revisar la ficha completa.',
    caracteristicas: ['Característica uno', 'Característica dos', 'Característica tres', 'Característica cuatro'],
    accesorios: ['Paño', 'Funda', 'Estuche'],
    variantes: [{ nombre: 'Negro & dorado', foto: 0 }, { nombre: 'Azul', foto: 1 }, { nombre: 'Rojo', agotada: true }],
    fotos: [0, 1, 2].map((i) => ({ archivo: `foto-${i}.png`, alt: `Imagen de prueba ${i + 1}` })),
  },
  {
    slug: 'prueba-peligrosa', nombre: '"><script>alert(1)</script>', estado: 'disponible', destacado: true, precio: null,
    resumen: '<img src=x onerror=alert(1)>', descripcion: '</script><script>alert(2)</script>', caracteristicas: ['<b>negrita</b>'], accesorios: [], variantes: [],
    fotos: [{ archivo: 'foto-2.png', alt: '" onload="alert(3)' }],
  },
  { slug: 'prueba-agotada', nombre: 'Prueba Agotada', estado: 'agotado', destacado: true, precio: 99000, resumen: 'Sin unidades.', descripcion: '', caracteristicas: [], accesorios: [], variantes: [], fotos: [{ archivo: 'foto-1.png', alt: 'Imagen de prueba' }] },
  { slug: 'prueba-proxima', nombre: 'Prueba Próxima', estado: 'proximamente', destacado: false, precio: null, resumen: 'Aún sin fotos.', descripcion: '', caracteristicas: [], accesorios: [], variantes: [], fotos: [] },
];

export const tiendaDePrueba = () => ({
  url: DOMINIO, whatsapp: '+57 000 000 0000', instagram: '@prueba.chemy', correo: 'hola@prueba.example', ciudad: 'Bogotá', horario: 'Lunes a sábado',
  portada: { foto: '', alt: '' },
  legal: { razonSocial: 'Empresa de Prueba', nit: '000.000.000-0', direccion: 'Calle 0 # 0-0', telefono: '000 000 0000', correoDatos: 'datos@prueba.example', vigencia: '1 de enero de 2027' },
  envios: { tiempoEntrega: '2 a 5 días hábiles', costo: 'Según la ciudad', transportadora: '' },
});

export async function crearTienda({ tienda = tiendaDePrueba(), productos = productosDePrueba() } = {}) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'chemy-prueba-'));
  await mkdir(path.join(dir, 'fotos'));
  await Promise.all([['#14284f', 0], ['#7a1d12', 1], ['#1b1b1b', 2]].map(([tono, i]) => sharp(foto(tono, i)).png().toFile(path.join(dir, 'fotos', `foto-${i}.png`))));
  await writeFile(path.join(dir, 'tienda.json'), JSON.stringify(tienda));
  await writeFile(path.join(dir, 'productos.json'), JSON.stringify(productos));
  return dir;
}
