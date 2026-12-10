import test from 'node:test';
import assert from 'node:assert/strict';
import {operationsView,operationNav,visibleWork,workFilters,workspaceNav,allWorkspaceNav,menuEditor,requestChoices} from '../operations.js';
const booking={id:'saved',state:'Requested',payload:{module:'clinic',action:'consultation',section:'bookings',department_id:'team',title:'<script>bad</script>',reference:'CASE-1',owner:'Team',start_at:'2027-01-10T10:00:00+05:30',end_at:'2027-01-10T10:30:00+05:30',details:{},history:[]}};
const data={workspace:{role:'viewer',preview:true,local:true},branding:{departments:[{id:'team',name:'Team'}]},operations:{enabled:['clinic'],catalogue:[{id:'clinic',name:'Medical appointments',goal:'Bookings',fields:[],actions:[{id:'consultation',section:'bookings',name:'Consultation'}],steps:['Verify'],systems:['Calendar'],exceptions:['Cancellation']}],items:[booking,{...booking,id:'order',payload:{...booking.payload,section:'orders'}}],examples:[{...booking,id:'example',sample:true}],states:['Requested'],transitions:{}}};
const reset=()=>Object.assign(workFilters,{module:'',status:'',query:'',mode:'saved',date:'2027-01-10',calendar:'week'});
test('all feature sections are available by default',()=>{assert.deepEqual(operationNav(data).map(x=>x[0]),['operations','bookings','orders','tracking','calendar','followups']);});
test('saved work and fictional examples never mix',()=>{reset();assert.equal(visibleWork(data,'operations').length,2);workFilters.mode='sample';assert.deepEqual(visibleWork(data,'operations').map(r=>r.id),['example']);});
test('tracking includes orders and search filters actual references',()=>{reset();assert.equal(visibleWork(data,'tracking')[0].id,'order');workFilters.query='missing';assert.equal(visibleWork(data,'tracking').length,0);});
test('calendar excludes cancelled work and renders customer text safely',()=>{reset();const html=operationsView('calendar',{...data,operations:{...data.operations,items:[booking,{...booking,id:'cancelled',state:'Cancelled',payload:{...booking.payload,title:'Cancelled appointment'}}]}});assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>bad'));assert.ok(!html.includes('>Cancelled appointment<'));assert.ok(html.includes('10 Jan'));});
test('preview can inspect work but cannot create a record',()=>{reset();const html=operationsView('operations',data);assert.match(html,/data-work-action="new" disabled/);assert.ok(html.includes('Read-only preview.'));});

test('calendar shows appointment and follow-up as separate commitments',()=>{
 reset();workFilters.date='2027-01-09';
 const item={...booking,payload:{...booking.payload,due_at:'2027-01-09T18:00:00+05:30'}};
 const view=operationsView('calendar',{...data,operations:{...data.operations,items:[item]}});
 assert.match(view,/09 Jan, 18:00.*Follow-up due/);
 assert.match(view,/10 Jan, 10:00.*Appointments &amp; bookings/);
 assert.equal((view.match(/class="work-event"/g)||[]).length,2);
 const followups=operationsView('followups',{...data,operations:{...data.operations,items:[item]}});
 assert.match(followups,/09 Jan, 18:00/);
});

test('client menu excludes CRM work screens while admin records remain intact',()=>{
 const configured={...data,overview_preferences:{hidden_pages:['orders','tracking','overview','settings']}};
 const ids=workspaceNav(configured).map(n=>n[0]);
 assert.ok(!ids.includes('orders'));assert.ok(!ids.includes('tracking'));
 assert.ok(ids.includes('overview'));assert.ok(ids.includes('settings'));
 assert.ok(!allWorkspaceNav().some(n=>['operations','bookings','orders','tracking','calendar','followups'].includes(n[0])));
 assert.match(operationsView('orders',configured),/Orders/);
 assert.doesNotMatch(menuEditor(configured),/name="menu-page" value="orders"/);
});
test('unconfigured sections explain setup without creating the wrong request',()=>{
 reset();const html=operationsView('orders',data);
 assert.match(html,/not configured for this company yet/);
 assert.match(html,/data-work-action="new" disabled/);
 assert.deepEqual(requestChoices(data,'orders'),[]);
 assert.equal(requestChoices(data,'bookings')[0].actions[0].id,'consultation');
});
test('client page no longer shows a catalogue of unrelated industries',()=>{
 reset();const html=operationsView('operations',{...data,operations:{...data.operations,catalogue:[...data.operations.catalogue,{id:'courier',name:'Courier delivery',actions:[]}]}});
 assert.ok(!html.includes('Courier delivery'));
 assert.ok(!html.includes('Services that deliver results'));
});
