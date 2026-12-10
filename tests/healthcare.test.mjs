import test from 'node:test';
import assert from 'node:assert/strict';
import {seedData} from '../Super Admin/data.js';
import {createAsiriProfile,asiriBranding} from '../Super Admin/healthcare.js';
import {organization} from '../Super Admin/views.js';
import {healthcareView} from '../Client Dashboard/healthcare-ui.js';
import {layoutChoices} from '../Client Dashboard/overview-layout.js';
test('Asiri setup is isolated, idempotent and leaves hospital systems disconnected',()=>{
 const data=seedData(),o=createAsiriProfile(data);const teams=data.departments.filter(d=>d.orgId===o.id);
 assert.equal(teams.length,6);assert.equal(data.agents.filter(a=>a.orgId===o.id).length,6);
 assert.ok(data.agents.filter(a=>a.orgId===o.id).every(a=>a.status==='Draft'));
 assert.equal(o.dataConnections.length,6);assert.ok(o.dataConnections.every(c=>c.status.includes('disconnected')));
 assert.equal(o.workspace.dns,'Not provisioned');assert.equal(o.example,false);
 assert.equal(data.calls.filter(c=>c.orgId===o.id).length,0);
 o.owner='Saved owner';assert.equal(createAsiriProfile(data),o);assert.equal(o.owner,'Saved owner');
 assert.equal(o.industryServices.modules.clinic.deptId,teams[0].id);
 assert.deepEqual(asiriBranding().departments.map(d=>d.id),teams.map(d=>d.id));
 assert.ok(data.knowledge.filter(k=>k.orgId===o.id).every(k=>k.status==='Needs review'));
 const html=organization({data,scope:{orgId:'',deptId:''},client:null,profileTab:'clinic',query:'',filter:'',days:7},o.id);
 const overview=organization({data,scope:{orgId:'',deptId:''},client:null,profileTab:'dashboard',query:'',filter:'',days:7},o.id);
 assert.doesNotMatch(overview,/RESOURCE USAGE · DUMMY DATA|CREDIT CALCULATOR · EXAMPLE RATES/);
 assert.match(html,/Report assistance/);assert.match(html,/Add request/);assert.match(html,/Connect hospital systems/);
});
test('healthcare overview preserves unknown activity and has healthcare customization',()=>{
 const data={outcome_focus:'healthcare',branding:asiriBranding()};const html=healthcareView('overview',data);
 assert.match(html,/Calls handled/);assert.match(html,/Awaiting connected records/);
 assert.doesNotMatch(html,/Confirmed sales|Sales funnel|100%/);
 assert.ok(!layoutChoices(data).metrics.some(([id])=>id==='appointments'));assert.ok(layoutChoices(data).metrics.some(([id])=>id==='resolved'));assert.ok(layoutChoices(data).metrics.some(([id])=>id==='calls'));
});
