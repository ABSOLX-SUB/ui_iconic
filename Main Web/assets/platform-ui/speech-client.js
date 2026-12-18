import {platformRequest} from './auth-client.js';

let speechKey = '';

export function setSpeechKey(value) {
  const key = String(value || '').trim();

  if (!/^ic_live_[A-Za-z0-9_-]{43}$/.test(key)) {
    throw new Error('Enter a valid ICORENIC workspace API key.');
  }

  speechKey = key;
}

export function clearSpeechKey() {
  speechKey = '';
}

export function hasSpeechKey() {
  return Boolean(speechKey);
}

function requireKey() {
  if (!speechKey) {
    throw new Error('Connect a workspace API key first.');
  }

  return speechKey;
}

export async function generateSpeech(text, signal) {
  const input = String(text || '').trim();

  if (!input || input.length > 1000) {
    throw new Error('Enter between 1 and 1,000 characters.');
  }

  const result = await platformRequest('/v1/text-to-speech', {
    method: 'POST',
    bearer: requireKey(),
    signal,
    body: {
      text: input,
      voiceId: 'default',
      language: 'si'
    }
  });

  if (
    result.audioFormat !== 'wav' ||
    typeof result.audioBase64 !== 'string'
  ) {
    throw new Error('Invalid audio response from Platform.');
  }

  const decoded = atob(result.audioBase64);
  const bytes = Uint8Array.from(decoded, c => c.charCodeAt(0));

  if (
    bytes.length < 44 ||
    decoded.slice(0, 4) !== 'RIFF' ||
    decoded.slice(8, 12) !== 'WAVE'
  ) {
    throw new Error('The service returned invalid WAV audio.');
  }

  return new Blob([bytes], {type:'audio/wav'});
}

export async function transcribeSpeech(file, signal) {
  if (!file) {
    throw new Error('Choose a WAV recording first.');
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error('The WAV recording must not exceed 5 MiB.');
  }

  if (file.size < 44) {
    throw new Error('The recording is not valid WAV audio.');
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  const header = String.fromCharCode(...bytes.subarray(0, 12));

  if (
    header.slice(0, 4) !== 'RIFF' ||
    header.slice(8, 12) !== 'WAVE'
  ) {
    throw new Error('Only WAV recordings are currently supported.');
  }

  let binary = '';

  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(
      ...bytes.subarray(i, i + 8192)
    );
  }

  const result = await platformRequest('/v1/speech-to-text', {
    method: 'POST',
    bearer: requireKey(),
    signal,
    body: {
      audioBase64: btoa(binary),
      audioFormat: 'wav',
      language: 'si'
    }
  });

  if (typeof result.text !== 'string') {
    throw new Error('Invalid transcription response.');
  }

  return result.text;
}

export function connectSpeechKey() {
  if (hasSpeechKey()) return true;

  const value = window.prompt(
    'Enter your ICORENIC workspace API key. ' +
    'It will be kept in memory only until the page reloads.'
  );

  if (!value) return false;

  setSpeechKey(value);
  return true;
}

if (typeof window !== "undefined") window.addEventListener('pagehide', clearSpeechKey);
