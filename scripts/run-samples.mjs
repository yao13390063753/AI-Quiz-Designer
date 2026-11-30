import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url));
const runId=new Date().toISOString().replaceAll(':','-').replaceAll('.','-');
for(const flow of ['baseline','pipeline']) {
  const out=`runs/${runId}-${flow}`;
  const result=spawnSync(process.execPath,['cli.mjs','run','--flow',flow,'--source',`examples/midnight/${flow}`,'--out',out,'--brief','examples/midnight/brief.json'],{cwd:root,stdio:'inherit'});
  if(result.status!==0) process.exit(result.status||1);
}
console.log('Replayed saved Codex artifacts; no new model generation, no API calls.');
