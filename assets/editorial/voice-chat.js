import {mountActivityOrb} from './activity-orb.js';
import {pricingPlans, usd} from './pricing-data.js';

export function guideReply(message) {
  const text = message.toLowerCase();
  if (/pric|cost|plan|pay|credit/.test(text)) return {text:`Paid Agent Space plans start at ${usd(pricingPlans[1].monthly)} per month. Compare monthly and yearly plans, or estimate API usage on our Pricing page.`,label:'Explore pricing',href:'#pricing'};
  if (/enterprise/.test(text)) return {text:'ICORENIC Enterprise is a call-center workspace configured with our team for your organization, departments, and business integrations.',label:'Explore Enterprise',href:'#product/enterprise'};
  if (/api|develop|integrat|transcri/.test(text)) return {text:'The ICORENIC API brings speech, transcription, and voice sessions into your product. Explore the capabilities and discuss access with our team.',label:'Explore the API',href:'#product/api'};
  if (/collab|partner|company|sri lanka/.test(text)) return {text:'Collaborate invites Sri Lankan companies to build a focused pilot with us. We can discuss premium API benefits, integration guidance, and a scope that fits your team.',label:'Explore Collaborate',href:'#collaborate'};
  if (/agent|call|support|business/.test(text)) return {text:'ICORENIC Agent Space is where you build and manage your own voice agents. Configure instructions, add knowledge, test a conversation, and prepare calling connections.',label:'Meet ICORENIC Agent Space',href:'#product/agents'};
  if (/creat|voice|speech|audio|story|sinhala|language/.test(text)) return {text:'ICORENIC Agent Space helps you configure customer conversations, connect knowledge, and test your call workflows.',label:'Explore agents',href:'#product/agents'};
  if (/contact|team|sales|human|book/.test(text)) return {text:'You can prepare a project brief for our team with your idea, company, and the product you are interested in. The contact page lets you review and download your brief.',label:'Contact our team',href:'#contact'};
  return {text:'I can help you explore Agent Space, API, Enterprise, pricing, or collaboration. This is a guided demo with sample answers. What would you like to know?',label:'Explore our products',href:'#products'};
}

