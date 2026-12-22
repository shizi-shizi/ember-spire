'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),files=[];
function visit(dir){for(const item of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,item.name);if(item.isDirectory())visit(p);else if(item.isFile()&&/.(js|cjs)$/.test(item.name))files.push(p);}}
for(const dir of ['js','tools','tests'])visit(path.join(root,dir));
files.sort();const failures=[];
for(const file of files){const r=cp.spawnSync(process.execPath,['--check',file],{cwd:root,encoding:'utf8'});if(r.status!==0)failures.push({file:path.relative(root,file),status:r.status,stderr:r.stderr,stdout:r.stdout});}
const report={created:new Date().toISOString(),scope:['js/**/*.js','tools/**/*.{js,cjs}','tests/**/*.{js,cjs}'],checked:files.length,failed:failures.length,failures,pass:failures.length===0};
fs.writeFileSync(path.join(root,'reports/v19-audio-syntax.json'),JSON.stringify(report,null,2)+String.fromCharCode(10));
console.log(JSON.stringify({checked:report.checked,failed:report.failed,pass:report.pass}));process.exitCode=report.pass?0:1;
