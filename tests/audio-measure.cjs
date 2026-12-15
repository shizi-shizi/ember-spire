const path=require('node:path'),fs=require('node:fs');
const target=process.argv[2]||'index.html',tag=process.argv[3]||'v4';
const playwrightModule=process.env.PLAYWRIGHT_MODULE||path.resolve(__dirname,'../.tools/node_modules/playwright');
const {chromium}=require(playwrightModule);

const scenes=['menu','combat','elite','boss'];
const effects=['cardPlay','cardDraw','slash','hit','block','burn','poison','fire','heal','uiClick','reward','victory','defeat'];

(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const measurePage=await browser.newPage();
  await measurePage.goto('file://'+path.resolve(__dirname,'..',target));
  await measurePage.waitForFunction(()=>window.ES&&ES.audio&&ES.UI);
  const results=await measurePage.evaluate(async({scenes,effects})=>{
   const rows=[];
   for(const scene of scenes){
    const buffer=await ES.audio._renderOffline({scene,duration:12});let sum=0,count=0,peak=0;
    for(let ch=0;ch<buffer.numberOfChannels;ch++){const data=buffer.getChannelData(ch);for(let i=0;i<data.length;i++){const x=data[i];sum+=x*x;count++;peak=Math.max(peak,Math.abs(x));}}
    rows.push({type:'BGM',name:scene,rms:Math.sqrt(sum/count),peak});
   }
   for(const sfx of effects){
    const windows={cardPlay:.38,cardDraw:.42,slash:.42,hit:.32,block:.52,burn:.58,poison:.48,fire:.46,heal:.72,uiClick:.2,reward:.9,victory:2.05,defeat:1.65};
    const duration=windows[sfx];
    const buffer=await ES.audio._renderOffline({sfx,duration});let sum=0,count=0,peak=0;
    for(let ch=0;ch<buffer.numberOfChannels;ch++){const data=buffer.getChannelData(ch);for(let i=0;i<data.length;i++){const x=data[i];sum+=x*x;count++;peak=Math.max(peak,Math.abs(x));}}
    rows.push({type:'SFX',name:sfx,rms:Math.sqrt(sum/count),peak});
   }
   return rows.map(r=>({...r,rmsDb:20*Math.log10(Math.max(1e-9,r.rms)),peakDb:20*Math.log10(Math.max(1e-9,r.peak))}));
  },{scenes,effects});
  const unknownSilent=await measurePage.evaluate(async()=>{const b=await ES.audio._renderOffline({sfx:'unregistered-kind',duration:.2});return Array.from({length:b.numberOfChannels},(_,i)=>b.getChannelData(i).every(n=>n===0)).every(Boolean);});
  if(!unknownSilent)throw Error('Unregistered sound kind was not ignored');
  for(const r of results){
   if(r.type==='BGM'&&r.rmsDb< -23)throw Error('BGM RMS below audibility target: '+JSON.stringify(r));
   if(r.type==='SFX'&&r.rmsDb<(r.name==='uiClick'?-36:-34))throw Error('SFX RMS below audibility target: '+JSON.stringify(r));
   if(r.peakDb>-.2)throw Error('Output is too close to clipping: '+JSON.stringify(r));
  }

  const game=await browser.newPage({viewport:{width:844,height:390}}),errors=[];
  game.on('pageerror',e=>errors.push(String(e)));
  await game.goto('file://'+path.resolve(__dirname,'..',target));
  await game.waitForFunction(()=>window.ES&&ES.UI&&document.querySelector('#app'));
  await game.evaluate(()=>{window.__audioUnlockEvent=null;window.__audioReadyEvent=null;window.addEventListener('ember-audio-ready',e=>window.__audioReadyEvent=e.detail,{once:true});window.addEventListener('ember-audio-unlocked',e=>{window.__audioUnlockEvent=e.detail;},{once:true});});
  await game.mouse.click(16,16);
  await game.waitForFunction(()=>ES.audio.backend==='native'&&window.__audioUnlockEvent);
  const boot=await game.evaluate(()=>({backend:ES.audio.backend,scene:ES.audio.scene('boss'),muted:ES.audio.muted,volume:ES.audio.volume,event:window.__audioUnlockEvent,toast:document.querySelector('#toast')?.textContent||''}));
  if(boot.backend!=='native'||boot.scene!=='boss'||!boot.event.ok)throw Error('Game audio did not unlock cleanly: '+JSON.stringify(boot));
  if(!boot.toast.includes('声音已开启'))throw Error('Visible unlock toast missing: '+JSON.stringify(boot));
  await game.evaluate(()=>{ES.audio.volume=.43;});
  const persisted=await game.evaluate(()=>JSON.parse(localStorage.getItem('emberspire.settings')));
  if(Math.abs(persisted.volume-.43)>.001||persisted.muted!==false)throw Error('Audio volume was not persisted: '+JSON.stringify(persisted));
  const muted=await game.evaluate(()=>({value:ES.audio.toggle(),settings:JSON.parse(localStorage.getItem('emberspire.settings'))}));
  if(muted.value!==true||muted.settings.muted!==true||Math.abs(muted.settings.volume-.43)>.001)throw Error('Mute state or volume persistence failed: '+JSON.stringify(muted));
  await game.evaluate(()=>ES.audio.toggle());
  if(!await game.evaluate(()=>ES.audio.started&&window.__audioReadyEvent?.ok))throw Error('Canonical audio-ready event/getter missing');
  fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/'+tag+'-audio.json',JSON.stringify({target,sampleRate:48000,channels:2,masterVolume:.78,metrics:results,boot,persistence:muted,unknownSilent,errors},null,2));
  if(errors.length)throw Error('Headless game page errors: '+errors.join('; '));

  console.log('OfflineAudioContext metrics (stereo RMS and absolute peak, dBFS; master volume 0.78)');
  console.log('Type      Scene/effect   RMS dBFS   Peak dBFS');
  for(const r of results)console.log(r.type.padEnd(9)+' '+r.name.padEnd(14)+' '+r.rmsDb.toFixed(1).padStart(8)+' '+r.peakDb.toFixed(1).padStart(11));
  console.log('PASS headless game boot + first-touch audio unlock + visible toast + volume persistence ('+boot.backend+')');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
