// Animate only the lake. The original image remains the fallback and the skyline.
export function mountProductWater(root){
 const poster=root.querySelector('img.ps-landscape, img.ip-landscape');
 // data-still: artwork without a lake (Enterprise's illustrated sky) stays as painted.
 if(!poster||poster.hasAttribute('data-still'))return Object.assign(()=>{},{setProgress:()=>{}});
 const host=poster.parentElement,canvas=document.createElement('canvas');
 canvas.className=`${poster.className} product-water`;
 canvas.setAttribute('aria-hidden','true');
 canvas.style.cssText='pointer-events:none;opacity:0';
 poster.after(canvas);
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,powerPreference:'low-power',premultipliedAlpha:false});
 if(!gl){canvas.remove();return Object.assign(()=>{},{setProgress:()=>{}});}
 const controller=new AbortController(),{signal}=controller;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let disposed=false,ready=false,visible=false,frame=0,last=0,elapsed=0,progress=0;
 let cover=[1,1],position=[.5,0];
 const shaders=[];
 const compile=(type,source)=>{const s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);return gl.getShaderParameter(s,gl.COMPILE_STATUS)?s:null;};
 const vs=compile(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}');
 const fs=compile(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying vec2 uv;uniform sampler2D image;uniform vec2 cover;uniform vec2 position;uniform float time;
 void main(){
  vec2 p=uv*cover+(1.-cover)*position;
  float shore=1.-smoothstep(.151,.172,p.y);
  // Keep the foreground flowers and the lakeside pavilion still.
  float left=smoothstep(.03,.06,p.y)*smoothstep(.17,.24,p.x);
  float center=smoothstep(.26,.30,p.x)*(1.-smoothstep(.79,.83,p.x));
  float right=smoothstep(.055,.085,p.y)*(1.-smoothstep(.90,.94,p.x));
  float mask=shore*max(center,left*right);
  if(mask<.001){gl_FragColor=vec4(0.);return;}
  float depth=1.-smoothstep(0.,.17,p.y);
  float a=sin(p.y*240.+p.x*17.-time*1.3);
  float b=sin(p.y*390.-p.x*25.+time*.9);
  vec2 q=p+vec2((a*.0015+b*.0006)*(.35+depth*.65),sin(p.x*35.+p.y*170.-time*.75)*.00035)*mask;
  vec3 color=texture2D(image,clamp(q,.001,.999)).rgb;
  color*=1.+(a*.016+b*.008)*mask;
  gl_FragColor=vec4(color,mask);
 }`);
 const program=gl.createProgram();
 if(!vs||!fs){shaders.forEach(s=>gl.deleteShader(s));gl.deleteProgram(program);canvas.remove();return Object.assign(()=>{},{setProgress:()=>{}});}
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){shaders.forEach(s=>gl.deleteShader(s));gl.deleteProgram(program);canvas.remove();return Object.assign(()=>{},{setProgress:()=>{}});}
 gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const uniforms=Object.fromEntries(['cover','position','time'].map(n=>[n,gl.getUniformLocation(program,n)]));
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
 for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
 for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
 const setPosition=()=>{
  if(innerWidth>800)position=[.5-progress*.07,0];
  else{const parts=getComputedStyle(poster).objectPosition.split(' ');position=parts.map((v,i)=>Number.isFinite(parseFloat(v))?(i===1?1-parseFloat(v)/100:parseFloat(v)/100):.5);}
  gl.uniform2f(uniforms.position,...position);
 };
 const resize=()=>{
  const width=poster.clientWidth,height=poster.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5,2048/Math.max(width,height));
  canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));
  gl.viewport(0,0,canvas.width,canvas.height);
  const ratio=width/height,aspect=poster.naturalWidth/poster.naturalHeight||1672/941;
  cover=[Math.min(1,ratio/aspect),Math.min(1,aspect/ratio)];
  gl.uniform2f(uniforms.cover,...cover);setPosition();
 };
 const draw=t=>{
  frame=0;if(disposed||!ready||!visible||document.hidden||reduced.matches)return;
  if(!last||t-last>=32){elapsed+=last?Math.min(t-last,80)/1000:0;last=t;gl.uniform1f(uniforms.time,elapsed);gl.drawArrays(gl.TRIANGLES,0,6);canvas.style.opacity='1';}
  frame=requestAnimationFrame(draw);
 };
 const resume=()=>{cancelAnimationFrame(frame);last=0;if(reduced.matches)canvas.style.opacity='0';if(ready&&visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(draw);};
 const resizeObserver=new ResizeObserver(()=>{resize();resume();});resizeObserver.observe(host);
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;resume();});observer.observe(host);
 reduced.addEventListener('change',resume,{signal});document.addEventListener('visibilitychange',resume,{signal});
 canvas.addEventListener('webglcontextlost',()=>{ready=false;canvas.style.opacity='0';cancelAnimationFrame(frame);},{signal});
 const load=()=>{if(disposed||!poster.naturalWidth)return;gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,poster);resize();ready=true;resume();};
 if(poster.complete)load();else poster.addEventListener('load',load,{once:true,signal});
 const cleanup=()=>{disposed=true;controller.abort();cancelAnimationFrame(frame);observer.disconnect();resizeObserver.disconnect();gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();};
 cleanup.setProgress=value=>{progress=value;setPosition();};
 return cleanup;
}
