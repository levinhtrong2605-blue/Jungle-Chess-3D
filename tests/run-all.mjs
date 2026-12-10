import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const files=readdirSync(new URL('./',import.meta.url)).filter(x=>x.endsWith('.test.mjs')).sort();
let failures=0;
for(const file of files){
 const r=spawnSync(process.execPath,['tests/'+file],{cwd:root,stdio:'inherit'});
 if(r.status!==0){failures++;console.error('FAILED:',file,r.error??r.status);}
}
console.log((files.length-failures)+'/'+files.length+' suites passed');
if(failures)process.exitCode=1;
