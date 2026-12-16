#!/usr/bin/env python3
"""Original, deterministic, static scene drawings. No external inputs or SVG filters."""
from pathlib import Path
import json, hashlib
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/scenes'
NEW=OUT/'v7'
NEW.mkdir(exist_ok=True)
files=[]
def svg(name, body, w=1600,h=700, title='烬塔 · 场景绘景'):
    data=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><title>{title}</title><defs><radialGradient id="light"><stop stop-color="#d5a363" stop-opacity=".32"/><stop offset="1" stop-color="#d5a363" stop-opacity="0"/></radialGradient><linearGradient id="fog" x2="0" y2="1"><stop stop-color="#75908d" stop-opacity="0"/><stop offset=".55" stop-color="#75908d" stop-opacity=".1"/><stop offset="1" stop-color="#75908d" stop-opacity="0"/></linearGradient><linearGradient id="metal" x2="1" y2="1"><stop stop-color="#b9a17a"/><stop offset=".4" stop-color="#6f796b"/><stop offset="1" stop-color="#263a39"/></linearGradient></defs>{body}</svg>'
    p=OUT/name;p.write_text(data);files.append(str(p.relative_to(ROOT)))
def lamp(x,y,s=1):
    return f'<g transform="translate({x} {y}) scale({s})"><ellipse cy="35" rx="95" ry="120" fill="url(#light)"/><path d="M0-100V-27M-25-28H25L32-19H-32ZM-23-18H23L19 37H-19ZM-29 39H29L20 47H-20Z" fill="#243333" stroke="#786d52" stroke-width="3"/><path d="M-12-11H12L10 29H-10Z" fill="#c19158"/><path d="M0-9V25M-20 7H20" stroke="#4f503e" stroke-width="3"/><path d="M0 47V64L-6 77M0 64L7 81" fill="none" stroke="#a35e48" stroke-width="3"/></g>'
def pillar(x,s=1):
    return f'<g transform="translate({x}) scale({s} 1)"><path d="M-27 0H27V472H-27Z" fill="#13292c"/><path d="M-22 0H-12V458H-22Z" fill="#3c5350" opacity=".55"/><path d="M-38 93H38V108H-38ZM-34 352H34V364H-34ZM-45 466H45V481H-45Z" fill="#485a50"/><path d="M-26 110H26M-25 365H25" stroke="#9b8b65" stroke-opacity=".5"/><path d="M-9 132L9 147-9 162 9 177-9 192M-9 278L9 293-9 308" fill="none" stroke="#5f746b" stroke-width="2" opacity=".5"/></g>'
def roof(x,y,w=400):
    return f'<g transform="translate({x} {y})"><path d="M{-w/2} 30Q{-w/3} 28 0-35Q{w/3} 28 {w/2} 30L{w/2-25} 48H{-w/2+25}Z" fill="#233b3d" stroke="#66776a" stroke-width="3"/><path d="M{-w/2+30} 48H{w/2-30}M{-w/3} 30H{w/3}" stroke="#a3966e" stroke-opacity=".4" stroke-width="3"/></g>'
