import {connect,request} from '../Client Dashboard/api.js';
import {esc} from './model.js';

// Company requests live in the backend, separate from the older browser-only tickets.
export function mountClientSupport(root,guard){
 const main=root.querySelector('main');if(!main)return;
 const section=document.createElement('section');section.className='panel';section.style.marginBottom='24px';
 section.innerHTML='<div class="panel-heading"><div><h2>Company workspace requests</h2><p>Read and respond to requests submitted from the separate Client Dashboard.</p></div><button class="button primary" type="button">Open server inbox</button></div>';
 main.prepend(section);section.querySelector('button').addEventListener('click',()=>open(guard));
}
async function open(guard){
 guard();const panel=document.createElement('dialog');panel.className='client-invite-dialog';panel.setAttribute('aria-label','Company workspace support inbox');
 panel.innerHTML='<div class="modal-top"><div><h2>Company support inbox</h2><p>Server-backed requests. Replies appear in the client workspace.</p></div><button class="icon-button" data-close aria-label="Close support inbox">×</button></div><div class="modal-content"><p data-status role="status">Loading requests…</p><div data-list></div></div>';
 document.body.append(panel);panel.showModal();let busy=false,items=[];
 panel.querySelector('[data-close]').onclick=()=>{if(!busy){panel.close();panel.remove();}};
 panel.addEventListener('cancel',e=>{if(busy)e.preventDefault();else panel.remove();});
 const status=text=>panel.querySelector('[data-status]').textContent=text;
 async function refresh(){items=(await request('/v1/client-support')).items;panel.querySelector('[data-list]').innerHTML=items.length?items.map(r=>`<article class="invite-record"><div><strong>${esc(r.payload.subject)}</strong><small>${esc(r.org_id)} · ${esc(r.payload.category)} · ${esc(r.payload.priority)}</small></div><span class="subtle-tag">${esc(r.state)}</span><p style="white-space:pre-wrap">${esc(r.payload.message)}</p>${(r.payload.replies||[]).map(reply=>`<p><strong>ICORENIC:</strong> ${esc(reply.message)}</p>`).join('')}<form data-ticket="${esc(r.id)}"><label>Reply to client<textarea name="message" required minlength="3" maxlength="4000" rows="3"></textarea></label><label>Status<select name="state">${['Open','Investigating','Waiting on client','Resolved'].map(v=>`<option ${r.state===v?'selected':''}>${v}</option>`).join('')}</select></label><button class="button primary" type="submit">Save reply</button></form></article>`).join(''):'<p>No company support requests have been submitted.</p>';status('Requests loaded. Email notifications are not connected.');}
 panel.addEventListener('submit',e=>{e.preventDefault();if(busy)return;const form=e.target;const data=Object.fromEntries(new FormData(form));busy=true;panel.querySelectorAll('button').forEach(b=>b.disabled=true);void(async()=>{try{guard();await request('/v1/client-support/'+encodeURIComponent(form.dataset.ticket)+'/reply','POST',data);await refresh();status('Reply saved. The client can see it after refreshing their support page.');}catch(error){status(error.message);}finally{busy=false;panel.querySelectorAll('button').forEach(b=>b.disabled=false);}})();});
 try{await connect();await refresh();}catch(e){status(e.message);}
}
