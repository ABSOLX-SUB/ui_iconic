import test from 'node:test';
import assert from 'node:assert/strict';
import {FUNCTIONS,filterFunctions} from '../Main Web/assets/platform-ui/product-catalog-data.js';
import {catalogResults,catalogView} from '../Main Web/assets/platform-ui/product-catalog.js';
import {resolveWorkspaceProduct,workspaceNav} from '../Main Web/assets/platform-ui/workspace-layout.js';
test('Catalog focuses on agents, APIs and shared services',()=>{
 assert.ok(FUNCTIONS.length<56);assert.equal(new Set(FUNCTIONS.map(f=>f.id)).size,FUNCTIONS.length);
 assert.ok(FUNCTIONS.every(f=>['agent','api','shared'].includes(f.product)));
 assert.ok(FUNCTIONS.find(f=>f.id===1&&f.route==='api-mcp'));
 assert.ok(FUNCTIONS.find(f=>f.id===8&&f.route==='agents'));
 assert.ok(FUNCTIONS.filter(f=>[14,15].includes(f.id)).every(f=>f.product==='api'&&f.route==='api-playground'));
 assert.ok(!FUNCTIONS.some(f=>[10,11,12,22,23,24,25,26,27,32,42].includes(f.id)));
 assert.ok(FUNCTIONS.every(f=>f.coverage!=='available'));
});
test('Catalog combines keyword, product, phase and status filters and handles empty results',()=>{
 assert.deepEqual(filterFunctions({query:'ClOnInG',product:'creative',phase:'voice',coverage:'planned'}).map(f=>f.id),[]);
 assert.equal(filterFunctions({query:'booking',product:'api'}).length,0);
 assert.match(catalogResults({query:'no-such-feature-zz'}),/No matching functions/);
 assert.match(catalogView(true),/Proposed roadmap/);assert.match(catalogResults({},true),/Not yet sequenced/);
});
test('Catalog retains each originating workspace and highlights navigation on both views',()=>{
 for(const product of ['agent','api'])for(const route of ['product-catalog','product-roadmap']){
  assert.equal(resolveWorkspaceProduct(route,product),product);
  assert.match(workspaceNav(product,route,()=>''),/href="#product-catalog" aria-current="page"/);
 }
});
