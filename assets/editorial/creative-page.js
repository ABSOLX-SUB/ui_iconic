import {bindProductScroll} from './product-scroll.js';
import {siteFooter} from './site-chrome.js';

const samples=[
 {name:'Narration',id:'narration',label:'A story worth hearing',text:'The city was still quiet when the first light reached the water. For a moment, everything felt possible.',tone:'Measured · Warm'},
 {name:'Advertisement',id:'advertisement',label:'Make your message memorable',text:'A little care in every detail. Discover something made for your everyday. Your next favorite is waiting.',tone:'Bright · Confident'},
 {name:'Learning',id:'educational',label:'Make the next idea click',text:'Let us take this one step at a time. Listen to the example, try it yourself, and repeat whenever you need.',tone:'Clear · Considered'}
];
const bars=()=>`<span class="cr-wave" aria-hidden="true">${Array.from({length:48},(_,i)=>`<i style="--height:${14+Math.round(Math.abs(Math.sin(i*1.31)*Math.cos(i*.41))*38)}px;--delay:${-i*.067}s"></i>`).join('')}</span>`;
const pill=(label,href,light=false)=>`<a class="cr-button${light?' cr-button-light':''}" href="${href}">${label}</a>`;

export function creativePage(icon){return `<article class="cr-page"><div class="ps-journey">
 <section class="cr-hero ps-hero" aria-labelledby="cr-title">
  <img class="cr-landscape ps-landscape" src="assets/editorial/creative-colombo-v1.png" alt="" width="1672" height="941" fetchpriority="high">
  <div class="cr-hero-inner ps-intro">
   <div class="cr-demo-wrap ps-demo">
    <div class="cr-demo-caption"><span>icorenic Creative</span><span class="cr-live-label">Words into possibility</span></div>
    <div class="cr-demo">
     <div class="cr-demo-top"><span>YOUR NEXT STORY</span><span>VOICE PREVIEW</span></div>
     <div class="cr-sample-tabs" role="tablist" aria-label="Creative voice styles">${samples.map((s,i)=>`<button type="button" role="tab" id="cr-tab-${i}" aria-controls="cr-sample-panel" aria-selected="${i===0}" tabindex="${i===0?0:-1}" data-cr-sample="${i}">${s.name}</button>`).join('')}</div>
     <div id="cr-sample-panel" role="tabpanel" aria-labelledby="cr-tab-0"><p class="cr-sample-text">${samples[0].text}</p><div class="cr-voice-line"><span class="cr-voice-dot" aria-hidden="true"></span><span data-cr-tone>${samples[0].tone}</span><span>English</span></div></div>
     <div class="cr-player"><button type="button" class="cr-play" data-cr-play aria-label="Play narration sample" aria-pressed="false"><span aria-hidden="true">▶</span></button>${bars()}<span class="cr-time" data-cr-time>0:00</span></div>
     <div class="cr-progress" aria-hidden="true"><span></span></div>
     <small class="cr-demo-note" data-cr-status role="status">Illustrative audio sample</small>
    </div>
   </div>
   <div class="cr-hero-copy ps-copy"><span class="cr-eyebrow">ICORENIC CREATIVE / FOR YOUR NEXT OPPORTUNITY</span><h1 id="cr-title">Create content.<br>Build an audience.<br><em>Make it earn.</em></h1><p>Sinhala voiceovers for videos, ads, and book explainers. Turn what you know into content for your channel—or a service you can offer clients.</p><div class="cr-actions">${pill('Start your first script','#sign-up/creative',true)}<button type="button" class="cr-text-button" data-cr-scroll="cr-story">See how it works</button></div></div>
  </div><div class="cr-story-art ps-art"><div class="cr-story-window"><div class="cr-window-top"><span>YOUR CREATIVE PROCESS</span><span data-cr-step-label>Find your words</span></div><div data-cr-scene></div></div><div class="cr-story-progress" aria-hidden="true"><span><i></i>Words</span><span><i></i>Feeling</span><span><i></i>Your voice</span></div><span class="cr-art-foot">A LITTLE SPACE FOR YOUR NEXT BIG IDEA.</span></div><span class="cr-hero-foot ps-hero-foot">YOUR WORDS. YOUR FEELING. YOUR VOICE.</span>
 </section>

 <section class="cr-story ps-story" id="cr-story" aria-label="From an idea to your voice">
  
  <div class="cr-story-copy">
   <section class="cr-story-step ps-chapter" data-cr-step="0"><span class="cr-eyebrow">01 / WRITE SOMETHING USEFUL</span><h2>One idea.<br>One reason to watch.</h2><p>Explain a book in your own words. Introduce a local business. Share something your audience wants to learn. Start with a short Sinhala script and a clear hook.</p><div class="cr-detail"><h3>Try a 30-second first project.</h3><p>Open Speech Studio, write your opening line, and save a draft. Decide who it is for and what you want them to do next.</p></div><div class="cr-chips"><span>YouTube videos</span><span>Reels & shorts</span><span>Client ads</span><span>Book explainers</span></div></section>
   <section class="cr-story-step ps-chapter" data-cr-step="1"><span class="cr-eyebrow">02 / GIVE IT THE RIGHT VOICE</span><h2>Help people listen.<br>Help the idea land.</h2><p>A clear explanation needs a different delivery from a lively ad. Compare voice styles, refine your script, and check the pace and pronunciation.</p><div class="cr-detail"><h3>From script to voiceover.</h3><p>Listen to the previews to find a direction. When a speech service is connected, generate your audio and review it before using it in your project.</p></div><a class="cr-inline-link" href="#voice-samples">Compare voice styles</a></section>
   <section class="cr-story-step ps-chapter" data-cr-step="2"><span class="cr-eyebrow">03 / MAKE IT SOMETHING YOU CAN SHARE</span><h2>Add the visuals.<br>Create the opportunity.</h2><p>Bring your voiceover into your video editor. Add footage, captions, and music, then publish on your channel or deliver the finished video to a client.</p><div class="cr-detail"><h3>Start a portfolio. Build from there.</h3><p>Make one useful example, get feedback, and improve the next one. Your ideas, editing, and relationships turn a voiceover into work people value.</p></div>${pill('Write your first script','#sign-up/creative')}</section>
  </div>
 </section>
 </div>
 <section class="cr-section cr-possibilities cr-human-stories" id="cr-possibilities" aria-labelledby="cr-people-title"><div class="cr-section-heading"><div><span class="cr-eyebrow">WHAT WILL YOU CREATE?</span><h2 id="cr-people-title">Your voiceover.<br><span>Your next opportunity.</span></h2></div><p>Build a channel people return to. Create ads for local businesses. Make useful ideas easy to understand. Start with the work you want to be known for.</p></div>
  <div class="cr-use-grid">
   <article><div class="cr-use-art cr-use-story"><img src="assets/editorial/creative-videos-creator.jpg" alt="Sri Lankan creators smiling as they edit a video and its voiceover together" width="896" height="1120" loading="lazy" decoding="async"><span class="cr-photo-label">01 / VIDEOS & CHANNELS</span></div><div class="cr-use-copy"><h3>Give people a reason to watch.</h3><p>Create Sinhala voiceovers for YouTube, reels, and short videos. Build a recognisable series and an audience that comes back.</p><button type="button" data-cr-listen="0" aria-pressed="false">Hear a story<span class="cr-listen-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span></button></div></article>
   <article><div class="cr-use-art cr-use-brand"><img src="assets/editorial/creative-ads-creator.jpg" alt="A Sri Lankan video creator filming a cafe owner and her products for a local business ad" width="896" height="1120" loading="lazy" decoding="async"><span class="cr-photo-label">02 / ADS & CLIENT WORK</span></div><div class="cr-use-copy"><h3>Make your next client's ad.</h3><p>Offer narrated product videos, launch promos, and social ads to local businesses. Make voiceover part of your creative package.</p><button type="button" data-cr-listen="1" aria-pressed="false">Hear a brand voice<span class="cr-listen-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span></button></div></article>
   <article><div class="cr-use-art cr-use-learning"><img src="assets/editorial/creative-books-creator.jpg" alt="A Sri Lankan creator recording a book explainer with an open book and a phone camera" width="896" height="1120" loading="lazy" decoding="async"><span class="cr-photo-label">03 / BOOKS & EXPLAINERS</span></div><div class="cr-use-copy"><h3>Turn what you know into value.</h3><p>Explain books in your own words, teach a useful skill, or create a learning series. Help a Sinhala-speaking audience understand more.</p><button type="button" data-cr-listen="2" aria-pressed="false">Hear a lesson<span class="cr-listen-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span></button></div></article>
  </div>
  <div class="cr-human-footer"><p><strong>Start small. Make something worth sharing.</strong><span>Explore English audio previews above, then bring your own Sinhala words to the studio.</span></p><a class="cr-button" href="#sign-up/creative">Start your first project</a></div>
 </section>
 <section class="cr-tool-section cr-section cr-opportunity" aria-labelledby="cr-opportunity-title"><div class="cr-section-heading"><div><span class="cr-eyebrow">HOW CAN THIS BECOME INCOME?</span><h2 id="cr-opportunity-title">Create something useful.<br>Build a way to earn.</h2></div><p>The voice is one part. Your original ideas, editing, and ability to reach the right people make the finished work valuable.</p></div><div class="cr-tool-grid"><a href="#sign-up/creative"><span>BUILD YOUR OWN AUDIENCE</span><h3>A channel with a clear purpose.</h3><p>Publish a series of original Sinhala videos. As your audience grows, explore sponsorships or platform monetisation when eligible.</p><b>Draft your first episode</b></a><a href="#sign-up/creative"><span>OFFER A CLIENT SERVICE</span><h3>A package a business can buy.</h3><p>Combine a script, voiceover, and edited video into a client offer. Build a sample portfolio and pitch a focused idea to a local business.</p><b>Start a sample ad</b></a><a href="#sign-up/creative"><span>SHARE WHAT YOU KNOW</span><h3>A lesson worth paying for.</h3><p>Develop your own explanations into a course, commissioned lesson, or paid learning resource for a specific audience.</p><b>Outline a learning series</b></a></div><p class="cr-opportunity-note">Earning depends on the quality of your work, audience demand, and the terms of the platforms and services you use.</p></section>
 <section class="cr-section cr-faq"><div><span class="cr-eyebrow">A LITTLE MORE CLARITY</span><h2>Before your<br>first creation.</h2></div><div>${[
  ['What can I try today?','Listen to the illustrative voice samples, write and save local script drafts, and explore Speech Studio. Audio generation and transcription use a configured service; sample playback works without one.'],
  ['Does Creative make the whole video?','Creative is the voice and script part of your workflow. Use your video editor to combine the audio with footage, captions, and music, then publish or deliver the finished project.'],
  ['Can this help me earn from my content?','You can build work around original videos, client ads, or educational content. Start with a useful portfolio and a clear audience or client offer. Income is not automatic; it depends on demand, quality, consistency, and the terms that apply to your work.'],
  ['Which languages is Creative designed for?','Creative focuses on Sinhala, English, and mixed-language scripts. Voice availability depends on the speech service connected to your workspace. The samples on this page are English demonstrations.'],
  ['Are these ICORENIC model recordings?','These are illustrative synthesized samples to help you compare delivery styles. They are not recordings from an ICORENIC production voice catalogue.'],
  ['Can I clone a voice or dub a video?','Voice cloning, dubbing, and a full production studio are planned for later. They are not available in this preview.'],
  ['Where can I find the plans?','Explore the separate pricing page for proposed Creative plans and the available service options. Opening the workspace does not start a paid subscription.']
 ].map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>
 <section class="cr-final"><span class="cr-eyebrow">YOUR NEXT OPPORTUNITY STARTS WITH A SCRIPT</span><h2>Make your next idea<br>work for you.</h2><div class="cr-actions">${pill('Start creating','#sign-up/creative',true)}${pill('Explore plans','#pricing')}</div><p>A video. A client brief. A channel of your own.</p></section>
</article>${siteFooter(icon)}`;}

