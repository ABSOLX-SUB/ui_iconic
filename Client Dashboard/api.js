import '../Main Web/config.js';
import {authConfigured,getAuthClient} from '../Main Web/assets/platform-ui/auth-client.js';
export {authConfigured,getAuthClient};
let csrf='';
export async function request(path,method='GET',body,retried=false){
  const headers={'Content-Type':'application/json','X-Voice-Client':'client-dashboard'};
  if(authConfigured()){
    const client=await getAuthClient();
    const {data,error}=await client.auth.getSession();
    if(error||!data.session)throw Error('Sign in to your company account to continue.');
    headers.Authorization='Bearer '+data.session.access_token;
  }else if(csrf)headers['X-Voice-CSRF']=csrf;
  const res=await fetch('/api/voice'+path,{method,headers,credentials:'same-origin',body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
  const data=await res.json();
  // Another local tab may rotate the shared development cookie. Retry only an
  // explicit authentication rejection; never retry uncertain writes/timeouts.
  if(res.status===401&&data.error?.code==='SESSION_EXPIRED'&&!retried&&!authConfigured()&&path!=='/v1/dev/session'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
    const session=await request('/v1/dev/session','POST',{});csrf=session.csrf;
    return request(path,method,body,true);
  }
  if(!res.ok)throw Error(data.error?.message||(Array.isArray(data.detail)?data.detail.map(e=>e.msg).join(' '):data.detail?.message)||'The request could not be completed. Please try again.');
  return data;
}
export async function connect(){
  if(!authConfigured()){
    if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname))throw Error('Company sign-in has not been configured. Contact ICORENIC.');
    const session=await request('/v1/dev/session','POST',{});csrf=session.csrf;
  }
  return request('/v1/client-portal/workspaces');
}
export const dashboard=(id,department='',preview=false,sample=false)=>request((preview?'/v1/client-workspaces/':'/v1/client-portal/')+encodeURIComponent(id)+(preview?'/preview':'/dashboard')+'?'+new URLSearchParams({department,sample:String(sample)}));
export const save=(id,type,body)=>request('/v1/client-portal/'+encodeURIComponent(id)+'/'+type,'POST',body);