# Act I: river crossing. Each independent layer contains large shapes, no blur/filter.
far='<g fill="#3c5959" opacity=".55"><path d="M0 330L100 293 200 317 320 248 430 283 560 230 720 296 900 255 1060 304 1240 231 1440 275 1600 227V430H0Z"/><path d="M690 227H704V200L687 203 702 191 714 179V158L698 159 716 142 724 126V107L711 109 731 92 744 71 757 92 777 109 764 107V126L772 142 790 159 774 158V179L786 191 801 203 784 200V227H798V256H690Z"/></g><g stroke="#64817b" fill="none" opacity=".25"><path d="M0 396H1600M0 421H1600M120 355Q480 271 840 353T1600 336" stroke-width="3"/>'
for x in range(160,1600,150):far+=f'<path d="M{x} 342V399M{x-12} 341V393"/>'
far+='</g><path d="M0 308H1600V530H0Z" fill="url(#fog)"/>'
svg('battle1-far.svg',far,title='灰烬渡口 · 远岸残塔')
mid='<g fill="#10282b" stroke="#55706b" stroke-opacity=".3"><path d="M0 358L250 392 355 471H0ZM1600 346L1340 385 1254 469H1600Z"/><path d="M0 404L360 476M1600 398L1250 476" stroke-width="9"/><path d="M95 257V459M246 303V453M1436 247V457M1328 301V461" stroke-width="18"/><path d="M96 315Q164 360 246 340M1328 341Q1390 365 1436 305" fill="none" stroke-width="5"/></g>'+lamp(95,277,.72)+lamp(1436,260,.85)+'<g fill="#344b48" opacity=".6"><path d="M380 457L480 448 474 460ZM1120 450L1228 458 1130 467Z"/></g><path d="M0 432H1600V515H0Z" fill="url(#fog)"/>'
svg('battle1-middle.svg',mid,title='灰烬渡口 · 栈桥与引渡灯')
near='<path d="M0 506L273 489 492 520 802 498 1100 523 1360 488 1600 505V700H0Z" fill="#0b1b1e"/><g stroke="#50635b" stroke-opacity=".28" fill="none"><path d="M0 526H1600M0 568H1600M0 621H1600M0 686H1600" stroke-width="3"/><path d="M260 500L80 700M590 500L520 700M1000 500L1100 700M1300 500L1500 700" stroke-width="2"/></g><g fill="#0b1b1e"><path d="M0 700V425L30 521 43 391 59 528 91 467 89 567 112 520 142 700ZM1600 700V408L1570 540 1542 470 1530 568 1504 491 1470 700Z"/></g><path d="M125 680Q130 570 233 594T329 654T240 689" fill="none" stroke="#7b7053" stroke-width="9" opacity=".4"/>'
svg('battle1-near.svg',near,title='灰烬渡口 · 湿木栈道与缆绳')
# Act II: monumental court, central negative space reserved for figures.
far='<g fill="none" stroke="#486466" opacity=".46"><path d="M440 433V174Q800-170 1160 174V433" stroke-width="16"/><path d="M502 433V190Q800-72 1098 190V433" stroke-width="6"/><path d="M550 432V213Q800-5 1050 213V432" stroke-width="2"/><path d="M642 124V326M800 82V326M958 124V326" stroke-width="8"/></g><g fill="#355153" opacity=".35"><path d="M390 425H1210V437H390ZM340 450H1260V461H340ZM280 479H1320V490H280Z"/></g><circle cx="800" cy="221" r="82" fill="#506964" opacity=".12"/><path d="M0 350H1600V570H0Z" fill="url(#fog)"/>'
svg('battle2-far.svg',far,title='忘川天阙 · 沉没朝堂')
mid=pillar(150,1.2)+pillar(1450,1.2)+pillar(350,.7)+pillar(1250,.7)+lamp(255,233,.7)+lamp(1345,233,.7)+'<path d="M0 478H1600V498H0ZM0 515H1600V524H0Z" fill="#314742"/><g fill="none" stroke="#7d8064" opacity=".26"><path d="M94 493H1510M400 522L325 700M1200 522L1275 700M730 522L714 700" stroke-width="3"/></g>'
svg('battle2-middle.svg',mid,title='忘川天阙 · 列柱与青铜灯')
near='<path d="M0 557H1600V700H0Z" fill="#0e2023"/><g fill="#1e3434" stroke="#7a7e61" stroke-opacity=".3"><path d="M0 552L61 511 133 527 176 569 254 587 208 619H0ZM1600 559L1528 503 1479 524 1410 568 1341 594 1429 622H1600Z"/><path d="M45 535L96 549 133 527M96 549L108 603M1479 524L1488 580 1410 568" fill="none" stroke-width="3"/></g><g stroke="#65776a" stroke-opacity=".2"><path d="M0 617H1600M0 683H1600M300 558L200 700M600 558L580 700M1000 558L1020 700M1300 558L1400 700"/></g>'
svg('battle2-near.svg',near,title='忘川天阙 · 断玉前阶')
# Separate elite/boss silhouettes maintain the same act environment.
elite='<g fill="#542f2b" stroke="#9a7251" stroke-opacity=".6"><path d="M70 0H195L182 200 133 175 89 214Z"/><path d="M1405 0H1530L1511 214 1467 175 1418 200Z"/></g><g fill="none" stroke="#c49c68" stroke-width="3" opacity=".5"><path d="M132 34L158 71 132 108 106 71ZM132 45V145M120 137H144M1467 34L1493 71 1467 108 1441 71ZM1467 45V145M1455 137H1479"/></g>'
svg('v7/elite-standards.svg',elite,title='精英 · 朱砂镇魂幡')
boss='<g transform="translate(1140 220)" fill="none" stroke="#aa8c60"><circle r="142" stroke-width="2" opacity=".25"/><circle r="126" stroke-width="9" opacity=".12"/><circle r="112" opacity=".25"/><path d="M0-156V-106M0 106V156M-156 0H-106M106 0H156M-112-112L-80-80M80 80L112 112M-112 112L-80 80M80-80L112-112" stroke-width="5" opacity=".3"/></g><path d="M0 0H1600V24Q1360 0 1270 60L1250 0H360L340 60Q130 0 0 30Z" fill="#432d2c" opacity=".5"/>'
svg('v7/boss-mandala.svg',boss,title='塔主 · 祭仪背轮')
# Map environmental etching; low contrast lines behind readable route buttons.
for act in [1,2]:
    body='<g fill="none" stroke="#6d8881" stroke-opacity=".14" stroke-width="2">'
    for i in range(7):
        x=i*38
        body+=f'<path d="M{-100+x} 700Q{120+x} 490 {50+x} 300T{260+x} 0M{1300+x} 700Q{1150+x} 480 {1390+x} 240T{1450+x} 0"/>'
    body+='</g>'
    if act==1:body+='<path d="M0 500Q250 320 420 430T810 470T1200 390T1600 500V700H0Z" fill="#20393a" opacity=".18"/><g stroke="#8a8260" stroke-opacity=".13" fill="none"><path d="M80 540Q280 466 450 515M90 553Q280 479 450 528M1150 560Q1340 511 1530 540"/></g>'
    else:body+='<g fill="none" stroke="#65827e" stroke-opacity=".12"><path d="M70 700V70H390V700M1210 700V70H1530V700M120 700V120H340V700M1260 700V120H1480V700" stroke-width="12"/><path d="M0 600H1600M0 640H1600" stroke-width="3"/></g>'
    svg(f'v7/map-act{act}.svg',body,title=f'第{act}幕 · 蚀刻地形')