const scenes=[
 `<div class="cr-scene-script"><span class="cr-mini-label">YOUR FIRST VIDEO / SCRIPT DRAFT</span><h3>Give them a reason<br>to keep watching.</h3><p lang="si">අද අපි කතා කරන්නේ ඔබේ දවස වෙනස් කරන්න පුළුවන් පුංචි අදහසක් ගැන.</p><span class="cr-caret" aria-hidden="true"></span><div class="cr-scene-bottom"><span>A Sinhala opening for your next video</span><span>Draft</span></div></div>`,
 `<div class="cr-scene-voices"><span class="cr-mini-label">FIND THE FEELING</span><h3>A voice for<br>your point of view.</h3>${['Warm & welcoming','Bright & expressive','Clear & considered'].map((s,i)=>`<div><span class="cr-mini-orb cr-mini-orb-${i}"></span><span>${s}</span><small>${i===0?'Selected':'Preview'}</small></div>`).join('')}</div>`,
 `<div class="cr-scene-edit"><span class="cr-mini-label">YOUR VIDEO WORKFLOW</span><h3>Bring it together.<br>Make it yours.</h3><div class="cr-edit-row"><span>Voiceover</span><b>Your reviewed audio</b></div><div class="cr-edit-row"><span>Visuals & captions</span><b>In your video editor</b></div>${bars()}<div class="cr-scene-bottom"><span>Your channel or your client</span><span>Next step</span></div></div>`
];

