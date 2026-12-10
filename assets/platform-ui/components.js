import {siteFooter} from '../editorial/site-chrome.js';
import {escapeHTML as esc} from '../../core.js';
export {esc};
export const link=(label,to)=>`<a class="btn dark" href="#${esc(to)}">${esc(label)} <span aria-hidden="true">↗</span></a>`;
export const button=(label,action,extra='')=>`<button class="btn dark" type="button" data-suite="${esc(action)}" ${extra}>${esc(label)}</button>`;
export const field=(label,name,{type='text',value='',required=true,extra=''}={})=>`<label class="field"><span>${esc(label)}</span><input name="${esc(name)}" type="${esc(type)}" value="${esc(value)}" ${required?'required':''} ${extra}></label>`;
export const select=(label,name,options)=>`<label class="field"><span>${esc(label)}</span><select name="${esc(name)}">${options.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label>`;
export const notice=text=>`<div class="suite-notice">${esc(text)}</div>`;
export const intro=(tag,title,text)=>`<header class="suite-intro"><span class="eyebrow">${esc(tag)}</span><h1>${esc(title)}</h1><p>${esc(text)}</p></header>`;
export function table(headers,rows,empty='Nothing here yet.') {return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${headers.length}" class="suite-empty">${esc(empty)}</td></tr>`}</tbody></table></div>`;}
export const footer=siteFooter;
