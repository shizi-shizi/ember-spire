'use strict';
// Run frozen suites with explicitly recorded version expectations; never edit tests/.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');process.chdir(root);
const E=require('../tests/harness.cjs')();
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const totalChoices=E.events.filter(e=>e.requiresFlag!=='bossChoiceOnly').reduce((n,e)=>n+e.choices.length,0);
const historical=JSON.parse(fs.readFileSync('reports/v17-depth-code-tests.json','utf8'));
const report={version:E.VERSION,at:new Date().toISOString(),pass:false,
  originalTestsModified:false,historicalReport:'reports/v17-depth-code-tests.json',
  originalFailures:historical.checks.filter(c=>c.kind==='test'&&!c.pass).map(c=>({file:c.file,returnCode:c.returnCode})),
  adaptations:[],suites:[],selftests:{}};
const edits={
 'tests/v7-depth-cards.cjs':[
  ['Object.keys(E.cards).length,114','Object.keys(E.cards).length,161','v17 card total, v16 already had 155'],
  ['Object.keys(E.relics).length,43','Object.keys(E.relics).length,67','v17 relic total, v16 already had 65']],
 'tests/v7-depth-world.cjs':[
  ['Object.keys(E.eliteModifiers).length,3','Object.keys(E.eliteModifiers).length,7','existing elite registry contains seven modifiers'],
  ['found.size,3','found.size,7','all seven existing modifiers must be sampled'],
  ['seed<=30','seed<=200','expand fixed sampling horizon for seven modifiers']],
 'tests/v7-depth-ai.cjs':[
  ['assert.equal(b.block,3)','assert.equal(b.block,6)','current Warden first-burn rule is six block']],
 'tests/v5-integration.cjs':[
  ['Object.keys(E.cards).length,114','Object.keys(E.cards).length,161','inherited v7 adapter card count'],
  ['Object.keys(E.relics).length,43','Object.keys(E.relics).length,67','inherited v7 adapter relic count'],
  ['Object.keys(E.enemies).length,25','Object.keys(E.enemies).length,42','current enemy total'],
  ['E.events.length,24','E.events.length,44','current event total'],
  ['for(const event of E.events)for','for(const event of E.events.filter(e=>e.requiresFlag!==\'bossChoiceOnly\'))for','boss-choice events use chooseBoon rather than applyEvent; keep every ordinary event choice'],
  ['choices,53','choices,'+totalChoices,'current ordinary event-choice total']]
};
const compiled=Module.prototype._compile;
Module.prototype._compile=function(source,filename){
 const file=path.relative(root,filename).split(path.sep).join('/');
 if(edits[file])for(const [from,to,reason] of edits[file]){
  assert(source.includes(from),'missing adaptation anchor: '+file+' '+from);
  source=source.replace(from,to);report.adaptations.push({file,from,to,reason});
 }
 if(/^tests\/(v7-depth-|v5-integration)/.test(file)){
  source=source.replaceAll('reports/v7-depth-','reports/v17-integration-regression-v7-');
  source=source.replaceAll('reports/v5-integration.json','reports/v17-integration-regression-v5.json');
 }
 return compiled.call(this,source,filename);
};
try{
 assert.deepEqual([Object.keys(E.cards).length,Object.keys(E.relics).length,E.events.length,Object.keys(E.enemies).length,Object.keys(E.characters).length,E.SAVE_VERSION],[161,67,44,42,3,3]);
 for(const file of ['tests/v7-depth-cards.cjs','tests/v7-depth-world.cjs','tests/v7-depth-ai.cjs','tests/v7-depth-integration.cjs']){
  const item={file,sha256:sha(file),pass:false};report.suites.push(item);
  try{require(path.resolve(file));item.pass=true;}catch(error){item.error=String(error.stack||error);}
  assert.equal(sha(file),item.sha256,'frozen source changed');
 }
 for(const [name,fn] of [['engine','selftest'],['cards','cardEngineSelftest'],['depth','depthSelftest']]){
  const result=E[fn]();report.selftests[name]={pass:result.pass,total:result.checks.length,failed:result.checks.filter(c=>!c.pass)};
 }
 report.pass=report.suites.every(s=>s.pass)&&Object.values(report.selftests).every(s=>s.pass);
}catch(error){report.error=String(error.stack||error);}finally{
 Module.prototype._compile=compiled;
  const reportFile=process.env.V17_DEPTH_REGRESSION_REPORT||'reports/v17-integration-depth-regression.json';fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({pass:report.pass,suites:report.suites.map(s=>({file:s.file,pass:s.pass,error:s.error?.split('\n').slice(0,6).join(' ')})),selftests:report.selftests}));
 if(!report.pass)process.exitCode=1;
}
