import {activityView,createActivityController} from '../Client Dashboard/call-activity.js';
import {connectionsView,createCRMController} from '../Client Dashboard/connections.js';
import {connect,request} from '../Client Dashboard/api.js';
import {operationsView,createWorkController,workFilters,operationNav} from '../Client Dashboard/operations.js';
import {esc} from './model.js';

export function createClientWork({guard,notice}){
 let panel,editor,data,org,route='operations',controller,crmController,activityController;
 async function reload(){
  const base='/v1/client-workspaces/'+encodeURIComponent(org);
  const [branding,operations,crm,call_activity]=await Promise.all([request(base),request(base+'/operations'),request(base+'/crm'),request(base+'/call-activity?days=7')]);
  data={branding,operations,crm,call_activity,workspace:{org_id:org,role:'workspace_admin',local:true,preview:false,department:''}};
  if(!['connections','calls'].includes(route)&&!operationNav(data).some(n=>n[0]===route))route='operations';draw();
 }
 function draw(){panel.innerHTML=`<div class="modal-top"><div><span class="eyebrow">ICORENIC · CLIENT WORK</span><h2>${esc(data.branding.short_name)}</h2><p>Saved customer work · connections remain under client control.</p></div><button class="button" data-work-close>Close</button></div><div class="client-work-body"><nav class="client-profile-tabs" aria-label="Work desk sections">${[...operationNav(data),['connections','CRM connection'],['calls','Server call history']].map(([id,label])=>`<button class="button ${route===id?'primary':''}" data-work-page="${id}" aria-pressed="${route===id}">${label}</button>`).join('')}</nav>${route==='connections'?connectionsView(data,{admin:true}):route==='calls'?activityView('calls',data):operationsView(route,data)}</div>`;}
 function show(title,body){editor.innerHTML=`<div class="modal-top"><h2>${title}</h2><button class="icon-button" data-work-editor-close aria-label="Close work item">×</button></div><div class="modal-content">${body}</div>`;if(!editor.open)editor.showModal();}
 async function open(id,initial='operations'){
  guard();if(panel?.open)return;org=id;route=initial;Object.assign(workFilters,{module:'',status:'',query:'',mode:'saved',date:'',calendar:'week'});
  panel=document.createElement('dialog');panel.className='client-invite-dialog client-work-console';panel.innerHTML='<div class="modal-content">Opening client work…</div>';document.body.append(panel);panel.showModal();
  editor=document.createElement('dialog');editor.className='client-invite-dialog client-work-editor';document.body.append(editor);
  controller=createWorkController({request,getData:()=>data,getRoute:()=>route,render:draw,reload,show,close:()=>editor.close(),notice,admin:true});
  activityController=createActivityController({request,getData:()=>data,show,close:()=>editor.close(),notice,render:draw,admin:true});
  crmController=createCRMController({request,getData:()=>data,reload,show,close:()=>editor.close(),notice,admin:true});
  const close=()=>{panel.close();panel.remove();editor.remove();};
  panel.addEventListener('cancel',e=>{e.preventDefault();if(!controller.isBusy()&&!crmController.isBusy()&&!activityController.isBusy())close();});
  editor.addEventListener('cancel',e=>{if(controller.isBusy()||crmController.isBusy()||activityController.isBusy())e.preventDefault();});
  panel.addEventListener('click',e=>{if(e.target.closest('[data-work-close]')&&!crmController.isBusy()&&!activityController.isBusy())close();const page=e.target.closest('[data-work-page]');if(page){route=page.dataset.workPage;draw();}void controller.click(e);void crmController.click(e);void activityController.click(e);});
  panel.addEventListener('click',e=>{if(e.target.closest('a[href="#operations"]')){e.preventDefault();route='operations';draw();}});
  panel.addEventListener('change',controller.change);
  panel.addEventListener('change',e=>void activityController.change(e));
  panel.addEventListener('submit',e=>void crmController.submit(e));
  editor.addEventListener('click',e=>{if(e.target.closest('[data-work-editor-close]')&&!controller.isBusy()&&!crmController.isBusy()&&!activityController.isBusy())editor.close();void controller.click(e);void crmController.click(e);void activityController.click(e);});
  editor.addEventListener('submit',e=>void activityController.submit(e));
  editor.addEventListener('change',controller.change);editor.addEventListener('submit',controller.submit);
  editor.addEventListener('click',e=>{if(e.target.closest('a[href="#connections"]')){e.preventDefault();editor.close();route='connections';draw();}});
  try{await connect();await reload();}catch(e){panel.innerHTML=`<div class="modal-content"><p role="alert">${esc(e.message)}</p><button class="button" data-work-close>Close</button></div>`;}
 }
 return {open};
}
