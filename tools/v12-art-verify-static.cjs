 'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?(e.name==='__pycache__'?[]:files(path.join(dir,e.name))):[path.join(dir,e.name)]);}
const report={created:new Date().toISOString(),syntax:[],python:[],tests:null,protectedSources:[],pass:false};
try{
 for(const file of ['js','tools','tests'].flatMap(files).filter(f=>/\.(c?js)$/.test(f))){cp.execFileSync(process.execPath,['--check',file],{stdio:'pipe'});report.syntax.push({file,pass:true});}
 const pys=['build.py',...['tools','assets'].flatMap(files).filter(f=>f.endsWith('.py'))];
 for(const file of pys){cp.execFileSync('python3',['-c','import ast,pathlib,sys; ast.parse(pathlib.Path(sys.argv[1]).read_text(), filename=sys.argv[1])',file],{stdio:'pipe'});report.python.push({file,pass:true});}
 const tests=fs.readdirSync('tests').filter(f=>f.endsWith('.test.cjs')).map(f=>'tests/'+f);
 const result=cp.spawnSync(process.execPath,['--test',...tests],{encoding:'utf8'});
 report.tests={status:result.status,pass:result.status===0,output:result.stdout,errors:result.stderr};
 if(!report.tests.pass)throw Error('Existing test suite failed');
 const baseline=JSON.parse(fs.readFileSync('reports/v12-art-baseline-hashes.json'));
 for(const file of Object.keys(baseline).filter(f=>(f.startsWith('js/')&&!f.startsWith('js/art')&&f!=='js/ui.js')||f.startsWith('tests/')||['index.html','build.py','versions/v11.html'].includes(f))){
  const actual=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),unchanged=actual===baseline[file].sha256;
  report.protectedSources.push({file,sha256:actual,unchanged});if(!unchanged)throw Error('Protected source changed: '+file);
 }
 report.pass=true;
}catch(e){report.error=String(e.stack||e);process.exitCode=1;}
finally{fs.writeFileSync('reports/v12-art-validation-static.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({pass:report.pass,syntax:report.syntax.length,python:report.python.length,tests:report.tests?.status,protectedSources:report.protectedSources.length,error:report.error||null}));}
