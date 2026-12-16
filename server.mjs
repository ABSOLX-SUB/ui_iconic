import {DataStore} from './server/client-data.mjs';
import {createDataRouter} from './server/data-router.mjs';
import {voiceProxy} from './server/voice-proxy.mjs';
import {SITE_FILES} from './server/site-files.mjs';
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
    // Main Web is the site root. The two dashboards keep their own addresses.
    const [first, ...rest] = pathname.split('/').filter(Boolean);
    const folder = Object.hasOwn(SITE_FILES, first || '') ? first : 'Main Web';
    const requested = (folder === first ? rest.join('/') : pathname.replace(/^\/+/, '')) || 'index.html';
    const base = path.join(root, folder);
    const filename = path.resolve(base, requested);
    const relative = path.relative(base, filename);
    if (relative.startsWith('..') || path.isAbsolute(relative) || !(SITE_FILES[folder].includes(relative) || (folder === 'Main Web' && relative.startsWith(`assets${path.sep}`)))) {
      res.writeHead(404); res.end('Not found'); return;
    }
    if (!(await stat(filename)).isFile()) throw new Error('Not a file');
    res.writeHead(200, { 'Content-Type': mime[path.extname(filename)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(await readFile(filename));
  } catch { res.writeHead(404); res.end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`ICORENIC is ready at http://localhost:${port}`));
