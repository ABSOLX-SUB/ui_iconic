// Adapted from the user-supplied Metaball Loader by Louis Studios.
// Original ring geometry, bead solver, and smooth-minimum shader retained.
// Vanilla JavaScript lifecycle for the ICORENIC API example.
export const LOOP = 12
const LAPS = 2.5
// A density wave rides the ring a little slower than the beads: where it
// crowds them they fuse into a chain, where it thins them out they pinch apart.
const CROWD = 0.12
const CROWD_LAPS = 0.5
const CROWD_AT = -1.96
const TAU = Math.PI * 2

// The track: a tilted ellipse. Units are scene units, the canvas half-size is VIEW units.
const RING = { x: 0.0115, y: -0.0004, a: 0.9542, b: 0.5154, tilt: -0.7719 }
const RING_RMS = Math.sqrt((RING.a * RING.a + RING.b * RING.b) / 2)
const VIEW = 1.25
// Beads swell on the long sides of the ring and shrink where it turns tightly,
// so they crowd and fuse at the two ends and pinch apart along the sides.
const SWELL = 0.57

// Bead states at t = 0, fitted to the reference still, in ring order.
// ring angle, radial offset, size, aspect (along the path), tilt off the path,
// and the neck radius this bead shares with the bead before it.
// prettier-ignore
const START = [
  -2.8303, -0.0083, 0.2219, 1.0739, -0.3467, 0.14,
  -2.0853,  0.0182, 0.2663, 1.1087,  0.0849, 0.1417,
  -1.3366, -0.0178, 0.2831, 1.0344,  0.3093, 0.2817,
  -0.5366,  0.0082, 0.2022, 1.2797,  0.9439, 0.1433,
   0.3029, -0.001,  0.1912, 1.436,  -0.4578, 0.135,
   1.0609, -0.0002, 0.2401, 1.1389, -0.3306, 0.1183,
   1.7501, -0.002,  0.2661, 1.1877,  0.0899, 0.1317,
   2.5108,  0.0052, 0.242,  1.1876,  0.0444, 0.1383,
]
const N = START.length / 6

function pathSpeed(th) {
  return Math.hypot(RING.a * Math.sin(th), RING.b * Math.cos(th)) / RING_RMS
}

// A gentle periodic drift that passes through `at0` when t = 0.
// k = whole cycles per loop, so the loop never shows a seam.
function wave(at0, mean, amp, k, flip) {
  const c = Math.max(amp, Math.abs(at0 - mean) * 1.05)
  const s = Math.asin(Math.max(-1, Math.min(1, (at0 - mean) / c)))
  return { m: mean, c, k, p: flip ? Math.PI - s : s }
}
const waveAt = (w, ph) => w.m + w.c * Math.sin(w.k * ph + w.p)

// Deterministic pseudo-random numbers so every mount moves the same way.
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}


const BEADS = (() => {
  const r = rng(7)
  const out = []
  for (let i = 0; i < N; i++) {
    const [th, rho, size, aspect, turn, neck] = START.slice(i * 6, i * 6 + 6)
    const drift = [1, 2, 3].map((k) => ({ a: (0.01 + r() * 0.02) / k, k, p: r() * TAU }))
    // Undo the density wave so the bead sits exactly at its fitted angle at t = 0.
    let u = th
    for (let n = 0; n < 24; n++) {
      u -= (u + CROWD * Math.sin(u - CROWD_AT) - th) / (1 + CROWD * Math.cos(u - CROWD_AT))
    }
    out.push({
      th: u,
      base: size / Math.pow(pathSpeed(th), SWELL),
      drift,
      rho: wave(rho, 0, 0.012, 1 + Math.floor(r() * 2), r() < 0.5),
      breath: wave(1, 1, 0.05, 1 + Math.floor(r() * 3), r() < 0.5),
      aspect: wave(aspect, Math.max(1.08, (aspect + 1.02) / 2), 0.06, 1 + Math.floor(r() * 2), r() < 0.5),
      turn: wave(turn, 0, 0.15, 1, r() < 0.5),
      // Neck radius (scene units): thicker bridges linger longer before they snap.
      neck: wave(neck, Math.max(0.15, (neck + 0.12) / 2), 0.035, 1 + Math.floor(r() * 3), r() < 0.5),
    })
  }
  return out
})()

