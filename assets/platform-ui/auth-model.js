export const authProducts = Object.freeze({
  agent:{name:'Agent Space',destination:'agent-home',page:'product/agents',tag:'MAKE EVERY CONVERSATION COUNT',title:'A familiar hello.<br>A better connection.',description:'Shape helpful conversations for your customers, in the language they call their own.',detail:'Your business. Your knowledge. Your voice.',sample:'ආයුබෝවන්! ඔබට උදව් කරන්නේ කොහොමද?',sampleLabel:'A WARM WELCOME, EVERY TIME'},
  api:{name:'API',destination:'developer-hub',page:'product/api',tag:'BUILD YOUR NEXT POSSIBILITY',title:'Your product.<br>Now with a voice.',description:'Bring speech, transcription, and conversation into the experiences you build.',detail:'Built for developers. Made for people.',sample:'const possibility = await voice.create();',sampleLabel:'A LITTLE CODE. A CLOSER CONNECTION.'}
});
export const authKinds=['sign-in','sign-up','reset-password','update-password','sign-out'];
export const normalizeProduct=value=>Object.hasOwn(authProducts,value)?value:'agent';
export const authRoute=(kind,product)=>`#${authKinds.includes(kind)?kind:'sign-in'}/${normalizeProduct(product)}`;
export function callbackURL(originPath,product,recovery=false){
  const url=new URL(originPath);url.search='';url.hash=authRoute(recovery?'update-password':'sign-in',product);
  url.searchParams.set('auth_callback',recovery?'recovery':'signin');
  url.searchParams.set('product',normalizeProduct(product));return url.href;
}
export function validPublicConfig(config={}){
  try{const u=new URL(config.supabaseUrl),key=config.supabasePublishableKey||'';const publicKey=key.startsWith('sb_publishable_')||(key.startsWith('eyJ')&&JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon');return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&publicKey;}catch{return false;}
}
