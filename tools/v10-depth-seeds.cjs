'use strict';
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {isDeepStrictEqual}=require('node:util');
const {chromium}=require('../.tools/node_modules/playwright');

const baseline=path.resolve(process.argv[2]||(fs.existsSync('versions/v9.html')?'versions/v9.html':'../../../../files/roguelike/versions/v9.html'));
const current=path.resolve('index.html');
const seeds=[1,42,12345,770001,770010,2147483647,4294967295];
const characters=['warden','herbalist','lamplighter'];
const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const fileDigest=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

async function main(){
 assert(fs.existsSync(baseline),'v9 baseline checkpoint is missing: '+baseline);
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const pages=[];
 try{
  const data={};
  for(const [label,file] of [['v9',baseline],['v10',current]]){
   const page=await browser.newPage({viewport:{width:844,height:390},offline:true});
   pages.push(page);
   await page.goto(pathToFileURL(file).href);
   await page.waitForFunction(()=>window.ES&&ES.newRun);
   data[label]=await page.evaluate(({seeds,characters})=>seeds.flatMap(seed=>characters.map(character=>{
    const run=ES.newRun(character,seed,['herbalist','firepack','poisonpack','guardpack'],0);
    return {seed,character,rng:run.rng,map:run.map};
   })),{seeds,characters});
  }
  const pairs=data.v9.map((old,i)=>{
   const next=data.v10[i];
   return {seed:old.seed,character:old.character,rngEqual:old.rng===next.rng,mapEqual:isDeepStrictEqual(old.map,next.map),v9Rng:old.rng,v10Rng:next.rng,v9MapSha256:digest(old.map),v10MapSha256:digest(next.map)};
  });
  const weekKey='2026-12-14',weekly={};
  for(const [label,page] of pages.entries()){
   const key=label===0?'v9':'v10';
   weekly[key]=await page.evaluate(weekKey=>{
    const seed=ES.weeklySeed(weekKey);
    const run=ES.newRun('warden',seed,[],0,{type:'weekly',weekKey});
    return {seed:run.seed,rng:run.rng,map:run.map,challenge:run.challenge};
   },weekKey);
  }
  const weeklyCheck={weekKey,seedEqual:weekly.v9.seed===weekly.v10.seed,rngEqual:weekly.v9.rng===weekly.v10.rng,mapEqual:isDeepStrictEqual(weekly.v9.map,weekly.v10.map),challengeEqual:isDeepStrictEqual(weekly.v9.challenge,weekly.v10.challenge),seed:weekly.v10.seed,rng:weekly.v10.rng,mapSha256:digest(weekly.v10.map)};
  const report={baseline:{file:path.relative(process.cwd(),baseline),sha256:fileDigest(baseline)},current:{file:'index.html',buildSha256:JSON.parse(fs.readFileSync('reports/v10-depth-build.json','utf8')).sha256},chromium:browser.version(),seedCases:pairs,weekly:weeklyCheck,summary:{cases:pairs.length,identicalMaps:pairs.filter(x=>x.mapEqual).length,identicalRng:pairs.filter(x=>x.rngEqual).length,pass:pairs.every(x=>x.mapEqual&&x.rngEqual)&&Object.values(weeklyCheck).filter(x=>typeof x==='boolean').every(Boolean)}};
  fs.mkdirSync('reports',{recursive:true});
  fs.writeFileSync('reports/v10-depth-seeds.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report.summary));
  assert(report.summary.pass,'v9/v10 seed behavior diverged');
 }finally{await Promise.all(pages.map(page=>page.close()));await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
