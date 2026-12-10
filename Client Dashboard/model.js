export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const roles={workspace_admin:'Workspace administrator',supervisor:'Team supervisor',viewer:'Read-only viewer'};
export const navigation=[
  ['overview','Overview','grid','Workspace'],['calls','Conversations','phone','Workspace'],
  ['enquiries','Call outcomes','inbox','Workspace'],['agents','AI agents','agent','Workspace'],

  ['services','Departments & services','grid','Manage'],['knowledge','Knowledge','book','Manage'],['connections','CRM / ERP','link','Manage'],['campaigns','Campaigns','send','Manage'],
  ['reports','Reports & insights','chart','Manage'],['credits','Credits & usage','wallet','Manage'],
  ['team','Team & access','users','Organization'],['support','Help & support','help','Organization'],
  ['settings','Workspace settings','settings','Organization']
];
export function routeName(hash){const key=hash.replace(/^#/,'').split('?')[0];return navigation.some(n=>n[0]===key)?key:'overview';}
export const canManage=role=>['workspace_admin','supervisor'].includes(role);
export function recordsOf(data,kind){return (data?.records||[]).filter(r=>r.kind===kind);}
export function initials(name){return String(name||'Your organization').split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();}
export const date=value=>new Date(value*1000).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
export function csv(rows){return rows.map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');}

 
// Only six-digit colors become CSS values. Choose readable foregrounds for any brand.
export function brandTheme(branding={}){
 const safe=(value,fallback)=>/^#[0-9a-f]{6}$/i.test(value||'')?value:fallback;
 const color=safe(branding.brand_color,'#222222'),accent=safe(branding.brand_accent,'#337765');
 const channels=color.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
 const luminance=channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
 return {color,accent,foreground:luminance>.179?'#111111':'#ffffff',ink:luminance>.183?'#222222':color};
}
