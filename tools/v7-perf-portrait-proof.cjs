'use strict';
// Phone-size art proof for a build-time portrait resize candidate.
const {chromium}=require('../.tools/node_modules/playwright');
const {stage,freeze}=require('./v7-perf-package-proof.cjs');
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {fingerprint,inputs,writeReport}=require('./v7-perf-io.cjs');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'shots/v7-perf/package');
const original=path.resolve(process.argv[2]||path.join(root,'dist/ember-spire-single.html'));
const widths=(process.argv[3]||'320,384,400').split(',').map(Number);
const editions=[['original',original],...widths.map(width=>[String(width),path.resolve(root,`dist/ember-spire-single-${width}.html`)])];
const report={created:new Date().toISOString(),method:'Sequential offline file:// battle screenshots from the original portrait build and build.py --portrait-width candidates. Same deterministic seed and UI state at DPR 1; ambient embers are hidden in every screenshot; screenshots retain the full phone screen and record portrait crop metrics. Pixel differences are reported without automatic quality pass threshold; visual review determines acceptability.',viewports:[[844,390],[667,375]],cases:[],comparisons:[],errors:[],external:[],pass:false};
(async()=>{let browser;try{
 fs.mkdirSync(dir,{recursive:true});report.inputs=inputs([...editions.map(([,file])=>file),'tools/v7-perf-portrait-proof.cjs','tools/v7-perf-package-proof.cjs']);
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [width,height]of report.viewports)for(const [edition,file]of editions){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
  await context.addInitScript(()=>{Math.random=()=>.5;window.DecompressionStream=undefined;});
  const page=await context.newPage();page.setDefaultTimeout(90000);
  page.on('pageerror',e=>report.errors.push({edition,error:String(e)}));
  page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push(r.url());});
  page.on('requestfailed',r=>report.errors.push({edition,resource:r.url(),failure:r.failure()}));
  await page.goto('file://'+file,{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.ES?.UI&&window.ES?.fx);
  await page.addStyleTag({content:'#ember-particles,#native-embers{visibility:hidden!important}'});
  await stage(page);await freeze(page);
  await page.evaluate(()=>Promise.all([...document.images].map(image=>image.decode())));
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const scene=await page.evaluate(()=>({
   package:window.__PACKAGE_METRICS__||null,
   portraits:[...document.querySelectorAll('.portrait img')].map(img=>{const r=img.getBoundingClientRect();return{src:img.currentSrc.slice(0,120),naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,rect:{x:r.x,y:r.y,width:r.width,height:r.height}};})
  }));
  const name=`portrait-${edition}-${width}x${height}.png`,absolute=path.join(dir,name);
  await page.screenshot({path:absolute,animations:'allow'});
  report.cases.push({edition,viewport:`${width}x${height}`,screenshot:`shots/v7-perf/package/${name}`,screenshotFile:fingerprint(absolute),scene});
  await context.close();writeReport('reports/v7-perf-portrait-proof.json',report);
 }
 const code=`
from PIL import Image,ImageChops,ImageStat,ImageDraw
from pathlib import Path
import json
p=Path(${JSON.stringify(dir)})
rows=[];tiles=[]
for size in ['844x390','667x375']:
 original=Image.open(p/f'portrait-original-{size}.png').convert('RGB')
 for width in ${JSON.stringify(widths)}:
  candidate=Image.open(p/f'portrait-{width}-{size}.png').convert('RGB')
  diff=ImageChops.difference(original,candidate);st=ImageStat.Stat(diff);ext=diff.getextrema()
  rows.append({'viewport':size,'portraitWidth':width,'pixelIdentical':diff.getbbox() is None,'meanAbsoluteChannelError':sum(st.mean)/3,'maxChannelError':max(v[1] for v in ext),'changedBounds':diff.getbbox()})
  tile=Image.new('RGB',(1688,440),'#111716');d=ImageDraw.Draw(tile);d.text((8,6),f'{size} original / {width}px portrait build',fill='white');tile.paste(original,(0,30));tile.paste(candidate,(844,30));tiles.append(tile)
canvas=Image.new('RGB',(1688,440*len(tiles)),'#111716')
for i,t in enumerate(tiles):canvas.paste(t,(0,440*i))
canvas.save(p/'portrait-comparison.png')
print(json.dumps(rows))
`;
 const compared=cp.spawnSync('python3',['-c',code],{encoding:'utf8',maxBuffer:4*1024*1024});
 if(compared.status!==0)throw Error(compared.stderr||'portrait pixel comparison failed');
 report.comparisons=JSON.parse(compared.stdout);report.comparisonImage=fingerprint(path.join(dir,'portrait-comparison.png'));
 report.inputsUnchanged=JSON.stringify(report.inputs)===JSON.stringify(inputs(report.inputs.map(x=>x.file)));
 report.pass=report.inputsUnchanged&&report.cases.length===report.viewports.length*editions.length&&!report.errors.length&&!report.external.length;
 report.finished=new Date().toISOString();
}catch(e){report.failure=String(e.stack||e);process.exitCode=1;}finally{if(browser)await browser.close();writeReport('reports/v7-perf-portrait-proof.json',report);console.log('Portrait proof',report.pass?'PASS':'FAIL',report.failure||'');if(!report.pass)process.exitCode=1;}})();
