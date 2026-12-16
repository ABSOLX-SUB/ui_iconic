import test from 'node:test';
import assert from 'node:assert/strict';
import {authRoute,callbackURL,normalizeProduct,authProducts,validPublicConfig} from '../Main Web/assets/platform-ui/auth-model.js';
test('account routes preserve Agent and API destinations',()=>{
 for(const product of ['agent','api']){
  assert.equal(authRoute('sign-up',product),`#sign-up/${product}`);
  const url=new URL(callbackURL('https://icorenic.example/?old=1#website',product));
  assert.equal(url.origin,'https://icorenic.example');assert.equal(url.hash,`#sign-in/${product}`);
  assert.equal(url.searchParams.get('product'),product);assert.equal(url.searchParams.has('old'),false);
 }
 assert.deepEqual(Object.values(authProducts).map(p=>p.destination),['agent-home','developer-hub']);
});
test('unknown products and routes cannot inject a redirect',()=>{
 for(const value of ['https://evil.example','__proto__','constructor','../admin',undefined])assert.equal(normalizeProduct(value),'agent');
 assert.equal(authRoute('https://evil.example','api'),'#sign-in/api');
});
test('password recovery returns to the password update screen',()=>{
 const url=new URL(callbackURL('https://icorenic.example/', 'agent',true));
 assert.equal(url.hash,'#update-password/agent');assert.equal(url.searchParams.get('auth_callback'),'recovery');
});
test('only public Supabase credentials are accepted',()=>{
 assert.equal(validPublicConfig({}),false);
 assert.equal(validPublicConfig({supabaseUrl:'http://project.supabase.co',supabasePublishableKey:'sb_publishable_test'}),false);
 assert.equal(validPublicConfig({supabaseUrl:'https://project.supabase.co',supabasePublishableKey:'sb_secret_test'}),false);
 const jwt=role=>'eyJ.'+Buffer.from(JSON.stringify({role})).toString('base64url')+'.signature';
 assert.equal(validPublicConfig({supabaseUrl:'https://project.supabase.co',supabasePublishableKey:jwt('service_role')}),false);
 assert.equal(validPublicConfig({supabaseUrl:'https://project.supabase.co',supabasePublishableKey:jwt('anon')}),true);
 assert.equal(validPublicConfig({supabaseUrl:'https://project.supabase.co',supabasePublishableKey:'sb_publishable_test'}),true);
});
