// Starts the website and the backend that Super Admin and Client Dashboard share.
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const backend=fileURLToPath(new URL('../Super Admin/backend/',import.meta.url));
const python=path.join(backend,'.venv',...(process.platform==='win32'?['Scripts','python.exe']:['bin','python']));
const backendPort=8010; // server/voice-proxy.mjs only talks to this address.
const isOpen=port=>new Promise(resolve=>{
 const socket=net.connect(port,'127.0.0.1');
 socket.once('connect',()=>{socket.destroy();resolve(true);});
 socket.once('error',()=>resolve(false));
});
let child,closing=false,failures=0;

function startBackend(){
 const started=Date.now();
 child=spawn(python,['-m','uvicorn','api:app','--host','127.0.0.1','--port',String(backendPort)],{
  cwd:backend,stdio:'inherit',
  env:{...process.env,VOICE_DEV_AUTH:'true',VOICE_BROWSER_ORIGIN:`http://localhost:${process.env.PORT||5173}`},
 });
 let ended=false;
 const stopped=reason=>{
  if(ended||closing)return;ended=true;
  failures=Date.now()-started>60000?1:failures+1;
  if(failures>5){console.error(`The shared backend keeps stopping (${reason}). The website is still running, but the dashboards cannot load or save company data.`);return;}
  console.error(`The shared backend stopped (${reason}). Starting it again…`);
  setTimeout(startBackend,failures*2000);
 };
 child.once('error',error=>stopped(error.message));
 child.once('exit',code=>stopped('exit code '+code));
}
function close(){closing=true;child?.kill();}
process.once('exit',close);
for(const signal of ['SIGINT','SIGTERM','SIGHUP'])process.once(signal,()=>process.exit(0));

if(await isOpen(backendPort))console.log('The shared backend is already running.');
else if(!existsSync(python))console.error('The shared backend is not set up on this computer, so the dashboards cannot load or save company data. Follow "First-time setup" in README.md.');
else startBackend();
await import('../server.mjs');