// Beads may squeeze into each other only this far (scene units) before they
// start to shove the bead ahead, so a crowd reads as a chain, never a tube.
const OVERLAP = 0.04
const CUSHION = 0.04
// Ring order, so each bead knows the one ahead of it.
const ORDER = BEADS.map((b, i) => [b.th, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1])

const TH = new Float64Array(N)
const SIZE = new Float64Array(N)
const ASP = new Float64Array(N)
const TURN = new Float64Array(N)
const RHO = new Float64Array(N)

/** Writes bead centres, axes and orientation for time t (seconds) into the arrays. */
function solveBeads(t, pos, rad, neck) {
  const ph = (TAU * (((t % LOOP) + LOOP) % LOOP)) / LOOP
  const tilt = RING.tilt + ph / 2
  const ct = Math.cos(tilt)
  const st = Math.sin(tilt)
  for (let i = 0; i < N; i++) {
    const b = BEADS[i]
    let u = b.th + LAPS * ph
    for (const d of b.drift) u += d.a * (Math.sin(d.k * ph + d.p) - Math.sin(d.p))
    TH[i] = u + CROWD * Math.sin(u - CROWD_AT - CROWD_LAPS * ph)
    SIZE[i] = b.base * waveAt(b.breath, ph)
    ASP[i] = Math.max(1, waveAt(b.aspect, ph))
    TURN[i] = waveAt(b.turn, ph)
    RHO[i] = waveAt(b.rho, ph)
  }
  // Soft collisions along the ring: a few relaxation passes, smooth in time.
  for (let pass = 0; pass < 4; pass++) {
    for (let n = 0; n < N; n++) {
      const i = ORDER[n]
      const j = ORDER[(n + 1) % N]
      const tj = TH[j] + (n === N - 1 ? TAU : 0) + Math.round((TH[i] - TH[j] - (n === N - 1 ? TAU : 0)) / TAU) * TAU
      const dx = (RING.a + RHO[j]) * Math.cos(tj) - (RING.a + RHO[i]) * Math.cos(TH[i])
      const dy = (RING.b + RHO[j]) * Math.sin(tj) - (RING.b + RHO[i]) * Math.sin(TH[i])
      const reach = (k, th) => {
        const s = SIZE[k] * Math.pow(pathSpeed(th), SWELL)
        const c = Math.cos(TURN[k])
        const sn = Math.sin(TURN[k])
        return s / Math.hypot(c / Math.sqrt(ASP[k]), sn * Math.sqrt(ASP[k]))
      }
      const deficit = reach(i, TH[i]) + reach(j, tj) - OVERLAP - Math.hypot(dx, dy)
      if (deficit <= -CUSHION) continue
      const push = deficit >= CUSHION ? deficit : ((deficit + CUSHION) * (deficit + CUSHION)) / (4 * CUSHION)
      const dth = push / (RING_RMS * pathSpeed((TH[i] + tj) / 2)) / 2
      TH[i] -= dth
      TH[j] += dth
    }
  }
  for (let i = 0; i < N; i++) {
    const th = TH[i]
    const lx = (RING.a + RHO[i]) * Math.cos(th)
    const ly = (RING.b + RHO[i]) * Math.sin(th)
    const tx = -RING.a * Math.sin(th)
    const ty = RING.b * Math.cos(th)
    const size = SIZE[i] * Math.pow(pathSpeed(th), SWELL)
    const ang = Math.atan2(st * tx + ct * ty, ct * tx - st * ty) + TURN[i]
    pos[i * 4] = RING.x + ct * lx - st * ly
    pos[i * 4 + 1] = RING.y + st * lx + ct * ly
    pos[i * 4 + 2] = Math.cos(ang)
    pos[i * 4 + 3] = Math.sin(ang)
    rad[i * 2] = size * Math.sqrt(ASP[i])
    rad[i * 2 + 1] = size / Math.sqrt(ASP[i])
    if (neck) neck[i] = waveAt(BEADS[i].neck, ph)
  }
}

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const frag = (derivatives) => `
${derivatives ? "#extension GL_OES_standard_derivatives : enable" : ""}
precision highp float;
uniform vec2 uRes;
uniform vec4 uBead[${N}];
uniform vec2 uAxis[${N}];
uniform float uNeck[${N}];
uniform vec4 uColor;

// Distance to a rotated ellipse (close to exact near the outline).
float ellipse(vec2 p, vec4 b, vec2 r) {
  vec2 d = p - b.xy;
  vec2 q = vec2(b.z * d.x + b.w * d.y, -b.w * d.x + b.z * d.y);
  float k0 = length(q / r);
  float k1 = length(q / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}

// Polynomial smooth minimum: a concave neck that pinches off cleanly.
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

void main() {
  float unit = ${VIEW.toFixed(4)} / (0.5 * uRes.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) * unit;
  p.y = -p.y;
  float d = ellipse(p, uBead[0], uAxis[0]);
  for (int i = 1; i < ${N}; i++) d = smin(d, ellipse(p, uBead[i], uAxis[i]), uNeck[i]);
  ${
    derivatives
      ? "float w = max(length(vec2(dFdx(d), dFdy(d))), 1e-6);"
      : "float w = unit;"
  }
  float a = clamp(0.5 - d / w, 0.0, 1.0);
  // Blue gradient: sky blue at the top left, deep brand blue at the bottom right,
  // with a soft light rim just inside the outline.
  vec2 uv = gl_FragCoord.xy / uRes;
  float g = clamp(uv.x * 0.45 + (1.0 - uv.y) * 0.55, 0.0, 1.0);
  vec3 sky = vec3(0.55, 0.82, 1.0), mid = vec3(0.12, 0.53, 0.96), deep = vec3(0.02, 0.24, 0.68);
  vec3 col = g < 0.5 ? mix(sky, mid, g * 2.0) : mix(mid, deep, (g - 0.5) * 2.0);
  float rim = 1.0 - smoothstep(0.0, 14.0 * w, -d);
  col = mix(col, vec3(0.86, 0.94, 1.0), rim * 0.35);
  gl_FragColor = vec4(col, 1.0) * (uColor.a * a);
}
`

