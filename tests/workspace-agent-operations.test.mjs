import test from 'node:test';
import assert from 'node:assert/strict';
import {attentionItems,agentDirectory,knowledgeDesk,campaignMonitor,campaignMetrics} from '../Client Dashboard/agent-operations.js';
const data={workspace:{},branding:{departments:[]},agents:[],knowledge:[],records:[],call_activity:{items:[],days:7}};
test('empty screens do not claim live service or fabricate activity',()=>{
 assert.match(agentDirectory(data),/Your voice team starts here/);
 assert.match(knowledgeDesk(data),/No knowledge published yet/);
 assert.match(campaignMonitor(data),/No campaign plans yet/);
 assert.equal(attentionItems(data).reduce((s,r)=>s+r[0],0),0);
});
test('campaign telemetry preserves unknown usage and counts terminal attempts',()=>{
 const rows=[{state:'Ended',outcome:'Resolved',reported_credits:4},{state:'Failed',outcome:'Missed'},{state:'Active'}];
 assert.deepEqual(campaignMetrics(rows),{attempts:3,inProgress:1,resolved:1,followups:0,missed:1,failed:1,credits:null,completed:2});
 assert.equal(campaignMetrics([{state:'Ended',reported_credits:0}]).credits,0);
});
test('attention excludes test calls; text is escaped',()=>{
 const d={...data,knowledge:[{id:'s',name:'<script>unsafe</script>',state:'Draft'}],call_activity:{items:[{mode:'test',state:'Failed'},{mode:'production',state:'Failed',outcome:'Follow-up'}]}};
 assert.equal(attentionItems(d)[0][0],1);
 assert.equal(attentionItems(d)[1][0],1);
 assert.match(knowledgeDesk(d),/&lt;script&gt;/);
 assert.doesNotMatch(knowledgeDesk(d),/<script>/);
});
