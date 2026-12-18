"""Original v15 narrative engravings. Deterministic local SVG, no third-party art."""
from pathlib import Path
import hashlib,json,random,math
out=Path('assets/scenes/v15');out.mkdir(parents=True,exist_ok=True)
def path(d,fill,stroke=None,width=1,extra=''):
 return f'<path d="{d}" fill="{fill}"'+(f' stroke="{stroke}" stroke-width="{width}"' if stroke else '')+f' {extra}/>'
def temple(x,y,s,lit=False):
 b=[path('M-46 0L-41-82H39L46 0Z','#172d34','#4f6868')]
 for k in range(3):
  t=-86-39*k;w=61-11*k
  b.append(path(f'M{-w-14} {t+8}Q{-w+12} {t+2} -14 {t-17}L0 {t-32}L14 {t-17}Q{w-12} {t+2} {w+14} {t+8}L{w-2} {t+18}H{-w+2}Z','#1c343b','#647b74',1.4))
  b.append(path(f'M{-w+13} {t+18}V{t+39}H{w-13}V{t+18}','#203d43','#57716c'))
  for q in [-1,1]:b.append(path(f'M{q*11-3} {t+22}h6v10h-6Z','#c4a365' if lit else '#7f9180'))
 b.extend([path('M-12 0V-35Q0-50 12-35V0Z','#e1b875' if lit else '#537a78'),path('M-5-199L0-227L5-199Z','#45625f')])
 return f'<g transform="translate({x} {y}) scale({s})">'+''.join(b)+'</g>'
def save(name,w,h,b,defs):
 text=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{defs}</defs>'+''.join(b)+'</svg>'
 (out/name).write_text(text)
