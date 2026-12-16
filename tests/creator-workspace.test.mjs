import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {filterCreatorVoices,CREATOR_VOICES,validateAsset} from '../Main Web/assets/platform-ui/creator-model.js';
test('voice library combines saved, language and category filters',()=>{
  assert.deepEqual(filterCreatorVoices({language:'si',category:'Narration',savedOnly:true,saved:['calm','narration']}).map(v=>v.id),['calm']);
  assert.equal(filterCreatorVoices({query:'  WARM  '})[0].id,'warm');
  assert.equal(filterCreatorVoices({query:'no-such-voice'}).length,0);
  assert.equal(filterCreatorVoices({savedOnly:true,saved:[]}).length,0);
});
test('voice sorting does not mutate featured order',()=>{
  const before=CREATOR_VOICES.map(v=>v.id);const list=filterCreatorVoices({sort:'name'});
  assert.equal(list[0].name,'Calm');assert.deepEqual(CREATOR_VOICES.map(v=>v.id),before);
});
test('every voice preview references a bundled nonempty audio asset',async()=>{
  for(const voice of CREATOR_VOICES){const bytes=await readFile(new URL('../Main Web/assets/audio/'+voice.audio,import.meta.url));assert.ok(bytes.length>1000,voice.id);}
});
test('asset uploads reject oversized and active-content files',()=>{
  assert.equal(validateAsset({name:'narration.MP3',size:1024}), '');
  assert.equal(validateAsset({name:'script.txt',size:25*1024*1024}), '');
  assert.match(validateAsset({name:'clip.mp4',size:25*1024*1024+1}),/25 MB/);
  assert.match(validateAsset({name:'page.html',size:100}),/Choose audio/);
  assert.match(validateAsset({name:'image.svg',size:100}),/Choose audio/);
});
