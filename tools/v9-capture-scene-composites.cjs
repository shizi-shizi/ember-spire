'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{for(const [act,name,enemy] of [[1,'battle1','sentry'],[2,'battle2','ashnotary']]){
  const page=await browser.newPage({viewport:{width:1600,height:700},deviceScaleFactor:1});
  await page.goto(pathToFileURL(path.resolve('index.html')).href);await page.waitForFunction(()=>ES?.UI&&ES.fx);
  await page.evaluate(({act,enemy})=>{const E=ES,r=E.newRun('warden',777700+act,[],0);E.UI.meta.tutorialSeen=true;r.tutorial={active:false};r.act=act;r.current={id:'scene-composite',type:'fight'};E.startBattle(r,[enemy]);E.UI.run=r;E.UI.render();const main=document.querySelector('.combat');main.classList.remove('low-health');for(const el of [...main.children])if(!el.matches('.combat-ambient,.scene-layer,.battlefield'))el.style.display='none';const field=main.querySelector('.battlefield');if(field)for(const child of [...field.children])child.style.display='none';document.querySelectorAll('#ember-particles,#native-embers,.fx-layer,#toast,#overlay,#autotest-results').forEach(el=>el.style.display='none');}, {act,enemy});
  await page.waitForTimeout(3000);document.querySelectorAll('#toast,#overlay,#autotest-results').forEach(el=>el.style.display='none');const main=page.locator('.combat');await main.screenshot({path:'/tmp/'+name+'-scene.png',animations:'disabled'});await page.close();
 } }finally{await browser.close();}
})();