export function bindCreativePage(root){
 if(!root)return ()=>{};
 const controller=new AbortController(),{signal}=controller,audio=new Audio();audio.preload='none';
 let selected=0,request=0,disposed=false;
 const status=root.querySelector('[data-cr-status]'),button=root.querySelector('[data-cr-play]'),demo=root.querySelector('.cr-demo');
 const time=value=>`${Math.floor(value/60)}:${String(Math.floor(value%60)).padStart(2,'0')}`;
 const stop=()=>{request++;audio.pause();demo.classList.remove('cr-playing');button.setAttribute('aria-pressed','false');button.innerHTML='<span aria-hidden="true">▶</span>';button.setAttribute('aria-label',`Play ${samples[selected].name.toLowerCase()} sample`);root.querySelectorAll('[data-cr-listen]').forEach(b=>b.setAttribute('aria-pressed','false'));};
 const select=index=>{stop();selected=index;root.querySelectorAll('[data-cr-sample]').forEach((b,i)=>{b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1;});root.querySelector('#cr-sample-panel').setAttribute('aria-labelledby',`cr-tab-${index}`);root.querySelector('.cr-sample-text').textContent=samples[index].text;root.querySelector('[data-cr-tone]').textContent=samples[index].tone;root.querySelector('[data-cr-time]').textContent='0:00';demo.style.setProperty('--cr-progress',0);button.setAttribute('aria-label',`Play ${samples[index].name.toLowerCase()} sample`);status.textContent='Illustrative audio sample';};
 const play=async()=>{if(!audio.paused){stop();status.textContent='Sample stopped';return;}const token=++request;audio.src=`assets/audio/library-${samples[selected].id}.wav`;status.textContent='Loading sample…';document.dispatchEvent(new CustomEvent('voice-preview-start',{detail:root}));try{await audio.play();if(disposed||token!==request)return;demo.classList.add('cr-playing');button.setAttribute('aria-pressed','true');button.setAttribute('aria-label','Stop sample');button.innerHTML='<span aria-hidden="true">■</span>';root.querySelector(`[data-cr-listen="${selected}"]`).setAttribute('aria-pressed','true');status.textContent=`Playing ${samples[selected].name.toLowerCase()} · illustrative sample`;}catch{if(disposed||token!==request)return;stop();status.textContent='Unable to play this sample. Please try again.';}};
 audio.addEventListener('timeupdate',()=>{root.querySelector('[data-cr-time]').textContent=time(audio.currentTime);demo.style.setProperty('--cr-progress',audio.duration?audio.currentTime/audio.duration:0);},{signal});
 audio.addEventListener('ended',()=>{stop();status.textContent='Sample complete · try another style';},{signal});
 audio.addEventListener('error',()=>{stop();status.textContent='This sample could not load. Please try again.';},{signal});
 const scroll=id=>root.querySelector(`#${id}`)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-cr-sample'))select(Number(b.dataset.crSample));if(b.hasAttribute('data-cr-play'))play();if(b.hasAttribute('data-cr-scroll'))scroll(b.dataset.crScroll);if(b.hasAttribute('data-cr-listen')){const index=Number(b.dataset.crListen);if(index===selected&&!audio.paused){stop();status.textContent='Sample stopped';}else{select(index);play();}}},{signal});
 root.querySelector('[role=tablist]').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const index=e.key==='Home'?0:e.key==='End'?samples.length-1:(selected+(e.key==='ArrowRight'?1:-1)+samples.length)%samples.length;select(index);root.querySelector(`[data-cr-sample="${index}"]`).focus();},{signal});
 const scene=root.querySelector('[data-cr-scene]'),label=root.querySelector('[data-cr-step-label]');
 const steps=[...root.querySelectorAll('[data-cr-step]')],art=root.querySelector('.cr-story-art');
 const labels=['Write your script','Choose your voice','Build your video'];
 // Keep every scene mounted: scrolling blends between them in either direction.
 scene.innerHTML=scenes.map((html,i)=>`<div class="cr-scene-layer" data-cr-layer="${i}" aria-hidden="${i!==0}">${html}</div>`).join('');
 const layers=[...scene.children],markers=[...root.querySelectorAll('.cr-story-progress i')];
 // On narrow screens each visual travels with its own explanation.
 steps.forEach((el,i)=>{const visual=document.createElement('div');visual.className='cr-mobile-scene';visual.setAttribute('aria-hidden','true');visual.innerHTML=scenes[i];el.prepend(visual);});
 let step=-1,wasHidden=false;
 const waveBars=[...root.querySelectorAll('.cr-scene-edit .cr-wave i')];
 const stopScroll=bindProductScroll(root,{chapters:steps,layers,markers,onFrame:({position,active,reduced,hidden})=>{
  if(active!==step){step=active;label.textContent=labels[active];steps.forEach((el,i)=>el.classList.toggle('cr-step-active',i===active));}
  art.style.setProperty('--cr-orbit',`${reduced?0:position*100}deg`);
  waveBars.forEach((el,i)=>el.style.transform=`scaleY(${reduced?.65:.45+Math.abs(Math.sin(position*9+i*.53))*.55})`);
  if(hidden&&!wasHidden&&!audio.paused){stop();status.textContent='Sample stopped';}
  wasHidden=hidden;
 }});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();},{signal});document.addEventListener('voice-preview-start',e=>{if(e.detail!==root)stop();},{signal});
 return ()=>{disposed=true;stop();stopScroll();controller.abort();audio.removeAttribute('src');audio.load();};
}