# Cold river air beyond a roofed, warm-lit memory altar.
b=[]
defs='''<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#091820"/><stop offset=".55" stop-color="#31515a"/><stop offset="1" stop-color="#122b33"/></linearGradient><linearGradient id="stone" x2=".8" y2="1"><stop stop-color="#61746a"/><stop offset=".24" stop-color="#314a4a"/><stop offset="1" stop-color="#0d222a"/></linearGradient><radialGradient id="warm"><stop stop-color="#f7c888" stop-opacity=".65"/><stop offset=".3" stop-color="#c9894d" stop-opacity=".23"/><stop offset="1" stop-color="#c9894d" stop-opacity="0"/></radialGradient><linearGradient id="ray" x2=".4" y2="1"><stop stop-color="#f1d8a1" stop-opacity=".21"/><stop offset="1" stop-color="#f1d8a1" stop-opacity="0"/></linearGradient><linearGradient id="veil" x2="0" y2="1"><stop stop-color="#0a1d24" stop-opacity="0"/><stop offset="1" stop-color="#07131a" stop-opacity=".95"/></linearGradient>'''
b.append('<path d="M0 0H800V900H0Z" fill="url(#sky)"/>')
b.append(path('M92 410L156 348L190 362L253 285L309 341L356 310L412 351L472 267L550 323L606 291L694 365L800 332V617H0Z','#3d5b61'))
b.append(path('M0 469L56 419L127 462L213 403L272 438L338 412L420 473L508 437L594 462L665 405L800 476V651H0Z','#2a464e'))
for x,y,s in [(274,507,.43),(578,473,.38),(376,490,.28)]:b.append(temple(x,y,s))
b.append(path('M0 554Q146 509 294 536T800 528V684H0Z','#4d6a6a',extra='opacity=".27"'))
b.append(path('M0 620L395 510L800 620V900H0Z','#203d43'))
for x in range(-300,1201,170):b.append(path(f'M400 519L{x} 900','none','#64746a',1,extra='opacity=".28"'))
for y in [594,633,684,749,831]:b.append(path(f'M0 {y}Q400 {y-30} 800 {y}','none','#64746a',1,extra='opacity=".27"'))
b.append(path('M0 0H800V165L400 85L0 179Z','#07141b','#50605b',2))
b.append(path('M0 111L400 51L800 111L787 146L400 85L12 158Z','#293b3c','#82765b',2))
b.append(path('M44 159L118 141L139 669L71 711Z','url(#stone)','#182c32',4))
b.append(path('M662 140L731 155L745 714L673 677Z','url(#stone)','#152b33',4))
for x in [76,98,691,715]:b.append(path(f'M{x} 183L{x+10} 647','none','#6c8073',2,extra='opacity=".25"'))
for y in [220,326,441,556]:b.append(path(f'M53 {y}l72-14M669 {y-12}l66 16','none','#0c2129',4))
b.append(path('M0 675L142 632L149 700L0 772Z','#0c2028','#3a4e4d',2))
b.append(path('M657 638L800 686V792L650 704Z','#0b1d25','#3a4e4d',2))
b.append(path('M105 119L165 111L140 391L114 427L94 395Z','#58382b','#9a7150'))
b.append(path('M117 147L144 140L129 365L115 390Z','#76513b'))
b.append(path('M694 155L655 145L663 351L679 374L702 344Z','#4e352c','#8c7158'))
b.append(path('M147 141L233 117L609 674L245 689Z','url(#ray)'))
b.append('<ellipse cx="400" cy="555" rx="285" ry="335" fill="url(#warm)"/>')
b.append(path('M210 686L400 649L596 686L594 717L402 756L210 718Z','#192b2d','#87907a',2))
b.append(path('M236 716L397 746L565 716L548 823L405 859L253 828Z','url(#stone)','#14252c',3))
b.append(path('M282 741L397 765L513 740L506 802L402 831L288 806Z','#132b30','#667665',2))
b.append(path('M305 754L395 773L489 753M303 794L400 816L491 791','none','#52645a',2))
b.append(path('M400 769L408 782L400 796L392 782Z','#ba9561'))
b.append(path('M220 686L400 652L585 687L401 727Z','#647161','#b8a67e',2))
b.append(path('M238 686L400 661L566 687L401 714Z','#3c514b'))
b.append('<ellipse cx="400" cy="678" rx="121" ry="19" fill="#0b1920" opacity=".8"/>')
for x,y,s in [(174,621,1),(623,641,.85),(586,596,.62)]:
 b.append(f'<g transform="translate({x} {y}) scale({s})"><ellipse cy="-31" rx="86" ry="110" fill="url(#warm)"/>')
 b.append(path('M-17 5L17 5L11 16H-11Z','#84673e','#bea476'))
 b.append(path('M-7 0L-6-45L6-43L7 0Z','#c8b18b','#6e6655'))
 b.append(path('M0-48C-10-57 3-63 1-73C13-63 10-51 0-48Z','#f5cb80'))
 b.append(path('M0-50Q-3-59 2-62Q6-55 0-50Z','#fff0bf'));b.append('</g>')
r=random.Random(1515)
for i in range(78):
 x=r.randrange(800);y=r.randrange(115,890);l=r.randrange(3,17)
 b.append(path(f'M{x} {y}l{l} {r.randrange(-3,2)}','none','#799384',.9,extra=f'opacity="{r.uniform(.04,.17):.2f}"'))
