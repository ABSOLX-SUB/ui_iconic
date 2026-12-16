export function bindScrollNavigation(nav, signal) {
  let lastY = Math.max(0, window.scrollY), travel = 0, direction = 0, frame = 0;
  nav.classList.add('h-scroll-nav');
  const show = () => { nav.classList.remove('h-scroll-hidden'); nav.inert = false; };
  const update = () => {
    frame = 0;
    const y = Math.max(0, window.scrollY), delta = y - lastY;
    lastY = y;
    nav.classList.toggle('h-scroll-surface', y > 80);
    if (y < 80 || nav.classList.contains('h-menu-open') || nav.querySelector(':focus-visible')) {
      show(); travel = 0; return;
    }
    if (Math.abs(delta) < 1) return;
    const next = Math.sign(delta);
    travel = next === direction ? travel + Math.abs(delta) : Math.abs(delta);
    direction = next;
    if (travel < 12) return;
    if (next < 0) show();
    else {
      nav.querySelectorAll('details[open]').forEach(menu => menu.open = false);
      nav.classList.add('h-scroll-hidden'); nav.inert = true;
    }
    travel = 0;
  };
  window.addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(update); }, {signal, passive:true});
  // Keyboard users can bring the header back before tabbing into it.
  document.addEventListener('keydown', event => { if (event.key === 'Tab') show(); }, {signal});
  nav.addEventListener('focusin', show, {signal});
  update();
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame); nav.inert = false;
    nav.classList.remove('h-scroll-nav','h-scroll-hidden','h-scroll-surface');
  }, {once:true});
}
