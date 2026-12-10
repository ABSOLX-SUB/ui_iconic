import {DataStore} from './server/client-data.mjs';
import {createDataRouter} from './server/data-router.mjs';
import {voiceProxy} from './server/voice-proxy.mjs';
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile(path.join(root,'.env')); } catch(error) { if(error.code!=='ENOENT')throw error; }
const port = Number(process.env.PORT || 5173);
const dataStore=new DataStore(process.env.ICORENIC_DATA_DB || path.join(root,'server','private','client-data.sqlite'));
const dataRouter=createDataRouter(dataStore);
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
http.createServer(async (req, res) => {
  try {
    if(voiceProxy(req,res))return;
    if(await dataRouter(req,res))return;
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const requested = pathname === '/' ? 'index.html' : /^\/Super Admin\/?$/.test(pathname) ? 'Super Admin/index.html' : /^\/Client Dashboard\/?$/.test(pathname) ? 'Client Dashboard/index.html' : pathname.replace(/^\/+/, '');
    const filename = path.resolve(root, requested);
    const relative = path.relative(root, filename);
    const allowed = ['index.html', 'styles.css', 'app.js', 'core.js', 'platform.js', 'platform-core.js', 'platform-data.js', 'config.js', 'favicon.svg'];
    if (relative.startsWith('..') || path.isAbsolute(relative) || !(allowed.includes(relative) || relative.startsWith(`assets${path.sep}`) || ['index.html','app.js','model.js','views.js','styles.css','api.js','assistant.js','sample-ui.js','soul.js','outcome-ui.js','healthcare-ui.js','appointment-journey.js','operations.js','connections.js','call-activity.js','agent-operations.js','visual-overview.js','overview-layout.js','onboarding.js','onboarding.css'].some(file=>relative===path.join('Client Dashboard',file)) || ['index.html','app.js','data.js','model.js','views.js','styles.css','data-hub.js','hospitality.js','salon.js','healthcare.js','appointment-workflow.js','client-work.js','industry-catalog.js','industry-workspaces.js','cost-planning.js','service-credits.js','voice-lab.js','client-invitations.js','client-support.js','client-workspace.js','workspace-agent-config.js'].some(file=>relative===path.join('Super Admin',file)))) {
      res.writeHead(404); res.end('Not found'); return;
    }
    if (!(await stat(filename)).isFile()) throw new Error('Not a file');
    res.writeHead(200, { 'Content-Type': mime[path.extname(filename)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(await readFile(filename));
  } catch { res.writeHead(404); res.end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`ICORENIC is ready at http://localhost:${port}`));
