#!/usr/bin/env python3
"""Numeric screenshot and geometry audit; never display or attach captures."""
import hashlib,json,math,sys
from pathlib import Path
from datetime import datetime,timezone
from PIL import Image,ImageStat
root=Path(__file__).resolve().parents[1]
mode=sys.argv[1] if len(sys.argv)>1 else 'before'
if mode not in ('before','after'):raise SystemExit('usage: python3 tools/v19-fx-audit.py before|after')
source=root/f'reports/v19-fx-{mode}-shots.json'
out=root/f'reports/v19-fx-{mode}-audit.json'
shots=json.loads(source.read_text())
report={'created':datetime.now(timezone.utc).isoformat(),'mode':mode,'method':'Pillow decode, dimensions, byte count, SHA-256, RGB variance, luma entropy; DOM geometry and label/critical-info overlap from capture. No image opened in a viewer or attached.','images':[],'problems':[],'pass':False}
expected={(667,375),(844,390),(1440,900),(390,844)}
seen=set()
for row in shots.get('cases',[]):
 p=root/row['file'];seen.add((row['width'],row['height']))
 try:
  with Image.open(p) as im:
   im.load();rgb=im.convert('RGB');stat=ImageStat.Stat(rgb);hist=rgb.convert('L').histogram();n=sum(hist)
   entropy=-sum(v/n*math.log2(v/n) for v in hist if v)
   digest=hashlib.sha256(p.read_bytes()).hexdigest()
   item={'file':row['file'],'bytes':p.stat().st_size,'size':[im.width,im.height],'sha256':digest,'varianceRGB':stat.var,'lumaEntropyBits':entropy,'overlaps':len(row['audit'].get('overlaps',[])),'queue':row['audit'].get('queue')}
   report['images'].append(item)
   if [im.width,im.height]!=[row['width'],row['height']]:report['problems'].append({'file':row['file'],'error':'dimension mismatch'})
   if p.stat().st_size<10000 or max(stat.var)<=100 or entropy<=2:report['problems'].append({'file':row['file'],'error':'blank/small image'})
   if digest!=row.get('sha256'):report['problems'].append({'file':row['file'],'error':'hash mismatch'})
   if row['audit'].get('scrollWidth',0)>row['width']+1:report['problems'].append({'file':row['file'],'error':'horizontal overflow'})
   if row['audit'].get('queue')!=0:report['problems'].append({'file':row['file'],'error':'FX queue not drained'})
   if row['audit'].get('overlaps'):report['problems'].append({'file':row['file'],'error':'floating label overlaps critical UI','overlaps':row['audit']['overlaps']})
 except Exception as exc:report['problems'].append({'file':row.get('file'),'error':str(exc)})
report['viewportCoverage']=sorted([list(x) for x in seen])
report['rotationRecovered']=any(r.get('name')=='rotation-recovered' and r.get('details',{}).get('recovered',{}).get('viewport')==[844,390] for r in shots.get('cases',[]))
report['multiHitTrace']=mode=='before' or all(all(any(x.get('sequence')==n and x.get('source')=='我方' and x.get('cumulative') for x in r.get('details',{}).get('feedback',{}).get('traces',[])) for n in ('1/3','2/3','3/3')) for r in shots.get('cases',[]) if r.get('name') in ('feedback','portrait','rotation-recovered'))
report['isolation']={k:shots.get(k,[]) for k in ('errors','external','failed')}
report['pass']=shots.get('pass') is True and expected.issubset(seen) and report['rotationRecovered'] and report['multiHitTrace'] and not report['problems'] and not any(report['isolation'].values())
out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'report':str(out.relative_to(root)),'pass':report['pass'],'images':len(report['images']),'problems':report['problems'][:10]},ensure_ascii=False))
raise SystemExit(0 if report['pass'] else 1)
