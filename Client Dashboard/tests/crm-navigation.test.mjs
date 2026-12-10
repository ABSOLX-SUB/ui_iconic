import test from 'node:test';
import assert from 'node:assert/strict';
import {businessSystemLink} from '../connections.js';
import {routeName} from '../model.js';
const data=url=>({crm:{connection:{config:{portal_url:url}}}});
test('CRM launch accepts HTTPS portal links and isolates the opened tab',()=>{
 const html=businessSystemLink(data('https://crm.example.com/workspace'));
 assert.match(html,/href="https:\/\/crm.example.com\/workspace"/);
 assert.match(html,/target="_blank" rel="noopener noreferrer"/);
});
test('unsafe and missing portal links lead to setup, never navigation',()=>{
 for(const url of ['', 'javascript:alert(1)','http://crm.example.com','https://user:secret@example.com','https://example.com/?token=secret']){
  const html=businessSystemLink(data(url));assert.match(html,/href="#connections"/);assert.doesNotMatch(html,/target="_blank"/);
 }
});
test('retired business-work URLs cannot open CRUD screens in the client dashboard',()=>{
 for(const id of ['operations','bookings','orders','tracking','calendar','followups'])assert.equal(routeName('#'+id),'overview');
 assert.equal(routeName('#connections'),'connections');
});
