// Agent Space art, drawn in the page's own language: a thin ink voice line on white.
// It loops Listening (a soft ripple) → Thinking (three dots) → Speaking (a lively wave),
// and while speaking a plain caption chip shows the greeting in Sinhala, English or Tamil.
// Time-driven, pauses off screen, still for reduced motion; click to pause.

const PHASES = [
  {key: 'listen', label: 'Listening', length: 3},
  {key: 'think', label: 'Thinking', length: 1.6},
  {key: 'speak', label: 'Speaking', length: 3.6},
];
const LOOP = PHASES.reduce((s, p) => s + p.length, 0);
const WORDS = [
  {text: 'ආයුබෝවන්', lang: 'si'},
  {text: 'Hello, how can I help?', lang: 'en'},
  {text: 'வணக்கம்', lang: 'ta'},
];
const INK = '23,23,23', BLUE = '2,109,204';

export function voiceOrbMarkup() {
  return `<button type="button" class="hd-orb" data-voice-orb aria-label="Pause animation" aria-pressed="false" title="Pause animation">
<span class="hd-orb-say" aria-hidden="true"></span><canvas aria-hidden="true"></canvas><span class="hd-orb-state" aria-hidden="true"><i></i><b>Listening</b></span></button>`;
}

const ease = (x) => x * x * (3 - 2 * x);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

function phaseAt(t) {
  let x = t % LOOP;
  for (const p of PHASES) {
    if (x < p.length) return {...p, u: x / p.length};
    x -= p.length;
  }
  return {...PHASES[0], u: 0};
}

export function mountVoiceOrb(root) {
  const host = root.querySelector('[data-voice-orb]');
  if (!host) return () => {};
  const canvas = host.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const state = host.querySelector('.hd-orb-state b');
  const say = host.querySelector('.hd-orb-say');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, last = 0, t = 0, visible = false, paused = false, W = 0, H = 0, dpr = 1, phaseKey = '', turn = -1;
  let speak = 0, think = 0, listen = 1; // smoothed weights so phases glide

  const resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (w && h && (w !== W || h !== H)) {W = canvas.width = w; H = canvas.height = h;}
  };

  const wave = (x, amp, speed, seed) => {
    // Layered sines under a bell envelope: quiet at the ends, alive in the middle.
    const u = x / W, env = Math.pow(Math.sin(Math.PI * u), 1.6);
    const n = Math.sin(u * 13 + t * speed + seed) * 0.55 + Math.sin(u * 29 - t * speed * 1.7 + seed * 2) * 0.3 + Math.sin(u * 61 + t * speed * 2.6) * 0.15;
    return env * n * amp;
  };

  const draw = (dt = 1 / 60) => {
    if (!W) return;
    const ph = phaseAt(t), k = Math.min(1, dt * 5);
    speak += (Number(ph.key === 'speak') - speak) * k;
    think += (Number(ph.key === 'think') - think) * k;
    listen += (Number(ph.key === 'listen') - listen) * k;
    if (ph.key !== phaseKey) {
      phaseKey = ph.key; state.textContent = ph.label; host.dataset.phase = ph.key;
      if (ph.key === 'speak') {turn = (turn + 1) % WORDS.length; say.textContent = WORDS[turn].text; say.lang = WORDS[turn].lang;}
    }
    say.classList.toggle('is-in', ph.key === 'speak' && ph.u > 0.08 && ph.u < 0.9);

    ctx.clearRect(0, 0, W, H);
    const y0 = H * 0.5, lw = Math.max(1, 1.5 * dpr);

    // Hairline baseline with a few tick marks, like a timeline.
    ctx.strokeStyle = `rgba(${INK},.08)`; ctx.lineWidth = Math.max(1, dpr);
    ctx.beginPath(); ctx.moveTo(W * 0.04, y0); ctx.lineTo(W * 0.96, y0); ctx.stroke();
    for (let i = 0; i <= 12; i++) {
      const x = W * (0.04 + (0.92 * i) / 12);
      ctx.beginPath(); ctx.moveTo(x, y0 + H * 0.3); ctx.lineTo(x, y0 + H * (i % 3 ? 0.315 : 0.33)); ctx.stroke();
    }

    // The voice: one ink line, two faint echoes behind it.
    const amp = H * (0.035 * listen * (0.7 + 0.3 * Math.sin(t * 2)) + 0.3 * speak + 0.006 * think);
    const speed = 1.6 + speak * 4.5;
    const lines = [[`rgba(${INK},.12)`, 0.75, 2.1], [`rgba(${BLUE},.22)`, 0.88, 4.3], [`rgba(${INK},.92)`, 1, 0]];
    for (const [color, scale, seed] of lines) {
      ctx.strokeStyle = color; ctx.lineWidth = seed ? Math.max(1, dpr) : lw; ctx.lineJoin = ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = W * 0.04; x <= W * 0.96; x += 2 * dpr) {
        const y = y0 + wave(x, amp * scale, speed, seed);
        x === W * 0.04 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Thinking: three dots rise out of the line and bounce, then sink back.
    if (think > 0.02) {
      for (let i = 0; i < 3; i++) {
        const x = W / 2 + (i - 1) * H * 0.075;
        const hop = Math.max(0, Math.sin(t * 7 - i * 0.7)) * H * 0.06;
        ctx.fillStyle = `rgba(${i === 1 ? BLUE : INK},${0.9 * think})`;
        ctx.beginPath(); ctx.arc(x, y0 - H * 0.02 * think - hop * think, H * 0.018 * (0.6 + 0.4 * think), 0, Math.PI * 2); ctx.fill();
      }
    }

    // A small blue playhead travelling the line while speaking.
    if (speak > 0.02) {
      const px = W * (0.08 + 0.84 * ((t * 0.18) % 1));
      ctx.fillStyle = `rgba(${BLUE},${speak})`;
      ctx.beginPath(); ctx.arc(px, y0 + wave(px, amp, speed, 0), Math.max(2, 3 * dpr), 0, Math.PI * 2); ctx.fill();
    }
  };

  const frame = (now) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    t += dt; draw(dt);
    if (visible && !paused && !document.hidden && !motion.matches) raf = requestAnimationFrame(frame);
  };
  const run = () => {
    resize();
    if (motion.matches || paused) {
      cancelAnimationFrame(raf); raf = 0; last = 0;
      if (motion.matches) {t = PHASES[0].length + PHASES[1].length + 1.4; speak = 1; listen = think = 0;}
      draw(1); return;
    }
    if (!raf && visible && !document.hidden) {last = 0; raf = requestAnimationFrame(frame);}
  };
  const toggle = () => {
    paused = !paused;
    host.setAttribute('aria-pressed', String(paused));
    host.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    host.title = paused ? 'Play animation' : 'Pause animation';
    host.classList.toggle('is-paused', paused);
    run();
  };
  const io = new IntersectionObserver(([e]) => {visible = e.isIntersecting; if (!visible) {cancelAnimationFrame(raf); raf = 0;} run();});
  const ro = new ResizeObserver(() => {resize(); draw(0);});
  const onVis = () => run();
  host.addEventListener('click', toggle);
  document.addEventListener('visibilitychange', onVis);
  motion.addEventListener('change', run);
  io.observe(host); ro.observe(canvas);
  resize(); draw(0);

  return () => {
    cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
    host.removeEventListener('click', toggle);
    document.removeEventListener('visibilitychange', onVis);
    motion.removeEventListener('change', run);
  };
}