export function metaballMarkup(){
  return '<button type="button" class="hd-metaball" data-api-metaball aria-label="Pause animation" aria-pressed="false" title="Pause animation"><canvas aria-hidden="true"></canvas></button>';
}

// Returns a disposer so changing API tabs never leaves an animation running.
export function mountApiMetaball(root){
  const host=root.querySelector('[data-api-metaball]');
  if(!host)return ()=>{};
  const canvas=host.querySelector('canvas');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const pos=new Float32Array(N*4),rad=new Float32Array(N*2),neck=new Float32Array(N);
  let gl,program,buffer,vertex,fragment,uniforms,ellipses;
  let raf=0,visible=false,paused=false,disposed=false,last=0,elapsed=0,px=0;
  const release=()=>{
    if(!gl)return;
    if(buffer)gl.deleteBuffer(buffer);
    if(program)gl.deleteProgram(program);
    if(vertex)gl.deleteShader(vertex);
    if(fragment)gl.deleteShader(fragment);
    buffer=program=vertex=fragment=null;
  };
  const fallback=()=>{
    release();gl=null;canvas.hidden=true;
    host.querySelector('svg')?.remove();
    host.insertAdjacentHTML('beforeend',`<svg viewBox="${-VIEW} ${-VIEW} ${VIEW*2} ${VIEW*2}" aria-hidden="true"><defs><linearGradient id="hd-metaball-blue" gradientUnits="userSpaceOnUse" x1="${-VIEW}" y1="${-VIEW}" x2="${VIEW}" y2="${VIEW}"><stop offset="0" stop-color="#8cd1ff"/><stop offset=".5" stop-color="#1f87f5"/><stop offset="1" stop-color="#053dad"/></linearGradient></defs>${Array.from({length:N},()=>'<ellipse fill="url(#hd-metaball-blue)"/>').join('')}</svg>`);
    ellipses=[...host.querySelectorAll('ellipse')];
  };
  const shader=(type,source)=>{
    const result=gl.createShader(type);
    if(!result)throw new Error('Shader unavailable');
    gl.shaderSource(result,source);gl.compileShader(result);
    if(!gl.getShaderParameter(result,gl.COMPILE_STATUS)){gl.deleteShader(result);throw new Error('Shader compilation failed');}
    return result;
  };
  const setup=()=>{
    try{
      gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
      if(!gl)throw new Error('WebGL unavailable');
      vertex=shader(gl.VERTEX_SHADER,VERT);
      fragment=shader(gl.FRAGMENT_SHADER,frag(!!gl.getExtension('OES_standard_derivatives')));
      program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Shader linking failed');
      gl.useProgram(program);
      buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      const attribute=gl.getAttribLocation(program,'aPos');
      gl.enableVertexAttribArray(attribute);gl.vertexAttribPointer(attribute,2,gl.FLOAT,false,0,0);
      uniforms=Object.fromEntries(['uRes','uBead','uAxis','uNeck','uColor'].map(key=>[key,gl.getUniformLocation(program,key)]));
      gl.clearColor(0,0,0,0);canvas.hidden=false;host.querySelector('svg')?.remove();ellipses=null;px=0;
    }catch{fallback();}
  };
  const render=()=>{
    solveBeads(elapsed,pos,rad,neck);
    if(gl&&!gl.isContextLost()){
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniforms.uRes,px,px);gl.uniform4fv(uniforms.uBead,pos);
      gl.uniform2fv(uniforms.uAxis,rad);gl.uniform1fv(uniforms.uNeck,neck);
      gl.uniform4f(uniforms.uColor,0,0,0,1);gl.drawArrays(gl.TRIANGLES,0,3);
    }else if(ellipses){
      ellipses.forEach((ellipse,i)=>{
        const x=pos[i*4],y=pos[i*4+1];
        ellipse.setAttribute('cx',x);ellipse.setAttribute('cy',y);
        ellipse.setAttribute('rx',rad[i*2]);ellipse.setAttribute('ry',rad[i*2+1]);
        ellipse.setAttribute('transform',`rotate(${Math.atan2(pos[i*4+3],pos[i*4+2])*180/Math.PI} ${x} ${y})`);
      });
    }
  };
  const resize=()=>{
    const next=Math.max(1,Math.round(host.clientWidth*Math.min(devicePixelRatio||1,2)));
    if(gl&&next!==px){px=next;canvas.width=canvas.height=px;gl.viewport(0,0,px,px);}
    render();
  };
  const frame=now=>{
    raf=0;if(disposed)return;
    if(last)elapsed+=Math.min(now-last,100)/1000;
    last=now;render();raf=requestAnimationFrame(frame);
  };
  const sync=()=>{
    cancelAnimationFrame(raf);raf=0;last=0;
    if(!disposed&&visible&&!document.hidden&&!paused&&!motion.matches)raf=requestAnimationFrame(frame);
    else render();
  };
  const toggle=()=>{
    paused=!paused;host.setAttribute('aria-pressed',String(paused));
    host.setAttribute('aria-label',paused?'Resume animation':'Pause animation');
    host.title=paused?'Resume animation':'Pause animation';sync();
  };
  const lost=e=>{e.preventDefault();fallback();resize();sync();};
  const restored=()=>{setup();resize();sync();};
  setup();resize();
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();},{threshold:0});
  const sizes=new ResizeObserver(resize);observer.observe(host);sizes.observe(host);
  host.addEventListener('click',toggle);document.addEventListener('visibilitychange',sync);motion.addEventListener('change',sync);
  canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restored);
  return ()=>{
    disposed=true;cancelAnimationFrame(raf);observer.disconnect();sizes.disconnect();release();
    host.removeEventListener('click',toggle);document.removeEventListener('visibilitychange',sync);motion.removeEventListener('change',sync);
    canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);
  };
}

