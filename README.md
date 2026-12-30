# CHEMY

Tienda de gafas deportivas y accesorios de marca propia. Es un sitio estático: no tiene base de datos, panel de administración ni claves que proteger. Las compras se cierran por WhatsApp.

## Verla en tu computador

Necesitas [Node.js](https://nodejs.org) 20.9 o superior.

```
npm install
npm run dev
```

Abre http://localhost:4173. Al guardar un cambio en `contenido/` o `fuente/`, el sitio se vuelve a generar; recarga la página para verlo.

| Comando | Qué hace |
| --- | --- |
| `npm run build` | Genera el sitio en `dist/` y lista los datos que faltan |
| `npm run dev` | Sirve el sitio y lo regenera con cada cambio |
| `npm run preview` | Sirve el sitio con las mismas cabeceras de seguridad que en producción |
| `npm test` | Ejecuta las pruebas automáticas |

## Completar los datos

Todo se edita en dos archivos. Si un dato tiene un formato incorrecto, `npm run build` se detiene y explica qué corregir.

### `contenido/tienda.json`

| Campo | Ejemplo de formato |
| --- | --- |
| `url` | `https://tudominio.com`, sin barra final |
| `whatsapp` | Código del país y número: `57` seguido de los 10 dígitos |
| `instagram` | Solo el usuario, sin la dirección completa |
| `correo`, `ciudad`, `horario` | Opcionales; si quedan vacíos no aparecen |
| `portada` | Foto principal opcional: archivo de `contenido/fotos/` y su descripción |
| `legal` | Razón social, NIT, dirección, teléfono, correo de datos personales y fecha de vigencia |
| `envios` | Tiempo de entrega, costo y transportadora |

Lo que esté vacío se muestra como «Por confirmar» o no aparece. Nunca se rellena con datos inventados.

### `contenido/productos.json`

Los nombres CHEMY Uno, Dos y Tres son provisionales. Para poner a la venta un modelo:

1. Copia sus fotos en `contenido/fotos/`. Lo ideal son 4 a 6 por modelo, de 1600 px o más de ancho.
2. Completa su ficha:

```json
{
  "slug": "nombre-en-la-direccion-web",
  "nombre": "Nombre del modelo",
  "estado": "disponible",
  "destacado": true,
  "precio": null,
  "resumen": "Una frase corta.",
  "descripcion": "Un párrafo.",
  "caracteristicas": ["Solo lo que puedas comprobar"],
  "accesorios": ["Lo que de verdad incluye"],
  "variantes": [{ "nombre": "Negro", "foto": 0 }, { "nombre": "Dorado", "agotada": true }],
  "fotos": [{ "archivo": "modelo-frente.jpg", "alt": "Descripción de la foto" }]
}
```

- `estado`: `disponible`, `agotado` o `proximamente`.
- `precio`: número en pesos, sin puntos ni símbolo. Con `null` se muestra que el precio se consulta.
- `foto` en una variante: posición de su foto en la lista, empezando por 0.

Los botones cambian solos: mientras nada esté disponible dicen «Avísame» y «Ver modelos»; con un modelo disponible pasan a «Comprar» y «Comprar ahora». Cada mensaje de WhatsApp ya incluye el modelo y la variante elegida.

## Publicar

`vercel.json` ya está configurado para Vercel: importa el repositorio y publica. `npm run build` también genera `dist/_headers` para alojamientos que usan ese formato, como Netlify o Cloudflare Pages (comando `npm run build`, carpeta `dist`).

Mientras falten datos esenciales, el sitio pide a Google que no lo indexe. Al completarlos y volver a publicar, se activan solos la indexación, el mapa del sitio y los datos estructurados de producto.

Antes de abrir la tienda, haz que un abogado revise los textos de `fuente/plantillas/legales.mjs`.

## Seguridad

- Las cabeceras (CSP, HSTS, protección contra incrustación y otras) se definen en `herramientas/cabeceras.mjs`. No edites `vercel.json` a mano: se genera desde ahí.
- El sitio no guarda datos de clientes ni usa cookies ni servicios de terceros. El enlace de WhatsApp abre la conversación en WhatsApp.
- Activa la verificación en dos pasos en GitHub, en el alojamiento y en el proveedor del dominio. Ningún sitio es imposible de atacar, y esas cuentas son la puerta principal.

## Estructura

```
contenido/      Datos y fotos que edita la tienda
marca/          Logo original, sin modificar
fuente/         Plantillas, estilos, scripts y tipografía
herramientas/   Generador del sitio y servidor local
pruebas/        Pruebas automáticas
```

La tipografía es Saira, con licencia SIL Open Font License (`fuente/tipografia/OFL.txt`).
