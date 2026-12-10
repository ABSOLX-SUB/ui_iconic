import {mountVoiceOrbs} from './voice-orb.js';
import {bindVoiceRail} from './voice-rail.js';
export const greeting='ආයුබෝවන්, කොහොමද ඔයාට?';
const styles=[['Warm','A sunny little hello','warm'],['Expressive','A bright, playful hello','expressive'],['Clear','A fresh, friendly hello','clear'],['Calm','A soft, gentle hello','calm']];
const categories=[
 ['Characters','Playful voices for imaginary worlds, games, and animated stories.','characters'],
 ['Entertainment','Bring energy to shows, trailers, and the moments worth sharing.','entertainment'],
 ['Advertisement','Give your next campaign a clear, memorable voice.','advertisement'],
 ['Narration','Set the scene for stories, audiobooks, and podcasts.','narration'],
 ['Conversational','A relaxed, natural delivery for everyday conversations.','conversational'],
 ['Educational','Make lessons, tutorials, and explanations easy to follow.','educational'],
 ['Social Media','Catch attention with a fresh voice for short-form content.','social-media']
];
// Adapted from the user's Downloads/styles.css orb: scoped layers and per-voice palettes.
const orbPalettes=[
 ['#f2add4','#b788ed','#73bfe8','#ffb2ca','#c184f2','#6fbef2','#9765e0','#ffe1d2','#6941ae'],
 ['#97d9f4','#5594dc','#7c72d2','#c5eefa','#71b6ed','#9c9fe9','#4675c4','#e8e1ff','#245aa4'],
 ['#8cc8b5','#397f70','#244c4b','#b7d9b1','#70ad9c','#3b8b77','#224f4d','#c0d3a1','#24584e'],
 ['#ffbd89','#ee7959','#d95134','#ffd29a','#f59669','#f27b59','#c94b32','#ffe0b0','#a4472a'],
 ['#e4c3d5','#a794be','#8ba5c1','#ffe3d8','#c7abd9','#adccdb','#9d87b2','#f2eadc','#70668d'],
 ['#f5d89b','#d3af59','#b58c42','#ffefba','#ecd18b','#d4af69','#aa863d','#fff0c9','#80642a'],
 ['#efa9bf','#d471a7','#946abe','#ffd1c7','#e69fc3','#bfa1df','#b55a9a','#ffe7de','#913b78']
];
function libraryCards(){return [4,2,0,3,1,5,6].map(i=>{
 const [name,description,id]=categories[i],palette=orbPalettes[i];
 return `<button type="button" class="h-voice-tile v-sphere-card v-library-card v-orbit-card" style="${palette.map((color,n)=>'--voice-color-'+n+':'+color).join(';')};--orb-accent:${palette[8]};--art-delay:${-i*2.3}s" data-voice-sample="${i}" data-audio="assets/audio/library-${id}.wav" aria-label="Play ${name.toLowerCase()} voice preview" aria-pressed="false"><span class="h-voice-art v-orbit-stage" aria-hidden="true"><span class="v-adapted-orb"><span class="v-orb-colorfield"></span><span class="v-orb-glaze"></span><span class="v-orb-grain"></span><span class="v-orb-edge"></span></span><span class="h-voice-play">▶</span></span><span class="h-voice-info"><strong>${name}</strong><small>${description}</small></span><span class="v-orb-state">READY TO PLAY</span><span class="v-play-progress" aria-hidden="true"></span></button>`;
}).join('');}
export function voiceCards(library=false){if(library)return libraryCards();return styles.map(([name,description,id],i)=>`<button type="button" class="h-voice-tile h-voice-${i%4} v-sphere-card" data-voice-sample="${i}" data-audio="assets/audio/greeting-${id}.mp3" aria-label="Play ${name.toLowerCase()} greeting: Ayubowan, kohomada oyata" aria-pressed="false"><span class="h-voice-art v-sphere-stage" aria-hidden="true"><span class="v-orb-state">READY TO PLAY</span><canvas class="v-orb-canvas" width="320" height="320"></canvas><span class="v-sphere-halo"></span><span class="v-sphere-float"><span class="v-sphere"><span class="v-sphere-flow"></span><span class="v-sphere-light"></span><span class="v-sphere-gloss"></span></span></span><span class="v-sound-bars">${Array.from({length:24},()=>'<span></span>').join('')}</span></span><span class="h-voice-info"><strong>${name}</strong><small>${description}</small><span class="v-greeting" lang="si">${greeting}</span></span><span class="h-voice-play" aria-hidden="true">▶</span><span class="v-play-progress" aria-hidden="true"></span></button>`).join('');}

