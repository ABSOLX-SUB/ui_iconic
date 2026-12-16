import test from 'node:test';
import assert from 'node:assert/strict';
import {apiSnippet,initApiWorkspace} from '../Main Web/assets/platform-ui/api-workspace.js';
import {escapeHTML} from '../Main Web/core.js';
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
test('TTS server example preserves text and sends the v1 contract',async()=>{
 const text='ආයුබෝවන්. It\'s "your" voice.\nNew line <script> & more';let captured;
 await new AsyncFunction('fetch','process',apiSnippet('tts','javascript',text,1,'wav'))(async(url,options)=>{captured={url,...options};return {ok:true,blob:async()=>new Blob(['audio'])};},{env:{SINHALA_API_KEY:'test-placeholder'}});
 assert.match(captured.url,/\/v1\/audio\/speech$/);assert.equal(captured.method,'POST');assert.equal(captured.headers.Authorization,'Bearer test-placeholder');
 assert.deepEqual(JSON.parse(captured.body),{model:'sinhala-tts-1',input:text,voice:'default',response_format:'wav',speed:1});
});
test('ASR server example sends multipart model, file and Sinhala language without forcing a content type',async()=>{
 let captured;const recording=new Blob(['audio'],{type:'audio/wav'});
 const snippet=apiSnippet('stt');assert.match(snippet,/await import\("node:fs"\)/);
 await new AsyncFunction('fetch','process','nodeFS',snippet.replace('await import("node:fs")','nodeFS'))(async(url,options)=>{captured={url,...options};return {ok:true,json:async()=>({text:'Hello'})};},{env:{SINHALA_API_KEY:'test-placeholder'}},{openAsBlob:async()=>recording});
 assert.match(captured.url,/\/v1\/audio\/transcriptions$/);assert.equal(captured.body.get('language'),'si');assert.equal(captured.body.get('model'),'sinhala-asr-1');assert.equal(captured.body.get('file').size,recording.size);assert.equal(captured.headers['Content-Type'],undefined);
});

test('Dashboard derives preview counts, escapes stored names and does not invent live usage',()=>{
 const api=initApiWorkspace({config:{},icon:()=>'<svg></svg>',esc:escapeHTML,copy:()=>{},readKeys:()=>[{id:'1',name:'<img src=x onerror=alert(1)>',scopes:['tts:write'],prefix:'preview_not_valid_123',created:'2026-12-08',revoked:false},{id:'2',name:'Retired',scopes:[],prefix:'preview_not_valid_456',created:'2026-12-08',revoked:true}]});
 const html=api.views['api-keys']();assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img src=x'));
 const overview=api.views['developer-hub']();assert.match(overview,/Preview keys<\/span><strong>1/);assert.match(overview,/API requests<\/span><strong>—/);assert.match(overview,/Billing not connected/);
 assert.match(api.views['api-settings'](),/Not connected/);
});
