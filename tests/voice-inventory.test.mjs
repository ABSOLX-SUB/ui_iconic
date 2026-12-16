import test from 'node:test';
import assert from 'node:assert/strict';
import {VOICE_INVENTORY,filterVoiceInventory} from '../Main Web/assets/platform-ui/voice-inventory.js';
test('voice inventory matches the supplied language and Sinhala type totals',()=>{
 assert.equal(VOICE_INVENTORY.length,45);
 assert.equal(new Set(VOICE_INVENTORY.map(v=>v.id)).size,45);
 assert.equal(filterVoiceInventory({language:'si'}).length,25);
 assert.equal(filterVoiceInventory({language:'ta'}).length,10);
 assert.equal(filterVoiceInventory({language:'en'}).length,10);
 for(const [type,count] of [['male',10],['female',10],['kids',5]])assert.equal(filterVoiceInventory({language:'si',type}).length,count);
 assert.ok(VOICE_INVENTORY.every(v=>v.engineId===null&&v.audio===null));
});
test('inventory combines search, shortlist, language and type without inventing Tamil genders',()=>{
 assert.equal(filterVoiceInventory({language:'ta',type:'male'}).length,0);
 assert.deepEqual(filterVoiceInventory({savedOnly:true,saved:['catalog-si-kids-2','warm'],query:'  KIDS  '}).map(v=>v.id),['catalog-si-kids-2']);
 assert.equal(filterVoiceInventory({savedOnly:true}).length,0);
 const before=VOICE_INVENTORY.map(v=>v.id);filterVoiceInventory({sort:'name'});assert.deepEqual(VOICE_INVENTORY.map(v=>v.id),before);
});
