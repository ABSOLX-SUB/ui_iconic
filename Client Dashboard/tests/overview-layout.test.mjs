import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeLayout,overviewLayout,layoutEditor} from '../overview-layout.js';
test('saved section order and selection are respected',()=>{
 const data={outcome_focus:'sales',overview_preferences:{widgets:['summaries','metrics'],metrics:['leads']}};
 const html=overviewLayout(data,{metrics:'METRICS',summaries:'SUMMARY',pipeline:'PIPELINE'});
 assert.ok(html.indexOf('SUMMARY')<html.indexOf('METRICS'));
 assert.ok(!html.includes('PIPELINE'));
 assert.deepEqual(normalizeLayout(data).metrics,['leads']);
});
test('unknown preferences cannot become markup or invalid metrics',()=>{
 const data={outcome_focus:'service',branding:{short_name:'<script>'}};
 const prefs=normalizeLayout(data,{widgets:['<script>','metrics','metrics'],metrics:['<script>','resolved']});
 assert.deepEqual(prefs,{widgets:['metrics'],metrics:['resolved']});
 assert.ok(layoutEditor(data,prefs).includes('&lt;script&gt;'));
});
test('default layout can be restored independently of saved choices',()=>{
 const data={outcome_focus:'sales',overview_preferences:{widgets:['metrics'],metrics:['leads']}};
 assert.equal(normalizeLayout(data,null).widgets.length,8);
 assert.equal(normalizeLayout(data,null).metrics.length,4);
});

test('older business metrics migrate to a full call-focused overview',()=>{
 const data={outcome_focus:'healthcare',overview_preferences:{widgets:['metrics'],metrics:['calls','appointments','confirmed','callbacks']}};
 assert.deepEqual(normalizeLayout(data).metrics,['calls','resolved','referred','callbacks']);
});
