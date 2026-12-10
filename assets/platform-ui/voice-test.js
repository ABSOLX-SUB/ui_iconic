import {intro,notice,select,button,link} from './components.js';
export function voiceTestView(){return `<div class="suite-page">${intro('VOICE TO VOICE','Start with a hello.','Check your microphone and follow a live transcript before connecting a voice agent.')}${notice('Microphone preview only. The Sinhala v1 API is batch-only and has no live voice-to-voice endpoint. A conversational engine is not connected. No audio recording is saved, and no paid call is made.')}<div class="suite-two"><section class="panel"><div class="suite-orb" id="suite-mic-orb" aria-hidden="true">≋</div><h2>Let’s hear you.</h2>${select('Language','voice-language',[['si-LK','Sinhala'],['ta-LK','Tamil'],['en-US','English']])}<label class="suite-check"><input id="suite-browser-transcript" type="checkbox"><span>Enable browser speech recognition. My browser may send audio to its speech provider.</span></label><div class="suite-actions">${button('Start microphone','voice-start')}${button('End session','voice-end','disabled')}</div><p id="suite-voice-status" class="suite-status" role="status">Ready when you are. Maximum 60 seconds per preview.</p><p><strong id="suite-voice-time">00:00</strong> / 01:00</p><small>Microphone access requires localhost or HTTPS. If access is blocked, enable it in your browser’s site settings and try again.</small></section><section class="panel"><h2>Your live transcript</h2><div id="suite-live-transcript" class="suite-transcript" role="log" aria-live="polite">Enable browser speech recognition to see your words here, where supported.</div><p class="suite-status" id="suite-transcript-status" role="status"></p><div class="suite-actions">${link('Explore AI call agents','call-center')}${link('Usage history','usage')}</div></section></div></div>`;}
export function bindVoiceTest(root,onComplete) {
  let stream,recognition,timer,started=0,pending=false,disposed=false,running=false,requestId=0,finalText='';
  const $=s=>root.querySelector(s),status=$('#suite-voice-status'),start=$('[data-suite=voice-start]'),end=$('[data-suite=voice-end]');
  const stop=(reason='Session ended.')=>{
    requestId++;pending=false;
    const wasRunning=running;running=false;
    clearInterval(timer);
    if(recognition){recognition.onend=recognition.onresult=recognition.onerror=null;recognition.abort();recognition=null;}
    stream?.getTracks().forEach(t=>{t.onended=null;t.stop();});stream=null;
    if(wasRunning)onComplete({id:crypto.randomUUID(),at:new Date().toISOString(),seconds:Math.min(60,Math.max(1,Math.round((Date.now()-started)/1000))),kind:'Microphone preview',result:reason});
    if(!disposed){start.disabled=false;end.disabled=true;$('#suite-mic-orb').dataset.active='false';status.textContent=reason;$('[name=voice-language]').disabled=false;$('#suite-browser-transcript').disabled=false;}
  };
  start.onclick=async()=>{
    if(pending||running)return;
    if(!navigator.mediaDevices?.getUserMedia){status.textContent='Microphone access is unavailable. Open this page on localhost or HTTPS in a supported browser.';return;}
    pending=true;const current=++requestId;start.disabled=true;end.disabled=false;status.textContent='Waiting for microphone permission…';
    try{
      const acquired=await navigator.mediaDevices.getUserMedia({audio:true});
      if(disposed||current!==requestId){acquired.getTracks().forEach(t=>t.stop());return;}
      stream=acquired;pending=false;running=true;started=Date.now();finalText='';
      stream.getTracks().forEach(t=>{t.onended=()=>stop('Microphone disconnected. Check your device and try again.');});
      $('#suite-mic-orb').dataset.active='true';status.textContent='Microphone is on. This is a local microphone preview, not an agent call.';
      $('[name=voice-language]').disabled=true;$('#suite-browser-transcript').disabled=true;
      $('#suite-voice-time').textContent='00:00';
      timer=setInterval(()=>{const elapsed=Math.floor((Date.now()-started)/1000);$('#suite-voice-time').textContent=`00:${String(Math.min(elapsed,59)).padStart(2,'0')}`;if(elapsed>=60){$('#suite-voice-time').textContent='01:00';stop('60-second preview limit reached.');}},250);
      const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
      const transcriptStatus=$('#suite-transcript-status');transcriptStatus.textContent='';
      if($('#suite-browser-transcript').checked&&Recognition){
        recognition=new Recognition();recognition.lang=$('[name=voice-language]').value;recognition.continuous=true;recognition.interimResults=true;
        recognition.onresult=event=>{let interim='';for(let i=event.resultIndex;i<event.results.length;i++){if(event.results[i].isFinal)finalText+=event.results[i][0].transcript+' ';else interim+=event.results[i][0].transcript;}$('#suite-live-transcript').textContent=(finalText+interim).trim()||'Listening…';};
        recognition.onerror=event=>{transcriptStatus.textContent=event.error==='not-allowed'?'Browser transcription permission was denied. Your microphone preview is still active.':`Transcription unavailable (${event.error}). You can still test the microphone and end the session.`;};
        recognition.onend=()=>{if(running)transcriptStatus.textContent='Browser transcription has stopped. End and restart the session to try again.';};
        try{recognition.start();$('#suite-live-transcript').textContent='Listening…';}catch{transcriptStatus.textContent='Browser transcription could not start. Your microphone preview is still active.';}
      }else transcriptStatus.textContent=$('#suite-browser-transcript').checked?'This browser does not support speech recognition. Microphone access is working.':'Browser transcription is off. No transcript is collected.';
    }catch(error){if(disposed||current!==requestId)return;pending=false;start.disabled=false;end.disabled=true;status.textContent=({NotAllowedError:'Microphone permission was denied. Allow access in site settings, then retry.',NotFoundError:'No microphone was found. Connect a microphone and try again.',NotReadableError:'Your microphone is busy or unavailable. Close other recording apps and retry.'})[error.name]||'Could not open your microphone. Check your device and try again.';}
  };
  end.onclick=()=>stop(pending?'Microphone request cancelled.':'Session ended by you.');
  const hidden=()=>{if(document.hidden)stop('Session stopped because the page was hidden.');};
  document.addEventListener('visibilitychange',hidden);
  return ()=>{disposed=true;stop('Session ended when leaving the page.');document.removeEventListener('visibilitychange',hidden);};
}
