'use strict';
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const filename=path.resolve(__dirname,'v8-content-legacy.cjs');
const targets=process.argv.slice(2);if(!targets.length)targets.push('index.html','dist/ember-spire-single.html');
if(!process.env.EMBER_V8_LEGACY_TARGET){
 const cp=require('node:child_process');
 for(let i=0;i<targets.length;i++){const run=cp.spawnSync(process.execPath,[__filename],{stdio:'inherit',env:{...process.env,EMBER_V8_LEGACY_TARGET:targets[i],EMBER_V8_LEGACY_EDITION:i?'single':'folder'}});if(run.status)process.exitCode=1;}
}else{
 let source=fs.readFileSync(filename,'utf8');
 source=source.replace("const targetPath=path.resolve('index.html');","const targetPath=path.resolve(process.env.EMBER_V8_LEGACY_TARGET);");
 source=source.replace("'reports/v8-content-legacy.json'","'reports/v8-legacy-'+process.env.EMBER_V8_LEGACY_EDITION+'.json'");
 source=source.replace("report.failure=String(e.stack||e);console.error(e);}","report.failure=String(e.stack||e);process.exitCode=1;console.error(e);}");
 const hook="report.targets.push({source:fixture.source";
 assert(source.includes(hook));
 source=source.replace(hook,"if(phase==='map'){await page.locator('.map-node.reachable').first().click();assert.equal(await page.evaluate(()=>ES.UI.run.phase),'battle');}else{const turn=await page.evaluate(()=>ES.UI.run.battle.turn);await page.locator('[data-action=\"end\"]').click();assert(await page.evaluate(turn=>ES.UI.run.battle.turn>turn,turn));}"+hook);
 const suite=new Module(filename,module);suite.filename=filename;suite.paths=Module._nodeModulePaths(path.dirname(filename));suite._compile(source,filename);
}
