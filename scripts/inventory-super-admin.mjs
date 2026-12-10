import fs from 'node:fs';
import path from 'node:path';

const directory=path.resolve('Super Admin');
const files=fs.readdirSync(directory).filter(f=>f.endsWith('.js')&&!f.includes('.test.'));
const rows=[];
const clean=v=>String(v).replaceAll('|','\\|').replaceAll('\n',' ').replaceAll('`','\\`');
// Read helper arguments without executing application code. Keep dynamic expressions verbatim.
function argumentsAt(text,start){
  const args=[];let begin=start,depth=0,quote='',escapeNext=false;
  for(let index=start;index<text.length;index++){
    const ch=text[index];
    if(quote){if(escapeNext){escapeNext=false;continue;}if(ch==='\\'){escapeNext=true;continue;}if(ch===quote)quote='';continue;}
    if(['"',"'",'`'].includes(ch)){quote=ch;continue;}
    if('([{'.includes(ch)){depth++;continue;}
    if(')]}'.includes(ch)){if(depth===0){args.push(text.slice(begin,index).trim());break;}depth--;continue;}
    if(ch===','&&depth===0){args.push(text.slice(begin,index).trim());begin=index+1;}
  }
  return args;
}
function contract(action,file){
  if(file==='client-invitations.js'||action==='invite-client')return ['Implemented invitation API; local email preview','/v1/client-invitations; /:id/deliver; /:id/revoke; /accept','platform administrator; acceptance requires verified invited email; client role only'];
  if(['theme','menu','queue-filter','more-industries','browser-check','close-modal'].includes(action))return ['UI only','Browser capability checks, appearance, filters or navigation; no server write','current screen access'];
  if(['production-request','production-review','preview','test-code','exit-client'].includes(action))return ['Local access/entitlement preview','/v1/licences; /v1/invitations; /v1/memberships','identity.manage; explicit production authorization'];
  if(['alerts','alert-rules','recovery-plan','request-detail'].includes(action))return ['Local operational draft/sample','/v1/notifications; /v1/platform/alerts; /v1/platform/recovery; /v1/telemetry/requests','platform.ops; scoped telemetry.read'];
  if(file==='voice-lab.js'||action==='browser-test')return ['Implemented local API','/v1/dev/session; /v1/agents; /v1/voice/sessions; /v1/calls','membership + agent/call capability'];
  if(action.startsWith('hub-'))return ['Existing Node API','/api/client-data/workspaces/:id/*','local operator + CSRF; production identity pending'];
  if(/^(close|toggle-theme|navigate|clear-scope|dismiss|copy-|switch-|search|filter|period)/.test(action))return ['UI only','No mutation API; data query must retain tenant scope','current screen access'];
  if(/credit|cost|rate|usage|package/.test(action))return ['Local calculation/draft','/v1/usage; /v1/wallets; /v1/rate-versions','billing.read/manage'];
  if(/ivr|phone|runtime/.test(action))return ['Local draft/simulation','/v1/numbers; /v1/routes; /v1/ivr/versions; /v1/analytics/latency','telephony.manage'];
  if(/campaign|outreach|outbound/.test(action))return ['Local draft/simulation','/v1/campaigns; /v1/contacts/imports; /v1/suppression','campaign.manage; explicit outbound enablement'];
  if(/storage|recording|private|deployment/.test(action))return ['Local policy draft','/v1/deployments; /v1/retention; /v1/recording-access','deployment.manage; recording.read/manage'];
  if(/auth|security|licen|code|access|portal|workspace-prepare/.test(action))return ['Local preview','/v1/invitations; /v1/memberships; /v1/licences; /v1/caller-verification','identity.manage; security.manage'];
  if(/connection|integration|gateway/.test(action))return ['Local settings draft','/v1/integrations; /v1/secret-references; /v1/integrations/:id/test','integration.manage'];
  if(/agent|voice/.test(action))return ['Local agent draft','/v1/agents; /v1/agents/:id/validate; /v1/agents/:id/publish','agent.write/publish; named voice availability check'];
  if(/knowledge|source|agency|gic|education-answer/.test(action))return ['Local reference draft','/v1/knowledge/sources; /v1/knowledge/jobs; /v1/knowledge/search','knowledge.write/review; department scope'];
  if(/industry|education|hotel|hospitality|salon|nsbm|jetwing|naturals|booking/.test(action)||/hospitality|salon|industry-workspaces/.test(file))return ['Local business workflow','/v1/catalogues; /v1/requests; /v1/business-actions','scoped business capability + confirmation + idempotency'];
  if(/support|ticket|incident|troubleshoot/.test(action))return ['Local operational records','/v1/support/tickets; /v1/incidents; /v1/diagnostics','support.scoped; platform.ops'];
  if(/technical|model|server|telemetry|service|health|limit/.test(action))return ['Local settings/sample telemetry','/v1/platform/health; /v1/providers; /v1/limits','platform.ops'];
  if(/call-detail|inquiry|export|notification|audit/.test(action))return ['Local records/export','/v1/calls; /v1/cases; /v1/exports; /v1/notifications; /v1/audit','call.read; case.write; scoped export'];
  if(/org|dept|setup|client|onboard|capital|profile|settings/.test(action))return ['Local configuration','/v1/platform/tenants; /v1/departments; /v1/setup; /v1/me/preferences','tenant.manage; workspace.manage; self'];
  return ['Dynamic/shared UI contract','Resolve using enclosing screen and frontend-backend-map.md; not a backend completion claim','owning route permission'];
}
for(const file of files){
  const text=fs.readFileSync(path.join(directory,file),'utf8');
  function add(pos,kind,label,action){
    const line=text.slice(0,pos).split('\n').length;
    const mapping=['input','select'].includes(kind)||kind.startsWith('native ')?['Form input','Inherits the enclosing form save action and its route contract','Validate server-side; no independent permission grant']:contract(action,file);
    rows.push({file,line,kind,label,action,...Object.fromEntries(['state','api','permission'].map((k,i)=>[k,mapping[i]]))});
  }
  for(const match of text.matchAll(/\b(button|input|select)\(/g)){
    const [label,action]=argumentsAt(text,match.index+match[0].length);
    if(label&&action)add(match.index,match[1],label,/^(['"])[\w-]+\1$/.test(action)?action.slice(1,-1):action);
  }
  for(const match of text.matchAll(/data-(action|lab|invite-action)="([^"\n]+)"/g))add(match.index,'data-'+match[1],match[2],match[2]);
  for(const match of text.matchAll(/<(input|select|textarea)[^>]*?\b(?:name|id)="([^"\n]+)"/g))add(match.index,'native '+match[1],match[2],'field:'+match[2]);
  for(const match of text.matchAll(/href="#([^"\n]+)"/g))add(match.index,'route link',match[1],'navigate:'+match[1]);
}
const seen=new Set();const unique=rows.filter(r=>{const k=JSON.stringify(r);if(seen.has(k))return false;seen.add(k);return true;});
let md='# Source control inventory\n\nGenerated by `node scripts/inventory-super-admin.mjs` from active top-level Super Admin modules. Includes helper calls, literal/dynamic action attributes, native fields and route links. Dynamic expressions are preserved rather than guessed. Repeated controls share a contract; fields inherit the enclosing form action. This is a source inventory, not a claim that every control has a server implementation.\n\n';
md+=`Inventory: **${unique.length} source occurrences across ${files.length} JavaScript modules**. Read with frontend-backend-map.md for the route-level contract and implementation-status.md for acceptance.\n\n`;
for(const file of files){const subset=unique.filter(r=>r.file===file);if(!subset.length)continue;md+=`## ${file}\n\n| Line | Control | Label / expression | Action / field | Current state | Required backend | Permission |\n|---|---|---|---|---|---|---|\n`;
  for(const r of subset)md+=`| ${r.line} | ${clean(r.kind)} | ${clean(r.label)} | ${clean(r.action)} | ${clean(r.state)} | ${clean(r.api)} | ${clean(r.permission)} |\n`;
  md+='\n';
}
md+='## Coverage boundaries\n\nGenerated controls inside catalogue arrays use the shared industry forms and contracts above. `VIEWS`, `NAV`, `PROFILE_TABS`, and `TECH_TABS` route coverage is documented in frontend-backend-map.md. Radio/checkbox groups inherit their form save action. The parent public/Agent/API application is audited separately in that map. A dynamic/shared row is a review item, not evidence of working authorization. Local preview and simulated statuses must remain labelled until their mapped server integration is implemented.\n';
fs.writeFileSync(path.join(directory,'docs/source-controls.md'),md);
console.log(`Inventoried ${unique.length} control occurrences in ${files.length} modules.`);
