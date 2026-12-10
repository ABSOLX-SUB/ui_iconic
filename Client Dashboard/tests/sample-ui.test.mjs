import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleView} from '../sample-ui.js';
const sample={metrics:{calls:16,resolution:81.3,response_ms:840,credits:9530},credit_allowance:10000,credits_used:470,minutes:23.5,tokens:12000,activity:[1,2,1,3,4,3,2],agents:[],calls:[],enquiries:[],usage:[],languages:[]};
test('sample renderer never populates an actual disconnected response',()=>assert.equal(sampleView('overview',{sample:null}),''));
test('sample report identifies fictional numbers',()=>{const html=sampleView('reports',{sample});assert.ok(html.includes('Fictional'));assert.ok(html.includes('12,000'));});
test('fictional call data cannot inject markup',()=>{const html=sampleView('calls',{sample:{...sample,calls:[{id:'<script>',caller:'<img src=x>',department:'Loans',agent:'Test',language:'English',duration_seconds:60,outcome:'Resolved'}]}});assert.ok(!html.includes('<img src=x>'));assert.ok(html.includes('&lt;img'));});
test('unrelated pages keep their original implementation',()=>assert.equal(sampleView('support',{sample}),''));
