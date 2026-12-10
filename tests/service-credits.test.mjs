import test from 'node:test';
import assert from 'node:assert/strict';
import {serviceCreditPlan,calculateServiceCredits,validateServiceCredits,saveServiceCredits,estimateCampaign,serviceCreditsCsv,renderServiceCredits,createServiceCreditActions} from '../Super Admin/service-credits.js';
import {resourceUsage} from '../Super Admin/cost-planning.js';
import {CREDIT_PACKAGES,configureCreditPackage} from '../Super Admin/service-credits.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const plan=(language='english')=>{const p=serviceCreditPlan({});p.usage.englishShare=language==='english'?100:0;p.usage.tamilShare=language==='tamil'?100:0;p.usage.sinhalaShare=language==='sinhala'?100:0;return p;};
const resources=(seconds=120)=>({...resourceUsage({}),seconds,calls:seconds?1:0,egress:0,gpuHours:0,cpuHours:0});
test('document examples: language rates, booking and complex outcomes',()=>{
 near(calculateServiceCredits(plan(),resources()).used,220);
 const si=plan('sinhala');si.tasks.booking=1;near(calculateServiceCredits(si,resources(180)).used,810);
 const ta=plan('tamil');ta.tasks.exception=1;near(calculateServiceCredits(ta,resources()).used,490);
 const mixed=plan();mixed.usage.englishShare=200/3;mixed.usage.tamilShare=100/3;near(calculateServiceCredits(mixed,resources(90)).used,195);
});
test('compute modes replace each other; tokens and capacity do not double charge',()=>{
 const p=plan();p.mode='measured';p.usage.storageMonths=10;
 const u={...resources(0),gpuHours:.5,cpuHours:2,egress:5};near(calculateServiceCredits(p,u).used,125);
 near(calculateServiceCredits(p,{...u,inputTotal:900000000,recordings:999,concurrency:200}).used,125);
 p.mode='standard';near(calculateServiceCredits(p,u).used,25);
});
test('warm, cold and unanswered campaign forecasts match policy',()=>{
 const p=plan();const f={kind:'warm',attempts:100,answerPercent:40,minutes:2,language:'tamil',outcome:'booking',count:10};
 near(estimateCampaign(p,f).total,14450);
 near(estimateCampaign(p,{...f,kind:'cold',answerPercent:20,language:'english',outcome:'lead',count:8}).total,5070);
 near(estimateCampaign(p,{...f,kind:'cold',answerPercent:0,outcome:'none',count:0}).total,350);
 near(estimateCampaign(p,{...f,attempts:0,answerPercent:0,outcome:'none',count:0}).total,0);
 assert.throws(()=>estimateCampaign(p,{...f,count:41}));assert.throws(()=>estimateCampaign(p,{...f,kind:'both'}));
 assert.throws(()=>estimateCampaign({...p,mode:'measured'},f));
});
test('grant, reservations and budget shortfall reconcile without becoming charges',()=>{
 const p=plan();p.wallet={granted:300,held:50};let c=calculateServiceCredits(p,resources());near(c.available,30);near(c.used,220);
 p.wallet.granted=200;c=calculateServiceCredits(p,resources());near(c.available,0);near(c.shortfall,70);near(c.used,220);
 assert.equal(c.capacity,true);assert.equal(calculateServiceCredits(p,{...resources(),active:10,peak:10}).capacity,false);
});
test('input bounds, language allocation, integers and rate version validated',()=>{
 for(const edit of [p=>p.rates.base=NaN,p=>p.usage.englishShare=50,p=>p.tasks.booking=.5,p=>p.wallet.held=1e13,p=>p.mode='both',p=>p.weights.booking=-1,p=>p.usage.runs=2,p=>p.version=0]){const p=plan();edit(p);assert.throws(()=>validateServiceCredits(p));}
 const p=plan();p.usage.coldAttempts=100;p.usage.runs=1;near(calculateServiceCredits(p,resources(0)).used,350);
});
test('organization configuration isolated; local estimate never modifies old billing or licences',()=>{
 const a={id:'a',creditLedger:[{total:5}],licence:{key:'unchanged'}},b={id:'b'};const before=structuredClone(a);const p=plan();p.rates.sinhala=2.8;p.version++;saveServiceCredits(a,p);
 assert.equal(serviceCreditPlan(b).rates.sinhala,2.4);assert.deepEqual(a.creditLedger,before.creditLedger);assert.deepEqual(a.licence,before.licence);
 assert.equal(a.serviceCredits.kind,'illustrative');assert.equal(a.serviceCredits.version,2);
 assert.match(serviceCreditsCsv({...a,name:'=BAD()'}),/"'=BAD\(\)"/);
 assert.match(renderServiceCredits({...a,name:'<script>'}),/&lt;script&gt;/);
 assert.match(renderServiceCredits({...a,name:'A'}),/booking includes its normal customer and availability lookups/);
});
test('all new actions resolve an authorized organization before opening or exporting',()=>{
 const actions=createServiceCreditActions({getOrg:()=>{throw Error('admin required');}});
 for(const action of Object.values(actions))assert.throws(()=>action('org'),/admin required/);
});
test('fixed packages consume included credits first and meter only the excess',()=>{
 for(const n of CREDIT_PACKAGES){const p=configureCreditPackage(plan(),{package:n,payg:'on',paygLimit:0,held:0});
  const u={...resources(0),egress:n+250};const c=calculateServiceCredits(p,u);
  near(c.packageUsed,n);near(c.paygUsed,250);near(c.used,n+250);near(c.available,0);near(c.shortfall,0);
  near(calculateServiceCredits(p,{...u,egress:n}).paygUsed,0);
  near(calculateServiceCredits(p,{...u,egress:n-100}).available,100);
 }
 assert.throws(()=>configureCreditPackage(plan(),{package:20000,payg:'on',paygLimit:0,held:0}));
 assert.throws(()=>configureCreditPackage(plan(),{package:10000,payg:'yes',paygLimit:0,held:0}));
});
test('pay-as-you-go cap includes excess reservations but never charges them as usage',()=>{
 const p=configureCreditPackage(plan(),{package:10000,payg:'on',paygLimit:200,held:150});
 let c=calculateServiceCredits(p,{...resources(0),egress:9900});near(c.packageHeld,100);near(c.paygHeld,50);near(c.paygUsed,0);near(c.paygRemaining,150);near(c.used,9900);
 c=calculateServiceCredits(p,{...resources(0),egress:10100});near(c.paygUsed,100);near(c.paygHeld,150);near(c.shortfall,50);near(c.paygRemaining,0);
 p.wallet.paygEnabled=false;c=calculateServiceCredits(p,{...resources(0),egress:10100});near(c.paygUsed,0);near(c.shortfall,250);
});
test('package changes preserve usage and rates; legacy allocation is not silently overwritten',()=>{
 const o={serviceCredits:{wallet:{granted:250000,held:0}}};const old=serviceCreditPlan(o);assert.equal(old.wallet.granted,250000);
 const p=configureCreditPackage(old,{package:30000,payg:'on',paygLimit:0,held:0});assert.deepEqual(p.rates,old.rates);assert.deepEqual(p.tasks,old.tasks);
 near(calculateServiceCredits(p,resources()).used,calculateServiceCredits(old,resources()).used);
 saveServiceCredits(o,p);assert.equal(serviceCreditPlan(o).wallet.granted,30000);assert.equal(serviceCreditPlan({}).wallet.granted,10000);
 assert.match(serviceCreditsCsv({...o,name:'Client'}),/Pay-as-you-go used/);
});
