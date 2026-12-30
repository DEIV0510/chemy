// Portada: progreso real de carga, viaje del león a su sitio y luz que sigue el puntero.
const raiz = document.documentElement;
const leon = document.querySelector('[data-leon]');
const linea = document.querySelector('[data-progreso]');
const principal = document.querySelector('.leon__img, .portada__img');

const imagenLista = principal?.decode ? principal.decode().catch(() => {}) : null;
// El reflejo espera a que el león esté pintado.
imagenLista?.then(() => leon?.classList.add('leon--visible'));

if (raiz.classList.contains('entrada')) {
  const tareas = [
    imagenLista,
    document.fonts?.ready,
  ].filter(Boolean);
  let hechas = 0;
  const avanzar = () => {
    hechas += 1;
    linea.style.transform = `scaleX(${Math.min(1, 0.15 + (0.85 * hechas) / tareas.length)})`;
  };
  tareas.forEach((t) => t.then(avanzar));
  // La página se abre en cuanto está lista; el límite evita esperar en conexiones lentas.
  await Promise.race([Promise.all(tareas), new Promise((r) => { setTimeout(r, 2200); })]);
  raiz.classList.add('entrada--lista');
  const terminar = () => raiz.classList.remove('entrada', 'entrada--lista');
  leon?.addEventListener('transitionend', (e) => { if (e.target === leon && e.propertyName === 'transform') terminar(); });
  setTimeout(terminar, 1300);
}

if (leon && matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
  const luz = leon.querySelector('.leon__luz');
  const portada = document.querySelector('[data-portada]');
  let destino = [50, 24];
  let actual = [50, 24];
  let activo = false;
  const paso = () => {
    actual = actual.map((v, i) => v + (destino[i] - v) * 0.09);
    luz.style.setProperty('--x', `${actual[0].toFixed(2)}%`);
    luz.style.setProperty('--y', `${actual[1].toFixed(2)}%`);
    if (Math.abs(actual[0] - destino[0]) + Math.abs(actual[1] - destino[1]) > 0.1) requestAnimationFrame(paso);
    else activo = false;
  };
  portada.addEventListener('pointermove', (e) => {
    const c = leon.getBoundingClientRect();
    destino = [((e.clientX - c.left) / c.width) * 100, ((e.clientY - c.top) / c.height) * 100];
    if (!activo) {
      activo = true;
      requestAnimationFrame(paso);
    }
  }, { passive: true });
}