# Quiet node rooms: left contains storytelling, right is kept quiet for UI.
for act in [1,2]:
    if act==1:
        body='<g fill="#1c3335" opacity=".55"><path d="M0 0H70V700H0ZM420 0H448V600H420ZM0 36H600V54H0ZM0 105H580V113H0Z"/><path d="M0 540L430 508 710 561V700H0Z"/></g><g fill="none" stroke="#60736a" stroke-opacity=".18"><path d="M0 562L740 600M0 620L880 670M100 545L0 700M310 524L410 700M520 535L890 700" stroke-width="3"/><path d="M75 55L420 340M420 55L75 340" stroke-width="8"/></g>'+lamp(80,145,.6)
    else:
        body='<g opacity=".5">'+pillar(45,1.7)+pillar(430,.7)+'</g><g fill="none" stroke="#6d8074" stroke-opacity=".18"><path d="M100 490V120Q245-30 390 120V490M130 490V140Q245 22 360 140V490" stroke-width="7"/><path d="M0 520H900M0 580H1050M100 520L20 700M360 520L500 700M560 520L900 700" stroke-width="3"/></g>'+lamp(270,100,.65)
    body+='<ellipse cx="310" cy="580" rx="480" ry="150" fill="url(#light)" opacity=".5"/>'
    svg(f'v7/node-act{act}.svg',body,title=f'第{act}幕 · 静室层次')
