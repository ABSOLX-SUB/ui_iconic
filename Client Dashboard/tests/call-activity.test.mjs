import test from 'node:test';
import assert from 'node:assert/strict';
import {activityView} from '../call-activity.js';
import {overviewNumbers,visualOverview} from '../visual-overview.js';

const call={id:'stored-1',external_id:'<script>alert(1)</script>',agent_name:'Soul',caller_ref:'Private caller',language:'English',direction:'Inbound',state:'Ended',outcome:'Follow-up',summary:'Asked about a service',next_action:'Return call',started_at:'2026-12-09T03:00:00Z',duration_seconds:120};
const data={workspace:{org_id:'qa',role:'viewer'},call_activity:{mode:'test',days:7,items:[call],metrics:{calls:1,leads:1}},outcome_focus:'sales'};
test('stored calls use measured durations and separate test labels',()=>{
 const n=overviewNumbers(data);
 assert.equal(n.seconds,120);assert.equal(n.average,120);assert.equal(n.metrics.followups,1);
 assert.equal(n.metrics.leads,1);assert.equal(n.credits,undefined);
 const html=visualOverview(data);
 assert.match(html,/Local test events/);assert.match(html,/Last 7 days/);
 assert.match(html,/data-activity-action="detail"/);
 assert.doesNotMatch(html,/data-action="sample-call"/);
 assert.match(html,/Campaign results and reminder schedules are not connected/);
});
test('history escapes server content and keeps samples separate',()=>{
 const html=activityView('calls',data);
 assert.doesNotMatch(html,/<script>/);assert.match(html,/&lt;script&gt;/);
 assert.match(html,/Local test records/);assert.match(html,/recordings.*not connected/i);
 assert.equal(activityView('calls',{...data,sample:{}}),'');
});
test('missing call data does not invent metrics',()=>{
 const html=activityView('reports',{workspace:{},call_activity:{items:[],metrics:{}}});
 assert.match(html,/No stored call events yet/);assert.match(html,/—/);
 assert.equal(overviewNumbers({workspace:{}}).metrics.calls,null);
});
