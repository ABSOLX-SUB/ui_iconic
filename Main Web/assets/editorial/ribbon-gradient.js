// BG_01 / Ribbon Field by Shawn, from the user-supplied 21st.dev recipe.
// https://21st.dev/community/gradients/bg-01-1c80fab0-3490-4b39-97c9-c86f0d394615
// Stripe mode uses angle, stop positions, softness and wave. The recipe's
// scale/distortion/count/arch controls belong to other modes and are inactive.
export const RIBBON = Object.freeze({angle:32,softness:24,wave:14,grain:42,seed:174074637,speed:100,motionAmount:0,clock:20.75});
export const STOPS = Object.freeze([
 {hex:'#FFFFFF',pos:18}, {hex:'#5667FF',pos:18},
 {hex:'#78B8F9',pos:57}, {hex:'#4D2FF9',pos:100}
]);
const boundaries=STOPS.slice(1).map((s,i)=>(s.pos+STOPS[i].pos)/200);
export function ribbonMotion(t){
 const ph=t*(RIBBON.speed/100),amt=RIBBON.motionAmount/100,dir=1,spin=ph*dir;
 return {angle:RIBBON.angle+Math.sin(spin*.6)*28*amt,clock:RIBBON.clock+ph*1.2};
}
export function ribbonCoordinate(x,y,t=0){
 const {angle,clock}=ribbonMotion(t),a=angle*Math.PI/180,s=Math.sin(a),c=Math.cos(a);
 const cross=-x*c+y*s;
 return .5+(x*s+y*c)/(Math.abs(s)+Math.abs(c))+(RIBBON.wave/100)*.35*Math.sin(cross*2.4*2*Math.PI+clock);
}
const smooth=(a,b,x)=>{const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v);};
function lab(hex){
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 const [r,g,b]=rgb,l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
}
const palette=STOPS.map(s=>lab(s.hex));
export function ribbonColor(position){
 const color=[...palette[0]],feather=RIBBON.softness/100*.5;
 for(let i=1;i<palette.length;i++){const amount=smooth(boundaries[i-1]-feather,boundaries[i-1]+feather,position);for(let ch=0;ch<3;ch++)color[ch]+=(palette[i][ch]-color[ch])*amount;}
 const [l,a,b]=color,L=(l+.3963377774*a+.2158037573*b)**3,M=(l-.1055613458*a-.0638541728*b)**3,S=(l-.0894841775*a-1.291485548*b)**3;
 return [4.0767416621*L-3.3077115913*M+.2309699292*S,-1.2684380046*L+2.6097574011*M-.3413193965*S,-.0041960863*L-.7034186147*M+1.707614701*S].map(v=>Math.max(0,Math.min(1,v<=.0031308?12.92*v:1.055*Math.max(0,v)**(1/2.4)-.055)));
}
const vertexSource='attribute vec2 point; void main(){gl_Position=vec4(point,0.,1.);}';
const fragmentSource=`precision highp float;
uniform vec2 resolution; uniform vec2 cssSize; uniform float angle; uniform float clock;
uniform vec3 palette[4]; uniform sampler2D grain;
vec3 rgb(vec3 lab){
 float l=lab.x+.3963377774*lab.y+.2158037573*lab.z;
 float m=lab.x-.1055613458*lab.y-.0638541728*lab.z;
 float s=lab.x-.0894841775*lab.y-1.291485548*lab.z;
 vec3 c=vec3(4.0767416621*l*l*l-3.3077115913*m*m*m+.2309699292*s*s*s,-1.2684380046*l*l*l+2.6097574011*m*m*m-.3413193965*s*s*s,-.0041960863*l*l*l-.7034186147*m*m*m+1.707614701*s*s*s);
 return clamp(mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(vec3(.0031308),c)),0.,1.);
}
void main(){
 vec2 uv=vec2(gl_FragCoord.x/resolution.x,1.-gl_FragCoord.y/resolution.y);
 vec2 p=uv-.5; float s=sin(angle),c=cos(angle);
 float crossAxis=-p.x*c+p.y*s;
 float field=.5+(p.x*s+p.y*c)/(abs(s)+abs(c))+.049*sin(crossAxis*2.4*6.28318530718+clock);
 vec3 color=palette[0];
 color=mix(color,palette[1],smoothstep(.18-.12,.18+.12,field));
 color=mix(color,palette[2],smoothstep(.375-.12,.375+.12,field));
 color=mix(color,palette[3],smoothstep(.785-.12,.785+.12,field));
 color=rgb(color);
 float noise=texture2D(grain,uv*cssSize/256.).r;
 vec3 overlay=mix(2.*color*noise,1.-2.*(1.-color)*(1.-noise),step(vec3(.5),color));
 gl_FragColor=vec4(mix(color,overlay,.21),1.);
}`;