export function mountVoiceChat(signal) {
  const host = document.createElement('div'); host.className = 'vc-widget';
  host.innerHTML = `<button class="vc-launcher" aria-haspopup="dialog" aria-controls="vc-dialog" aria-expanded="false"><span class="activity-orb" aria-hidden="true"></span><span>Voice chat</span></button>
    <dialog id="vc-dialog" class="vc-panel" aria-labelledby="vc-title"><div class="vc-heading"><span class="activity-orb" aria-hidden="true"></span><div><h2 id="vc-title">Ask icorenic</h2><p>Your guide to the platform · Demo</p></div><button class="vc-close" aria-label="Close voice chat" autofocus>×</button></div>
    <div class="vc-log" role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation"><div class="vc-message vc-agent"><small>ICORENIC</small><p>Hello. What would you like to create or build? Ask about our products, pricing, or collaborating with us.</p></div></div>
    <div class="vc-prompts"><button data-vc-question="What does it cost?">Pricing</button><button data-vc-question="Tell me about the API">Build with API</button><button data-vc-question="How can we collaborate?">Collaborate</button></div>
    <form class="vc-form"><label for="vc-message">Your message</label><div><input id="vc-message" autocomplete="off" maxlength="500" placeholder="Ask a question…" required><button type="submit">Send</button></div></form>
    <div class="vc-controls"><button type="button" class="vc-talk" aria-pressed="false">Start talking</button><button type="button" class="vc-sound" aria-pressed="false">Voice replies off</button></div>
    <p class="vc-status" role="status">Type a question or choose a topic.</p><p class="vc-note">Guided preview. Voice input uses your browser’s speech service. No calls or account changes are made.</p></dialog>`;
  document.body.append(host);
  const $ = selector => host.querySelector(selector), panel = $('.vc-panel'), launcher = $('.vc-launcher'), log = $('.vc-log'), input = $('#vc-message'), status = $('.vc-status'), talk = $('.vc-talk'), sound = $('.vc-sound');
  const orbs=[...host.querySelectorAll('.activity-orb')].map(node=>mountActivityOrb(node));
  const orbState=state=>orbs.forEach(orb=>orb.update(state));
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null, utterance = null, voiceOn = false, disposed = false;
  const stopAudio = () => { if(utterance){utterance.onend=utterance.onerror=null;window.speechSynthesis?.cancel();utterance=null;}host.classList.remove('vc-speaking'); orbState('idle'); };
  const stopMic = () => { if(recognition){const r=recognition;recognition=null;r.onresult=r.onerror=r.onend=null;r.abort();}talk.textContent='Start talking';talk.setAttribute('aria-pressed','false');host.classList.remove('vc-listening'); orbState('idle'); };
  const addMessage = (text, author, action) => {
    const bubble=document.createElement('div');bubble.className=`vc-message vc-${author}`;
    const label=document.createElement('small');label.textContent=author==='user'?'YOU':'ICORENIC';
    const p=document.createElement('p');p.textContent=text;bubble.append(label,p);
    if(action){const a=document.createElement('a');a.href=action.href;a.textContent=action.label;bubble.append(a);}
    log.append(bubble);while(log.children.length>30)log.firstElementChild.remove();log.scrollTop=log.scrollHeight;
  };
  const speak = text => {
    if(!voiceOn || !window.speechSynthesis || !window.SpeechSynthesisUtterance)return;
    stopAudio();document.dispatchEvent(new CustomEvent('voice-preview-start',{detail:host}));
    utterance=new SpeechSynthesisUtterance(text);utterance.lang='en-US';utterance.rate=.97;
    const voice=window.speechSynthesis.getVoices().find(v=>/^en[-_]/i.test(v.lang));if(voice)utterance.voice=voice;
    utterance.onstart=()=>{if(!disposed){host.classList.add('vc-speaking');orbState('streaming');status.textContent='Speaking…';}};
    utterance.onend=()=>{host.classList.remove('vc-speaking');utterance=null;orbState('done');status.textContent='Ready for your next question.';};
    utterance.onerror=()=>{host.classList.remove('vc-speaking');utterance=null;orbState('error');status.textContent='Voice unavailable. You can read the reply above.';};
    window.speechSynthesis.speak(utterance);
  };
  const answer = message => {const text=message.trim().slice(0,500);if(!text)return;stopMic();stopAudio();addMessage(text,'user');const reply=guideReply(text);addMessage(reply.text,'agent',reply);input.value='';orbState('done');status.textContent='Sample reply · ready for your next question.';speak(reply.text);};
  let returnFocus=launcher;
  const openGuide=trigger=>{returnFocus=trigger||launcher;if(!panel.open)panel.showModal();launcher.setAttribute('aria-expanded','true');};
  launcher.addEventListener('click',()=>openGuide(launcher),{signal});
  document.addEventListener('icorenic:open-guide',event=>openGuide(event.detail?.trigger),{signal});
  $('.vc-close').addEventListener('click',()=>panel.close(),{signal});
  panel.addEventListener('close',()=>{stopMic();stopAudio();launcher.setAttribute('aria-expanded','false');status.textContent='Type a question or choose a topic.';if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});},{signal});
  panel.addEventListener('click',event=>{const question=event.target.closest('[data-vc-question]');if(question)answer(question.dataset.vcQuestion);if(event.target.closest('a'))panel.close();if(event.target===panel){const r=panel.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)panel.close();}},{signal});
  $('.vc-form').addEventListener('submit',event=>{event.preventDefault();answer(input.value);input.focus();},{signal});
  sound.addEventListener('click',()=>{voiceOn=!voiceOn;sound.setAttribute('aria-pressed',String(voiceOn));sound.textContent=voiceOn?'Voice replies on':'Voice replies off';if(!voiceOn)stopAudio();status.textContent=voiceOn?'Replies will be read aloud.':'Voice replies muted.';},{signal});
  talk.addEventListener('click',()=>{
    if(recognition){stopMic();status.textContent='Microphone stopped.';return;}
    if(!Recognition){status.textContent='Voice input is unavailable in this browser. Please type your question.';input.focus();return;}
    stopAudio();document.dispatchEvent(new CustomEvent('voice-preview-start',{detail:host}));
    const r=new Recognition();recognition=r;r.lang='en-US';r.interimResults=false;r.continuous=false;
    r.onstart=()=>{if(recognition!==r)return;talk.textContent='Stop listening';talk.setAttribute('aria-pressed','true');host.classList.add('vc-listening');orbState('listening');status.textContent='Listening… ask your question in English.';};
    r.onresult=event=>{if(recognition!==r)return;voiceOn=true;sound.textContent='Voice replies on';sound.setAttribute('aria-pressed','true');answer(event.results[0][0].transcript);};
    r.onerror=event=>{if(recognition!==r)return;stopMic();orbState('error');status.textContent=event.error==='not-allowed'?'Microphone permission was not granted. You can type instead.':event.error==='no-speech'?'No speech heard. Try again or type a question.':'Voice input could not connect. Please type your question.';};
    r.onend=()=>{if(recognition!==r)return;stopMic();status.textContent='Microphone stopped. Try again or type a question.';};
    try{status.textContent='Waiting for microphone access…';r.start();}catch{stopMic();status.textContent='Voice input is unavailable. Please type your question.';}
  },{signal});
  if(!Recognition){talk.textContent='Voice input unavailable';talk.disabled=true;status.textContent='Type a question. Voice input is not supported in this browser.';}
  if(!window.speechSynthesis){sound.disabled=true;sound.textContent='Audio unavailable';}
  document.addEventListener('voice-preview-start',event=>{if(event.detail!==host){stopAudio();stopMic();}},{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAudio();stopMic();}},{signal});
  signal.addEventListener('abort',()=>{disposed=true;stopMic();stopAudio();if(panel.open)panel.close();orbs.forEach(orb=>orb.destroy());host.remove();},{once:true});
}