# Original full scene node illustrations. Flat fills, confident silhouettes and warm sources.
base='<path d="M0 0H1000V800H0Z" fill="#12272b"/><path d="M0 580Q500 520 1000 580V800H0Z" fill="#182f31"/><path d="M0 602H1000M0 659H1000M0 739H1000M180 580L40 800M400 570L370 800M640 570L730 800M840 580L980 800" fill="none" stroke="#647067" stroke-opacity=".25" stroke-width="2"/><path d="M0 790H1000" stroke="#090f13" stroke-width="28"/>'
# Shrine: bone-colored notes pinned to a sealed doorway, cold round window behind.
event=base+'<circle cx="500" cy="268" r="234" fill="#304c4b" opacity=".55"/><circle cx="500" cy="268" r="203" fill="none" stroke="#687b69" stroke-width="3" opacity=".5"/><path d="M180 583V226L500 67 820 226V583" fill="#152b2e" stroke="#54695e" stroke-width="12"/>'+roof(500,160,760)+'<path d="M300 594V282H700V594Z" fill="#0b1b20" stroke="#576454" stroke-width="12"/><path d="M500 286V593M305 491H696" stroke="#5e5f4e" stroke-width="7"/><path d="M347 290L661 584M656 288L346 586" stroke="#8c4940" stroke-width="36"/><g fill="#b7a47b" stroke="#504c3c" stroke-width="3">'
for x,y,r in [(402,354,-12),(586,414,9),(468,511,4),(565,299,-5)]:
    event+=f'<g transform="translate({x} {y}) rotate({r})"><path d="M-17-43H17V43L5 37-17 43Z"/><path d="M-8-24H8M0-27V22M-9-4L9 9M-10 21H10" fill="none" stroke="#7b4238" stroke-width="4"/></g>'
