import test from 'node:test';
import assert from 'node:assert/strict';
import {outcomeView,campaignResults} from '../outcome-ui.js';
test('unconnected outcomes show unknown instead of zero sales',()=>{
 const html=outcomeView('overview',{outcome_focus:'sales',sample:null});
 assert.ok(html.includes('Calls handled'));
 assert.ok(html.includes('Awaiting connected records'));
 assert.ok(!html.includes('<strong>0</strong>'));
});
test('public service view prioritizes resolution and referrals',()=>{
 const html=outcomeView('overview',{outcome_focus:'service',sample:null});
 assert.ok(html.includes('Calls resolved'));
 assert.ok(html.includes('Callbacks needed'));
 assert.ok(!html.includes('Confirmed sales'));
});
test('outcome evidence escapes untrusted customer labels',()=>{
 const html=outcomeView('enquiries',{outcome_focus:'sales',sample:{outcomes:{date:'2026-12-09',metrics:{},tasks:[],cases:[{subject:'<img src=x>',department:'<script>',stage:'qualified',id:'a',call_id:'" onmouseover="x',source:'Inbound',owner:'Team',evidence:'<b>unsafe</b>'}]}}});
 assert.ok(html.includes('&lt;img'));
 assert.ok(!html.includes('<img src=x>'));
 assert.ok(!html.includes('data-id="" onmouseover'));
});
test('outcome pages do not replace unrelated features',()=>{
 assert.equal(outcomeView('support',{outcome_focus:'sales'}),'');
 assert.equal(campaignResults({sample:null}),'');
});
