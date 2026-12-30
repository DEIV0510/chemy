// Ficha de producto: galería, ampliación y mensaje de WhatsApp con la variante elegida.
const $ = (s, n = document) => n.querySelector(s);
const $$ = (s, n = document) => [...n.querySelectorAll(s)];

const fotos = $$('[data-foto]').filter((n) => n.matches('.galeria__foto'));
const tiras = $$('[data-tira]');
const lupa = $('[data-lupa]');
let actual = 0;

function mostrar(i) {
  if (!fotos.length) return;
  actual = (i + fotos.length) % fotos.length;
  fotos.forEach((f, k) => { f.hidden = k !== actual; });
  tiras.forEach((t, k) => t.setAttribute('aria-pressed', String(k === actual)));
  tiras[actual]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (lupa?.open) pintarLupa();
}
tiras.forEach((t, i) => t.addEventListener('click', () => mostrar(i)));

if (lupa) {
  const img = $('[data-lupa-img]', lupa);
  const lienzo = $('[data-lupa-lienzo]', lupa);
  const zoom = $('[data-lupa-zoom]', lupa);

  const acercar = (si, x = 0.5, y = 0.5) => {
    lupa.classList.toggle('lupa--cerca', si);
    zoom.setAttribute('aria-pressed', String(si));
    zoom.textContent = si ? 'Alejar' : 'Acercar';
    if (si) lienzo.scrollTo((lienzo.scrollWidth - lienzo.clientWidth) * x, (lienzo.scrollHeight - lienzo.clientHeight) * y);
  };
  function abrir() {
    lupa.showModal();
    pintarLupa();
  }
  fotos.forEach((f) => f.addEventListener('click', (e) => {
    e.preventDefault();
    abrir();
  }));
  img.addEventListener('click', (e) => {
    const c = img.getBoundingClientRect();
    acercar(!lupa.classList.contains('lupa--cerca'), (e.clientX - c.left) / c.width, (e.clientY - c.top) / c.height);
  });
  zoom.addEventListener('click', () => acercar(!lupa.classList.contains('lupa--cerca')));
  $$('[data-lupa-ir]', lupa).forEach((b) => b.addEventListener('click', () => mostrar(actual + Number(b.dataset.lupaIr))));
  $('[data-lupa-cerrar]', lupa).addEventListener('click', () => lupa.close());
  lupa.addEventListener('close', () => {
    acercar(false);
    fotos[actual].focus();
  });
  lupa.addEventListener('keydown', (e) => {
    if (lupa.classList.contains('lupa--cerca')) return;
    if (e.key === 'ArrowRight') mostrar(actual + 1);
    if (e.key === 'ArrowLeft') mostrar(actual - 1);
  });
}

function pintarLupa() {
  const img = $('[data-lupa-img]', lupa);
  img.src = fotos[actual].href;
  img.alt = $('img', fotos[actual]).alt;
}

// La variante elegida viaja en el mensaje de cada botón de compra.
$$('input[name="variante"]').forEach((radio) => radio.addEventListener('change', () => {
  for (const enlace of $$('[data-compra]')) {
    if (!enlace.href.startsWith('https://wa.me/')) continue;
    const url = new URL(enlace.href);
    url.search = `?text=${encodeURIComponent(enlace.dataset.plantilla.replace('{cual}', `${enlace.dataset.producto} (${radio.value})`))}`;
    enlace.href = url.href;
  }
  if (radio.dataset.foto !== undefined) mostrar(Number(radio.dataset.foto));
}));
