import {bindLiveCall} from './live-call-binding.js';
import {workspaceCards} from './workspace-layout.js';
import {detectLanguage,validateAgent} from '../../core.js';

export const AGENT_PAGES={'agent-home':'Overview',agents:'Agents','agent-call':'Call agent',agent:'Agent editor',analytics:'Call history',knowledge:'Knowledge base',integrations:'Connections',campaigns:'Campaigns',workflows:'Workflows',monitoring:'Monitoring'};
const sample={id:'sample',name:'icorenic guide',primary:'si',languages:['si','en'],mode:'auto',greetings:{si:'ආයුබෝවන්! මම icorenic සහායකයා. අද ඔබට උදව් කරන්නේ කොහොමද?',en:'Hello! I’m the icorenic guide. How can I help you today?'},knowledge:[]};
export function initAgentWorkspace({state,icon,esc,templates,save,toast,readAnalytics=()=>({data:null,loading:false,error:""})}){
 const language=id=>({si:'Sinhala',en:'English',ta:'Tamil'}[id]||id);
 const action=(text,name,id='',glyph='plus')=>`<button class="cw-button" data-action="${name}" ${id?`data-id="${esc(id)}"`:''}>${icon(glyph)}${text}</button>`;
 const header=(title,description,actions='')=>`<header class="ag-heading"><div><span class="cw-eyebrow">ICORENIC AGENT SPACE</span><h1>${title}</h1><p>${description}</p></div><div class="ag-heading-actions">${actions}</div></header>`;
 const choices=()=>`<section class="ag-start"><div class="ag-section-title"><h2>A purpose for every conversation</h2><span>Start with a template</span></div><div class="ag-template-grid">${templates.slice(0,4).map((t,i)=>`<button class="ag-template" data-action="use-template" data-id="${esc(t.id)}"><span class="ag-template-symbol">${icon(['help','calendar','book','agent'][i])}</span><strong>${esc(t.name)}</strong><p>${esc(t.description)}</p><span class="ag-template-link">Create agent ${icon('arrow')}</span></button>`).join('')}</div></section>`;
 const list=(query='')=>{const items=state.agents.filter(a=>a.name.toLowerCase().includes(query.toLowerCase()));return items.length?`<div class="ag-agent-list">${items.map(a=>`<article class="ag-agent-row"><span class="ag-avatar">${icon('agent')}</span><div class="ag-agent-name"><a href="#agent/${esc(a.id)}">${esc(a.name)}</a><small>${a.languages.map(language).join(' · ')} <span>·</span> ${a.knowledge.length} knowledge sources</small></div><span class="ag-status">${a.persistence==="server"?"Platform":"Local draft"}</span><div class="ag-row-actions"><a class="ag-quiet" href="#agent/${esc(a.id)}">Edit</a><a class="ag-call-link" href="#agent-call/${esc(a.id)}">${icon('phone')} Call agent</a></div></article>`).join('')}</div>`:`<div class="ag-empty">${icon('agent')}<h2>${state.agents.length?'No matching agents':'Your first agent starts with a hello.'}</h2><p>${state.agents.length?'Try another name.':'Give it a purpose, add your knowledge, and try a conversation.'}</p>${state.agents.length?'':action('Create agent','new-agent')}</div>`;};
 // The overview has its own layout (.aov-*, agent-overview.css). The agent list and the templates are
 // the same markup the Agents page uses; agent-overview.css restyles them inside .aov only.
 function overview(){
  const {data,loading,error}=readAnalytics();

  const value=n=>loading
    ? 'Loading...'
    : error || n === null || n === undefined
      ? 'Unavailable'
      : n.toLocaleString('en-GB');

  const activityTotal=data
    ? data.dailyConversations.reduce((sum,d)=>sum+d.total,0)
    : null;

  const activityText=loading
    ? 'Loading conversation activity...'
    : error || !data
      ? 'Conversation activity is unavailable.'
      : `${value(activityTotal)} conversations in the last 30 UTC calendar days. ${value(data.conversations.completed)} completed sessions across all time.`;

  const metric=(to,glyph,label,value,note,state='')=>`<a href="#${to}" class="aov-metric${state}"><i aria-hidden="true">${icon(glyph)}</i><span>${label}</span><strong>${value}</strong><small>${note}</small></a>`;
  return `<div class="ag-page aov"><nav class="aov-tabs" aria-label="Agent overview"><a href="#agent-home" aria-current="page">Overview</a><a href="#agents">Agents</a><a href="#analytics">Conversations</a><a href="#knowledge">Knowledge base</a></nav>
  <section class="aov-banner"><div><span class="aov-kicker">ICORENIC Agent Space</span><h1>Overview</h1><p>Your agents, conversations, and workspace activity.</p></div><button class="aov-btn aov-btn-light" data-action="new-agent">${icon('plus')}Create agent</button></section>
  <div class="aov-sheet aov-metrics">${metric('agents','agent','Agents',value(data?.resources.savedAgents),'Saved on Platform')}${metric('analytics','phone','Conversations',value(data?.conversations.total),'All recorded workspace sessions')}${metric('knowledge','book','Knowledge sources',value(data?.resources.knowledgeSources),'Saved on Platform')}${metric('integrations','plug','Telephone calling','Not connected','Browser voice available',' is-off')}</div>
  <div class="aov-pair"><section class="aov-sheet aov-start"><h2>Get started with agents</h2><div class="aov-steps">${[['01','Create your agent','Set its purpose, voice, and instructions.','agents'],['02','Add your knowledge','Give it the information it needs.','knowledge'],['03','Test a conversation','Preview your greeting and language flow.','agent-call']].map(([n,title,copy,to])=>`<a href="#${to}"><b>${n}</b><span><strong>${title}</strong><small>${copy}</small></span>${icon('arrow')}</a>`).join('')}</div></section>
   <section class="aov-sheet aov-activity"><div class="aov-head"><h2>Conversation activity</h2><a href="#analytics">View history ${icon('arrow')}</a></div><div class="aov-quiet"><strong>Recorded conversation activity</strong><p>${esc(activityText)}</p><p>Open Call History to review durations and transcripts.</p><a class="aov-btn" href="#analytics">View conversations ${icon('arrow')}</a></div></section></div>
  <section class="aov-section"><div class="aov-head"><h2>Your agents</h2><a href="#agents">View all ${icon('arrow')}</a></div>${list()}</section>${choices()}</div>`;}
 function agents(){return `<div class="ag-page">${header('Your agents','A purpose, a personality, and a voice your customers recognise.',action('Create agent','new-agent'))}<div class="ag-agent-toolbar"><span>${state.agents.length} agent${state.agents.length===1?'':'s'} <small>· Platform agents and local drafts</small></span><label>${icon('search')}<input id="ag-search" aria-label="Search agents" placeholder="Search agents…" autocomplete="off"></label></div><div id="ag-agent-results">${list()}</div>${choices()}</div>`;}
 function call(){const id=location.hash.split('/')[1];const selected=state.agents.find(a=>a.id===id)||sample;return `<div class="ag-page">${header('Call agent','Test your agent using a live browser voice conversation.',`<a class="ag-quiet" href="#agents">Manage agents ${icon('arrow')}</a>`)}<div class="ag-call-layout"><section class="ag-call-stage"><div class="ag-call-top"><span class="ag-status">Browser voice</span><span id="ag-elapsed">00:00</span></div><div class="ag-call-person"><div class="ag-voice-orbit" aria-hidden="true"><i></i><i></i><span>${icon('wave')}</span></div><h2 id="ag-call-name">${esc(selected.name)}</h2><p id="ag-call-state" role="status">Ready when you are</p></div><div class="ag-call-start"><button class="cw-button" id="ag-start">${icon('phone')} Start voice conversation</button><button class="ag-end" id="ag-end" hidden>${icon('phone')} End conversation</button><p>Microphone conversation · no telephone call</p></div><div class="ag-call-options"><label for="ag-select">Choose an agent</label><select id="ag-select"><option value="sample">icorenic guide · example</option>${state.agents.map(a=>`<option value="${esc(a.id)}" ${selected.id===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select><div class="ag-call-detail"><span>Primary language</span><strong id="ag-primary">${language(selected.primary)}</strong></div><div class="ag-call-detail"><span>Live calling</span><a href="#integrations">Connect services ${icon('arrow')}</a></div></div></section><section class="ag-conversation"><header><div><h2>Conversation</h2><p>Live conversation transcript</p></div><button class="ag-quiet" id="ag-save" disabled>${icon('save')} View conversation</button></header><div class="ag-transcript" id="ag-transcript" role="log" aria-label="Test conversation" aria-live="polite"><div class="ag-conversation-empty">${icon('wave')}<h3>A space to try things out.</h3><p>Start the conversation and speak in Sinhala. Replies and transcripts are generated by the connected voice service.</p></div></div><form id="ag-message-form"><label class="sr-only" for="ag-message">Your test message</label><input id="ag-message" placeholder="Start the preview to send a message" maxlength="500" required disabled autocomplete="off"><button class="cw-button" aria-label="Send message" disabled>${icon('arrow')}</button></form><p class="ag-caption">No customer is contacted. Recorded conversation turns are available in Call History.</p></section></div></div>`;}
 function bind(route){const controller=new AbortController(),{signal}=controller;let interval;
  if(route==='agents')document.querySelector('#ag-search').addEventListener('input',e=>{document.querySelector('#ag-agent-results').innerHTML=list(e.target.value);},{signal});
  if(route==='agent-call'){
   const stop=bindLiveCall({state,sample,icon,esc,toast,save,validateAgent,signal});
   return ()=>{controller.abort();stop();};
  }
  return ()=>{controller.abort();clearInterval(interval);};
 }
 return {views:{'agent-home':overview,agents,'agent-call':call},bind};
}
