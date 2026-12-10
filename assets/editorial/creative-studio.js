import {uiIcon} from './ui-icons.js';
const ideas = [
 {name:'Videos',title:'A story worth listening to.',text:'හැම කතාවක්ම පටන් ගන්නේ පුංචි අදහසකින්. හුරුපුරුදු හඬකින් ඒ අදහස කියන විට, එය අපේම කතාවක් වෙනවා.',note:'Documentaries · Podcasts · Brand films',tone:'Warm & thoughtful'},
 {name:'Ads',title:'Give your next launch a voice.',text:'ඔබේ හැම දවසක්ම තවත් පහසු කරන්න, ආදරයෙන් නිමවූ අපේ අලුත් එකතුව. ඔබට ගැළපෙන දේ අදම තෝරාගන්න.',note:'Product videos · Social content · Launches',tone:'Bright & expressive'},
 {name:'Explainers',title:'Make something click.',text:'අපි මේක පියවරෙන් පියවර ඉගෙන ගනිමු. මුලින් උදාහරණයට සවන් දෙන්න. ඊළඟට ඔබම උත්සාහ කරන්න. අවශ්‍ය නම් නැවත අහන්න.',note:'Lessons · Tutorials · Onboarding',tone:'Calm & clear'}
];
const waveform=Array.from({length:64},(_,i)=>`<i style="--bar-index:${i};--height:${10+Math.abs(Math.sin(i*1.7)*Math.cos(i*.16))*36}px"></i>`).join('');

export function creativeDetails(){return `<section class="h-section cs-section" id="h-creative" aria-labelledby="hd-creative-title">
 <header class="cs-heading h-reveal"><div><span class="h-kicker">ICORENIC CREATIVE</span><h2 id="hd-creative-title">An idea in your head.<br><span>A voice out in the world.</span></h2></div><p>Sinhala stories, launches, and little moments of learning. Make them sound like you.</p></header>
 <div class="cs-workspace h-reveal">
  <figure class="cs-photo"><img src="assets/editorial/creative-videos-creator.jpg" alt="Two Sri Lankan creators listening to the voiceover for their video" width="896" height="1120" loading="lazy" decoding="async"><figcaption><span class="cs-photo-label">MADE FOR CREATORS</span><div class="cs-photo-copy"><span>YOUR STORY, IN YOUR LANGUAGE.</span><h3>Make something<br>worth hearing.</h3><p>Videos. Ads. Ideas that connect.</p></div></figcaption></figure>
  <div class="cs-studio">
   <div class="cs-studio-heading"><span class="cs-studio-name">The voice behind your next idea.</span><span class="cs-draft-label">සිංහල · Sinhala</span></div>
   <div class="cs-tabs" role="tablist" aria-label="Choose a script starting point">${ideas.map((item,i)=>`<button type="button" role="tab" id="cs-tab-${i}" aria-selected="${i===0}" aria-controls="cs-script-panel" tabindex="${i===0?0:-1}" data-cs-idea="${i}">${uiIcon(['video','wave','book'][i])}${item.name}</button>`).join('')}</div>
   <div class="cs-paper" id="cs-script-panel" role="tabpanel" aria-labelledby="cs-tab-0">
    <div class="cs-paper-heading"><h3>${ideas[0].title}</h3><span data-cs-index>01 / 03</span></div>
    <label class="cs-sr" for="cs-script-input">Edit your Sinhala script</label><textarea id="cs-script-input" lang="si" spellcheck="true" maxlength="2500" aria-describedby="cs-editor-hint">${ideas[0].text}</textarea>
    <div class="cs-paper-footer"><span id="cs-editor-hint">Try editing this script.</span><span data-cs-count>${ideas[0].text.length} characters</span></div>
   </div>
   <div class="cs-direction"><div><span class="cs-small-label">VOICE DIRECTION</span><strong data-cs-tone>${ideas[0].tone}</strong></div><div class="cs-wave" aria-hidden="true">${waveform}</div></div>
   <div class="cs-actions"><a class="cs-primary" href="#home">Open Creative</a></div>
   <div class="cs-meta"><span data-cs-note>${ideas[0].note}</span></div>
  </div>
 </div>
 <div class="cs-principles"><article><h3>Your words, first.</h3><p>A sentence, a script, a spark of an idea.</p></article><article><h3>A feeling that fits.</h3><p>Find the voice that makes it yours.</p></article><article><h3>Familiar from the start.</h3><p>Create in Sinhala, English, or a little of both.</p></article></div>
 </section>`;}

export function bindCreativeStudio(root){
 const host=root.querySelector('.cs-section');if(!host)return ()=>{};
 const controller=new AbortController(),{signal}=controller;
 const direction=host.querySelector('.cs-direction');
 let visible=false;
 const syncMotion=()=>{direction.dataset.moving=String(visible&&!document.hidden);};
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;syncMotion();},{threshold:.15});
 observer.observe(direction);
 document.addEventListener('visibilitychange',syncMotion,{signal});
 const tabs=[...host.querySelectorAll('[data-cs-idea]')],input=host.querySelector('#cs-script-input'),panel=host.querySelector('#cs-script-panel');
 const drafts=ideas.map(item=>item.text);let active=0;
 const updateCount=()=>{host.querySelector('[data-cs-count]').textContent=input.value.length+' characters';};
 const select=index=>{
  if(index===active)return;
  drafts[active]=input.value;active=index;const item=ideas[index];
  direction.style.setProperty('--wave-tempo',['1.8s','1.25s','2.3s'][index]);
  tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;});
  panel.setAttribute('aria-labelledby',tabs[index].id);panel.querySelector('h3').textContent=item.title;input.value=drafts[index];input.scrollTop=0;
  host.querySelector('[data-cs-index]').textContent=String(index+1).padStart(2,'0')+' / 03';host.querySelector('[data-cs-tone]').textContent=item.tone;host.querySelector('[data-cs-note]').textContent=item.note;updateCount();
 };
 host.addEventListener('click',event=>{const tab=event.target.closest('[data-cs-idea]');if(tab)select(Number(tab.dataset.csIdea));},{signal});
 input.addEventListener('input',()=>{drafts[active]=input.value;updateCount();},{signal});
 host.addEventListener('keydown',event=>{if(!event.target.matches('[data-cs-idea]'))return;const index=tabs.indexOf(event.target);let next;if(event.key==='ArrowRight')next=(index+1)%tabs.length;else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();select(next);tabs[next].focus();},{signal});
 return ()=>{observer.disconnect();controller.abort();};
}
