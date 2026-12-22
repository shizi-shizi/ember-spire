'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');process.chdir(root);
const file='reports/v19-depth-r3-resume.json',sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const owned=new Set(['js/core.js','js/data/cards.js','js/data/relics.js','js/data/events.js','js/data/enemies.js','js/cards.js','js/relics.js','js/map.js','js/storage.js','js/combat.js','js/enemies.js','js/ai.js','STATUS-V19-DEPTH.md']);
const allowed=p=>owned.has(p)||/^tools\/v19-depth[^/]*$/.test(p)||p.startsWith('shots/v19-depth/')||/^reports\/v19-depth[^/]*\.json$/.test(p);
function files(dir='.') {return fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>{const p=path.join(dir,d.name).replace(/^\.\//,'');if(d.isSymbolicLink()||p==='.tools'||p==='__pycache__')return [];return d.isDirectory()?files(p):[p];});}
const inventory=()=>Object.fromEntries(files().filter(p=>!allowed(p)).map(p=>[p,sha(p)]));
if(process.argv[2]==='snapshot'){
 assert(!fs.existsSync(file),'resume snapshot already exists');
 const previous=JSON.parse(fs.readFileSync('reports/v19-depth-balance-r1.json')).summary;
 const changed=Object.entries(previous.sourceSha256).filter(([p,h])=>sha(p)!==h).map(([p,h])=>({path:p,previousSha256:h,resumedSha256:sha(p)}));
 const E=require('../tests/harness.cjs')();
 const report={at:new Date().toISOString(),prompt:'../../PROMPT-v19-depth-r2.txt',previous:{reports:['reports/v19-depth-balance.json','reports/v19-depth-balance-r1.json'],runs:previous.runs,wins:previous.wins,clearRate:previous.clearRate,timeouts:previous.timeouts},changedSinceSimulation:changed,pendingAdjustment:{parameter:'E.balance.bossAttack',from:1.28,to:E.balance.bossAttack,reason:'Already persisted by r2 after 45.92% initial result, not yet simulated at restart'},ownedAtResume:Object.fromEntries([...owned].filter(p=>fs.existsSync(p)).map(p=>[p,sha(p)])),protected:inventory()};
 fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');console.log('snapshot protected files='+Object.keys(report.protected).length+' changed since balance='+changed.map(x=>x.path).join(','));
}else{
 const r=JSON.parse(fs.readFileSync(file)),now=inventory(),changed=Object.keys(r.protected).filter(p=>r.protected[p]!==now[p]),added=Object.keys(now).filter(p=>!r.protected[p]);
 const out={at:new Date().toISOString(),protectedFiles:Object.keys(r.protected).length,changed,added,pass:changed.length===0&&added.length===0};
 fs.writeFileSync('reports/v19-depth-ownership.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out));assert(out.pass);
}
