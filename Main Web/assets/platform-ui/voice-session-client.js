import {platformRequest} from './auth-client.js';

export async function createVoiceSession(agent, signal, agentId) {
  if (agent.language !== 'si') {
    throw new Error('Live voice currently supports Sinhala only.');
  }

  const authorization = await platformRequest('/v1/session-tokens', {
    method: 'POST',
    body: {scope: 'voice_agent'},
    signal
  });

  const browserToken = authorization?.token;

  if (typeof browserToken !== 'string' ||
      !browserToken ||
      !Number.isFinite(Date.parse(authorization.expiresAt)) ||
      Date.parse(authorization.expiresAt) <= Date.now()) {
    throw new Error('Invalid or expired voice authorization.');
  }

  const result = await platformRequest('/v1/voice-agent/sessions', {
    method: 'POST',
    bearer: browserToken,
    body: agentId ? {agent, agentId} : {agent},
    signal
  });

  if (!result?.sessionId || !result?.streamToken ||
      !result?.websocketUrl) {
    throw new Error('Invalid voice session response.');
  }

  return result;
}

export function connectVoiceSession(session, {
  onEvent = () => {},
  onAudio = () => {},
  onClose = () => {},
  onError = () => {},
  localIntegration = false
} = {}) {
  const url = new URL(
    localIntegration && location.origin === 'http://localhost:5173'
      ? 'ws://127.0.0.1:8011/v1/voice-agent/stream'
      : session.websocketUrl
  );

  if (url.protocol !== 'wss:' &&
      !(localIntegration &&
        location.origin === 'http://localhost:5173' &&
        url.href === 'ws://127.0.0.1:8011/v1/voice-agent/stream')) {
    throw new Error('Secure voice streaming is required.');
  }

  if (url.username || url.password || url.search || url.hash) {
    throw new Error('Invalid voice streaming URL.');
  }

  const socket = new WebSocket(url);
  socket.binaryType = 'arraybuffer';

  let ready = false;
  let ending = false;
  let closed = false;
  let endTimer;

  const startupTimer = setTimeout(() => {
    if (!ready && !closed) {
      onError('Voice connection timed out.');
      socket.close();
    }
  }, 20000);

  socket.addEventListener('open', () => {
    socket.send(JSON.stringify({
      type: 'start',
      sessionId: session.sessionId,
      streamToken: session.streamToken
    }));
  });

  socket.addEventListener('message', event => {
    if (event.data instanceof ArrayBuffer) {
      if (ready && !ending) onAudio(event.data);
      return;
    }

    let message;

    try {
      message = JSON.parse(event.data);
    } catch {
      onError('Invalid voice stream response.');
      socket.close();
      return;
    }

    if (message.type === 'ready') {
      ready = true;
      clearTimeout(startupTimer);
    }

    if (message.type === 'ended') {
      ready = false;
      ending = true;
    }

    onEvent(message);

    if (message.type === 'ended') socket.close();
  });

  socket.addEventListener('error', () => {
    onError('Voice streaming connection failed.');
  });

  socket.addEventListener('close', event => {
    closed = true;
    ready = false;
    clearTimeout(startupTimer);
    clearTimeout(endTimer);
    onClose({code: event.code, ending});
  });

  return {
    sendAudio(frame) {
      if (!ready || ending ||
          socket.readyState !== WebSocket.OPEN ||
          !(frame instanceof ArrayBuffer) ||
          frame.byteLength !== 640 ||
          socket.bufferedAmount > 65536) {
        return false;
      }

      socket.send(frame);
      return true;
    },

    interrupt() {
      if (ready && !ending &&
          socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({type: 'interrupt'}));
      }
    },

    end() {
      if (closed || ending) return;

      ending = true;

      if (ready && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({type: 'end'}));
        endTimer = setTimeout(() => socket.close(), 5000);
      } else {
        socket.close();
      }
    },

    close() {
      ending = true;
      socket.close();
    },

    isReady() {
      return ready && !ending && !closed;
    }
  };
}
