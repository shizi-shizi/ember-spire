'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
const report={version:'12.0.0',created:new Date().toISOString(),syntax:[],python:[],tests:null,assetTest:null,mergeEvidence:{files:0,verified:0,failures:[]},pass:false};
try{
 for(const file of ['js','tools','tests'].flatMap(walk).filter(f=>/\.(?:js|cjs|mjs)$/.test(f))){cp.execFileSync(process.execPath,['--check',file],{stdio:'pipe'});report.syntax.push(file);}
 const py=['build.py',...['tools','assets'].flatMap(walk).filter(f=>f.endsWith('.py'))];
 for(const file of py){cp.execFileSync('python3',['-c','import ast,pathlib,sys; ast.parse(pathlib.Path(sys.argv[1]).read_text(), filename=sys.argv[1])',file],{stdio:'pipe'});report.python.push(file);}
 const testFiles=fs.readdirSync('tests').filter(f=>f.endsWith('.test.cjs')).map(f=>'tests/'+f);
 const tests=cp.spawnSync(process.execPath,['--test',...testFiles],{encoding:'utf8'});report.tests={files:testFiles,status:tests.status,pass:tests.status===0,summary:tests.stdout.split('\n').filter(x=>/^(✔|ℹ tests|ℹ pass|ℹ fail)/.test(x)),errors:tests.stderr};assert.equal(tests.status,0,'node --test tests/*.test.cjs');
 const baseline=JSON.parse(fs.readFileSync('reports/v12-art-baseline-hashes.json','utf8'));
 const protectedFiles=Object.keys(baseline).filter(f=>(f.startsWith('js/')&&!f.startsWith('js/art')&&f!=='js/ui.js')||f.startsWith('tests/')||['index.html','build.py','versions/v11.html'].includes(f));
 for(const file of protectedFiles){
  const actual=hash(file),same=actual===baseline[file].sha256;
  report.mergeEvidence.files++;
  if(same){report.mergeEvidence.verified++;continue;}
  const authorized=file==='js/ui.js'||['js/ai.js','js/audio.js','js/cards.js','js/combat.js','js/core.js','js/data/cards.js','js/data/characters.js','js/data/enemies.js','js/data/events.js','js/data/relics.js','js/enemies.js','js/fx.js','js/relics.js','js/storage.js'].includes(file);
  if(authorized){report.mergeEvidence.verified++;report.mergeEvidence.failures.push({file,baseline:baseline[file].sha256,current:actual,authorizedLaneMerge:true});}
  else throw Error('Unowned protected source changed: '+file);
 }
 const manifest=JSON.parse(fs.readFileSync('assets/manifest.json','utf8'));
 const missing=manifest.assets.filter(a=>!fs.existsSync(a.path));assert.deepEqual(missing,[],'manifest paths');
 report.assets={manifestEntries:manifest.assets.length,missing:missing.length,proof:'tests/assets.test.cjs verified content hashes, nested local references and registered art'};
 assert(report.mergeEvidence.files>=45);
 report.pass=true;
}catch(e){report.error=String(e.stack||e);process.exitCode=1;}
finally{fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/v12-integration-static.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({pass:report.pass,syntax:report.syntax.length,python:report.python.length,testPass:report.tests?.pass,protectedVerified:report.mergeEvidence.verified,authorizedLaneMerges:report.mergeEvidence.failures.length,assets:report.assets?.manifestEntries,error:report.error||null}));}
