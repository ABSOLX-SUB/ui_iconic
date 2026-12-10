import { randomBytes,timingSafeEqual } from 'node:crypto';
import { DataError } from './client-data.mjs';
export function createDataRouter(store){
 const sessions=new Map();let busy=0;
 const send=(res,status,value,headers={})=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});res.end(JSON.stringify(value));};
 async function body(req){let size=0,parts=[];for await(const part of req){size+=part.length;if(size>2900000)throw new DataError('Request is too large. Upload one file up to 2 MB.',413);parts.push(part);}try{return JSON.parse(Buffer.concat(parts).toString('utf8'));}catch{throw new DataError('Request must be valid JSON.');}}
 return async(req,res)=>{
 const url=new URL(req.url,'http://localhost');if(!url.pathname.startsWith('/api/client-data/'))return false;
 try{
 const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress),host=req.headers.host||'';
 if(!local||!/^localhost:\d+$|^127\.0\.0\.1:\d+$/.test(host))throw new DataError('This service is restricted to the local operator.',403);
 if(req.headers.origin&&req.headers.origin!=='http://'+host)throw new DataError('Cross-origin request rejected.',403);
 if(req.headers['sec-fetch-site']&&!['same-origin','none'].includes(req.headers['sec-fetch-site']))throw new DataError('Cross-site request rejected.',403);
 if(req.headers['x-icorenic-client']!=='super-admin')throw new DataError('Operator request header required.',403);
 if(url.pathname==='/api/client-data/session'&&req.method==='GET'){
 for(const [key,s]of sessions)if(s.expires<Date.now())sessions.delete(key);if(sessions.size>100)throw new DataError('Too many sessions. Try later.',429);
 const sid=randomBytes(32).toString('hex'),csrf=randomBytes(32).toString('hex');sessions.set(sid,{csrf,expires:Date.now()+3600000});send(res,200,{csrf,mode:'Local operator',productionReady:false},{'Set-Cookie':`icorenic_data_session=${sid}; HttpOnly; SameSite=Strict; Path=/api/client-data; Max-Age=3600`});return true;
 }
 const sid=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('icorenic_data_session='))?.split('=')[1],session=sessions.get(sid),token=String(req.headers['x-icorenic-csrf']||'');
 if(!session||session.expires<Date.now()||token.length!==session.csrf.length||!timingSafeEqual(Buffer.from(token),Buffer.from(session.csrf)))throw new DataError('Operator session expired. Refresh the data workspace.',401);
 const parts=url.pathname.split('/').slice(3).map(decodeURIComponent);if(parts[0]!=='workspaces'||!parts[1])throw new DataError('Endpoint not found.',404);const [,org,collection,record,action]=parts;
 if(req.method==='GET'&&!collection){send(res,200,store.state(org));return true;}
 if(req.method==='GET'&&collection==='documents'&&record&&!action){send(res,200,store.doc(org,record,true));return true;}
 if(req.method!=='POST')throw new DataError('Method not allowed.',405);
 if(req.headers['content-type']?.split(';')[0]!=='application/json')throw new DataError('Content-Type must be application/json.',415);
 if(req.headers.origin!=='http://'+host)throw new DataError('Same-origin request required.',403);
 const v=await body(req);if(busy>=4)throw new DataError('Four operations are already running. Try again shortly.',429);busy++;
 try{let result;
 if(!collection)result=store.register(org,v);
 else if(collection==='documents'&&!record)result=await store.upload(org,v);
 else if(collection==='documents'&&record&&action==='review')result=store.review(org,record,v);
 else if(collection==='documents'&&record&&action==='organize')result=await store.organize(org,record,v);
 else if(collection==='search'&&!record)result=store.search(org,v);
 else if(collection==='connectors'&&!action)result=store.saveConnector(org,record,v);
 else if(collection==='connectors'&&record)result=await store.runConnector(org,record,action,v);
 else throw new DataError('Endpoint not found.',404);
 send(res,200,result);
 }finally{busy--;}
 }catch(error){send(res,error.status||500,{error:{code:error.status===401?'SESSION_EXPIRED':error.status===404?'NOT_FOUND':'DATA_OPERATION_FAILED',message:error instanceof DataError?error.message:'The operation failed. No successful result was recorded.'}});}
 return true;
 };
}
