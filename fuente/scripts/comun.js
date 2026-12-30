// Comportamiento compartido: encabezado, menú móvil y apariciones al hacer scroll.
const raiz = document.documentElement;
const cabecera = document.querySelector('[data-cabecera]');
const boton = document.querySelector('[data-menu]');
const menu = document.querySelector('[data-panel-menu]');
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

// Encabezado: transparente arriba, sólido al desplazarse.
let pendiente = false;
const pintar = () => {
  pendiente = false;
  cabecera.classList.toggle('solida', scrollY > 24);
};
addEventListener('scroll', () => {
  if (!pendiente) {
    pendiente = true;
    requestAnimationFrame(pintar);
  }
}, { passive: true });
pintar();

// Menú móvil.
const fondo = [document.querySelector('main'), document.querySelector('.pie'), document.querySelector('.flotante'), document.querySelector('.barra-compra')].filter(Boolean);
let cierre = 0;
function abrir(si) {
  clearTimeout(cierre);
  boton.setAttribute('aria-expanded', String(si));
  boton.querySelector('[data-menu-texto]').textContent = si ? 'Cerrar menú' : 'Abrir menú';
  fondo.forEach((n) => { n.inert = si; });
  if (si) {
    menu.hidden = false;
    menu.getBoundingClientRect();
  } else {
    cierre = setTimeout(() => { menu.hidden = true; }, quieto.matches ? 0 : 320);
  }
  raiz.classList.toggle('con-menu', si);
}
const abierto = () => boton.getAttribute('aria-expanded') === 'true';
boton.addEventListener('click', () => abrir(!abierto()));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) abrir(false); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && abierto()) {
    abrir(false);
    boton.focus();
  }
});
matchMedia('(min-width: 1000px)').addEventListener('change', (e) => { if (e.matches && abierto()) abrir(false); });

// Apariciones: solo se ocultan los bloques que aún no se ven, así nada depende del script para leerse.
if (!quieto.matches && 'IntersectionObserver' in window) {
  const observador = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      e.target.classList.remove('por-revelar');
      observador.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const nodo of document.querySelectorAll('[data-revelar]')) {
    if (nodo.getBoundingClientRect().top > innerHeight) {
      nodo.classList.add('por-revelar');
      observador.observe(nodo);
    }
  }
}

// Ficha en móvil: la barra de compra aparece solo cuando el botón principal ya no se ve.
const barra = document.querySelector('.barra-compra');
const compra = document.querySelector('.ficha__compra');
if (barra && compra && 'IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => barra.classList.toggle('fuera', e.isIntersecting)).observe(compra);
}
