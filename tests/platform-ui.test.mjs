import test from 'node:test';
import assert from 'node:assert/strict';
import {validateSheet,searchKnowledge,demoReply,demoAgents} from '../Main Web/assets/platform-ui/model.js';
import {auth,docs,legal,publicRoutes} from '../Main Web/assets/platform-ui/public-pages.js';
test('product sheets reject invalid rates and reversed validity dates',()=>{
 const valid={name:'Support plan',rate:'1200',from:'2026-12-01',to:'2026-12-31'};
 assert.equal(validateSheet(valid),'');
 for(const invalid of [{...valid,name:' '},{...valid,rate:'NaN'},{...valid,rate:-1},{...valid,to:'2026-01-01'},{...valid,from:''}])assert.notEqual(validateSheet(invalid),'');
});
test('knowledge matching returns source excerpts and never fabricates an answer',()=>{
 const sources=[{id:'1',name:'Hours',text:'We open at 9 am Monday.'},{id:'2',name:'Rate',text:'The monthly rate is LKR 1200.'}];
 assert.equal(searchKnowledge(sources,'monthly rate')[0].id,'2');
 assert.equal(searchKnowledge(sources,'open')[0].excerpt,sources[0].text);
 assert.deepEqual(searchKnowledge(sources,'unlisted detail'),[]);
 assert.deepEqual(searchKnowledge(sources,'  '),[]);
});
test('all four demo agents provide matching scripted and fallback replies',()=>{
 assert.equal(demoAgents.length,4);
 for(const agent of demoAgents){assert.equal(demoReply(agent.id,agent.question).fallback,false);assert.equal(demoReply(agent.id,'unrelated question xyz').fallback,true);}
 assert.equal(demoReply('unknown','hello'),null);
});
test('Account pages expose sign-in, docs use Platform routes and policies remain drafts', t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'location');
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');

  Object.defineProperty(globalThis, 'location', {
    value: {hash: '#sign-in/agent'},
    configurable: true
  });

  Object.defineProperty(globalThis, 'window', {
    value: {ICORENIC_CONFIG: {}},
    configurable: true
  });

  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'location', previous);
    else delete globalThis.location;

    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow);
    else delete globalThis.window;
  });

  for (const product of ['agent', 'api']) {
    globalThis.location.hash = '#sign-in/' + product;

    const html = auth('sign-in');

    assert.match(html, /Welcome back/);
    assert.match(html, /type="email"/);
    assert.match(html, /type="password"/);
    assert.doesNotMatch(html, /Account access is coming soon/);
  }

  const documentation = docs();

  assert.match(documentation, /v1\/text-to-speech/);
  assert.match(documentation, /v1\/speech-to-text/);
  assert.doesNotMatch(documentation, /v1\/audio\/speech/);

  for (const route of ['terms', 'privacy', 'acceptable-use']) {
    assert.match(legal(route), /Draft for review/);
  }

  assert.ok(publicRoutes.includes('voice-samples'));
});
