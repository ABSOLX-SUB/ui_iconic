import {normalizeProduct,authProducts,callbackURL,validPublicConfig} from './auth-model.js';
let clientPromise;
export const authConfigured=()=>validPublicConfig(window.ICORENIC_CONFIG);
export async function getAuthClient(){
  if(!authConfigured())throw new Error('Sign-in is not available yet. Please try again once accounts are connected.');
  if(!clientPromise)clientPromise=import('../vendor/supabase.js').then(({createClient})=>createClient(window.ICORENIC_CONFIG.supabaseUrl,window.ICORENIC_CONFIG.supabasePublishableKey,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'icorenic.auth.v1'}})).catch(error=>{clientPromise=null;throw error;});
  return clientPromise;
}
export const redirectFor=(product,recovery=false)=>callbackURL(location.href,product,recovery);
export let callbackError='';
export async function initializeAuth(){
  if(!authConfigured())return;
  const params=new URL(location.href).searchParams;
  const callback=params.get('auth_callback');
  const product=normalizeProduct(params.get('product'));
  try{
    const client=await getAuthClient();
    const {data,error}=await client.auth.getSession();
    if(!callback)return;
    if(error)throw error;
    if(params.has('error'))throw new Error('Authentication canceled');
    const clean=new URL(location.href);['code','auth_callback','product','error','error_code','error_description'].forEach(k=>clean.searchParams.delete(k));
    clean.hash=data.session?(callback==='recovery'?`update-password/${product}`:authProducts[product].destination):`sign-in/${product}`;
    if(!data.session)callbackError='This sign-in link could not be completed. Please request a new link or try Google again in this browser.';
    history.replaceState(null,'',clean.href);window.dispatchEvent(new HashChangeEvent('hashchange'));
  }catch{
    if(!callback)return;
    callbackError='This sign-in link has expired or could not be verified. Please try signing in again.';
    const clean=new URL(location.href);clean.search='';clean.hash=`sign-in/${product}`;
    history.replaceState(null,'',clean.href);window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
}
