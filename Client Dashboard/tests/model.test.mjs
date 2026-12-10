import test from 'node:test';
import assert from 'node:assert/strict';
import {esc,routeName,canManage,recordsOf,csv,navigation,brandTheme} from '../model.js';
import {shell,authPage} from '../views.js';
const state={route:'overview',workspaces:[],data:{workspace:{org_id:'example',name:'<img src=x onerror=alert(1)>',role:'viewer',local:false},branding:{name:'<img src=x onerror=alert(1)>',short_name:'<Company>',monogram:'AC',welcome:'Workspace overview',subtitle:'Company services',support_message:'Contact support',departments:[],services:[]},updated_at:1,records:[],members:[]}};
test('escapes all user supplied HTML',()=>assert.equal(esc('<script>"&\''),'&lt;script&gt;&quot;&amp;&#39;'));
test('unknown route resolves to overview',()=>{assert.equal(routeName('#bad'),'overview');assert.equal(routeName('#credits'),'credits');});
test('viewer cannot create campaign',()=>{assert.equal(canManage('viewer'),false);assert.equal(canManage('supervisor'),true);assert.equal(canManage('super_admin'),false);assert.ok(!shell({...state,route:'campaigns'}).includes('data-action="campaign"'));});
test('all navigation destinations render without exposing organization HTML',()=>{for(const [route] of navigation){const page=shell({...state,route});assert.ok(page.includes('<main'));assert.ok(!page.includes('<img src=x'));assert.ok(page.includes('aria-current="page"'));}});
test('records are selected by kind only',()=>assert.equal(recordsOf({records:[{kind:'campaign'},{kind:'support'}]},'support').length,1));
test('CSV export escapes delimiters and formula prefixes',()=>assert.equal(csv([['=A1','a"b','x,y']]),'"\'=A1","a""b","x,y"'));
test('auth errors are escaped',()=>assert.ok(authPage('<script>').includes('&lt;script&gt;')));
test('empty metrics do not imply zero usage or live connections',()=>{const page=shell(state);assert.ok(page.includes('Billing ledger not connected'));assert.ok(page.includes('Live activity is unavailable'));assert.ok(!page.includes('99.9%'));});

test('company service labels are escaped and scoped response is used',()=>{
 const page=shell({...state,route:'services',data:{...state.data,branding:{...state.data.branding,departments:[{id:'loans',name:'Loans <script>',description:'<img src=x>'}],services:[{id:'loan',department_id:'loans',name:'Loan <b>',description:'<script>',handover:'<staff>'}]}}});
 assert.ok(page.includes('Loans &lt;script&gt;'));assert.ok(page.includes('Loan &lt;b&gt;'));assert.ok(!page.includes('<staff>'));assert.ok(!page.includes('Customer care'));
});
test('administrator preview is labeled and cannot create campaigns',()=>{
 const page=shell({...state,route:'campaigns',data:{...state.data,workspace:{...state.data.workspace,preview:true}}});
 assert.ok(page.includes('Administrator preview · read-only'));assert.ok(!page.includes('data-action="campaign"'));
});
test('brand colors cannot inject CSS and light brands get dark foregrounds',()=>{
 assert.equal(brandTheme({brand_color:'#ffffff'}).foreground,'#111111');
 assert.equal(brandTheme({brand_color:'#092b55'}).foreground,'#ffffff');
 assert.equal(brandTheme({brand_color:'red;display:none',brand_accent:'url(https://bad)'}).color,'#222222');
 assert.equal(brandTheme({brand_accent:'url(https://bad)'}).accent,'#337765');
});
test('banner product buttons contain only supplied permitted departments and escaped names',()=>{
 const page=shell({...state,data:{...state.data,branding:{...state.data.branding,banner_enabled:true,departments:[{id:'loans',name:'Loans <b>'}]}}});
 assert.ok(page.includes('company-banner'));assert.ok(page.includes('data-department="loans"'));
 assert.ok(page.includes('Loans &lt;b&gt;'));assert.ok(!page.includes('data-department="care"'));
 assert.ok(!shell(state).includes('class="company-banner-logo"'));
});
