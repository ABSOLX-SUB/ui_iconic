import test from 'node:test';
import assert from 'node:assert/strict';
import {enterpriseView,enterpriseMailto,makeEnterpriseBrief,SALES_EMAIL,ENTERPRISE_PAGES} from '../Main Web/assets/platform-ui/enterprise.js';
import {resolveWorkspaceProduct,workspaceNav} from '../Main Web/assets/platform-ui/workspace-layout.js';
import {resolveProductRoute} from '../Main Web/assets/platform-ui/product-scope.js';
import {authProducts} from '../Main Web/assets/platform-ui/auth-model.js';
test('Enterprise pages are sales-led previews, separate from public signup',()=>{
 for(const route of Object.keys(ENTERPRISE_PAGES)){
  assert.equal(resolveWorkspaceProduct(route,'api'),'enterprise');
  const html=enterpriseView(()=>'',route);
  assert.doesNotMatch(html,/#sign-up|Buy now|Start free|data-action="new-agent"/);
  assert.match(html,/sales|Sales/);
 }
 assert.equal(authProducts.enterprise,undefined);
 for(const route of ['sign-in','sign-up','reset-password'])assert.equal(resolveProductRoute('#'+route+'/enterprise'),'enterprise-rollout');
 assert.equal(resolveProductRoute('#pricing/enterprise'),'pricing/enterprise');
 const nav=workspaceNav('enterprise','enterprise',()=> '');
 assert.match(nav,/#enterprise-customize/);
 assert.doesNotMatch(nav,/#creator-|#studio|#voices|#agent-call/);
});
test('Enterprise sales email safely carries the exact reviewed requirements',()=>{
 const form=new FormData();
 for(const [key,value] of Object.entries({organization:'A & B Bank',email:'test@example.com',sector:'Banking',requirements:'CRM integration & queues?\nPilot only.'}))form.set(key,value);
 form.append('languages','Sinhala');form.append('languages','Tamil');form.append('priorities','Branding');
 const brief=makeEnterpriseBrief(form),link=enterpriseMailto(brief);
 assert.match(brief,/Languages: Sinhala, Tamil/);
 assert.match(brief,/Organization: A & B Bank/);
 assert.match(brief,/not an order/);
 assert.equal(link.split('?')[0],'mailto:'+SALES_EMAIL);
 assert.equal(new URL(link).searchParams.get('body'),brief);
});
test('Enterprise rollout distinguishes dependencies and later work',()=>{
 const html=enterpriseView(()=>'', 'enterprise-rollout');
 assert.match(html,/Implementation dependencies/);
 assert.match(html,/Later roadmap/);
 assert.match(html,/not a production availability guarantee/);
});