export function bindVoicePreviews(root){
 const cards=[...root.querySelectorAll('[data-voice-sample]')],status=root.querySelector('#h-voice-status');
 const library=cards.some(card=>card.classList.contains('v-library-card'));
 const idleMessage=library?'Illustrative English previews · choose a category to listen.':'Sinhala greeting previews · choose a sphere to listen';
 const orbs=mountVoiceOrbs(root,cards.filter(card=>card.querySelector('.v-orb-canvas')));
 const audio=new Audio();audio.preload='none';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let context,analyser,source,data,active=null,frame=0,request=0,disposed=false,lastFrame=0,level=0;
 const reset=card=>{orbs.update(card);card.querySelector('.v-orb-state').textContent='READY TO PLAY';card.classList.remove('v-speaking','v-loading');card.setAttribute('aria-pressed','false');card.removeAttribute('aria-busy');card.querySelector('.h-voice-play').textContent='▶';card.style.setProperty('--voice-energy',0);card.style.setProperty('--voice-progress',0);card.querySelectorAll('.v-sound-bars>span').forEach(bar=>bar.style.removeProperty('transform'));};
 const stop=()=>{request++;cancelAnimationFrame(frame);frame=0;audio.pause();audio.onplaying=audio.onended=audio.onerror=null;if(active)reset(active);active=null;level=0;};
 const draw=time=>{if(!active||audio.paused)return;frame=requestAnimationFrame(draw);if(time-lastFrame<32)return;lastFrame=time;active.style.setProperty('--voice-progress',audio.duration?audio.currentTime/audio.duration:0);if(reduced.matches||(root.classList.contains('h-motion-paused')||root.classList.contains('v-motion-paused'))){active.style.setProperty('--voice-energy',0);return;}if(analyser){analyser.getByteFrequencyData(data);let sum=0;for(let i=2;i<65;i++)sum+=data[i];const target=Math.min(1,sum/63/120);level=level*.35+target*.65;const band=(start,end)=>{let n=0;for(let j=start;j<end;j++)n+=data[j];return n/(end-start)/255;};orbs.update(active,level,[band(2,12),band(12,45),band(45,100)]);active.style.setProperty('--voice-energy',level.toFixed(3));active.querySelectorAll('.v-sound-bars>span').forEach((bar,i)=>bar.style.transform=`scaleY(${.12+(data[2+i*2]/255)*.88})`);}};
 const play=async (card,{automatic=false}={})=>{
  if(disposed||document.hidden||(automatic&&active===card))return;
  const same=active===card;stop();if(same){status.textContent='Preview stopped · choose a voice';return;}
  const token=request;active=card;orbs.update(card,0,[0,0,0],true);card.querySelector('.v-orb-state').textContent='LOADING';card.setAttribute('aria-pressed','true');card.setAttribute('aria-busy','true');card.classList.add('v-loading');card.querySelector('.h-voice-play').textContent='…';status.textContent=library?'Loading voice preview…':'Loading Sinhala greeting…';
  document.dispatchEvent(new CustomEvent('voice-preview-start',{detail:root}));
  try{const AudioContext=window.AudioContext||window.webkitAudioContext;if(AudioContext&&(!automatic||navigator.userActivation?.hasBeenActive)){context??=new AudioContext();if(!source){source=context.createMediaElementSource(audio);analyser=context.createAnalyser();analyser.fftSize=256;analyser.smoothingTimeConstant=.55;data=new Uint8Array(analyser.frequencyBinCount);source.connect(analyser);analyser.connect(context.destination);}await context.resume();}if(token!==request||disposed)return;
   audio.src=card.dataset.audio;
   audio.onplaying=()=>{if(token!==request)return;card.classList.remove('v-loading');card.removeAttribute('aria-busy');card.classList.add('v-speaking');card.querySelector('.v-orb-state').textContent='SPEAKING';orbs.update(card);card.querySelector('.h-voice-play').textContent='■';status.textContent=`${card.querySelector('strong').textContent} · ${library?'Playing English preview':greeting}`;cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);};
   audio.onended=()=>{if(token!==request)return;stop();status.textContent=library?'Find your next voice · choose another category to listen.':'One greeting. Four delivery styles. Choose another to listen.';};
   audio.onerror=()=>{if(token!==request)return;stop();status.textContent='The preview could not load. Please try again.';};
   await audio.play();
  }catch{if(token!==request||disposed)return;stop();status.textContent='Could not play the preview. Tap the card to try again.';}
 };
 const cleanupRail=bindVoiceRail(root,{onLeading:card=>play(card,{automatic:true}),onLeave:stop});
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.classList.toggle('v-in-view',entry.isIntersecting)),{threshold:.05});
 cards.forEach(card=>observer.observe(card));
 const motion=e=>{const button=e.target.closest('[data-voice-motion]');if(!button)return;const paused=root.classList.toggle('v-motion-paused');button.setAttribute('aria-pressed',String(paused));button.setAttribute('aria-label',paused?'Resume animation':'Pause animation');};
 root.addEventListener('click',motion);
 const track=root.querySelector('[data-voice-track]'),previous=root.querySelector('[data-voice-prev]'),next=root.querySelector('[data-voice-next]');
 const updateNavigation=()=>{if(!track||!previous||!next)return;previous.disabled=track.scrollLeft<=6;next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-4;};
 const navigate=e=>{const button=e.target.closest('[data-voice-prev],[data-voice-next]');if(!button||!track)return;const direction=button.hasAttribute('data-voice-next')?1:-1;const step=cards[0].getBoundingClientRect().width+18;track.scrollBy({left:direction*step*Math.max(1,Math.floor((track.clientWidth+18)/step)),behavior:reduced.matches?'instant':'smooth'});};
 const resize=new ResizeObserver(updateNavigation);if(track){resize.observe(track);track.addEventListener('scroll',updateNavigation,{passive:true});root.addEventListener('click',navigate);updateNavigation();}
 const external=e=>{if(e.detail!==root){stop();status.textContent=idleMessage;}};
 const visibility=()=>{if(document.hidden){stop();status.textContent='Preview paused · choose a sphere to listen again';}};
 document.addEventListener('voice-preview-start',external);document.addEventListener('visibilitychange',visibility);
 return {play,stop,destroy:()=>{disposed=true;cleanupRail();resize.disconnect();track?.removeEventListener('scroll',updateNavigation);root.removeEventListener('click',navigate);orbs.destroy();observer.disconnect();root.removeEventListener('click',motion);stop();audio.removeAttribute('src');audio.load();context?.close().catch(()=>{});document.removeEventListener('voice-preview-start',external);document.removeEventListener('visibilitychange',visibility);}};
}
