// Lightweight WebGL motion over the landscape, with a static image fallback.
export function mountLandscape(host){
 if(!host)return ()=>{};
 const canvas=host.querySelector('canvas'),poster=host.querySelector('img');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(!canvas||!poster)return ()=>{};
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
 if(!gl)return ()=>{};
 let disposed=false,frame=0,visible=true,ready=false,last=0,targetX=0,targetY=0,x=0,y=0,paused=false,frozenTime=0,cameraProgress=0;
 const root=host.closest('.h-home'),journey=host.closest('.h-journey');
 const vertex='attribute vec2 a_position; varying vec2 v_uv; void main(){v_uv=a_position*.5+.5;gl_Position=vec4(a_position,0.,1.);}';
 const fragment=`
 #ifdef GL_FRAGMENT_PRECISION_HIGH
 precision highp float;
 #else
 precision mediump float;
 #endif
 varying vec2 v_uv; uniform sampler2D u_image; uniform vec2 u_size; uniform vec2 u_texel; uniform vec2 u_pointer; uniform float u_aspect; uniform float u_time; uniform float u_scroll; uniform float u_motion; uniform float u_beacon;
 void main(){
  float ratio=u_size.x/u_size.y;
  vec2 cover=vec2(min(1.,ratio/u_aspect),min(1.,u_aspect/ratio));
  vec2 uv=.5+(v_uv-.5)*cover*(.975-u_scroll*.085);
  // Keep the Lotus Tower inside the right edge on portrait home screens.
  float offset=max(0.,1.-ratio)*.50*(1.-cover.x);
  if(${journey && host.dataset.scene==='colombo'?'true':'false'}){
   offset=max(0.,1297./1672.-.5-.38*cover.x*.975);
  }
  uv.x+=offset;
  uv+=u_pointer*vec2(.012,.006);
  uv.y-=u_scroll*.025;
  // Mask in image coordinates AFTER camera movement so the shore stays still.
  float shore=1.-smoothstep(.174,.193,uv.y);
  float island=smoothstep(.42,.46,uv.x)*(1.-smoothstep(.70,.74,uv.x))*smoothstep(.142,.165,uv.y);
  float water=shore*(1.-island)*u_motion;
  float depth=1.-smoothstep(.015,.19,uv.y);
  float waveA=sin(uv.y*205.+uv.x*14.-u_time*1.45);
  float waveB=sin(uv.y*340.-uv.x*23.+u_time*1.05);
  float waveC=sin(uv.y*88.+uv.x*8.-u_time*.65);
  uv.x+=(waveA*.0019+waveB*.00075+waveC*.001)*water*(.35+depth*.65);
  uv.y+=sin(uv.x*31.+uv.y*165.-u_time*.85)*.00065*water;
  vec3 color=texture2D(u_image,clamp(uv,.001,.999)).rgb;
  vec3 neighbors=(texture2D(u_image,clamp(uv+vec2(u_texel.x,0.),.001,.999)).rgb+texture2D(u_image,clamp(uv-vec2(u_texel.x,0.),.001,.999)).rgb+texture2D(u_image,clamp(uv+vec2(0.,u_texel.y),.001,.999)).rgb+texture2D(u_image,clamp(uv-vec2(0.,u_texel.y),.001,.999)).rgb)*.25;
  color+=clamp((color-neighbors)*.32,vec3(-.035),vec3(.035));
  float glint=smoothstep(.82,.99,sin(uv.y*520.+waveA*1.8-u_time*1.8))*smoothstep(.25,.90,sin(uv.x*145.+waveB*2.+u_time*.45));
  color*=1.+(waveA*.025+waveB*.015)*water;
  color+=vec3(.055,.075,.085)*glint*water*(.45+depth*.55);
  // Image-space anchor follows the antenna through cover cropping, zoom and parallax.
  vec2 beaconOffset=(uv-vec2(1297./1672.,1.-271./941.))*vec2(u_aspect,1.);
  float beaconDistance=length(beaconOffset);
  float phase=mod(u_time,2.8);
  float pulse=smoothstep(0.,.16,phase)*(1.-smoothstep(.55,.95,phase))*u_motion*u_beacon;
  float halo=exp(-beaconDistance*beaconDistance/.000035);
  float core=1.-smoothstep(.0009,.0023,beaconDistance);
  color=mix(color,vec3(1.,.10,.035),halo*pulse*.62);
  color=mix(color,vec3(1.,.81,.58),core*pulse);
  gl_FragColor=vec4(clamp(color,0.,1.),1.);
 }`;
 const shaders=[];
 const compile=(type,source)=>{const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);shaders.push(shader);return gl.getShaderParameter(shader,gl.COMPILE_STATUS)?shader:null;};
 const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
 if(!vs||!fs){shaders.forEach(s=>gl.deleteShader(s));return ()=>{};}
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));return ()=>{};}
 gl.useProgram(program);
 gl.uniform1f(gl.getUniformLocation(program,'u_beacon'),host.dataset.scene==='colombo'?1:0);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,'a_position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 const size=gl.getUniformLocation(program,'u_size'),pointer=gl.getUniformLocation(program,'u_pointer'),time=gl.getUniformLocation(program,'u_time'),aspect=gl.getUniformLocation(program,'u_aspect'),scroll=gl.getUniformLocation(program,'u_scroll');
 const texel=gl.getUniformLocation(program,'u_texel'),motionAmount=gl.getUniformLocation(program,'u_motion');
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 const resize=()=>{const rect=host.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2,4096/Math.max(rect.width,rect.height));canvas.width=Math.max(1,Math.round(rect.width*dpr));canvas.height=Math.max(1,Math.round(rect.height*dpr));gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(size,canvas.width,canvas.height);};
 const draw=t=>{frame=0;if(disposed||!ready||!visible||document.hidden)return;if(t-last>=32||reduced.matches||paused){const delta=last?Math.min((t-last)*.001,.05):0;last=t;if(!paused){x+=(targetX-x)*.04;y+=(targetY-y)*.04;const r=journey?.getBoundingClientRect();cameraProgress=r?Math.max(0,Math.min(1,-r.top/Math.max(1,r.height-host.offsetHeight))):0;frozenTime+=delta;}gl.uniform2f(pointer,reduced.matches?0:x,reduced.matches?0:y);gl.uniform1f(scroll,reduced.matches?0:cameraProgress);gl.uniform1f(time,reduced.matches?0:frozenTime);gl.uniform1f(motionAmount,reduced.matches?0:1);gl.drawArrays(gl.TRIANGLES,0,6);}if(!reduced.matches&&!paused)frame=requestAnimationFrame(draw);};
 const resume=()=>{cancelAnimationFrame(frame);last=0;frame=requestAnimationFrame(draw);};
 const move=e=>{if(reduced.matches||e.pointerType==='touch')return;const r=host.getBoundingClientRect();targetX=(e.clientX-r.left)/r.width-.5;targetY=(e.clientY-r.top)/r.height-.5;};
 const leave=()=>{targetX=targetY=0;};
 const observer=new ResizeObserver(()=>{resize();resume();});observer.observe(host);
 const intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;resume();});intersection.observe(host);
 const lost=e=>{e.preventDefault();ready=false;cancelAnimationFrame(frame);canvas.classList.remove('is-ready');};
 canvas.addEventListener('webglcontextlost',lost);
 host.parentElement.addEventListener('pointermove',move,{passive:true});host.parentElement.addEventListener('pointerleave',leave);
 document.addEventListener('visibilitychange',resume);reduced.addEventListener('change',resume);
 const motion=e=>{paused=!!e.detail.paused;resume();};root?.addEventListener('landscapemotion',motion);
 const image=new Image();image.onload=()=>{if(disposed)return;gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);gl.uniform1f(aspect,image.naturalWidth/image.naturalHeight);gl.uniform2f(texel,1/image.naturalWidth,1/image.naturalHeight);resize();ready=true;canvas.classList.add('is-ready');resume();};image.src=poster.src;
 return ()=>{disposed=true;image.onload=null;cancelAnimationFrame(frame);observer.disconnect();intersection.disconnect();host.parentElement?.removeEventListener('pointermove',move);host.parentElement?.removeEventListener('pointerleave',leave);document.removeEventListener('visibilitychange',resume);reduced.removeEventListener('change',resume);root?.removeEventListener('landscapemotion',motion);canvas.removeEventListener('webglcontextlost',lost);gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));gl.getExtension('WEBGL_lose_context')?.loseContext();};
}
