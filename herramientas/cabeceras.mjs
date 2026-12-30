// Única fuente de las cabeceras de seguridad: las usan el servidor local, vercel.json y _headers.
import { createHash } from 'node:crypto';

// Decide antes de pintar si toca mostrar la entrada. Va en línea y se autoriza por su huella.
export const GUION_INICIAL =
  "(function(d){d.classList.add('js');try{if(!sessionStorage.getItem('chemy')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('entrada');sessionStorage.setItem('chemy','1')}catch(e){}})(document.documentElement)";

const sha = createHash('sha256').update(GUION_INICIAL).digest('base64');

const politica = [
  "default-src 'none'",
  `script-src 'self' 'sha256-${sha}'`,
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
];

export const cabeceras = ({ local = false } = {}) => ({
  'Content-Security-Policy': [...politica, ...(local ? [] : ['upgrade-insecure-requests'])].join('; '),
  ...(local ? {} : { 'Strict-Transport-Security': 'max-age=63072000; includeSubDomains' }),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'accelerometer=(), camera=(), geolocation=(), gyroscope=(), microphone=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
});

export const CACHE_ACTIVOS = 'public, max-age=31536000, immutable';

export const vercel = () => ({
  $schema: 'https://openapi.vercel.sh/vercel.json',
  buildCommand: 'npm run build',
  outputDirectory: 'dist',
  framework: null,
  trailingSlash: true,
  headers: [
    { source: '/(.*)', headers: Object.entries(cabeceras()).map(([key, value]) => ({ key, value })) },
    { source: '/activos/(.*)', headers: [{ key: 'Cache-Control', value: CACHE_ACTIVOS }] },
  ],
});

// Formato _headers de Netlify y Cloudflare Pages.
export const archivoHeaders = () =>
  `/*\n${Object.entries(cabeceras()).map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n\n/activos/*\n  Cache-Control: ${CACHE_ACTIVOS}\n`;
