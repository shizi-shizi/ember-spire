#!/usr/bin/env node
/* Original Ember Spire art: cut-paper silhouettes, ink facets and warm edge light.
   No runtime renderer, external images, filters, fonts or random output. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),E=require('../tests/harness.cjs')();
const out=path.join(root,'assets/cards/v7');fs.mkdirSync(out,{recursive:true});
const ink='#091b20',paper='#ead7a4',gold='#bf9157',red='#a9513f',teal='#528e89';
const P=(d,fill='url(#metal)',stroke=ink,w=2.5)=>`<path d="${d}" fill="${fill}"${stroke===ink?'':` stroke="${stroke}"`}${w===2.5?'':` stroke-width="${w}"`}/>`;
const L=(d,c=paper,w=1.8)=>P(d,'none',c,w);
const C=(x,y,r,f='url(#metal)',s=ink,w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const G=(svg,x=0,y=0,s=1,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${svg}</g>`;
// Motifs occupy approximately -45..45 by -55..55. Each uses a strong outer contour.
const motifs={
 blade:()=>P('M-9 25 -13-29 0-59 13-29 9 25Z')+P('M0-54 0 24 9 17 8-29Z','#7c8d80','none')+P('M-28 24 -21 33 -7 30 -6 53 6 53 7 30 21 33 28 24Z',gold)+L('M-4-33 -4 17'),
 lantern:()=>L('M0-58V-40',gold,3)+P('M-17-40 17-40 26-26 21 25 12 38 -12 38 -21 25 -26-26Z',gold)+P('M-18-25 18-25 14 23 -14 23Z','#182e2e')+P('M0-20C20-2-1 5 9 16-12 25-17 2 0-20Z',paper)+L('M-24-26H24M-20 26H20M-10-25V25M10-25V25',gold,3)+P('M-14 39 14 39 9 46-9 46Z',ink),
 flame:()=>P('M0-56C-28-25-9-13-26 0-43 18-27 49 0 48 37 47 44 15 25-9 17 8 9 7 13-10 21-29 3-38 0-56Z','url(#heat)')+P('M-1-7C-19 12-20 29-1 38 22 26 9 15-1-7Z',paper,'none'),
 wall:()=>P('M-50 45-50-27-36-27-36-40-18-40-18-27-6-27-6-40 12-40 12-27 26-27 26-40 43-40 43 45Z')+P('M-7 45V14Q6-6 20 14V45Z',ink)+L('M-48-8H41M-48 14H-9M23 14H41M-31-25V-8M-5-25V-8M23-25V-8M-41-7V13M-16-7V13M34-7V13M-31 14V43'),
 needle:()=>P('M-5 43-3-40 0-59 4-39 7 43Z',paper)+P('M-13 32 13 32 13 45-13 45Z',gold)+C(0,50,6,teal)+L('M0-40V22',ink,1),
 mist:()=>P('M-57 16Q-43-4-17 6-11-24 11-16 26-36 42-13 65-8 52 14 22 20-2 12-16 29-57 16Z','#6d9390')+P('M-48 35Q-22 15 4 30 33 16 55 34 11 48-48 35Z','#b3b9a0','none')+L('M-30 2Q-10 9 8-3M4 26Q25 21 39 26',paper,2),
 bell:()=>P('M-33 29-22 8-20-23Q0-48 20-23L22 8 33 29Z')+P('M-37 28H37L32 37H-32Z',gold)+C(0,41,7,gold)+C(0,-39,8,'none',gold,5)+L('M-11-18V15M-28 26H26M15-16 18 15')+P('M-7-13 7-13 7 6-7 6Z',red),
 stele:()=>P('M-29 45-25-36-13-50 24-42 30 45Z','#7e9288')+P('M-10-46-1-20-15-4 9 10-5 29 0 46H-29L-25-36Z','#355553')+L('M-5-29H12M-6-21H16M5-12H17M-14 19H-6M10 24H22',paper,3)+P('M-39 45 37 45 43 53-42 53Z',gold),
 armor:()=>P('M-19-43-8-32 8-32 19-43 42-23 30-5 24-12 23 44-23 44-24-12-30-5-42-23Z')+P('M0-23 23-8 17 29 0 42-17 29-23-8Z','#355c5b')+P('M0-14 12-5 9 18 0 27-9 18-12-5Z',gold)+L('M-20 7-6 13M6 13 20 7M-21 22-10 27M10 27 21 22'),
 jar:()=>P('M-14-45 14-45 14-29C50-9 39 44 0 48-39 44-50-9-14-29Z','#426f69')+P('M-18-47 18-47 21-35-21-35Z',gold)+P('M-33 12Q-5 26 32 5L25 35Q0 54-25 35Z','#162d2d','none')+L('M-23-14Q-31-3-28 12',paper,4)+P('M-10-14 10-14 16 7 0 22-16 7Z',gold)+C(0,3,5,ink),
 heart:()=>P('M0 46C-60 1-31-45-5-25L1-46 14-40 10-27C46-42 61 4 0 46Z','url(#heat)')+P('M0 33-14 3-8-18 4-4 16-14 13 11Z',paper,'none')+L('M0-24 0-37M13-29 22-38',gold,5),
 moss:()=>P('M-45 35-39 2-14-18 20-17 42 7 47 35Z','#45635e')+P('M-40 0-13-27 19-25 40 2 21 12 5 5-8 21-23 9Z','#83a298')+L('M-13-22V11M-2-23 8 6M15-22 24 8',paper)+P('M-55 36Q-18 22 2 34 31 23 54 39Z',ink),
 ripple:()=>L('M-53 18Q0-17 53 18M-42 31Q0 3 42 31M-27 44Q0 24 27 44',teal,6)+C(0,-12,24,'none',gold,4)+C(0,-12,12,'none',paper,3)+P('M-5-17 6-17 6-6-5-6Z',paper),
 skull:()=>P('M-27 12C-51-41 38-57 31 6L23 22 17 42-16 42-22 22Z','#b8bea6')+P('M-28-8-8-3-13 14-28 9ZM29-12 9-5 13 12 29 5ZM0 10-7 22 7 22Z',ink)+L('M-10 29V42M0 29V42M10 29V42',ink,3),
 foot:()=>P('M-18-50 4-47 10 12 36 22 40 39 27 44-33 38-34 21-17 10Z','#7c8c78')+P('M-33 23-7 28 7 19 35 25 37 38-31 34Z',gold)+L('M-15-36 3-32M-16-23 4-20M-17-9 6-6',paper,3),
 letter:()=>P('M-45-32 43-22 37 38-48 28Z','#c2b58b')+P('M-44-31 0 8 42-21Z','#e2d0a0')+P('M-47 28-10-2M37 38 8 1','none','#6d705b',2)+C(0,7,12,red)+L('M-5 1 5 13M5 1-5 13',gold,2),
 seal:()=>P('M-28 28-23-8 23-8 28 28Z','#b15e47')+P('M-31 27 31 27 31 41-31 41Z',gold)+P('M-14-8-17-24-4-40 15-35 20-15 13-8Z','#ad9467')+L('M-14 3H14M-15 11H15M-9-1V19M7-1V19',paper,3),
 meteor:()=>P('M-42 38 15-57 17-17 48-49 29 17 14 37Z','url(#heat)')+P('M-37 36-2-17 2 12 23-4 12 38Z',paper)+P('M-38 25-16 15 9 30 1 47-29 47Z','#685950'),
 claw:()=>P('M-40 40-24-44-11-53-12-25-31 43ZM-14 45 0-39 15-52 11-17-4 46ZM13 43 33-36 46-39 37-9 23 43Z',paper)+L('M-39 44-12 42M-9 47 11 43M18 45 37 36',red,5),
 hand:()=>P('M-30 48-38 18-31-10-22-13-20 11-17-33-9-35-7 6-2-42 6-43 9 6 14-30 21-28 21 14 30-4 39 1 34 29 18 47Z','#b9a27d')+L('M-21 18 0 27 20 15M-25 32 1 34M-7 7V18M9 6 7 20',ink,2),
 furnace:()=>P('M-37 46-33-15-23-29-21-47 21-47 23-29 33-15 37 46Z','#4a6662')+P('M-19 34V3Q0-20 19 3V34Z',ink)+P('M-8 32C-25 17-3 11-4-1 19 16 17 29-8 32Z','url(#heat)')+L('M-34-15H34M-29-29H29M-37 42H37',gold,4),
 bird:()=>P('M-4 9C-38 1-28-25-53-36-25-39-6-25 0-6 6-24 29-42 53-35 31-17 39 0 12 11L3 43-6 29-19 44Z','url(#heat)')+P('M0-6 8-14 20-9 8-4 7 10-3 16Z',paper)+L('M-42-30-16-7M42-30 18-9',paper,3),
 wheel:()=>C(0,0,44,ink,gold,5)+C(0,0,32,'none',red,9)+[0,60,120,180,240,300].map(r=>G(P('M-5-9-10-43 7-54 4-15Z',gold),0,0,1,r)).join('')+C(0,0,13,paper)+C(0,0,5,red),
 thread:()=>L('M-47-35C52-58 63 20 3 28-57 38-36-23 3-15 38-10 32 47-17 45',red,7)+L('M-45-36C50-56 60 18 3 26',gold,2)+P('M-4-5 4-5 4 7-4 7Z',paper),
 book:()=>P('M0-32Q-24-46-49-32L-43 39Q-20 26 0 41 19 26 43 39L49-32Q23-46 0-32Z','#c7bb8e')+P('M0-30V39M-43-25-39 30M42-25 38 30','none',ink,3)+L('M-34-22-10-17M-32-12-10-7M-31-2-10 3M12-17 34-22M12-7 32-12M12 3 31-2','#6f785e',2),
 spear:()=>P('M-4 53-3-22-14-22 0-58 14-22 3-22 4 53Z',paper)+P('M-17-18 17-18 15-8-15-8Z',gold)+L('M0-48V-23',ink)+L('M-9-6Q22 1 13 16',red,5),
 snow:()=>[0,60,120].map(r=>G(L('M0-53V53M-13-37 0-24 13-37M-13 37 0 24 13 37',paper,5),0,0,1,r)).join('')+C(0,0,8,gold),
 torch:()=>P('M-8 48-14-8 14-8 8 48Z',gold)+P('M-18-9C-41-28-13-35-7-59-3-34 24-47 24-26 42-4 3 3-18-9Z','url(#heat)')+P('M-5-11C-17-23 0-26 1-40 14-21 10-14-5-11Z',paper)+L('M-12 4H12M-10 14H10M-9 24H9',ink,3),
 snake:()=>P('M-35 43C48 38-43 0-8-28 2-44 35-37 38-18L19-10 6-20C-17-5 62 24 29 46 6 61-18 54-35 43Z','#78a196')+P('M19-29 37-18 18-13 7-23Z',gold)+C(25,-23,2,ink)+L('M35-14 47-9 49-14M46-10 50-6',red,2)+L('M0-15 8-7M8-4 17 3M19 6 26 16M24 23 28 31M14 37 12 46',ink,3),
 mushroom:()=>P('M-10 9-16 48 15 48 8 8Z','#bcb997')+P('M-43 8Q-35-44 0-43 35-44 43 8Q0 24-43 8Z','#74a092')+P('M-40 9Q0-5 40 9-1 30-40 9Z','#293f3c')+C(-15,-14,7,paper)+C(12,-25,5,paper)+C(23,-8,4,paper)+L('M-4 22-5 40',paper,3),
 leaf:()=>P('M-35 42C-65-9-17-45 43-44 36 16-1 48-35 42Z','#719b8a')+L('M-43 53 28-28',paper,4)+L('M-26 33-27 1M-12 16-14-15M4-1 2-31M-20 26 8 25M-4 7 23 6M12-11 34-15',ink,2),
 thorn:()=>P('M-40 47-20 9-43 5-12-2-6-36 4-12 34-45 20-10 47-10 22 2 35 33 12 19-3 47 0 14-15 16-31 51Z','#77998b')+L('M-33 43 27-31',paper,3),
 lotus:()=>P('M0 37C-40 28-50-2-49-20-28-15-7-3 0 12 7-3 28-15 49-20 50-2 40 28 0 37Z','#6e9c93')+P('M0 37C-22 14-25-19 0-51 25-19 22 14 0 37Z','#b7c4a8')+P('M0 37C-35 20-39-13-28-34-9-19-1-3 0 19 1-3 9-19 28-34 39-13 35 20 0 37Z','#90b3a4')+P('M-7 29 0 1 7 29 0 39Z',gold)+L('M-39 44Q0 35 39 44',teal,3),
 moon:()=>P('M22-43C-34-59-65 22-12 47 18 60 46 40 49 15 1 37-20-4 22-43Z','#c2c4a7')+L('M-23-29Q-48 4-24 29',paper,3),
 hourglass:()=>P('M-29-46H29V-36C29-16 8-9 8 0S29 17 29 36V46H-29V36C-29 17-8 9-8 0S-29-16-29-36Z','#1c3939',gold,4)+P('M-22-30 22-30 3-5-3-5ZM-21 35 0 13 21 35Z','#a3aa87','none')+L('M-34-46H34M-34 46H34',paper,5),
 herb:()=>L('M0 49C-8 20 8-12-1-48',gold,5)+[-1,1].map(side=>G(P('M0 19C35 24 45 2 34-9 14-9 7 3 0 19Z','#7fa195')+P('M0-10C30-8 37-27 28-38 11-36 4-22 0-10Z','#aac0a2'),0,0,side)).join('')+L('M-24 4 0 18 29 3M-22-23 0-10 23-27',paper),
 hive:()=>P('M-8-51C-25-29-43-7-38 17-33 43-5 56 22 39 48 19 38-18 14-48Z','#789286')+L('M-13-29 10-34 29-17 21 6-2 9-17-9ZM-2 9 21 6 31 25 13 43-8 35-13 16ZM-17-9-34 1-28 23-13 16M10-34 14-47',ink,5)+C(8,-9,8,ink)+C(10,26,7,ink),
 web:()=>[0,45,90,135].map(r=>G(L('M0-54V54',gold,2),0,0,1,r)).join('')+[17,32,46].map(r=>P(`M0-${r}Q8-8 ${r} 0Q8 8 0 ${r}Q-8 8-${r} 0Q-8-8 0-${r}Z`,'none',teal,3)).join('')+C(0,0,9,paper),
 boat:()=>P('M-53 20-35 43 28 43 54 14Q0 32-53 20Z','#978663')+P('M-20 15-20-7Q4-32 25-6L30 18Z','#345855')+P('M-10 14-10-5Q4-16 14-5V17Z',ink)+L('M-60 47Q-4 38 61 47',teal,4)+L('M-42-30 32 40',paper,3),
 eye:()=>P('M-51 2Q0-50 51 2 0 50-51 2Z','#b6c3a8')+C(0,2,24,'#487e79')+C(0,2,11,ink)+C(7,-6,5,paper)+L('M-35-26-43-40M0-35V-53M35-26 43-40',gold,4),
 swamp:()=>P('M-48 41Q-12 26 48 42L33 52-29 52Z','#6b8a7e')+L('M-26 41-35-17M23 40 38-24M-4 41 2-48',teal,5)+P('M-36-11-48-22-32-21-25-40-22-11ZM34-9 21-28 37-23 50-37 46-9ZM1-26-14-41 2-36 13-51 11-24Z','#a0b097')+L('M-43 40Q0 32 42 42',paper,2),
 incense:()=>P('M-32 21H32L20 44H-20Z',gold)+L('M-29 24-42 12-41 33-23 37M29 24 42 12 41 33 23 37',gold,4)+L('M-9 20V-17M9 20V-24',paper,3)+L('M-9-24C-29-43 12-46-1-58M9-29C34-43 10-54 25-61',teal,5),
 deadtree:()=>P('M-13 53-7 12-38-11-49-39-33-20-28-42-21-12-4-1 0-47 8-23 29-47 24-24 45-32 22-6 10 7 17 53Z','#8a9c8c')+L('M0 38 3 3 10-8',paper,2),
 mirror:()=>C(0,-2,39,gold)+C(0,-2,29,'#183a3b',paper,2)+P('M-11 36 11 36 15 51-15 51Z',gold)+L('M-18 10 11-20M-9 19 20-10',paper,3)+C(0,-2,47,'none',gold,1),
 tower:()=>P('M-27 49-25-40-36-40-18-54H19L36-40H25L27 49Z','#627e75')+P('M-33-12-20-21H20L33-12ZM-33 18-20 9H20L33 18Z',gold)+P('M-5 49V30Q0 20 5 30V49ZM-4-30H4V-21H-4ZM-4-2H4V9H-4Z',ink)+L('M-19-38V-22M-19-10V8M-19 20V45',paper),
 rivet:()=>P('M-37-24-21-44 24-39 43-16 34 27 12 44-27 36-43 12Z','#5b7770')+C(0,0,28,gold)+C(0,0,16,'#bed0b1')+P('M-7-7H7V7H-7Z',ink)+[-27,27].map(x=>C(x,x*.7,5,paper)).join(''),
 knot:()=>L('M0-48C-56-12-57 26 0 15 57 26 56-12 0-48ZM0 48C56 12 57-26 0-15-57-26-56 12 0 48Z',gold,10)+L('M0-42C-44-13-45 15-5 12M0 42C44 13 45-15 5-12',paper,2),
 chain:()=>[-1,0,1].map(i=>G(`<rect x="-14" y="-24" width="28" height="48" rx="13" fill="none" stroke="${gold}" stroke-width="9"/>`+L('M-14-11V7',paper,2),i*28,i*-25,1,i===0?-40:30)).join(''),
 basin:()=>P('M-48 4H48Q38 50 0 49-38 50-48 4Z','#6f8a7d')+`<ellipse cx="0" cy="4" rx="48" ry="14" fill="#1d4748" stroke="${gold}" stroke-width="3"/>`+L('M-29 3Q0-6 29 3M-20 11Q0 4 20 11',paper,2)+P('M0-49Q-20-22 0-16 20-22 0-49Z',paper),
 hammer:()=>P('M-7-5H7V54H-7Z',gold)+P('M-43-41 29-41 41-28 29-12H-43Z','#9cac96')+P('M-43-41-28-31V-12H-43Z','#4f746d')+L('M-23-32H24',paper,3)+L('M-7 19H7M-7 28H7M-7 37H7',ink,2),
 scroll:()=>P('M-35-39H28V39H-35Z','#b6b28b')+P('M-35-49Q-54-38-35-28H36Q52-39 36-49ZM-35 28Q-52 40-35 50H35Q52 39 35 28Z',gold)+L('M-24-15H17M-24-4H17M-24 7H8',ink,3)+C(22,18,7,red),
 feather:()=>P('M-26 45C-50-9-16-51 34-48 46-15 18 37-26 45Z','#a2b59c')+L('M-36 54 23-35',gold,4)+L('M-23 29-27 6M-9 9-12-20M3-11 2-35M-17 22 8 19M-3 2 23-4M11-20 29-24',ink,2),
 mask:()=>P('M-34-34Q0-53 34-34L30 16 0 49-30 16Z','#b2bda1')+P('M-28-12-8-6-9 8-27 3ZM28-12 8-6 9 8 27 3ZM-11 29 0 23 11 29 0 35Z',ink)+P('M-3-35 7-6 0 14-8-1Z',red),
 gate:()=>P('M-39 51V-27H-50L-36-41H36L50-27H39V51H26V-25H-26V51Z','#718a7a')+P('M-52-44-29-58H29L52-44Z',gold)+L('M-35-17H35M-34-13V40M31-13V40',paper,2),
 wick:()=>P('M-20 50-18 3H18L20 50Z','#c4bc92')+P('M-18 3Q-8 15 1 3 12 18 18 3V-7H-18Z',paper)+L('M0-6V-20',ink,4)+P('M0-58C-34-19-9-7 9-16 26-27 4-42 0-58Z','url(#heat)')+P('M0-35C-13-19-3-15 4-20Z',paper),
 compass:()=>C(0,0,44,'#254548',gold,4)+C(0,0,34,'none',paper,1)+P('M0-39 11-11 39 0 11 11 0 39-11 11-39 0-11-11Z',gold)+P('M0-34V0H-34L-9-9ZM0 34V0H34L9 9Z',paper,'none')+C(0,0,6,red),
 crown:()=>P('M-40-30-20-7 0-45 20-7 40-30 30 35H-30Z',gold)+P('M-30 22H30V35H-30Z','#77938b')+C(0,7,8,red)+C(-19,7,4,paper)+C(19,7,4,paper),
 bridge:()=>P('M-56 43V7Q0-40 56 7V43H39V16Q0-13-39 16V43Z','#729187')+L('M-52 8Q0-29 52 8M-35 0-28 12M-12-10-8 2M12-10 8 2M35 0 28 12',paper,2),
 fan:()=>P('M0 49-55-14Q0-65 55-14Z','#a7b698')+[-38,-20,0,20,38].map(x=>L(`M0 43 ${x} ${-34+Math.abs(x)/3}`,ink,2)).join('')+C(0,43,6,gold),
 anvil:()=>P('M-52-23H48L33-8H16L13 20 35 33V45H-31V33L-12 20-16-8H-34Z','#708b81')+P('M-52-23H48V-31H-52Z',gold)+L('M-9-4-6 18 7 18',paper,3)
};
// Each tuple is an authored vignette: dominant object, supporting object, setting, composition.
// Composition templates describe relationships (crossed, nested, fallen, suspended, procession),
// never a color-only or random distinction.
const specs={
 cut:['blade','flame','ruin','slash','火刃划开渡口残垣'],guard:['armor','lantern','gate','sentinel','夜巡甲士守住灯火'],spark:['flame','hand','cave','offering','掌中一粒初火'],kindle:['torch','lantern','shore','exchange','两盏灯互相借火'],cleave:['lantern','blade','ruin','broken','被长刃斩断的灯'],ashwall:['wall','flame','ruin','rising','灰烬筑墙'],needle:['needle','leaf','reed','slash','淬毒长针穿叶'],mist:['mask','mist','reed','veil','雾中隐面'],inferno:['gate','flame','city','engulf','火舌吞没城门'],cinder:['meteor','lantern','storm','rain','天幕坠下烬雨'],bell:['bell','ripple','hall','hanging','铜铃唤醒长廊'],sunder:['stele','hammer','ruin','broken','碎碑与凿痕'],thorns:['armor','thorn','hall','encircle','甲胄长出荆棘'],venom:['jar','snake','cave','nested','药瓮豢养青蛇'],focus:['heart','flame','sun','nested','心脏化作火种'],bastion:['wall','tower','shore','sinking','水面下的沉城'],moss:['moss','herb','reed','garden','苔石萌生细草'],echo:['ripple','bell','cave','echo','石窟深处的回声'],toxic:['skull','leaf','cave','pierce','毒叶侵蚀颅骨'],lantern:['lantern','thread','hall','hanging','细线悬灯'],twinflame:['flame','flame','shore','twin','两簇相依的火焰'],firestep:['foot','flame','ruin','rising','踏火而行'],redletter:['letter','thread','hall','sealed','朱字旧家书'],oath:['seal','lantern','hall','offering','灯下立誓'],meteor:['meteor','tower','city','falling','陨灯击向孤塔'],scorch:['claw','stele','ruin','scar','石面焦痕'],salvage:['hand','flame','shore','gather','从灰中拾起火种'],pyre:['furnace','flame','hall','nested','不熄的旧炉'],phoenix:['bird','lotus','sun','rising','归巢火鸟'],sunwheel:['wheel','blade','sun','orbit','赤轮三刃'],burnthread:['thread','flame','cave','woven','火焰沿丝线燃走'],warmth:['book','wick','hall','reading','暖灯照开旧书'],fireheart:['heart','rivet','sun','relic','燧石之心'],blazeblade:['blade','torch','ruin','crossed','薪火长刃'],ashstorm:['snow','flame','storm','dissolve','落雪被火焚尽'],sacredfire:['torch','gate','sun','monument','一炬照开天门'],fang:['snake','needle','reed','strike','青蛇伸出毒牙'],spore:['mushroom','mushroom','reed','rain','孢子倾泻的菌林'],dew:['leaf','basin','shore','offering','草叶承露'],rot:['leaf','skull','reed','fallen','腐叶覆骨'],coil:['thorn','heart','cave','pierce','青刺贯穿蚀心'],bloom:['lotus','hive','reed','bloom','蛊虫与层叠莲瓣'],dusk:['moon','swamp','shore','horizon','薄暮下的药沼'],slow:['hourglass','leaf','hall','falling','叶与沙一同迟落'],herb:['herb','hand','reed','gather','药师采下长叶'],hive:['hive','jar','cave','nested','药瓮深处的蛊巢'],silk:['web','needle','cave','woven','银丝缠住毒针'],ghostwalk:['boat','moon','shore','crossing','独舟夜渡'],toxinblade:['blade','snake','reed','wrapped','青蛇缠刃'],nightdew:['basin','moon','shore','reflection','露滴映照冷月'],mire:['swamp','hand','reed','sinking','手臂陷入毒沼'],incense:['incense','snake','hall','smoke','香烟凝成蛇影'],decay:['deadtree','skull','city','dissolve','枯树与城一同归尘'],lotus:['lotus','snow','shore','floating','寒水上的莲'],counter:['mirror','blade','hall','reflection','铜镜反照来刃'],ironwind:['blade','fan','gate','wind','铁风横扫'],tower:['tower','moon','city','monument','孤塔撑住夜月'],rivet:['rivet','skull','hall','relic','铜铆嵌骨'],vow:['seal','seal','gate','triple','三叩之印'],mirror:['mirror','lantern','hall','reflection','照夜铜映灯'],unbroken:['wall','crown','city','monument','冠城不动'],parry:['armor','thorn','reed','embrace','荆棘拥住铁甲'],chain:['chain','bridge','shore','barrier','铁链锁江'],earthquake:['bell','stele','ruin','impact','钟声震裂大地'],fortify:['wall','moss','ruin','rising','积灰筑垒'],greenwall:['wall','herb','reed','garden','城墙攀满苔草'],resolve:['basin','feather','hall','cleanse','清水洗尘'],stillwater:['basin','mirror','shore','reflection','一盆止水映夜'],discipline:['hammer','anvil','hall','forging','百炼成钢'],watchlight:['book','lantern','city','reading','孤城夜读'],emberledger:['book','lantern','hall','constellation','灯谱记录群火'],ashledger:['book','flame','ruin','dissolve','灰烬侵入账册'],flamewheel:['wheel','flame','ruin','orbit','七转回焰'],cinderline:['spear','heart','sun','pierce','余烬长矛穿心'],fieldburn:['lantern','flame','city','procession','千灯同燃'],kindlingdraw:['book','torch','shore','gather','拾薪读火'],ashguard:['armor','wick','ruin','nested','灰甲之内续明'],firstspark:['wick','spear','gate','rising','初明灯芯'],burnfolio:['scroll','flame','hall','engulf','火舌焚卷'],venomheart:['heart','hive','cave','network','千蛊共脉'],stingloop:['needle','wheel','reed','orbit','毒锋回环'],acidrain:['mist','needle','storm','rain','青幕降腐雨'],molt:['mask','blade','reed','split','旧壳中抽出青刃'],tailsting:['snake','blade','cave','hidden','蛇尾暗藏刀锋'],silkroot:['armor','web','reed','wrapped','毒丝织成甲'],eclipsestrike:['moon','spear','sun','pierce','长刺追逐蚀月'],bloomguard:['armor','lotus','reed','bloom','腐花结成护盾'],poisonpage:['scroll','leaf','hall','sealed','秘页留住一抹青'],ironclock:['wheel','tower','city','relic','城规如钟不坠'],triplewall:['armor','blade','gate','triple','三重拒锋甲'],ironchain:['chain','bell','hall','echo','铁索撞出回声'],bulwarkmemory:['scroll','wall','gate','reading','旧策守住城垣'],alloyguard:['armor','furnace','hall','forging','余甲归炉再炼'],needlewall:['wall','needle','gate','spiked','针林之城'],oathengine:['wheel','knot','hall','network','连环铁誓'],temperblow:['hammer','torch','hall','impact','炉边淬击'],ironstart:['armor','gate','sun','sentinel','城门前挺身如铁'],quietferry:['boat','lantern','shore','moored','岸边泊舟'],oldscroll:['scroll','feather','hall','unwritten','无字旧卷'],windbell:['bell','fan','shore','wind','借风听钟'],redthread:['thread','blade','cave','crossed','红线贯穿因果'],onebreath:['feather','heart','sun','floating','残息护住心火'],borrowedember:['hand','torch','shore','offering','掌中借来一炬'],needlerain:['needle','gate','storm','volley','千针穿过门隙'],cloudstep:['foot','mist','sun','rising','拨云而行'],nightnotes:['book','feather','hall','annotated','守夜人的笔记'],lastembers:['furnace','lantern','city','dissolve','万火熄入余烬'],debris:['letter','mask','ruin','fragments','破碎的残忆']};
function backdrop(kind,i){
 let s=P('M0 0H240V180H0Z','url(#sky)','none');
 s+=`<ellipse cx="${75+i%5*23}" cy="72" rx="98" ry="77" fill="url(#glow)" stroke="none"/>`;
 const shapes={
 ruin:'M0 145V94L18 90V54L32 44 48 56V119L66 112V76H84V127L113 121V95H141V133L159 116V63L176 50 192 63V123L215 115V81H240V180H0Z',
 gate:'M0 180V28H22V143H47V40H34V26H206V40H193V143H218V28H240V180ZM64 148H176V57H64Z',
 cave:'M0 0H240V180H208L204 112 191 54 159 32 100 39 61 24 32 68 26 133 37 180H0Z',
 shore:'M0 124Q40 110 78 120 129 104 165 121 202 113 240 125V180H0Z',
 reed:'M0 163 8 84 18 135 29 61 36 148 51 96 58 162 195 162 202 101 211 139 225 66 231 134 240 100V180H0Z',
 city:'M0 152V96H14V82H31V112H43V58L58 42 73 58V127H85V96H99V77H121V129H135V69L152 51 168 69V125H185V88H203V53H220V99H240V180H0Z',
 storm:'M0 55Q23 17 50 38 75 4 106 24 139 4 157 27 199 7 240 31V0H0ZM0 154 35 131 61 148 92 139 122 155 164 135 187 146 219 132 240 148V180H0Z',
 hall:'M0 180V0H29V180ZM211 180V0H240V180ZM40 8H200V22H40ZM47 29H59V153H47ZM181 29H193V153H181Z',
 sun:'M0 156 39 133 66 149 102 124 132 149 175 132 207 146 240 128V180H0Z'
 };
 s+=P(shapes[kind],'#203d40','none');
 if(kind==='shore') s+=L('M0 137Q69 128 120 138T240 137M0 153Q69 144 120 154T240 153','#40605b',1);
 if(kind==='sun') s+=C(120,67,52,'none','#647561',2)+C(120,67,45,'none','#394e48',6);
 if(kind==='storm')s+=[0,1,2,3,4,5,6].map(n=>L(`M${n*39+5} 36l-14 59`,'#4d6b63',1)).join('');
 if(kind==='hall')s+=P('M0 166 120 123 240 166V180H0Z','#152c2e','none')+L('M0 166H240M30 180 120 123 207 180','#314d48',1);
 s+=P('M0 164Q43 150 78 166 123 151 160 165 209 152 240 167V180H0Z',ink,'none');
 return s;
}
function composition(main,secondary,type){
 const a=motifs[main](),b=motifs[secondary]();
 const m=(x,y,s=1,r=0)=>G(a,x,y,s,r),n=(x,y,s=.45,r=0)=>G(b,x,y,s,r);
 const base=m(121,91,1.1);
 switch(type){
 case 'slash':return n(154,100,.8,25)+L('M39 147 206 36',red,12)+m(118,86,1.18,39);
 case 'sentinel':return n(165,125,.55)+m(104,82,1.2)+P('M65 154H167L180 164H49Z',gold,'none');
 case 'offering':return n(120,125,.85)+m(119,64,.8);
 case 'exchange':return n(72,94,.86,-15)+m(160,91,1,15)+L('M95 92Q119 62 146 85',gold,3);
 case 'broken':return n(126,89,1,45)+m(95,72,.78,-20)+m(156,124,.53,110)+P('M83 87 127 96 106 105 146 124','none',paper,4);
 case 'rising':return n(125,130,1.1)+m(120,72,1.06,-9);
 case 'veil':return m(124,83,1.08)+n(110,120,1.25);
 case 'engulf':return m(116,91,1.05)+n(71,119,.95,-18)+n(170,117,1.03,18)+n(124,143,.72);
 case 'rain':return n(123,133,.6)+[-1,0,1].map(k=>m(120+k*60,75+Math.abs(k)*17,.65,-20)).join('');
 case 'hanging':return L('M113 0 120 35',gold,2)+n(159,136,.45)+m(120,85,1.08);
 case 'encircle':return n(75,109,.85,-35)+n(169,107,.85,35)+m(120,85,1.1);
 case 'nested':return m(119,98,1.15)+n(120,86,.52);
 case 'sinking':return m(118,89,1.1)+n(177,109,.59)+P('M12 124Q77 113 120 125T229 124V160H12Z','#355e59','none')+L('M14 130Q76 118 120 130T230 128',teal,3);
 case 'garden':return m(120,109,1.03)+n(63,105,.63,-20)+n(180,116,.64,24);
 case 'echo':return n(58,92,.6,-25)+m(130,82,1.1)+n(181,124,.35,15);
 case 'pierce':return n(120,95,1.03)+m(121,87,1.15,41)+L('M68 144 183 35',gold,2);
 case 'twin':return m(89,96,1,-18)+n(151,85,.91,18)+C(120,150,4,gold);
 case 'sealed':return n(118,83,1.25,-12)+m(123,94,1.12,8);
 case 'falling':return n(87,133,.67)+m(139,75,1.04,18);
 case 'scar':return n(125,95,1.13)+m(115,83,1.15,10);
 case 'gather':return m(114,110,1.06)+n(140,57,.59)+n(72,128,.36,-32);
 case 'orbit':return m(119,89,1.01)+n(65,67,.49,-40)+n(171,125,.49,130)+L('M53 118Q28 49 103 29M187 64Q215 136 141 151',gold,2);
 case 'woven':return n(126,86,.94,30)+m(115,93,1.13);
 case 'reading':return m(120,112,1.07)+n(164,57,.58,-8);
 case 'relic':return C(120,88,63,'none',gold,2)+n(120,92,1.15)+m(120,88,.88);
 case 'crossed':return n(119,89,1.03,-39)+m(119,89,1.08,39);
 case 'dissolve':return m(116,97,1.04,-12)+n(171,135,.53)+P('M48 121 68 125 59 143 81 149 60 160 35 149ZM159 40 179 32 176 53 197 59 178 70Z','#426260','none')+L('M43 132 34 144M181 43 201 32M181 68 207 63',paper,2);
 case 'monument':return n(120,112,1.42)+m(120,64,1.05)+L('M29 149H211',gold,2);
 case 'strike':return n(147,80,.86,-48)+m(111,96,1.17);
 case 'fallen':return n(136,108,.78)+m(110,82,1.08,44);
 case 'bloom':return n(119,110,.85)+m(120,72,1.25);
 case 'horizon':return m(161,59,.9)+n(86,121,1.02);
 case 'crossing':return n(167,49,.76)+m(107,108,1.2);
 case 'wrapped':return m(118,88,1.13)+n(123,100,.9,-18);
 case 'reflection':return m(111,87,1.13)+n(159,119,.68,38)+L('M47 148Q116 139 188 149',teal,3);
 case 'smoke':return n(125,56,.7,-14)+m(119,122,1.12);
 case 'floating':return n(168,58,.65)+m(106,100,1.17)+L('M43 152Q120 143 195 152',teal,2);
 case 'wind':return n(127,92,1.3,-16)+m(117,82,.99,28)+L('M21 89Q55 45 95 41M144 138Q189 138 222 101',paper,2);
 case 'triple':return n(151,72,.72,23)+m(83,98,.85,-20)+m(133,110,.91,9);
 case 'embrace':return n(85,101,.98,-35)+n(155,101,.98,35)+m(119,88,.92);
 case 'barrier':return n(120,103,1.3)+m(117,82,1.45,70);
 case 'impact':return n(118,123,.84)+m(132,62,1.05,24)+P('M69 154 101 125 93 116 121 112 144 124 133 141 166 162','none',gold,4);
 case 'cleanse':return m(117,109,1.13)+n(123,42,.8,25)+L('M81 56 75 87M162 58 168 91',paper,2);
 case 'forging':return n(117,126,1.07)+m(132,56,.92,30)+L('M86 94 74 82M100 87 101 70M147 101 163 94',gold,3);
 case 'constellation':return m(120,118,1.15)+n(65,50,.44,-10)+n(119,38,.51)+n(176,51,.44,10)+L('M65 59 90 86M119 55V81M175 61 151 86',gold,2);
 case 'procession':return n(119,117,1.3)+m(67,77,.65,-10)+m(121,57,.87)+m(177,83,.65,12);
 case 'network':return L('M55 57 120 87 188 50M120 87 67 137M120 87 175 138',gold,4)+n(55,57,.38)+n(188,50,.38)+n(67,137,.38)+n(175,138,.38)+m(120,85,.94);
 case 'split':return n(120,89,1.08,23)+m(76,96,.79,-24)+m(167,97,.79,24);
 case 'hidden':return n(120,90,.99,32)+m(121,104,1.16,-12);
 case 'spiked':return [-1,0,1].map(k=>n(120+k*38,67,.75,k*12)).join('')+m(120,117,1.04);
 case 'moored':return n(174,75,.57)+m(105,113,1.1)+L('M156 134 190 142 190 74',gold,3);
 case 'unwritten':return m(111,102,1.2,-10)+n(165,62,.8,15)+P('M88 77 133 69 140 115 96 120Z','#b6b28b','none');
 case 'volley':return n(120,99,1.3)+[-1,0,1].map(k=>m(120+k*42,83+k*6,.93,35)).join('');
 case 'annotated':return m(112,110,1.13)+n(157,62,.87,31)+L('M70 100 99 95M71 109 102 104M74 119 96 115',red,2);
 case 'fragments':return m(86,91,.78,-27)+n(160,92,.74,23)+P('M101 35 109 68 93 84 134 102 118 130 145 154','none',gold,3);
 default:return base+n(171,128,.5);
 }
}
let rows=[],css='/* V7 original card vignettes. Stable definition IDs cover base, upgrade and temper forms. */\n';
const palette={ember:{accent:red,light:'#e6b876'},poison:{accent:teal,light:'#bfd1b0'},guard:{accent:gold,light:'#dfc797'},neutral:{accent:'#8f9b8d',light:'#ded6b5'}};
for(const [i,c] of Object.values(E.cards).filter(c=>specs[c.id]).entries()){
 const spec=specs[c.id];if(!spec)throw Error('Missing authored spec '+c.id);
 const [main,secondary,setting,layout,description]=spec,arch=c.neutral?'neutral':c.arch,p=palette[arch];
 const rarity=c.rarity==='传说'?3:c.rarity==='稀有'?2:1;
 const defs=`<defs><linearGradient id="sky" x2=".8" y2="1"><stop stop-color="#183438"/><stop offset="1" stop-color="#0b1a21"/></linearGradient><radialGradient id="glow"><stop stop-color="${p.accent}" stop-opacity=".34"/><stop offset="1" stop-color="${p.accent}" stop-opacity="0"/></radialGradient><linearGradient id="metal" x2="1" y2="1"><stop stop-color="${p.light}"/><stop offset=".45" stop-color="${p.accent}"/><stop offset="1" stop-color="#324d48"/></linearGradient><linearGradient id="heat" x2=".3" y2="1"><stop stop-color="#efd397"/><stop offset=".43" stop-color="#ce8b53"/><stop offset="1" stop-color="#9b473d"/></linearGradient></defs>`;
 const archMark={ember:'M0-10C-10 0-7 10 0 10 10 8 8-1 3-6 5 1-1 2 0-10Z',poison:'M0 10C-14 5-12-5-11-7-4-5 0 1 0 3-2-3-4-8 0-13 4-8 2-3 0 3 0 1 4-5 11-7 12-5 14 5 0 10Z',guard:'M-9-9 9-9 8 3 0 12-8 3Z',neutral:'M0-11 11 0 0 11-11 0Z'}[arch];
 const ornament=L('M15 19V9H44M196 9H225V19M15 157V170H43M197 170H225V157','#a18a5b',1)+G(P(archMark,p.accent,paper,1),22,32,.7)+Array.from({length:rarity},(_,n)=>G(P('M0-3 3 0 0 3-3 0Z',p.light,'none'),210,27+n*9)).join('');
 const scratch=Array.from({length:9},(_,n)=>{const x=13+(n*73+i*19)%214,y=17+(n*39+i*7)%147;return L(`M${x} ${y}l${4+n%4} -2`,'#b7ba99',.6)}).join('');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180" viewBox="0 0 240 180" stroke="#091b20" stroke-width="2.5" stroke-linejoin="round" role="img" aria-label="${c.name}：${description}"><title>${c.name} · ${description}</title>${defs}${backdrop(setting,i)}<g stroke-linecap="round">${composition(main,secondary,layout)}</g><g opacity=".32">${scratch}</g>${ornament}</svg>`;
 const file=`assets/cards/v7/${c.id}.svg`;fs.writeFileSync(path.join(root,file),svg);
 css+=`.card[data-card-id="${c.id}"]{--card-illustration:url('../${file}')}\n`;
 rows.push({id:c.id,name:c.name,archetype:arch,rarity:c.rarity,cost:c.cost,path:file,subject:main,support:secondary,setting,composition:layout,description,bytes:Buffer.byteLength(svg),sha256:crypto.createHash('sha256').update(svg).digest('hex')});
}
css+='\n/* Depth additions reuse their declared v6 illustrations; original SVG bytes stay intact. */\n';
for(const c of Object.values(E.cards).filter(c=>!specs[c.id]))css+=`.card[data-card-id="${c.id}"]{--card-illustration:url('../assets/cards/${c.art||c.arch}.svg')}\n`;
fs.writeFileSync(path.join(root,'tools/v7-card-mapping.css'),css);
const tuples=rows.map(r=>[r.subject,r.support,r.setting,r.composition].join(':'));
if(new Set(tuples).size!==108)throw Error('Duplicate authored composition');
if(new Set(rows.map(r=>r.sha256)).size!==108)throw Error('Duplicate generated SVG');
fs.writeFileSync(path.join(root,'reports/v7-art-cards.json'),JSON.stringify({version:'v7-art',count:rows.length,uniqueCompositions:new Set(tuples).size,uniqueHashes:new Set(rows.map(r=>r.sha256)).size,motifVocabulary:Object.keys(motifs).length,totalSvgBytes:rows.reduce((s,r)=>s+r.bytes,0),mappingBytes:Buffer.byteLength(css),palette,externalAssets:false,filters:false,runtimeJavaScript:false,method:'Authored narrative compositions; 60 original ink-and-cut-paper motifs, nine depth settings, relationship layouts, archetype sigil and rarity pips. Stable deterministic generator.',cards:rows},null,2)+'\n');
console.log(`Generated ${rows.length} distinct authored vignettes; ${Object.keys(motifs).length} motifs; ${rows.reduce((s,r)=>s+r.bytes,0)} SVG bytes.`);
