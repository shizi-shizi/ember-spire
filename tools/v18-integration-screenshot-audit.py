#!/usr/bin/env python3
"""Numerical PNG and DOM audit. Never display, open in a viewer, or attach images."""
import hashlib,json,math,sys
from pathlib import Path
from datetime import datetime,timezone
from PIL import Image,ImageStat
root=Path(__file__).resolve().parents[1]
source=root/'reports/v18-integration-presentation-after.json'
orientation=root/'reports/v18-integration-compatibility-orientation.json'
out=root/'reports/v18-integration-screenshot-audit.json'
shots=json.loads(source.read_text());rot=json.loads(orientation.read_text())
report={'created':datetime.now(timezone.utc).isoformat(),'method':'Pillow decode/dimensions/hash/variance/entropy plus captured DOM clipping and pointer hit tests; no image viewed or attached. Portrait checks cover its visible rotation barrier; gameplay beneath the barrier is deliberately inert.','beforePaths':shots['beforePaths'],'beforeRepairReport':'reports/v18-integration-presentation-initial.json','afterPaths':[],'images':[],'problems':[],'pass':False}
rows=[{'file':s['file'],'viewport':s['viewport'],'sha256':s['sha256'],'layout':s['layout']} for s in shots['shots']]
for r in rot['orientations']:
 for kind in ['portrait','actualRotation','landscapeResume']:
  s=r[kind];rows.append({'file':s['screenshot'],'viewport':s['viewport'],'orientationState':kind})
for row in rows:
 p=root/row['file'];report['afterPaths'].append(row['file'])
 try:
  with Image.open(p) as im:
   im.load();rgb=im.convert('RGB');stat=ImageStat.Stat(rgb);hist=rgb.convert('L').histogram();total=sum(hist)
   entropy=-sum(n/total*math.log2(n/total) for n in hist if n)
   digest=hashlib.sha256(p.read_bytes()).hexdigest()
   info={'file':row['file'],'bytes':p.stat().st_size,'size':[im.width,im.height],'sha256':digest,'varianceRGB':stat.var,'lumaEntropyBits':entropy}
   report['images'].append(info)
   if [im.width,im.height]!=[row['viewport']['width'],row['viewport']['height']]:report['problems'].append({'file':row['file'],'error':'dimension mismatch','size':info['size'],'expected':row['viewport']})
   if p.stat().st_size<10000 or max(stat.var)<=100 or entropy<=2:report['problems'].append({'file':row['file'],'error':'blank/small image'})
   if row.get('sha256') and row['sha256']!=digest:report['problems'].append({'file':row['file'],'error':'hash mismatch'})
 except Exception as exc:report['problems'].append({'file':row['file'],'error':str(exc)})
 if row.get('layout'):
  for k in ['outside','hits','clipped','textClipped','overflow']:
   if row['layout'][k]:report['problems'].append({'file':row['file'],'error':k,'count':len(row['layout'][k])})
report['beforeFilesExist']=all((root/p).is_file() for p in report['beforePaths'])
report['viewportStateCoverage']=[{'width':w,'states':sorted(set(s['name'] for s in shots['shots'] if s['viewport']['width']==w))} for w in [667,844,1440]]
report['orientationPass']=rot.get('pass') is True and len(rot['orientations'])==2 and all(r['actualRotation']['method'].startswith('same page') and r['actualRotation']['turnAfterInput']>r['actualRotation']['turn'] for r in rot['orientations'])
report['geometryPass']=shots.get('pass') is True and len(shots['shots'])==96
report['isolation']={k:shots[k]+rot[k] for k in ['errors','external','failed']}
report['pass']=report['beforeFilesExist'] and report['orientationPass'] and report['geometryPass'] and not report['problems'] and not any(report['isolation'].values())
out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'report':str(out.relative_to(root)),'pass':report['pass'],'images':len(rows),'problems':report['problems'][:12]},ensure_ascii=False))
raise SystemExit(0 if report['pass'] else 1)