b.append(path('M0 721Q100 689 216 744Q349 783 518 739Q666 706 800 764V900H0Z','url(#veil)'))
b.append(path('M0 900V783L21 790L35 733L53 791L81 762L100 813L127 800L150 900Z','#061319'))
b.append(path('M684 900L704 799L723 810L740 743L761 798L780 766L800 782V900Z','#061319'))
save('memory-shrine.svg',800,900,b,defs)
# Forgotten ford: foreground ruined gate, ferry, arched causeway and distant court.
b=[]
defs='''<linearGradient id="night" x2="0" y2="1"><stop stop-color="#07151d"/><stop offset=".46" stop-color="#2c4c56"/><stop offset="1" stop-color="#122c35"/></linearGradient><linearGradient id="river" x2=".6" y2="1"><stop stop-color="#597a79"/><stop offset=".3" stop-color="#2a525b"/><stop offset="1" stop-color="#0c2732"/></linearGradient><radialGradient id="haze"><stop stop-color="#cad6bd" stop-opacity=".35"/><stop offset="1" stop-color="#9dbbb1" stop-opacity="0"/></radialGradient><radialGradient id="lamp"><stop stop-color="#ffe2a4" stop-opacity=".85"/><stop offset=".18" stop-color="#d39553" stop-opacity=".45"/><stop offset="1" stop-color="#d39553" stop-opacity="0"/></radialGradient><linearGradient id="edge" x2="1" y2=".2"><stop stop-color="#a99972"/><stop offset=".3" stop-color="#415453"/><stop offset="1" stop-color="#0b202a"/></linearGradient><linearGradient id="fog" x2="0" y2="1"><stop stop-color="#9fbdb2" stop-opacity="0"/><stop offset=".45" stop-color="#9fbdb2" stop-opacity=".14"/><stop offset="1" stop-color="#274a53" stop-opacity="0"/></linearGradient>'''
b.append('<path d="M0 0H1600V900H0Z" fill="url(#night)"/>')
b.append('<ellipse cx="834" cy="335" rx="510" ry="302" fill="url(#haze)"/>')
b.append(path('M0 411L85 373L138 391L226 281L276 317L353 257L434 323L482 303L578 214L663 288L704 266L780 307L827 278L905 325L976 279L1091 343L1156 314L1244 387L1324 350L1436 410L1526 373L1600 409V598H0Z','#38545e'))
b.append(path('M0 515L90 444L144 476L231 413L298 470L354 444L434 488L520 456L612 486L693 441L754 458L844 427L937 458L1016 419L1113 472L1192 450L1309 503L1425 465L1600 512V635H0Z','#284750'))
for x,y,s,light in [(693,484,.42,False),(817,470,.63,False),(930,460,1,True),(1001,487,.46,False),(1064,500,.37,False),(1145,516,.28,False)]:b.append(temple(x,y,s,light))
b.append(path('M460 559Q704 467 1015 495Q1308 513 1600 609V900H0V628Z','url(#river)'))
b.append(path('M654 491L817 458L1119 506L1122 534L815 492L650 520Z','#18333e','#5e7770',1.3))
for x in range(676,1110,25):
 y=471+abs(x-824)*.14;b.append(path(f'M{x} {y:.1f}v14h10v-12','none','#526f6c',3))
b.append(path('M350 562Q729 487 1118 542T1600 562V650Q1237 593 853 588T350 626Z','url(#fog)'))
b.append(path('M464 684Q655 491 869 499Q1013 506 1142 593L1134 631Q1002 552 867 540Q656 530 490 714Z','#203a42','#8a9680',2))
b.append(path('M507 675Q604 569 679 557L663 600Q580 622 527 698Z','#0d2834'))
b.append(path('M712 550Q785 532 842 540L841 581Q773 566 710 592Z','#0e2b36'))
b.append(path('M874 542Q963 548 1026 585L1034 619Q947 578 876 579Z','#0c2934'))
b.append(path('M465 684Q652 498 868 506Q1006 515 1138 600','none','#acaa8b',3))
b.append(path('M461 671Q654 473 872 488Q1001 495 1144 583','none','#4b6667',5))
for t in [.07,.17,.28,.41,.55,.68,.79,.9]:
 x=468+674*t;y=490+(t-.57)**2*529;b.append(path(f'M{x:.1f} {y:.1f}v26','none','#809081',3))
r=random.Random(1516)
for i in range(82):
 y=r.uniform(585,880);x=r.uniform(280,1370);l=r.uniform(9,54)*(y/900)
 b.append(path(f'M{x:.1f} {y:.1f}q{l/2:.1f} -2 {l:.1f} 0','none',r.choice(['#6c8a83','#6c8878','#b59c69']),r.choice([1,1,1.5]),extra=f'opacity="{r.uniform(.08,.26):.2f}"'))
for i in range(18):
 y=554+i*11;x=932+math.sin(i*2.3)*9;l=8+i*1.7;b.append(path(f'M{x-l:.1f} {y}h{l*1.4:.1f}','none','#e3bd7b',2,extra=f'opacity="{.35-i*.013:.2f}"'))
