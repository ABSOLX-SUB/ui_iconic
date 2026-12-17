import {getAgent} from './agent-client.js';
import {toRuntimeSettings, isServerAgent} from './agent-mapping.js';
import {createVoiceSession, connectVoiceSession} from './voice-session-client.js';
import {createVoiceAudio} from './voice-audio-client.js';

export function bindLiveCall({state, sample, icon, esc, toast, save, validateAgent, signal}) {
  const $ = selector => document.querySelector(selector);
  const selection = $('#ag-select');
  const start = $('#ag-start');
  const end = $('#ag-end');
  const status = $('#ag-call-state');
  const transcript = $('#ag-transcript');
  const elapsed = $('#ag-elapsed');
  const saveButton = $('#ag-save');
  const stage = $('.ag-call-stage');

  let current = null;
  let record = null;
  let timer;
  let disposed = false;

  $('#ag-message-form').hidden = true;

  function selected() {
    return state.agents.find(a => a.id === selection.value) || sample;
  }

  function paint() {
    if (!record || disposed) return;

    transcript.innerHTML = record.messages.map(m =>
      `<div class="ag-bubble ${m.role === 'customer' ? 'ag-bubble-user' : ''}">
        <small>${m.role === 'customer' ? 'You' : esc(record.name)}</small>
        <p lang="si">${esc(m.text)}</p>
      </div>`
    ).join('');

    transcript.scrollTop = transcript.scrollHeight;
    saveButton.disabled = !record.messages.length || !!current || record.saved;
  }

  function setStatus(message) {
    if (!disposed) status.textContent = message;
  }

  function resetControls() {
    if (disposed) return;

    start.hidden = false;
    start.disabled = false;
    end.hidden = true;
    selection.disabled = false;
    stage.classList.remove('is-previewing');
    paint();
  }

  function finish(run, message, completed = false) {
    if (current !== run) return;

    current = null;
    run.abort.abort();
    clearInterval(timer);

    run.audio?.stopCapture();
    run.audio?.clearPlayback();
    void run.audio?.close().catch(() => {});
    run.socket?.close();

    if (record) {
      record.duration = Math.max(1, Math.round((Date.now() - run.started) / 1000));
      record.status = completed ? 'Completed' : 'Needs review';
    }

    setStatus(message);
    resetControls();
  }

  function buildAgent(agent) {
    return toRuntimeSettings(agent, state.knowledge);
  }

  selection.addEventListener('change', () => {
    $('#ag-call-name').textContent = selected().name;
    $('#ag-primary').textContent = selected().primary === 'si'
      ? 'Sinhala'
      : selected().primary;
  }, {signal});

  start.addEventListener('click', async () => {
    if (current || disposed) return;

    const agent = selected();
    let payload;

    try {
      if (agent.id !== 'sample' && !isServerAgent(agent)) {
        throw new Error(
          'Save this agent to Platform before starting a live conversation.'
        );
      }

      if (agent.id === 'sample') {
        payload = buildAgent(agent);
      }
    } catch (error) {
      toast(error.message);
      return;
    }

    const run = {
      abort: new AbortController(),
      started: Date.now(),
      audio: null,
      socket: null,
      ending: false
    };

    current = run;

    record = {
      id: crypto.randomUUID(),
      name: agent.name,
      contact: 'Browser voice test',
      language: 'si',
      status: 'Needs review',
      duration: 0,
      switches: 0,
      date: new Date().toISOString(),
      source: 'Live browser voice',
      summary: 'Browser voice session transcript.',
      messages: [],
      saved: false
    };

    start.hidden = true;
    end.hidden = false;
    selection.disabled = true;
    elapsed.textContent = '00:00';
    transcript.textContent = '';
    saveButton.disabled = true;

    setStatus('Loading saved agent settings...');

    try {
      if (isServerAgent(agent)) {
        const saved = await getAgent(
          agent.id,
          run.abort.signal
        );

        if (current !== run || disposed) return;

        payload = saved.settings;
        record.name = payload.name;

        $('#ag-call-name').textContent = payload.name;
      }

      setStatus('Requesting microphone access...');

      const audio = await createVoiceAudio({
        onFrame: frame => run.socket?.sendAudio(frame),
        onError: message => finish(run, message)
      });

      if (current !== run || disposed) {
        await audio.close();
        return;
      }

      run.audio = audio;
      setStatus('Creating secure voice session...');

      const session = await createVoiceSession(
        payload,
        run.abort.signal
      );

      if (current !== run || disposed) return;

      record.id = session.sessionId;
      setStatus('Connecting to voice service...');

      run.socket = connectVoiceSession(session, {
        localIntegration: location.origin === 'http://localhost:5173',

        onAudio: frame => {
          if (current === run && !run.ending) {
            audio.playPCM(frame);
          }
        },

        onError: message => finish(run, message),

        onClose: () => {
          if (current === run) {
            finish(run, 'Voice connection closed.');
          }
        },

        onEvent: event => {
          if (current !== run || disposed) return;

          switch (event.type) {
            case 'ready':
              if (event.sampleRate !== 16000 ||
                  event.channels !== 1 ||
                  event.encoding !== 'pcm_s16le') {
                finish(run, 'Unsupported audio format.');
                return;
              }

              audio.startCapture();
              stage.classList.add('is-previewing');
              setStatus('Connected - speak naturally');

              timer = setInterval(() => {
                const seconds = Math.floor((Date.now() - run.started) / 1000);

                elapsed.textContent =
                  String(Math.floor(seconds / 60)).padStart(2, '0') +
                  ':' +
                  String(seconds % 60).padStart(2, '0');

                const limit = Math.min(60, Math.max(1, Number(agent.maxDuration) || 10));

                if (seconds >= limit * 60) {
                  end.click();
                }
              }, 1000);

              break;

            case 'audio_start':
              setStatus('Agent speaking...');

              if (event.kind === 'greeting') {
                record.messages.push({
                  role: 'agent',
                  language: 'si',
                  text: payload.greeting
                });
                paint();
              }

              break;

            case 'audio_end':
              setStatus('Listening...');
              break;

            case 'speech_started':
              setStatus('Listening...');
              break;

            case 'utterance_detected':
              setStatus('Processing your speech...');
              break;

            case 'clear':
              audio.clearPlayback();
              setStatus('Listening...');
              break;

            case 'turn_result':
              if (typeof event.transcript === 'string') {
                record.messages.push({
                  role: 'customer',
                  language: 'si',
                  text: event.transcript
                });
              }

              if (typeof event.reply === 'string') {
                record.messages.push({
                  role: 'agent',
                  language: 'si',
                  text: event.reply
                });
              }

              paint();
              break;

            case 'turn_error':
              audio.clearPlayback();
              setStatus('Voice inference failed. Service may be unavailable.');
              break;

            case 'ended':
              finish(run, 'Conversation ended.', true);
              break;
          }
        }
      });
    } catch (error) {
      if (current === run) {
        finish(run,
          error.name === 'NotAllowedError'
            ? 'Microphone permission was denied.'
            : 'Unable to start voice conversation.'
        );
      }
    }
  }, {signal});

  end.addEventListener('click', () => {
    const run = current;

    if (!run || run.ending) return;

    run.ending = true;
    run.audio?.stopCapture();
    run.audio?.clearPlayback();
    void run.audio?.close().catch(() => {});

    setStatus('Ending conversation...');

    if (run.socket?.isReady()) {
      run.socket.end();
    } else {
      finish(run, 'Conversation cancelled.');
    }
  }, {signal});

  saveButton.addEventListener('click', () => {
    if (!record || current || record.saved || !record.messages.length) return;

    const copy = structuredClone(record);
    delete copy.saved;

    state.calls.unshift(copy);

    if (save()) {
      record.saved = true;
      saveButton.disabled = true;
      toast('Transcript saved locally.');
    } else {
      state.calls.shift();
    }
  }, {signal});

  return () => {
    disposed = true;
    clearInterval(timer);

    if (current) {
      const run = current;

      if (run.socket?.isReady()) {
        run.socket.end();
      }

      current = null;
      run.abort.abort();
      run.audio?.stopCapture();
      void run.audio?.close().catch(() => {});
    }
  };
}