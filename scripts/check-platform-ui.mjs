import {readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
for(const dir of [new URL('../Main Web/',import.meta.url),new URL('../Super Admin/',import.meta.url),new URL('../Client Dashboard/',import.meta.url),new URL('../Main Web/assets/platform-ui/',import.meta.url),new URL('../Main Web/assets/editorial/',import.meta.url)]){
for(const file of await readdir(dir)){
  if(!file.endsWith('.js'))continue;
  const result=spawnSync(process.execPath,['--check',fileURLToPath(new URL(file,dir))],{stdio:'inherit'});
  if(result.status!==0)process.exit(result.status||1);
}
}
console.log('Additional website modules pass syntax checks.');
