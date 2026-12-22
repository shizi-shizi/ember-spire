'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('../.tools/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const editions=[['before','versions/v18.html'],['after','versions/v19.html']];
const viewports=[[667,375],[844,390],[1440,900]];
const report={created:new Date().toISOString(),purpose:'Integrated v18-before versus v19-after landscape review captures; deterministic battle fixture, offline requests monitored.',files:{},cases:[],errors:[],external:[],failed:[],pass:false};
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
(async()=>{
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browser=browser.version();
  for(const [edition,file] of editions)for(const [width,height] of viewports){
   const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,offline:true});
   const page=await context.newPage(),label=edition+'-'+width+'x'+height;
   page.on('pageerror',e=>report.errors.push({label,error:String(e)}));
   page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({label,url:r.url()});});
   page.on('requestfailed',r=>report.failed.push({label,url:r.url(),error:r.failure()?.errorText}));
   await page.route(/^https?:/i,r=>{report.external.push({label,url:r.request().url()});return r.abort();});
   await page.addInitScript(()=>{localStorage.clear();localStorage.setItem('emberspire.settings',JSON.stringify({muted:true,autoFullscreen:false}));});
   await page.goto(pathToFileURL(path.join(root,file)).href);await page.waitForFunction(()=>ES&&ES.UI&&ES.fx);
   const before=await page.evaluate(()=>({version:ES.VERSION,schema:ES.SAVE_VERSION}));
   await page.evaluate(()=>{const r=ES.newRun('warden',190019,[],0);r.tutorial={active:false};r.current={id:'v19-integration-review',type:'fight'};ES.startBattle(r,['bat','sentry']);r.battle.hand=['cut','guard','spark','kindle','cleave'].map(id=>ES.card(r,id));r.battle.fx=[];ES.UI.run=r;ES.UI.render();});
   await page.waitForTimeout(250);
   const layout=await page.evaluate(()=>{
    const rect=e=>{const r=e.getBoundingClientRect();return{x:+r.x.toFixed(1),y:+r.y.toFixed(1),right:+r.right.toFixed(1),bottom:+r.bottom.toFixed(1),width:+r.width.toFixed(1),height:+r.height.toFixed(1)}};
    const selectors=['.topbar','.battlefield','.hand','.combat-actions','.hero .portrait','.enemy .portrait','.intent'];
    const boxes=selectors.flatMap(selector=>[...document.querySelectorAll(selector)].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).map(e=>({selector,box:rect(e)})));
    const outside=boxes.filter(x=>x.box.x< -2||x.box.y< -2||x.box.right>innerWidth+2||x.box.bottom>innerHeight+2);
    const hand=document.querySelector('.hand');
    return{viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],overlayHidden:document.querySelector('.rotate-overlay').hidden,appInert:document.querySelector('#app').inert,boxes,outside,handOverflow:hand?hand.scrollWidth-hand.clientWidth:0};
   });
   const out='shots/v19-integration/'+edition+'/combat-'+width+'x'+height+'.png',output=path.join(root,out);fs.mkdirSync(path.dirname(output),{recursive:true});await page.screenshot({path:output,animations:'disabled'});
   report.files[file]=sha(path.join(root,file));report.cases.push({edition,file,version:before.version,viewport:{width,height},screenshot:out,bytes:fs.statSync(output).size,sha256:sha(output),layout});
   await context.close();
  }
  report.pass=report.cases.length===6&&report.cases.every(x=>x.version===(x.edition==='before'?'18.0.0':'19.0.0')&&x.layout.overlayHidden&&!x.layout.appInert&&!x.layout.outside.length&&x.layout.handOverflow<=2&&x.bytes>10000)&&!report.errors.length&&!report.external.length&&!report.failed.length;
  if(!report.pass)process.exitCode=1;
 }catch(e){report.error=String(e.stack||e);process.exitCode=1;}
 finally{if(browser)await browser.close();fs.writeFileSync(path.join(root,'reports/v19-integration-visual.json'),JSON.stringify(report,null,2)+String.fromCharCode(10));console.log(JSON.stringify({pass:report.pass,cases:report.cases.map(x=>({edition:x.edition,viewport:x.viewport,screenshot:x.screenshot,bytes:x.bytes,problems:x.layout.outside.length+(x.layout.handOverflow>2?1:0)})),errors:report.errors.length,external:report.external.length,failed:report.failed.length,error:report.error&&report.error.split(String.fromCharCode(10))[0]}));}
})();
