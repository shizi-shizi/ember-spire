'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const targets=process.argv.slice(2);if(!targets.length)targets.push('index.html','shots/v8-content/ember-spire-single.html');
const report={kind:'mobile-fullscreen-regression',viewport:{width:844,height:390},targets:[],errors:[],external:[],failed:[],pass:false};
let browser;
const check=(row,name,value)=>{assert(value,name);row.checks.push({name,pass:true});};
async function open(target,mocked){
 const context=await browser.newContext({viewport:report.viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
 await context.addInitScript(({mocked})=>{
  window.__fullscreenProbe={element:null,requests:0,exits:0,locks:[],mode:'reject',lockMode:'reject'};
  const f=window.__fullscreenProbe;
  if(mocked){
   Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>f.element});
   Element.prototype.requestFullscreen=function(){
    f.requests++;if(f.mode==='throw')throw new Error('synchronous denial');
    if(f.mode==='reject')return Promise.reject(new Error('activation denied'));
    return Promise.resolve().then(()=>{f.element=this;document.dispatchEvent(new Event('fullscreenchange'));});
   };
   document.exitFullscreen=()=>{f.exits++;return Promise.resolve().then(()=>{f.element=null;document.dispatchEvent(new Event('fullscreenchange'));});};
  }
  if(screen.orientation){
   const native=screen.orientation.lock&&screen.orientation.lock.bind(screen.orientation);
   Object.defineProperty(screen.orientation,'lock',{configurable:true,writable:true,value:mode=>{
    f.locks.push(mode);if(mocked){if(f.lockMode==='throw')throw new Error('orientation unsupported');return Promise.reject(new Error('orientation denied'));}
    return native?native(mode):Promise.reject(new Error('orientation unsupported'));
   }});
  }
 },{mocked});
 const page=await context.newPage();
 page.on('pageerror',e=>report.errors.push({target,mocked,error:String(e)}));
 page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push(r.url());});
 page.on('requestfailed',r=>{if(!r.url().startsWith('blob:'))report.failed.push({url:r.url(),error:r.failure()});});
 await page.goto('file://'+path.resolve(target));await page.waitForFunction(()=>window.ES&&ES.UI);
 await page.evaluate(()=>{ES.store.set('settings',{autoFullscreen:false});const r=ES.newRun('warden',771004,[],0);r.tutorial={active:false};ES.UI.run=r;ES.UI.render();});
 await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth));
 return {context,page};
}
async function state(page){return page.evaluate(()=>({active:!!document.fullscreenElement,requests:__fullscreenProbe.requests,exits:__fullscreenProbe.exits,locks:__fullscreenProbe.locks.slice(),auto:(ES.store.get('settings',{})||{}).autoFullscreen,pressed:document.querySelector('[data-action="fullscreenToggle"]').getAttribute('aria-pressed')}));}
async function native(target,row,tag){
 const {context,page}=await open(target,false),button=page.locator('.topbar [data-action="fullscreenToggle"]');
 check(row,'native mobile: fullscreen API available',await page.evaluate(()=>!!document.documentElement.requestFullscreen&&document.fullscreenEnabled));
 check(row,'native mobile: visible top-bar symbol and accessible label',await button.isVisible()&&(await button.innerText())==='⛶'&&(await button.getAttribute('aria-label'))==='进入全屏');
 await button.tap();await page.waitForFunction(()=>!!document.fullscreenElement);await page.waitForFunction(()=>__fullscreenProbe.locks.includes('landscape'));
 let s=await state(page);check(row,'native mobile: manual enter works with auto off and locks landscape',s.active&&!s.auto&&s.pressed==='true'&&s.locks.includes('landscape'));
 await page.evaluate(()=>{const t=document.querySelector('#toast');if(t)t.classList.remove('visible');});
 const file='shots/v8-content/'+tag+'-fullscreen-button-mobile.png';await page.screenshot({path:file,animations:'disabled'});row.screenshots.push(file);
 const png=fs.readFileSync(file);check(row,'native screenshot is 844x390',png.readUInt32BE(16)===844&&png.readUInt32BE(20)===390);
 await button.tap();await page.waitForFunction(()=>!document.fullscreenElement);s=await state(page);check(row,'native mobile: manual exit works and label updates',!s.active&&s.pressed==='false'&&!s.auto);
 await page.locator('[data-action="pause"]').tap();await page.locator('[data-action="fullscreen"]').tap();await page.waitForFunction(()=>!!document.fullscreenElement);
 check(row,'native mobile: setting ON immediately enters',!!(await state(page)).auto);
 await page.locator('[data-action="fullscreen"]').tap();await page.waitForFunction(()=>!document.fullscreenElement);
 check(row,'native mobile: setting OFF immediately exits',!(await state(page)).auto);
 await page.locator('#overlay [data-action="close"]').first().tap();
 await page.setViewportSize({width:667,height:375});
 check(row,'667x375: top-bar controls fit without overflow',await page.evaluate(()=>[...document.querySelectorAll('.topbar button')].every(el=>{const b=el.getBoundingClientRect();return b.x>=0&&b.right<=innerWidth;})&&document.documentElement.scrollWidth<=innerWidth));
 await context.close();
}
async function paths(target,row){
 const {context,page}=await open(target,true),touch=()=>page.locator('.map-copy h1').tap();
 await touch();check(row,'auto OFF suppresses touch and click requests',(await state(page)).requests===0);
 await page.evaluate(()=>ES.store.set('settings',{autoFullscreen:true}));
 await page.locator('.map-copy h1').dispatchEvent('pointerdown',{pointerType:'touch'});await page.locator('.map-copy h1').dispatchEvent('click');
 check(row,'untrusted synthetic events do not request fullscreen',(await state(page)).requests===0);
 await touch();const first=(await state(page)).requests;await touch();const second=(await state(page)).requests;
 check(row,'every trusted touch/click retries after rejected requests',first>=1&&second>first&&!(await state(page)).active);
 await page.locator('.topbar [data-action="deck"]').focus();await page.keyboard.press('Enter');
 check(row,'trusted keyboard click also retries',(await state(page)).requests>second);await page.evaluate(()=>ES.UI.action('close'));
 await page.evaluate(()=>{__fullscreenProbe.mode='throw';});const beforeThrow=(await state(page)).requests;await touch();await touch();
 check(row,'synchronous request errors fail silently and remain retryable',(await state(page)).requests>beforeThrow&&!(await state(page)).active);
 await page.evaluate(()=>{__fullscreenProbe.mode='enter';});await touch();await page.waitForFunction(()=>!!document.fullscreenElement);let s=await state(page);
 check(row,'success stops retries and attempts landscape lock after entry',s.active&&s.locks.length===1&&s.locks[0]==='landscape'&&s.pressed==='true');
 const requests=s.requests;await touch();check(row,'no redundant request while fullscreen',(await state(page)).requests===requests);
 await page.evaluate(()=>{__fullscreenProbe.element=null;document.dispatchEvent(new Event('fullscreenchange'));});await touch();
 check(row,'external fullscreen exit permits retry on next gesture',(await state(page)).requests>requests&&(await state(page)).active);
 await page.locator('[data-action="pause"]').tap();const beforeOff=(await state(page)).requests;await page.locator('[data-action="fullscreen"]').tap();s=await state(page);
 check(row,'setting OFF exits without auto-entering on its own gesture',!s.active&&!s.auto&&s.requests===beforeOff);
 await page.locator('[data-action="fullscreen"]').tap();s=await state(page);check(row,'setting ON immediately enters in same user action',s.active&&s.auto);
 await page.evaluate(()=>ES.UI.action('close'));const autoToggle=page.locator('.topbar [data-action="fullscreenToggle"]'),beforeAutoExit=s.requests;await autoToggle.tap();s=await state(page);
 check(row,'manual exit remains effective for its whole gesture with auto ON',!s.active&&s.auto&&s.requests===beforeAutoExit);await touch();check(row,'next ordinary gesture honors auto ON after manual exit',(await state(page)).active);
 await page.locator('[data-action="pause"]').tap();
 await page.locator('[data-action="fullscreen"]').tap();await page.locator('#overlay [data-action="close"]').first().tap();
 const toggle=page.locator('.topbar [data-action="fullscreenToggle"]');await toggle.tap();s=await state(page);check(row,'manual enter ignores auto OFF',s.active&&!s.auto);
 const beforeExit=s.requests;await toggle.tap();s=await state(page);check(row,'manual exit is not reversed by pointer/click auto handler',!s.active&&s.requests===beforeExit&&!s.auto&&s.pressed==='false');
 await page.evaluate(()=>{__fullscreenProbe.mode='reject';});const beforeDenied=(await state(page)).requests;await toggle.tap();await toggle.tap();check(row,'manual entry can be retried after rejection',(await state(page)).requests>=beforeDenied+2);
 await page.evaluate(()=>{__fullscreenProbe.mode='enter';__fullscreenProbe.lockMode='throw';});await toggle.tap();check(row,'synchronous orientation lock failure does not block entry',(await state(page)).active);await toggle.tap();
 await page.evaluate(()=>{screen.orientation.lock=undefined;});await toggle.tap();check(row,'missing orientation lock API does not block entry',(await state(page)).active);await toggle.tap();
 await page.evaluate(()=>ES.store.set('settings',{autoFullscreen:true}));await page.setViewportSize({width:390,height:844});await page.locator('.rotate-overlay').tap();
 check(row,'portrait gesture can enter before landscape lock; game remains paused',await page.evaluate(()=>!!document.fullscreenElement&&document.querySelector('#app').inert));
 await context.close();
}
(async()=>{try{
 fs.mkdirSync('shots/v7-depth',{recursive:true});browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(let i=0;i<targets.length;i++){const target=targets[i],row={target,checks:[],screenshots:[]};report.targets.push(row);await native(target,row,i?'single':'folder');await paths(target,row);}
 const source=fs.readFileSync('js/ui.js','utf8');check(report.targets[0],'code path removes one-shot/coarse-pointer gates and listens to pointerdown plus click',!source.includes('fullscreenAttempted')&&!source.includes("matchMedia('(pointer: coarse)')")&&source.includes("addEventListener('pointerdown',autoFullscreen")&&source.includes("addEventListener('click',autoFullscreen"));
 assert.equal(report.errors.length,0,JSON.stringify(report.errors));assert.equal(report.external.length,0);assert.equal(report.failed.length,0);report.pass=true;
 }catch(e){report.failure=String(e.stack||e);process.exitCode=1;console.error(e);}finally{if(browser)await browser.close();fs.writeFileSync('reports/v8-content-fullscreen.json',JSON.stringify(report,null,2));console.log(JSON.stringify({pass:report.pass,targets:report.targets.map(x=>({target:x.target,checks:x.checks.length})),failure:report.failure}));}})();
