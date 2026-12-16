// Keeps the Client Dashboard's company record in step with Super Admin.
// Super Admin saves in this browser; the Client Dashboard reads the shared backend.
const UNSET='Your organization';

/** What the last save changed for one company, or null when its dashboard is unaffected. */
export function clientChange(previous,data,orgId){
  const org=data.orgs.find(o=>o.id===orgId);
  if(!org||org.example)return null;
  const old=previous.orgs.find(o=>o.id===orgId),before=new Map(previous.departments.filter(d=>d.orgId===orgId).map(d=>[d.id,d.name]));
  const current=data.departments.filter(d=>d.orgId===orgId);
  return {orgId,
    renamedFrom:old&&old.name!==org.name?old.name:'',
    departments:old?current.filter(d=>before.get(d.id)!==d.name).map(({id,name})=>({id,name})):[],
    company:{name:org.name,short_name:org.name.slice(0,40),monogram:(org.initials||org.name.slice(0,2)).slice(0,4).toUpperCase(),departments:current.map(({id,name})=>({id,name,description:''}))}};
}

/** Returns the record to save, or null when the server is already up to date. Never removes or overwrites branding, services or access. */
export function mergeClient(config,change){
  if(config.name===UNSET)return {...config,...change.company};
  const next=structuredClone(config);let changed=false;
  if(change.renamedFrom&&next.name===change.renamedFrom){
    if(next.short_name===change.renamedFrom.slice(0,40))next.short_name=change.company.short_name;
    next.name=change.company.name;changed=true;
  }
  for(const item of change.departments){
    const found=next.departments.find(d=>d.id===item.id);
    if(!found){next.departments.push({...item,description:''});changed=true;}
    else if(found.name!==item.name){found.name=item.name;changed=true;}
  }
  return changed?next:null;
}

export function createClientSync({connect,request,notice}){
  const known=new Set(),waiting=[];let running=null;
  async function send(){
    try{
      await connect();
      while(waiting.length){
        const change=waiting[0],path='/v1/client-workspaces/'+encodeURIComponent(change.orgId);
        const next=mergeClient(await request(path),change);
        if(next)await request(path,'PUT',next);
        known.add(change.orgId);waiting.shift();
      }
    }catch(error){notice('Saved in Super Admin, but the Client Dashboard was not updated: '+error.message,'error');}
    finally{running=null;}
  }
  return {
    /** Call after every successful Super Admin save. A failed update is retried with the next save. */
    saved(previous,data,orgId){
      const change=clientChange(previous,data,orgId);
      if(!change||(known.has(orgId)&&!change.renamedFrom&&!change.departments.length))return running;
      waiting.push(change);
      return running??=send();
    },
  };
}
