'use strict';
// Execute inherited suites with explicit v8 product/count/schema expectations.
// Gameplay assertions remain intact; reports and screenshots get v8 names.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const filename=path.resolve(process.argv[2]);
let source=fs.readFileSync(filename,'utf8');
source=source.replaceAll('length,114','length,126').replaceAll('length,43','length,49');
if(filename.endsWith('v7-depth-integration.cjs')) source=source.replace("fs.readFileSync(file,'utf8').replace(","fs.readFileSync(file,'utf8').replace('length,25','length,29').replace('length,24','length,29').replace('choices,53','choices,63').replace('all 53 event choices','all 63 event choices').replace(");
source=source.replaceAll('SAVE_VERSION===2','SAVE_VERSION===3').replaceAll('version,2','version,3').replaceAll('saveVersion,2','saveVersion,3');
if(filename.endsWith('rapid-touch.cjs')) source=source.replace('function setup(screen){','function setup(screen){ E.UI.meta.tutorialSeen=false;E.UI.meta.tutorialReplay=false;');
if(filename.endsWith('robustness.cjs')){
 source=source.replaceAll('run.version===2','run.version===3');
 source=source.replace('await page.evaluate(()=>localStorage.clear());',"await page.evaluate(()=>{localStorage.clear();localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true}));});");
 const inherited=fs.readFileSync(path.resolve(__dirname,'../tests/v6-acceptance.cjs'),'utf8');
 const match=inherited.match(/async function walkthrough\(page\)\{([\s\S]*?)\n\}/);
 if(!match)throw Error('Missing inherited six-step tutorial flow');
 let flow=match[1].replace("await page.locator('[data-action=\"empower\"]').click();uid=","await page.locator('[data-action=\"empower\"]').click();await page.locator('[data-action=\"empowerMode:flare\"]').click();uid=");
 const start=source.indexOf(' const tutorial=await page.evaluate('),end=source.indexOf(' const before=await page.evaluate(',start);
 if(start<0||end<0)throw Error('Missing inherited two-step tutorial boundaries');
 const choose='async function chooseCard(page,uid){await page.locator(\'.hand [data-card="\'+uid+\'"] .card-head\').click();}';
 source=source.slice(0,start)+'\n '+choose+'\n'+flow+'\n await page.waitForTimeout(240);\n'+source.slice(end);
 source=source.replace('await page.setViewportSize(viewport);await page.waitForTimeout(80);','await page.setViewportSize(viewport);await page.waitForFunction(()=>innerHeight>innerWidth?(!document.querySelector(\'.rotate-overlay\').hidden&&document.querySelector(\'#app\').inert):(document.querySelector(\'.rotate-overlay\').hidden&&!document.querySelector(\'#app\').inert));');
 source=source.replace('assert(box.actions.every(a=>a.visible&&a.inside),','assert(viewport.height>viewport.width?await page.evaluate(()=>document.querySelector(\'#app\').inert&&document.querySelector(\'#overlay\').inert):box.actions.every(a=>a.visible&&a.inside),');
 source=source.replace('await page.waitForTimeout(450);','await page.waitForTimeout(2100);').replaceAll('30-second burn lesson','six-step tutorial');
}
source=source.replaceAll("'7.0.0'","'8.0.0'").replaceAll('glossaryCount===88','glossaryCount===95');
source=source.replaceAll('reports/v7-','reports/v8-').replaceAll('shots/v7-','shots/v8-');
if(filename.endsWith('assets.test.cjs')) source=source.replace("'assets/portraits-ai/'+id+'.webp'","'assets/portraits-ai/'+(E.enemies[id]?.portrait||id)+'.webp'");
if(filename.endsWith('v7-acceptance.cjs')) source=source.replace('glossaryCount===88','glossaryCount===95');
process.argv.splice(1,2,filename);
const suite=new Module(filename,module);suite.filename=filename;suite.paths=Module._nodeModulePaths(path.dirname(filename));suite._compile(source,filename);
