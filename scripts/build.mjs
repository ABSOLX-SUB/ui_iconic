import './build-auth.mjs';
import './build-components.mjs';
import { mkdir, copyFile, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
await mkdir(path.join(root, 'dist'), { recursive: true });
for (const file of ['index.html', 'styles.css', 'app.js', 'core.js', 'platform.js', 'platform-core.js', 'platform-data.js', 'config.js', 'favicon.svg']) {
  await copyFile(path.join(root, file), path.join(root, 'dist', file));
}
try { await cp(path.join(root, 'assets'), path.join(root, 'dist/assets'), { recursive: true }); } catch (error) { if (error.code !== 'ENOENT') throw error; }
console.log('Built static website in dist/');
await mkdir(path.join(root, 'dist', 'Client Dashboard'), {recursive:true});
for(const file of ['index.html','app.js','model.js','views.js','styles.css','api.js','assistant.js','sample-ui.js','soul.js','outcome-ui.js','healthcare-ui.js','appointment-journey.js','operations.js','connections.js','call-activity.js','agent-operations.js','visual-overview.js','overview-layout.js','onboarding.js','onboarding.css']) await copyFile(path.join(root,'Client Dashboard',file),path.join(root,'dist','Client Dashboard',file));

await mkdir(path.join(root, 'dist', 'Super Admin'), {recursive:true});
for(const file of ['index.html','app.js','data.js','model.js','views.js','styles.css','data-hub.js','hospitality.js','salon.js','healthcare.js','appointment-workflow.js','client-work.js','industry-catalog.js','industry-workspaces.js','cost-planning.js','service-credits.js','voice-lab.js','client-invitations.js','client-support.js','client-workspace.js','workspace-agent-config.js']) await copyFile(path.join(root,'Super Admin',file),path.join(root,'dist','Super Admin',file));
