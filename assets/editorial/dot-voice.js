// "A familiar voice" card art: a quiet field of ink dots. Soft rings of sound spread from
// the centre, and a spoken line is traced through the field as darker, larger dots, with the
// crest of each ring touched in blue. Time-driven, pauses off screen, still for reduced motion.

const INK = '23,23,23', BLUE = '2,109,204';

export function dotVoiceMarkup() {
  return '<canvas class="proof-dots" aria-hidden="true"></canvas>';
}

export function mountDotVoice(root) {
  const canvas = root.querySelector('.proof-dots');
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, last = 0, t = 0, visible = false, W = 0, H = 0, dpr = 1;

  const resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (w && h && (w !== W || h !== H)) {W = canvas.width = w; H = canvas.height = h;}
  };

  const draw = () => {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const gap = 14 * dpr, cx = W / 2, cy = H / 2;
    const maxR = Math.hypot(W / 2, H / 2) * 0.82;
    const period = 2.4, speed = maxR / (period * 2.2);
    // Speech envelope: phrases with short pauses, so the line breathes like talk.
    const talk = Math.max(0, Math.sin(t * 0.9)) ** 0.6 * (0.55 + 0.45 * Math.sin(t * 3.7));
    const cols = Math.floor(W / gap), rows = Math.floor(H / gap);
    const ox = (W - (cols - 1) * gap) / 2, oy = (H - (rows - 1) * gap) / 2;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = ox + i * gap, y = oy + j * gap;
        const dx = x - cx, dy = (y - cy) * 1.25, d = Math.hypot(dx, dy);
        const fade = Math.max(0, 1 - d / maxR);
        if (fade <= 0) continue;
        // Rings: several fronts travel outward, each a soft gaussian band.
        let ring = 0;
        for (let k = 0; k < 3; k++) {
          const front = (((t + k * period * 0.73) % (period * 2.2)) * speed);
          const band = (d - front) / (9 * dpr);
          ring = Math.max(ring, Math.exp(-band * band) * (1 - front / maxR));
        }
        // The spoken line: dots near a moving waveform through the middle.
        const u = (x - cx) / (W * 0.42);
        const env = Math.max(0, 1 - u * u);
        const wy = cy + env * talk * H * 0.16 * (Math.sin(u * 7 + t * 5) * 0.6 + Math.sin(u * 15 - t * 7.5) * 0.4);
        const near = Math.exp(-(((y - wy) / (gap * 0.75)) ** 2)) * env;
        const r = dpr * (0.8 + ring * 1.4 + near * (1.2 + talk * 1.4));
        const a = 0.16 * fade + ring * 0.35 * fade + near * 0.75;
        ctx.fillStyle = ring > 0.55 && near < 0.3 ? `rgba(${BLUE},${Math.min(1, a + 0.15)})` : `rgba(${INK},${Math.min(1, a)})`;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
    // A small blue source dot, pulsing with the voice.
    ctx.fillStyle = `rgb(${BLUE})`;
    ctx.beginPath(); ctx.arc(cx, cy, dpr * (3.5 + talk * 1.5), 0, Math.PI * 2); ctx.fill();
  };

  const frame = (now) => {
    raf = 0;
    t += last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    draw();
    if (visible && !document.hidden && !motion.matches) raf = requestAnimationFrame(frame);
  };
  const run = () => {
    resize();
    if (motion.matches) {cancelAnimationFrame(raf); raf = 0; t = 1.4; draw(); return;}
    if (!raf && visible && !document.hidden) {last = 0; raf = requestAnimationFrame(frame);}
  };
  const io = new IntersectionObserver(([e]) => {visible = e.isIntersecting; if (!visible) {cancelAnimationFrame(raf); raf = 0;} run();});
  const ro = new ResizeObserver(() => {resize(); draw();});
  const onVis = () => run();
  document.addEventListener('visibilitychange', onVis);
  motion.addEventListener('change', run);
  io.observe(canvas); ro.observe(canvas);
  resize(); t = 1.4; draw();
  return () => {
    cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    motion.removeEventListener('change', run);
  };
}
