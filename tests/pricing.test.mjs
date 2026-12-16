import test from 'node:test';
import assert from 'node:assert/strict';
import {estimateSpeechCost,TTS_PLANS} from '../Main Web/platform-core.js';
test('API quote is proportional with no minimum block charge',()=>{assert.equal(estimateSpeechCost(0),0);assert.equal(estimateSpeechCost(1),.02);assert.equal(estimateSpeechCost(1250),25);assert.equal(estimateSpeechCost(100000),2000);assert.equal(estimateSpeechCost(1000000000),20000000);});
test('API quote rejects empty, invalid, fractional and excessive usage',()=>{for(const value of ['', ' ', -1, .5, 'x', Infinity, 1000000001])assert.equal(estimateSpeechCost(value),null);});
test('TTS plans offer increasing allowances and lower unit rates',()=>{assert.equal(TTS_PLANS.length,3);for(let i=1;i<TTS_PLANS.length;i++){const a=TTS_PLANS[i-1],b=TTS_PLANS[i];assert.ok(b.characters>a.characters);assert.ok(b.price/b.characters<a.price/a.characters);}});
