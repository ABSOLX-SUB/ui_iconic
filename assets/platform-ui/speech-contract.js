export const SPEECH_V1={baseURL:'https://213-199-53-2.sslip.io/v1',ttsModel:'sinhala-tts-1',asrModel:'sinhala-asr-1',maxCharacters:1000,maxBytes:25*1024*1024,maxAudioSeconds:600,formats:['mp3','wav','flac','pcm']};
export function speechPayload(input,speed=1,response_format='mp3'){
 if(!String(input).trim())throw new Error('Add Sinhala text first.');
 if(Array.from(input).length>SPEECH_V1.maxCharacters)throw new Error('Use up to 1,000 characters per request. Split longer text at sentence boundaries.');
 if(!Number.isFinite(speed)||speed<.5||speed>2)throw new Error('Choose a speed between 0.5 and 2.0.');
 if(!SPEECH_V1.formats.includes(response_format))throw new Error('Choose MP3, WAV, FLAC, or PCM.');
 return {model:SPEECH_V1.ttsModel,input,voice:'default',response_format,speed};
}
export function transcriptionForm(file){
 if(!file||!file.size)throw new Error('Choose a nonempty audio recording.');
 if(file.size>SPEECH_V1.maxBytes)throw new Error('Choose a recording under 25 MB.');
 const data=new FormData();data.append('file',file);data.append('model',SPEECH_V1.asrModel);data.append('language','si');data.append('response_format','json');return data;
}
export async function speechError(response){
 const messages={400:'Check the input and request options.',401:'The service could not authenticate. Ask your administrator to check the server key.',413:'The recording exceeds the 25 MB upload limit.',429:'The rate, concurrency, or daily audio limit was reached.',503:'The speech service is busy.'};
 const delay=response.headers?.get('Retry-After');
 return (messages[response.status]||'The speech request failed. Please try again.')+([429,503].includes(response.status)?(delay&&/^\d+$/.test(delay)?' Try again in '+Number(delay)+' seconds.':' Wait before retrying.'):'');
}
const quote=value=>"'"+String(value).replaceAll("'","'\\''")+"'";
export function hostedSnippet(model='tts',language='javascript',input='ආයුබෝවන්. ඔබේ ඊළඟ අදහසට හඬක් දෙමු.',speed=1,format='mp3'){
 const asr=model==='stt',payload=asr?null:speechPayload(input,speed,format),path=asr?'audio/transcriptions':'audio/speech';
 if(language==='curl')return 'curl --fail-with-body "'+SPEECH_V1.baseURL+'/'+path+'" \\\n  -H "Authorization: Bearer $SINHALA_API_KEY" \\\n  '+(asr?'-F "file=@recording.wav" \\\n  -F "model=sinhala-asr-1" \\\n  -F "language=si"':'-H "Content-Type: application/json" \\\n  --data '+quote(JSON.stringify(payload))+' \\\n  --output voice.'+format);
 if(language==='python')return 'import os\nfrom openai import OpenAI\n\nclient = OpenAI(\n    base_url="'+SPEECH_V1.baseURL+'",\n    api_key=os.environ["SINHALA_API_KEY"]\n)\n\n'+(asr?'with open("recording.wav", "rb") as audio:\n    result = client.audio.transcriptions.create(\n        model="sinhala-asr-1", file=audio, language="si"\n    )\nprint(result.text)':'audio = client.audio.speech.create(\n    model="sinhala-tts-1", voice="default",\n    input='+JSON.stringify(input)+',\n    speed='+speed+', response_format="'+format+'"\n)\naudio.write_to_file("voice.'+format+'")');
 return '// Run on your server (Node.js). Never expose this key in a browser.\n'+(asr?'const { openAsBlob } = await import("node:fs");\nconst audioFile = await openAsBlob("recording.wav", { type: "audio/wav" });\nconst body = new FormData();\nbody.append("file", audioFile);\nbody.append("model", "sinhala-asr-1");\nbody.append("language", "si");\n\n':'')+'const response = await fetch("'+SPEECH_V1.baseURL+'/'+path+'", {\n  method: "POST",\n  headers: {\n    Authorization: `Bearer ${process.env.SINHALA_API_KEY}`'+(asr?'':',\n    "Content-Type": "application/json"')+'\n  },\n  body: '+(asr?'body':'JSON.stringify('+JSON.stringify(payload,null,2).replaceAll('\n','\n  ')+')')+'\n});\nif (!response.ok) {\n  const error = await response.json();\n  throw new Error(error.error?.message || "Speech request failed");\n}\n'+(asr?'const { text } = await response.json();':'const audio = await response.blob();');
}
