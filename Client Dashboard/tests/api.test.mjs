import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window={};
globalThis.location={hostname:'localhost'};
const {request}=await import('../api.js');

test('rotated local session retries only a rejected authentication request',async()=>{
 const previous=globalThis.fetch;const calls=[];
 globalThis.fetch=async(url,options)=>{calls.push({url,options});if(calls.length===1)return new Response(JSON.stringify({error:{code:'SESSION_EXPIRED'}}),{status:401});if(url.endsWith('/v1/dev/session'))return new Response(JSON.stringify({csrf:'test-csrf'}));return new Response(JSON.stringify({saved:true}));};
 try{assert.equal((await request('/v1/client-portal/local-client-workspace/support','POST',{message:'test'})).saved,true);assert.equal(calls.length,3);assert.equal(calls[2].options.headers['X-Voice-CSRF'],'test-csrf');}finally{globalThis.fetch=previous;}
});
test('uncertain failures are never automatically retried',async()=>{
 const previous=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;return new Response(JSON.stringify({error:{message:'Unavailable'}}),{status:503});};
 try{await assert.rejects(request('/v1/client-portal/local-client-workspace/support','POST',{}),/Unavailable/);assert.equal(calls,1);}finally{globalThis.fetch=previous;}
});
