'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const files=['js/core.js',...fs.readdirSync('js/data').filter(x=>x.endsWith('.js')).map(x=>'js/data/'+x),'js/cards.js','js/relics.js','js/map.js','js/storage.js','js/combat.js','js/enemies.js','js/events.js','js/ai.js','tools/v13-depth-simulate.cjs','tools/v13-depth-engine.cjs','tools/v13-depth-offline.cjs','tools/v13-depth-static.cjs'];
const check=file=>{const r=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});return {file,pass:r.status===0,bytes:fs.statSync(file).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),stderr:(r.stderr||'').trim()};};
const results=files.map(check),report={version:'13.0.0',pass:results.every(x=>x.pass),files:results,counts:{checked:results.length,failed:results.filter(x=>!x.pass).length},scope:{jsData:true,ownedRuntime:true,ownedTools:true}};
fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/v13-depth-static.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({pass:report.pass,counts:report.counts},null,2));if(!report.pass)process.exitCode=1;