export function mountRibbonGradient(root){
 const host=root.querySelector('[data-ribbon-surface]'),canvas=host?.querySelector('[data-ribbon-canvas]'),toggle=host?.querySelector('[data-ribbon-motion]');
 if(!canvas)return ()=>{};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),abort=new AbortController();
 let gl,ctx,program,buffer,vertex,fragment,texture,uniforms,pixels,grainPattern;
 let raf=0,last=null,elapsed=0,visible=false,paused=false,disposed=false,lost=false;
 let cssWidth=1,cssHeight=1;
 // Static seeded bitmap grain avoids flicker and is unchanged between frames.
 const noiseCanvas=document.createElement('canvas');noiseCanvas.width=noiseCanvas.height=256;
 const noiseContext=noiseCanvas.getContext('2d'),noiseImage=noiseContext.createImageData(256,256);
 let seed=RIBBON.seed;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<noiseImage.data.length;i+=4){const n=(random()+random())*.5*255;noiseImage.data[i]=noiseImage.data[i+1]=noiseImage.data[i+2]=n;noiseImage.data[i+3]=255;}
 noiseContext.putImageData(noiseImage,0,0);
 const release=()=>{if(!gl)return;gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vertex);gl.deleteShader(fragment);gl.deleteTexture(texture);};
 const shader=(type,source)=>{const value=gl.createShader(type);gl.shaderSource(value,source);gl.compileShader(value);if(!gl.getShaderParameter(value,gl.COMPILE_STATUS)){gl.deleteShader(value);throw Error('Ribbon shader unavailable');}return value;};
 const setup=()=>{
  try{
   gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false});
   if(!gl){ctx=canvas.getContext('2d');return;}
   vertex=shader(gl.VERTEX_SHADER,vertexSource);fragment=shader(gl.FRAGMENT_SHADER,fragmentSource);
   program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Ribbon program unavailable');
   gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
   const point=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
   uniforms=Object.fromEntries(['resolution','cssSize','angle','clock','palette[0]','grain'].map(k=>[k,gl.getUniformLocation(program,k)]));
   gl.uniform3fv(uniforms['palette[0]'],new Float32Array(palette.flat()));
   texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,noiseCanvas);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.uniform1i(uniforms.grain,0);
  }catch{release();gl=null;canvas.hidden=true;}
 };
 // Fallback keeps the same curved field using a small, smoothly upscaled bitmap.
 const lookup=Array.from({length:4097},(_,i)=>ribbonColor(-.5+i/4096*2));
 const render=()=>{
  if(disposed||lost)return;
  const time=reduced.matches?0:elapsed,motion=ribbonMotion(time);
  if(gl){
   gl.uniform2f(uniforms.resolution,canvas.width,canvas.height);gl.uniform2f(uniforms.cssSize,cssWidth,cssHeight);
   gl.uniform1f(uniforms.angle,motion.angle*Math.PI/180);gl.uniform1f(uniforms.clock,motion.clock);gl.drawArrays(gl.TRIANGLES,0,3);
  }else if(ctx&&pixels){
   const w=canvas.width,h=canvas.height;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const field=ribbonCoordinate((x+.5)/w-.5,(y+.5)/h-.5,time),position=Math.max(0,Math.min(4096,(field+.5)*2048));
    const lo=Math.floor(position),hi=Math.min(4096,lo+1),blend=position-lo,index=(y*w+x)*4;
    for(let c=0;c<3;c++)pixels.data[index+c]=(lookup[lo][c]+(lookup[hi][c]-lookup[lo][c])*blend)*255;
    pixels.data[index+3]=255;
   }
   ctx.putImageData(pixels,0,0);ctx.save();ctx.globalCompositeOperation='overlay';ctx.globalAlpha=.21;ctx.fillStyle=grainPattern;ctx.fillRect(0,0,w,h);ctx.restore();
  }
 };
 const resize=()=>{
  cssWidth=host.clientWidth;cssHeight=host.clientHeight;
  const scale=gl?Math.min(devicePixelRatio||1,1.5,2048/Math.max(cssWidth,cssHeight)):Math.min(1,320/Math.max(cssWidth,cssHeight));
  canvas.width=Math.max(1,Math.floor(cssWidth*scale));canvas.height=Math.max(1,Math.floor(cssHeight*scale));
  if(gl)gl.viewport(0,0,canvas.width,canvas.height);
  else if(ctx){pixels=ctx.createImageData(canvas.width,canvas.height);grainPattern=ctx.createPattern(noiseCanvas,'repeat');}
  render();
 };
 const frame=now=>{raf=0;if(disposed)return;if(last!==null)elapsed+=(now-last)/1000;last=now;render();raf=requestAnimationFrame(frame);};
 const sync=()=>{
  cancelAnimationFrame(raf);raf=0;last=null;
  const stopped=paused||reduced.matches;
  if(toggle){toggle.setAttribute('aria-label',stopped?'Resume gradient':'Pause gradient');toggle.setAttribute('aria-pressed',String(stopped));toggle.hidden=reduced.matches||(!gl&&!ctx);}
  if(!disposed&&!lost&&visible&&!document.hidden&&!stopped&&(gl||ctx))raf=requestAnimationFrame(frame);else render();
 };
 setup();resize();
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});observer.observe(host);
 const sizes=new ResizeObserver(resize);sizes.observe(host);
 toggle?.addEventListener('click',()=>{paused=!paused;sync();},{signal:abort.signal});
 document.addEventListener('visibilitychange',sync,{signal:abort.signal});reduced.addEventListener('change',sync,{signal:abort.signal});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;canvas.hidden=true;sync();},{signal:abort.signal});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;setup();canvas.hidden=false;resize();sync();},{signal:abort.signal});
 sync();
 return ()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();sizes.disconnect();abort.abort();release();};
}
