// Creative was retired from the product. Keep old bookmarks safe without deleting local data.
export const RETIRED_CREATIVE_ROUTES=new Set(['home','studio','voices','transcribe','voice-samples']);
export function resolveProductRoute(hash=''){
 const path=hash.replace(/^#/,''),[route,detail]=path.split('/');
 if(['sign-in','sign-up','reset-password'].includes(route)&&detail==='enterprise')return 'enterprise-rollout';
 if(RETIRED_CREATIVE_ROUTES.has(route)||route.startsWith('creator-'))return 'agent-home';
 if(route==='product'&&['speech','creative','tts','stt'].includes(detail))return 'product/agents';
 if(route==='pricing'&&detail==='creative')return 'pricing/agents';
 if(['sign-in','sign-up','reset-password'].includes(route)&&detail==='creative')return route+'/agent';
 return path||'website';
}
