// Native WebGL adaptation of the supplied OrbBloop idea. The supplied React
// excerpt omitted its shader and helpers; this renderer is an original shader.
// No microphone access: frequency data comes only from intentional preview audio.
export const ORB_PALETTES = [
  [[1,.39,.035],[.98,.25,.015],[1,.69,.35],[1,.99,.9]],
  [[.56,.15,1],[.43,.07,.96],[.77,.56,1],[.99,.97,1]],
  [[1,.81,.015],[1,.72,.005],[1,.92,.43],[1,1,.91]],
  [[.035,.76,.37],[.015,.65,.28],[.43,.91,.66],[.94,1,.94]]
];
const vertex = `attribute vec2 position; varying vec2 uv;
void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
const fragment = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 uv;
uniform float time,energy,loading,variant;
uniform vec3 mainColor,lowColor,midColor,highColor,bands;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float n=0.,a=.53;for(int i=0;i<4;i++){n+=noise(p)*a;p=p*2.03+vec3(3.1,1.7,2.4);a*=.5;}return n;}
void main(){
 // Each voice has its own flowing white-and-colour marbling, clipped to a circle.
 vec2 p=(uv-.5)*2.65;
 float edge=.94+energy*.025;
 float r=length(p)/edge;
 if(r>1.01){gl_FragColor=vec4(0.);return;}
 vec2 point=p/edge;
 float drift=time*.12;
 float angle=variant*2.39996+sin(drift*.45+variant)*.3;
 vec2 flow=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*point;
 float depth=sqrt(max(0.,1.-dot(point,point)));
 vec3 q=vec3(flow*1.65,depth*.7)+vec3(variant*3.7,drift*.45,drift*.65);
 float warp=fbm(q*1.25+vec3(drift*.3,0.,variant));
 float cloud=fbm(q+vec3(warp*1.8,warp*.9,0.));
 // Broad curls cross the entire orb; no shared white cap or flat colour half.
 float ribbon=sin(flow.x*3.5+flow.y*1.6+warp*6.5+drift+variant);
 float field=cloud*.6+.2+.22*ribbon;
 float cream=smoothstep(.40,.67,field+energy*.065+bands.y*.035);
 vec3 color=mix(lowColor,mainColor,.45+.45*depth);
 color=mix(color,midColor,smoothstep(.30,.55,field)*.55);
 color=mix(color,highColor,cream);
 float wisp=exp(-pow((field-.57)*18.,2.));
 color=mix(color,vec3(1.),wisp*.18);
 float loadingWash=loading*(.035+.035*sin(time*2.));
 color=mix(color,highColor,loadingWash);
 float alpha=1.-smoothstep(.994,1.008,r);
 gl_FragColor=vec4(color*alpha,alpha);
}`;

export function mountVoiceOrbs(root, cards){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const entries=cards.map((card,index)=>({card,index,canvas:card.querySelector('.v-orb-canvas'),visible:false,renderer:null,failed:false,energy:0,bands:[0,0,0],loading:0}));
 let frame=0,last=0,time=0,disposed=false;
 const paused=()=>document.hidden||reduced.matches||root.classList.contains('v-motion-paused')||root.classList.contains('h-motion-paused');
 function create(entry){
  if(!entry.canvas||entry.failed)return null;
  const gl=entry.canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});
  if(!gl){entry.failed=true;return null;}
  let program,buffer;const shaders=[];
  try{
   const compile=(type,code)=>{const s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('Orb shader unavailable');return s;};
   program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Orb shader unavailable');
   gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
   const position=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
   const uniforms=Object.fromEntries(['time','energy','loading','variant','mainColor','lowColor','midColor','highColor','bands'].map(key=>[key,gl.getUniformLocation(program,key)]));
   gl.uniform1f(uniforms.variant,entry.index);
   const colors=ORB_PALETTES[entry.index%ORB_PALETTES.length];['mainColor','lowColor','midColor','highColor'].forEach((key,i)=>gl.uniform3fv(uniforms[key],colors[i]));
   const draw=(t,staticFrame)=>{
    const size=Math.min(360,Math.max(160,Math.round(entry.canvas.clientWidth*Math.min(devicePixelRatio||1,1.5))));
    if(entry.canvas.width!==size){entry.canvas.width=entry.canvas.height=size;gl.viewport(0,0,size,size);}
    gl.uniform1f(uniforms.time,t+entry.index*9);gl.uniform1f(uniforms.energy,staticFrame?0:entry.energy);gl.uniform1f(uniforms.loading,entry.loading);
    gl.uniform3fv(uniforms.bands,staticFrame?[0,0,0]:entry.bands);gl.drawArrays(gl.TRIANGLES,0,6);
   };
   const lost=e=>{e.preventDefault();entry.failed=true;entry.card.classList.remove('v-gpu-ready');};
   entry.canvas.addEventListener('webglcontextlost',lost);
   entry.card.classList.add('v-gpu-ready');
   return {draw,destroy:()=>{entry.canvas.removeEventListener('webglcontextlost',lost);gl.deleteBuffer(buffer);gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));gl.getExtension('WEBGL_lose_context')?.loseContext();entry.card.classList.remove('v-gpu-ready');}};
  }catch{
   entry.failed=true;if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));gl.getExtension('WEBGL_lose_context')?.loseContext();return null;
  }
 }
 function draw(){for(const e of entries){if(!e.visible||e.failed)continue;e.renderer??=create(e);e.renderer?.draw(time,paused());}}
 function tick(now){frame=0;if(disposed||paused())return;if(now-last>=33){time+=Math.min((now-last)/1000,.05);last=now;draw();}if(entries.some(e=>e.visible&&!e.failed))frame=requestAnimationFrame(tick);}
 function sync(){cancelAnimationFrame(frame);frame=0;draw();last=performance.now();if(!disposed&&!paused()&&entries.some(e=>e.visible&&!e.failed))frame=requestAnimationFrame(tick);}
 const observer=new IntersectionObserver(changes=>{for(const change of changes){const e=entries.find(x=>x.card===change.target);e.visible=change.isIntersecting;}sync();},{threshold:.02});entries.forEach(e=>observer.observe(e.card));
 const mutations=new MutationObserver(sync);mutations.observe(root,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);window.addEventListener('resize',sync);
 return {
  update(card,energy=0,bands=[0,0,0],loading=false){const e=entries.find(x=>x.card===card);if(e){e.energy=energy;e.bands=bands;e.loading=loading?1:0;}},
  destroy(){disposed=true;cancelAnimationFrame(frame);observer.disconnect();mutations.disconnect();document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync);window.removeEventListener('resize',sync);entries.forEach(e=>e.renderer?.destroy());}
 };
}
