import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveProductRoute} from '../Main Web/assets/platform-ui/product-scope.js';
import {authProducts,normalizeProduct} from '../Main Web/assets/platform-ui/auth-model.js';
import {WORKSPACES,workspaceNav} from '../Main Web/assets/platform-ui/workspace-layout.js';
test('retired Creative bookmarks migrate to the real-time product',()=>{
 for(const route of ['home','studio','voices','transcribe','voice-samples','creator-projects','creator-audiobooks','creator-voice-cloner','creator-tools'])assert.equal(resolveProductRoute('#'+route),'agent-home');
 assert.equal(resolveProductRoute('#product/speech'),'product/agents');
 assert.equal(resolveProductRoute('#sign-in/creative'),'sign-in/agent');
 assert.equal(resolveProductRoute('#pricing/creative'),'pricing/agents');
 for(const route of ['agent/123','agent-call','api-mcp','api-keys','developer-hub','website'])assert.equal(resolveProductRoute('#'+route),route);
});
test('product entry points include sales-led Enterprise while signup remains Agent and API',()=>{
 assert.deepEqual(Object.keys(WORKSPACES),['enterprise','agent','api']);
 assert.deepEqual(Object.keys(authProducts),['agent','api']);
 assert.equal(normalizeProduct('creative'),'agent');
 for(const product of ['agent','api'])assert.doesNotMatch(workspaceNav(product,'',()=>''),/#creator-|#studio|#voices|#transcribe|Creative|Audiobooks/);
 assert.match(workspaceNav('agent','',()=>''),/#api-mcp/);
});