event+='</g>'+lamp(218,310,.9)+lamp(782,310,.9)+'<path d="M200 624H800V644H200ZM160 654H840V676H160ZM120 690H880V715H120Z" fill="#3a4a40" stroke="#8b8564" stroke-opacity=".4"/><path d="M715 651L777 628 819 644 812 670Z" fill="#728171"/><path d="M135 742L151 621 171 732M867 742L849 612 827 732" fill="none" stroke="#71806b" stroke-width="3"/>'
svg('event.svg',event,1000,800,'奇遇 · 封忆祠')
# Rest: empty robe on stone bench, suspended kettle, layered shelter and distant water.
rest=base+'<path d="M0 280Q200 244 400 282T1000 260V490H0Z" fill="#2c494a"/><path d="M0 436H1000M0 453H1000" stroke="#72857b" stroke-opacity=".25"/><path d="M0 0H70V800H0ZM930 0H1000V800H930ZM0 40H1000V70H0Z" fill="#0b1c20"/><path d="M80 0L310 285M920 0L690 285" stroke="#304844" stroke-width="27"/><path d="M130 524H418V556H130ZM153 556V652M393 556V652" stroke="#5d6656" stroke-width="22"/><path d="M235 404Q302 369 352 411L390 535 337 576 289 547 248 569 216 535Z" fill="#58706a" stroke="#9c9673" stroke-width="3"/><path d="M275 404L289 547M318 407L337 576" stroke="#263e3f" stroke-width="7"/><ellipse cx="650" cy="624" rx="253" ry="131" fill="url(#light)"/><ellipse cx="650" cy="646" rx="128" ry="32" fill="#0b1b1e"/><path d="M545 610Q650 698 755 610L738 660H562Z" fill="#544c3c" stroke="#a4895d" stroke-width="5"/><path d="M570 611Q595 553 631 519Q607 570 646 594Q657 538 681 505Q685 579 720 613Z" fill="#b36843"/><path d="M607 623Q641 583 651 554Q664 611 693 623Z" fill="#e1ac65"/><path d="M514 621L599 306 786 621M598 306L651 622" fill="none" stroke="#8a8063" stroke-width="11"/><path d="M644 310V416" stroke="#aa966e" stroke-width="5"/><path d="M610 440Q650 407 688 440L700 492Q650 524 599 492Z" fill="#182a2c" stroke="#8f8768" stroke-width="5"/><path d="M618 438V420Q650 387 682 420V438" fill="none" stroke="#968c69" stroke-width="5"/><path d="M711 702L798 653 854 676 805 718Z" fill="#7f785a"/>'+lamp(866,225,.7)
svg('rest.svg',rest,1000,800,'歇脚 · 余温茶棚')
# Shop: merchant-less lit stall with enough large artifacts to read at a phone thumbnail.
shop=base+'<path d="M165 240H835V660H165Z" fill="#0b1d20" stroke="#586354" stroke-width="13"/><path d="M110 238L185 135H815L890 238 835 276 785 253 730 277 675 253 620 277 565 253 510 277 455 253 400 277 345 253 290 277 235 253 180 276Z" fill="#785243" stroke="#ac8b5e" stroke-width="5"/><path d="M200 148L177 240M320 148L303 250M440 148L431 249M560 148L568 249M680 148L701 251M800 148L829 239" stroke="#b39669" stroke-width="13" opacity=".4"/><path d="M180 430H820M180 546H820M390 277V552M610 277V552" stroke="#556254" stroke-width="12"/>'+lamp(283,320,.8)+lamp(718,320,.8)+'<g stroke="#a2946d" stroke-width="4"><path d="M453 352L476 334V307H524V334L547 352 540 405H460Z" fill="#3b6562"/><path d="M450 366H548" fill="none"/><path d="M231 483L251 464V441H281V464L301 483 295 528H237Z" fill="#728071"/><path d="M651 490L667 469V449H706V469L722 490 716 528H657Z" fill="#7f5646"/><path d="M458 501L500 457 542 501 500 535Z" fill="#8d926e"/><path d="M481 500L500 480 518 500 500 519Z" fill="#344d47"/></g><path d="M139 567H861V661H139Z" fill="#354b42" stroke="#9b8d63" stroke-width="7"/><path d="M170 583H830V642H170Z" fill="none" stroke="#7b8060" stroke-width="3"/><path d="M192 659V725M806 659V725" stroke="#596452" stroke-width="24"/><ellipse cx="500" cy="602" rx="99" ry="27" fill="#101e20"/><g fill="#be9a5c" stroke="#5f573e" stroke-width="3"><ellipse cx="465" cy="585" rx="21" ry="8"/><ellipse cx="490" cy="595" rx="21" ry="8"/><ellipse cx="514" cy="583" rx="21" ry="8"/><ellipse cx="545" cy="594" rx="21" ry="8"/></g><path d="M80 694L113 570H155L188 694Z" fill="#405950" stroke="#8d8e68" stroke-width="4"/>'
svg('shop.svg',shop,1000,800,'烬市 · 夜航旧物铺')
# Screen edge depth, behind menu and selection copy.
menu='<path d="M0 0H1600V28L1480 12 1455 49 1415 10 1270 0H400L300 17 220 0 100 22 0 48Z" fill="#0a181c" opacity=".75"/><path d="M1600 0H1559L1542 230 1577 495 1600 511ZM0 644L80 610 188 640 282 616 381 664 510 700H0ZM1600 607L1527 579 1454 613 1380 605 1240 700H1600Z" fill="#09191d"/><path d="M1535 0L1500 152 1541 229M1505 139L1445 99" fill="none" stroke="#12282a" stroke-width="17"/>'
svg('v7/title-foreground.svg',menu,title='长夜 · 近景残檐')
report={'version':'v7-art','generator':'tools/v7-scene-art.py','externalAssets':False,'filters':0,'animations':0,'assets':[{'path':f,'bytes':(ROOT/f).stat().st_size,'sha256':hashlib.sha256((ROOT/f).read_bytes()).hexdigest()} for f in files],'integration':{'requiredNodeActHook':'.node-screen[data-act="1"|"2"] from run.act; node screens in v6 lack act information. CSS defaults to act1 and includes act2 treatment ready for merge.','nodeTypeHooks':'existing .shop-screen / :has([data-action^="rest:"]) / :has([data-action^="event:"])','combat':'existing .act1/.act2 + .elite-battle/.boss-battle','map':'existing .act1/.act2'},'notes':'Original architectural silhouettes, separate far/mid/foreground, source-linked warm pools, quiet negative space; no portrait, grade, FX timing or JS change.'}
report['totalAssetBytes']=sum(a['bytes'] for a in report['assets'])
(ROOT/'reports/v7-art-scenes.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(f'{len(files)} scene assets, {report["totalAssetBytes"]:,} bytes')
