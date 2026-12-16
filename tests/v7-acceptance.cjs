'use strict';
// Retain the complete v6 UI regression flow while adapting deliberate v7 contracts.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=path.resolve(__dirname,'v6-acceptance.cjs');
let source=fs.readFileSync(file,'utf8');
function replace(before,after){
 assert.equal(source.split(before).length-1,1,'inherited acceptance contract: '+before);
 source=source.replace(before,after);
}
replace("tag=process.argv[3]||'v6-folder'","tag=process.argv[3]||'v7-folder'");
replace("const result={target,viewports:","const result={version:'7.0.0',inheritedSuite:'tests/v6-acceptance.cjs',target,viewports:");
replace("await page.locator('[data-action=\"empower\"]').click();uid=","await page.locator('[data-action=\"empower\"]').click();await page.locator('[data-action=\"empowerMode:flare\"]').click();uid=");
replace("glossaryCount===77","glossaryCount===88");
replace("reports/v6-balance.json","reports/v7-depth-balance.json");
replace("backends.fx.particles==='canvas'","backends.fx.particles==='compositor'");
// A shared VM can deliver resize after 180 ms. Wait for the actual orientation contract.
replace("await page.setViewportSize({width:390,height:844});await page.waitForTimeout(180);","await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>!document.querySelector('.rotate-overlay').hidden&&document.querySelector('#app').inert);");
replace("await page.setViewportSize({width,height});await page.waitForTimeout(180);","await page.setViewportSize({width,height});await page.waitForFunction(()=>document.querySelector('.rotate-overlay').hidden&&!document.querySelector('#app').inert);");
// Inspect a transient banner when it is emitted; image decoding can outlast its 1060 ms life.
replace("E.UI.render();await loaded();out.ultimateBanner=[...document.querySelectorAll('.ultimate-banner')].some(el=>el.textContent.includes('长明引'));","E.UI.render();out.ultimateBanner=[...document.querySelectorAll('.ultimate-banner')].some(el=>el.textContent.includes('长明引'));await loaded();");
const suite=new Module(file,module);suite.filename=file;suite.paths=Module._nodeModulePaths(path.dirname(file));suite._compile(source,file);