b.append(path('M0 0H215L248 173L216 397L238 682L190 900H0Z','#071820','#3c5152',4))
b.append(path('M106 0L171 13L197 383L183 642L132 837L88 900L104 663L91 419Z','url(#edge)'))
b.append(path('M0 0H612L591 57L274 103L235 176L187 134L0 143Z','#0c2029','#5c6860',3))
b.append(path('M135 49L589 16L575 37L258 90L222 130L197 107Z','#42554f','#8b8970'))
for y in [175,282,416,552,690]:b.append(path(f'M98 {y}l94-17','none','#0b1c24',5))
b.append(path('M261 90L304 82L312 334L293 383L271 362L253 390Z','#654333','#a27e56',1.2))
b.append(path('M274 121L289 114L295 324L278 352Z','#8c5e3e'))
b.append(path('M281 148v138M274 168l17-3M276 205l17-3M277 245l17-3','none','#d1ad72',1.5,extra='opacity=".65"'))
b.append(path('M0 652Q52 561 87 447Q106 356 165 307M80 466Q52 412 23 390M101 391Q84 318 43 282M131 345Q174 338 201 289M47 564Q32 519 0 501','none','#06151d',12))
b.append(path('M161 310L187 263M44 284L58 245M22 389L0 351M199 289L212 249','none','#0c2229',4))
b.append(path('M300 760L663 725Q622 777 535 783L352 782Z','#091c26','#8c987d',2))
b.append(path('M330 750L635 726L597 746L359 765Z','#4b5c54','#9b9f7e'))
b.append(path('M475 744Q465 715 478 682Q482 659 495 659Q510 670 509 695L525 737Z','#071821','#55716d',2))
b.append(path('M479 688Q479 665 495 659L505 681L491 690Z','#4d665e'))
b.append(path('M493 693L514 726M483 700L472 726','none','#708476',1.2))
b.append(path('M528 766L543 632','none','#869380',3))
b.append('<ellipse cx="549" cy="720" rx="72" ry="80" fill="url(#lamp)"/>')
b.append(path('M537 707L546 698L557 705L561 725L549 736L537 727Z','#e1ab65','#6e5a3f',2))
b.append(path('M546 705L553 706L556 724L548 731Z','#ffe0a1'))
b.append(path('M337 745L290 714L225 721','none','#6b7b70',2))
b.append(path('M184 806L217 673L241 668L226 809Z','#122a32','#66796d',2))
b.append(path('M194 697L237 687M191 710L234 701','none','#827c5d',3))
b.append(path('M0 779L123 756L177 780L241 775L300 820L369 818L452 858L543 900H0Z','#06171f','#203c42',2))
for x,y in [(29,779),(95,790),(188,816),(262,823),(321,855)]:b.append(path(f'M{x} {y+40}l-6-72l16 43l7-59l8 73l21-42l-18 65Z','#071820','#36504d',.8))
b.append(path('M1387 0L1359 269L1385 455L1364 659L1404 900H1600V0Z','#06161e',extra='opacity=".72"'))
b.append(path('M1460 0L1429 377L1461 743','none','#385052',3,extra='opacity=".35"'))
b.append(path('M0 852Q406 783 721 844T1600 814V900H0Z','url(#fog)'))
save('forgotten-ford.svg',1600,900,b,defs)
assets=[]
for name,purpose in [('memory-shrine.svg','Original roofed ritual courtyard and stone altar; backdrop for memory event plates'),('forgotten-ford.svg','Original ink-cut ferry crossing, causeway and distant court; act transition and map landmark')]:
 p=out/name
 assets.append({'id':'scenes.v15.'+p.stem,'path':str(p),'purpose':purpose,'version':'15-art-r3','author':'Ember Spire project — procedural original','license':'original-project-art','sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size})
report={'scope':'narrative presentation only; no gameplay or save changes','source':'tools/v15-art-narrative.py; deterministic hand-authored paths and seeded linework','externalAssets':False,'assets':assets,'totalBytes':sum(a['bytes'] for a in assets),'hooks':['.node-screen[data-plate] .node-illustration','[data-action^="event:"]','.result.scene.interlude','.map-screen.act2 .map-note'],'notes':['Four authored object plates (pulseforge, sealedember, pulsechoir, loopledger) become objects on a common stone altar.','All event choices retain their original actions, descriptions and disabled conditions.','The act-II map and transition reuse exactly the same ford illustration.','No new animation, runtime filter or JS hook.']}
Path('reports/v15-art-narrative.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'assets':len(assets),'bytes':report['totalBytes']}))

if __name__=='__main__' and '--preview' in __import__('sys').argv:
 import subprocess
 js=r'''
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('./.tools/node_modules/playwright');
const source=fs.readFileSync('tools/v15-art-shots.cjs','utf8');
const stage=eval('('+source.match(/function stage\([\s\S]*?\n\}/)[0]+')');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const report={shots:[],errors:[],external:[],failed:[]};
 try{
  for(const [width,height] of [[667,375],[844,390],[1440,900]]){
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,offline:true});
   page.on('pageerror',e=>report.errors.push(String(e)));
   page.on('requestfailed',r=>report.failed.push(r.url()));
   await page.route(/^https?:/i,r=>{report.external.push(r.request().url());return r.abort()});
   await page.goto(pathToFileURL(path.resolve('index.html')).href);await page.waitForFunction(()=>window.ES?.UI);
   await page.addStyleTag({content:fs.readFileSync('tools/v15-art-narrative.css','utf8').replaceAll('../assets/',pathToFileURL(path.resolve('assets')).href+'/')});
   for(const name of ['event','event2','interlude','map2']){
    await page.evaluate(stage,{name,seed:909090});
    await page.evaluate(async()=>{
     const images=[...document.images];
     for(const el of document.querySelectorAll('main.scene,.node-illustration,.map-note'))for(const [,src] of getComputedStyle(el).backgroundImage.matchAll(/url\("([^"]+)"\)/g)){const im=new Image();im.src=src;images.push(im)}
     await Promise.all(images.map(im=>{im.loading='eager';return im.decode()}));
    });
    await page.waitForFunction(()=>!document.querySelector('#toast.visible'),null,{timeout:18000});await page.waitForTimeout(160);
    const file='shots/v15-art/narrative-preview/'+name+'-'+width+'.png';fs.mkdirSync(path.dirname(file),{recursive:true});
    await page.screenshot({path:file,animations:'disabled'});
    const layout=await page.evaluate(()=>{
     const bad=[];const rect=e=>e.getBoundingClientRect();
     for(const e of document.querySelectorAll('.node-options>.choice,.node-footer>button,.interlude>button')){
      const r=rect(e);if(!r.width||!r.height)continue;
      if(r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight)bad.push({text:e.textContent,reason:'outside',rect:r.toJSON()});
      const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!e.contains(top))bad.push({text:e.textContent,reason:'obscured'});
     }
     return {bad,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth};
    });
    report.shots.push({name,width,height,file,layout});
   }
   await page.close();
  }
 }finally{await browser.close();const p='reports/v15-art-narrative.json',data=JSON.parse(fs.readFileSync(p));data.preview=report;fs.writeFileSync(p,JSON.stringify(data,null,2)+'\n');console.log(JSON.stringify(report));}
})().catch(e=>{console.error(e);process.exitCode=1});
'''
 subprocess.run(['node'],input=js,text=True,check=True)
 from PIL import Image,ImageDraw
 for width in [667,844,1440]:
  files=[Path('shots/v15-art/narrative-preview')/(name+'-'+str(width)+'.png') for name in ['event','event2','interlude','map2']]
  thumb=667;h=445 if width==1440 else 400
  sheet=Image.new('RGB',(thumb*2,h*2),'#07151b')
  for i,p in enumerate(files):
   im=Image.open(p);im.thumbnail((thumb,h-24));x=i%2*thumb;y=i//2*h
   sheet.paste(im,(x,y+24));ImageDraw.Draw(sheet).text((x+7,y+4),p.name,fill='#efcf99')
  sheet.save(f'shots/v15-art/narrative-preview/contact-{width}.jpg',quality=94)
