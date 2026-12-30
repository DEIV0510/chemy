// Arte facetado de marca: láminas de metal trianguladas, generadas con semilla fija.
// Es ornamento abstracto; nunca representa ni sustituye la fotografía de un producto.
const RAMPA = [
  [0.0, [6, 5, 4]], [0.3, [24, 17, 7]], [0.48, [74, 47, 8]], [0.62, [126, 83, 13]],
  [0.76, [179, 130, 34]], [0.88, [218, 169, 64]], [0.96, [246, 217, 138]], [1.0, [255, 244, 206]],
];

function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function color(t) {
  const v = limitar(t);
  for (let i = 1; i < RAMPA.length; i++) {
    if (v <= RAMPA[i][0]) {
      const [t0, c0] = RAMPA[i - 1];
      const [t1, c1] = RAMPA[i];
      const k = (v - t0) / (t1 - t0);
      return '#' + c0.map((c, j) => Math.round(c + (c1[j] - c) * k).toString(16).padStart(2, '0')).join('');
    }
  }
  return '#fff4ce';
}

function circunscrita([ax, ay], [bx, by], [cx, cy]) {
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(d) < 1e-9) return { x: 0, y: 0, r2: Infinity };
  const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
  const x = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
  const y = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
  return { x, y, r2: (ax - x) ** 2 + (ay - y) ** 2 };
}

// Triangulación de Delaunay (Bowyer-Watson).
function triangular(puntos) {
  const n = puntos.length;
  const M = 1e5;
  const p = [...puntos, [-M, -M], [M, -M], [0, M]];
  let tri = [{ v: [n, n + 1, n + 2], c: circunscrita(p[n], p[n + 1], p[n + 2]) }];
  for (let i = 0; i < n; i++) {
    const [x, y] = p[i];
    const bordes = new Map();
    tri = tri.filter((t) => {
      if ((x - t.c.x) ** 2 + (y - t.c.y) ** 2 >= t.c.r2) return true;
      for (const [a, b] of [[t.v[0], t.v[1]], [t.v[1], t.v[2]], [t.v[2], t.v[0]]]) {
        const clave = a < b ? `${a}-${b}` : `${b}-${a}`;
        bordes.set(clave, bordes.has(clave) ? null : [a, b]);
      }
      return false;
    });
    for (const borde of bordes.values()) {
      if (borde) tri.push({ v: [...borde, i], c: circunscrita(p[borde[0]], p[borde[1]], p[i]) });
    }
  }
  return tri.map((t) => t.v).filter((v) => v.every((i) => i < n));
}

const PUNTOS = {
  // Abanico: hojas que nacen de un punto, como la melena.
  melena(r, w, h) {
    const o = [w * 0.86, h * 0.98];
    const lista = [o];
    const largo = Math.hypot(w, h) * 1.25;
    for (let anillo = 1; anillo <= 4; anillo++) {
      const cuantos = 7 + anillo * 2;
      for (let i = 0; i <= cuantos; i++) {
        const ang = Math.PI * (0.92 + (i / cuantos) * 0.78) + (r() - 0.5) * 0.09;
        const rad = largo * (anillo / 4) ** 1.15 * (0.86 + r() * 0.2);
        lista.push([o[0] + Math.cos(ang) * rad, o[1] + Math.sin(ang) * rad]);
      }
    }
    return lista;
  },
  // Cuchillas: láminas largas en diagonal.
  cuchillas(r, w, h) {
    const lista = [];
    const pasos = 9;
    for (let i = -2; i <= pasos + 2; i++) {
      for (let j = 0; j <= 3; j++) {
        const t = j / 3;
        const x = (i / pasos) * w * 1.3 - t * w * 0.42 + (r() - 0.5) * w * 0.07 + w * 0.12;
        lista.push([x, -h * 0.08 + t * h * 1.16 + (r() - 0.5) * h * 0.16]);
      }
    }
    return lista;
  },
  // Malla: facetas amplias, como el rostro.
  malla(r, w, h) {
    const lista = [];
    const cols = Math.max(4, Math.round((w / h) * 5));
    const filas = Math.max(4, Math.round((h / w) * 5));
    for (let i = -1; i <= cols + 1; i++) {
      for (let j = -1; j <= filas + 1; j++) {
        lista.push([((i + (j % 2 ? 0.5 : 0) + (r() - 0.5) * 0.72) / cols) * w, ((j + (r() - 0.5) * 0.72) / filas) * h]);
      }
    }
    return lista;
  },
};

/**
 * @param {{trazo:'melena'|'cuchillas'|'malla',semilla:number,ancho:number,alto:number,luz:[number,number],brillo?:number,radio?:number,base?:number}} o
 */
export function facetas({ trazo, semilla, ancho: w, alto: h, luz, brillo = 1, radio = 0.75, base = 0.1 }) {
  const r = azar(semilla);
  const puntos = PUNTOS[trazo](r, w, h);
  const z = puntos.map(() => (r() - 0.5) * Math.min(w, h) * 0.34);
  const foco = [luz[0] * w, luz[1] * h];
  const alcance = Math.hypot(w, h) * radio;
  const direccion = [-0.46, -0.62, 0.64];
  const caras = triangular(puntos).map((v) => {
    const [a, b, c] = v.map((i) => [...puntos[i], z[i]]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const s = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let normal = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]];
    const mod = Math.hypot(...normal) || 1;
    normal = normal.map((k) => (k / mod) * (normal[2] < 0 ? -1 : 1));
    const difusa = limitar(normal[0] * direccion[0] + normal[1] * direccion[1] + normal[2] * direccion[2]);
    const centro = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
    const caida = limitar(1 - Math.hypot(centro[0] - foco[0], centro[1] - foco[1]) / alcance) ** 1.35;
    const tono = base + brillo * caida * (0.18 + 0.95 * difusa ** 1.7);
    return { pts: [a, b, c], color: color(tono) };
  });
  const fuera = ({ pts }) => pts.every((p) => p[0] < 0) || pts.every((p) => p[0] > w) || pts.every((p) => p[1] < 0) || pts.every((p) => p[1] > h);
  const trazos = caras.filter((cara) => !fuera(cara)).map(({ pts, color: c }) =>
    `<path fill="${c}" stroke="${c}" d="M${pts.map((p) => `${Math.round(p[0])} ${Math.round(p[1])}`).join('L')}z"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"><rect width="${w}" height="${h}" fill="#060504"/><g stroke-width=".8" stroke-linejoin="round">${trazos.join('')}</g></svg>`;
}
