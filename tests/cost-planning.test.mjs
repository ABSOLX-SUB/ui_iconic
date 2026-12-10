import test from 'node:test';
import assert from 'node:assert/strict';
import {costPlan,calculateCost,validateCostPlan,saveCostPlan,renderCosts,costCsv,resourceUsage,resourceSummary,saveResourceUsage,validateResourceUsage,capacityState} from '../Super Admin/cost-planning.js';
import {clientWorkspace} from '../Super Admin/views.js';
import {seedData} from '../Super Admin/data.js';
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<0.000001,`${actual} != ${expected}`);

test('default dummy scenario reconciles with supplied monthly blueprint',()=>{
 const c=calculateCost(costPlan({}));
 near(c.minutes,1000);near(c.customer,54900);near(c.llm,135);near(c.variable,15792);near(c.payment,1647);near(c.cost,17439);near(c.contribution,37461);
 near(c.perMinute,15.792);near(c.customer-c.cost,c.contribution);
});
test('cached input is excluded from fresh input and internal tokens never double-charge retail',()=>{
 const v={...costPlan({}),seconds:60,cached:1000};const c=calculateCost(v);
 assert.deepEqual(c.tokens,{fresh:3000,cached:1000,output:100});near(c.llm,0.108);
 near(c.customer,9945);near(calculateCost({...v,inputRate:100}).customer,c.customer);
 near(calculateCost({...v,seconds:125}).usage,93.75);
 near(calculateCost({...v,seconds:600}).usage,450);
});
test('zero usage, negative contribution and pass-throughs remain accurate',()=>{
 const v=costPlan({});let c=calculateCost({...v,seconds:0,platform:0});assert.equal(c.margin,null);assert.equal(c.perMinute,null);near(c.cost,0);
 c=calculateCost({...v,seconds:0,platform:0,fixed:100});near(c.contribution,-100);
 c=calculateCost({...v,carrier:1000,addons:2000,addonCost:500,adjustment:900,fixed:700});near(c.customer,57000);near(c.payment,1710);near(c.cost,19702);near(c.contribution,37298);
});
test('invalid or inconsistent financial assumptions are rejected',()=>{
 const v=costPlan({});for(const bad of [{seconds:-1},{minuteRate:Infinity},{fx:0},{cached:4001},{seconds:1.5},{payment:101},{platform:''},{adjustment:55000}])assert.throws(()=>validateCostPlan({...v,...bad}));
});
test('cost plans stay organization-scoped and never mutate credit or production state',()=>{
 const one={name:'One',limit:100,creditLedger:[{amount:5}],softwareLicenses:[{id:'license'}]},two={name:'Two'};
 const original=structuredClone(one);saveCostPlan(one,{...costPlan(one),seconds:120});
 assert.equal(costPlan(one).seconds,120);assert.equal(costPlan(two).seconds,60000);assert.equal(one.costPlanning.kind,'dummy');
 const {costPlanning,...rest}=one;assert.deepEqual(rest,original);
 assert.match(renderCosts({...one,id:'one'}),/Dummy data · not actual charges/);assert.match(costCsv({...one,name:'=SUM(A1:A2)'}),/"'=SUM/);
});
test('every organization receives cost navigation and a dashboard shortcut, including client workspaces',()=>{
 const data=seedData();for(const o of data.orgs){o.workspaceMode='client';const ctx={data,profileTab:'costs',scope:{orgId:o.id},query:''};
 const html=clientWorkspace(ctx,o.id);assert.match(html,/Usage & costs/);assert.match(html,/Sample monthly bill/);assert.match(html,/Dummy data · not actual charges/);
 assert.match(clientWorkspace({...ctx,profileTab:'dashboard'},o.id),/cost-shortcut/);}
});

test('resource counters keep cached tokens disjoint and do not infer tokens from call time',()=>{
 const o={};const u=resourceUsage(o);saveResourceUsage(o,{...u,seconds:3600,inputTotal:4000,cachedTotal:1000,outputTotal:100});
 const r=resourceSummary(o);assert.equal(r.hours,1);assert.equal(r.totalTokens,4100);assert.equal(r.fresh,3000);
 const c=calculateCost(costPlan(o),r.u);near(c.llm,.108);near(c.usage,2700);
 saveResourceUsage(o,{...r.u,seconds:7200});assert.equal(resourceSummary(o).totalTokens,4100);near(calculateCost(costPlan(o),resourceUsage(o)).llm,.108);
});
test('capacity warnings preserve overages and unknown allocations',()=>{
 assert.equal(capacityState(7,10).tone,'green');assert.equal(capacityState(8,10).tone,'amber');assert.equal(capacityState(10,10).label,'At allocation');
 assert.equal(capacityState(12,10).percent,120);assert.equal(capacityState(12,10).remaining,0);assert.equal(capacityState(12,10).tone,'red');assert.equal(capacityState(5,0).percent,null);
});
test('resource validation rejects contradictory counters and keeps tenant changes isolated',()=>{
 const a={id:'one'},b={id:'two'},u=resourceUsage(a);const original=structuredClone(b);
 for(const invalid of [{cachedTotal:u.inputTotal+1},{active:10,peak:5},{gpuHours:-1},{cpuPercent:101},{calls:0,seconds:60},{calls:2,seconds:0},{outputTotal:2.5}])assert.throws(()=>validateResourceUsage({...u,...invalid}));
 saveResourceUsage(a,{...u,gpuHours:25});assert.equal(resourceUsage(a).gpuHours,25);assert.equal(resourceUsage(b).gpuHours,12.5);assert.deepEqual(b,original);assert.equal(a.resourceUsage.kind,'dummy');
});
test('consumption is primary and exported costs use the same dummy counters',()=>{
 const o={id:'one',name:'Client'};saveResourceUsage(o,{...resourceUsage(o),seconds:3600});const html=renderCosts(o);
 assert.ok(html.indexOf('ORGANIZATION RESOURCE USAGE')<html.indexOf('ORGANIZATION COST PLANNING'));
 assert.match(html,/<details class="resource-cost-details panel">/);assert.match(html,/Dummy usage · not live telemetry/);assert.match(costCsv(o),/"Sample customer bill before tax","12600"/);
});
