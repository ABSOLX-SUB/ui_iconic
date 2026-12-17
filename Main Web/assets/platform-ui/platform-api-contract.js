export const PLATFORM_API = Object.freeze({
  baseURL: 'http://127.0.0.1:3005',
  ttsPath: '/v1/text-to-speech',
  sttPath: '/v1/speech-to-text',
  language: 'si',
  voiceId: 'default',
  audioFormat: 'wav',
  maxCharacters: 1000,
  maxAudioBytes: 5 * 1024 * 1024
});

export const DEFAULT_SPEECH_TEXT =
  'ආයුබෝවන්. ඔබට අද කෙසේද?';

export function platformSpeechPayload(input) {
  const text = String(input ?? '').trim();

  if (!text || text.length > PLATFORM_API.maxCharacters) {
    throw new Error('Enter between 1 and 1,000 characters.');
  }

  return {
    text,
    voiceId: PLATFORM_API.voiceId,
    language: PLATFORM_API.language
  };
}

const shellQuote = value =>
  "'" + String(value).replaceAll("'", "'\\''") + "'";

export function platformSnippet(
  model = 'tts',
  language = 'javascript',
  input = DEFAULT_SPEECH_TEXT
) {
  if (!['tts', 'stt'].includes(model)) {
    throw new Error('Unsupported speech service.');
  }

  if (!['javascript', 'python', 'curl'].includes(language)) {
    throw new Error('Unsupported example language.');
  }

  const stt = model === 'stt';
  const payload = stt ? null : platformSpeechPayload(input);
  const path = stt ? PLATFORM_API.sttPath : PLATFORM_API.ttsPath;

  if (language === 'javascript') {
    return [
      '// Node.js server-side example.',
      '// Local development Platform only.',
      '// Set ICORENIC_API_KEY in your environment.',
      'import { readFile, writeFile } from "node:fs/promises";',
      '',
      'const baseURL = process.env.ICORENIC_BASE_URL',
      '  || "http://127.0.0.1:3005";',
      'const key = process.env.ICORENIC_API_KEY;',
      'if (!key) throw new Error("API key is required");',
      '',
      ...(stt ? [
        'const audio = await readFile("recording.wav");',
        'if (audio.length < 44 || audio.length > 5 * 1024 * 1024) {',
        '  throw new Error("Invalid WAV file size");',
        '}',
        'if (audio.toString("ascii", 0, 4) !== "RIFF" ||',
        '    audio.toString("ascii", 8, 12) !== "WAVE") {',
        '  throw new Error("WAV audio is required");',
        '}',
        'const body = {',
        '  audioBase64: audio.toString("base64"),',
        '  audioFormat: "wav",',
        '  language: "si"',
        '};'
      ] : [
        'const body = ' + JSON.stringify(payload, null, 2) + ';'
      ]),
      '',
      'const response = await fetch(baseURL + "' + path + '", {',
      '  method: "POST",',
      '  headers: {',
      '    Authorization: `Bearer ${key}`,',
      '    "Content-Type": "application/json"',
      '  },',
      '  body: JSON.stringify(body)',
      '});',
      '',
      'if (!response.ok) {',
      '  throw new Error(`Platform request failed: ${response.status}`);',
      '}',
      '',
      'const result = await response.json();',
      ...(stt ? [
        'console.log(result.text);'
      ] : [
        'await writeFile(',
        '  "voice.wav",',
        '  Buffer.from(result.audioBase64, "base64")',
        ');'
      ])
    ].join('\n');
  }

  if (language === 'python') {
    return [
      '# Python server-side example.',
      '# Local development Platform only.',
      'import os',
      'import base64',
      'import json',
      'from pathlib import Path',
      'from urllib.request import Request, urlopen',
      '',
      'base_url = os.environ.get(',
      '    "ICORENIC_BASE_URL", "http://127.0.0.1:3005"',
      ').rstrip("/")',
      'key = os.environ["ICORENIC_API_KEY"]',
      '',
      ...(stt ? [
        'audio = Path("recording.wav").read_bytes()',
        'if not 44 <= len(audio) <= 5 * 1024 * 1024:',
        '    raise ValueError("Invalid WAV file size")',
        'if audio[:4] != b"RIFF" or audio[8:12] != b"WAVE":',
        '    raise ValueError("WAV audio is required")',
        'body = {',
        '    "audioBase64": base64.b64encode(audio).decode("ascii"),',
        '    "audioFormat": "wav",',
        '    "language": "si"',
        '}'
      ] : [
        'body = {',
        '    "text": ' + JSON.stringify(payload.text) + ',',
        '    "voiceId": "default",',
        '    "language": "si"',
        '}'
      ]),
      '',
      'request = Request(',
      '    base_url + "' + path + '",',
      '    data=json.dumps(body).encode("utf-8"),',
      '    headers={',
      '        "Authorization": "Bearer " + key,',
      '        "Content-Type": "application/json"',
      '    },',
      '    method="POST"',
      ')',
      '',
      'with urlopen(request, timeout=180) as response:',
      '    result = json.load(response)',
      '',
      ...(stt ? [
        'print(result["text"])'
      ] : [
        'Path("voice.wav").write_bytes(',
        '    base64.b64decode(result["audioBase64"])',
        ')'
      ])
    ].join('\n');
  }

  return [
    '# Bash example; requires curl and jq.',
    '# Set ICORENIC_API_KEY before running.',
    'set -o pipefail',
    'BASE_URL="${ICORENIC_BASE_URL:-http://127.0.0.1:3005}"',
    ': "${ICORENIC_API_KEY:?Set ICORENIC_API_KEY first}"',
    '',
    ...(stt ? [
      'base64 < recording.wav | tr -d \'\\r\\n\' |',
      '  jq -Rs \'{audioBase64: ., audioFormat: "wav", language: "si"}\' |',
      '  curl --fail-with-body -sS "$BASE_URL' + path + '" \\',
      '    -H "Authorization: Bearer $ICORENIC_API_KEY" \\',
      '    -H "Content-Type: application/json" \\',
      '    --data-binary @- | jq -er .text'
    ] : [
      'curl --fail-with-body -sS "$BASE_URL' + path + '" \\',
      '  -H "Authorization: Bearer $ICORENIC_API_KEY" \\',
      '  -H "Content-Type: application/json" \\',
      '  --data ' + shellQuote(JSON.stringify(payload)) + ' \\',
      '  | jq -er .audioBase64 | base64 -d > voice.wav'
    ])
  ].join('\n');
}

export const PLATFORM_BUILD_PROMPT = [
  'Integrate the ICORENIC Platform speech API.',
  'Use the configured Platform base URL.',
  'The current local development URL is http://127.0.0.1:3005.',
  'Keep ICORENIC_API_KEY in server environment variables.',
  'Authenticate using Authorization: Bearer <API key>.',
  'POST /v1/text-to-speech with JSON fields text, voiceId and language.',
  'Use voiceId default, language si and at most 1,000 characters.',
  'Decode audioBase64 from the JSON response into WAV audio.',
  'POST /v1/speech-to-text with JSON fields audioBase64, audioFormat and language.',
  'Use WAV audio up to 5 MiB, audioFormat wav and language si.',
  'Read the text field from the transcription response.',
  'Handle authentication, validation, rate-limit and service errors.',
  'Do not expose API keys in client source code or logs.',
  'Do not assume production access, streaming, adjustable speed,',
  'additional voices, commercial billing or MCP support.',
  'Current speech access is non-production development only.'
].join(' ');
