'use strict';
const fs=require('node:fs');
const path=require('node:path');
const cp=require('node:child_process');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const tests=['tests/engine.test.cjs','tests/assets.test.cjs'];
const results=[];
for(const test of tests){
 const start=Date.now();
 const result=cp.spawnSync(process.execPath,[test],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024});
 const output=(result.stdout||'')+(result.stderr||'');
 const label=test.indexOf('engine')>=0?'engine':'assets';
 const log='reports/v19-audio-existing-'+label+'.log';
 fs.writeFileSync(path.join(root,log),output);
 results.push({test,log,exitCode:result.status,signal:result.signal||null,durationMs:Date.now()-start,outputBytes:Buffer.byteLength(output),outputSha256:crypto.createHash('sha256').update(output).digest('hex'),pass:result.status===0});
}
const report={created:new Date().toISOString(),method:'Existing v18 Node test pair, executed serially.',tests:results,pass:results.every(x=>x.pass)};
fs.writeFileSync(path.join(root,'reports/v19-audio-existing-tests.json'),JSON.stringify(report,null,2)+String.fromCharCode(10));
console.log(JSON.stringify({tests:results.map(x=>({test:x.test,pass:x.pass,durationMs:x.durationMs})),pass:report.pass}));
process.exitCode=report.pass?0:1;
