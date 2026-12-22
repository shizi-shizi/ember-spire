#!/usr/bin/env python3
import hashlib,json,math,sys
from pathlib import Path
from PIL import Image,ImageStat
root=Path(__file__).resolve().parents[1]
mode=sys.argv[1] if len(sys.argv)>1 else 'before'
src=root/'reports'/f'v19-audio-capture-{mode}.json'
out=root/'reports'/f'v19-audio-screenshots-{mode}.json'
cap=json.loads(src.read_text())
report={'mode':mode,'captureReport':str(src.relative_to(root)),'images':[],'problems':[],'isolation':{k:cap.get(k,[]) for k in ['errors','external','failed']},'pass':False}
for row in cap.get('shots',[]):
 p=root/row['file'];g=row['geometry'];w,h=row['viewport']['width'],row['viewport']['height']
 try:
  with Image.open(p) as im:
   im.load();rgb=im.convert('RGB');stat=ImageStat.Stat(rgb);hist=rgb.convert('L').histogram();total=sum(hist)
   entropy=-sum(n/total*math.log2(n/total) for n in hist if n)
   info={'file':row['file'],'bytes':p.stat().st_size,'size':[im.width,im.height],'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'varianceRGB':stat.var,'lumaEntropyBits':entropy}
   report['images'].append(info)
   if [im.width,im.height]!=[w,h]:report['problems'].append({'file':row['file'],'error':'dimension mismatch'})
   if info['bytes']<10000 or max(stat.var)<=100 or entropy<=2:report['problems'].append({'file':row['file'],'error':'blank or small capture'})
   if info['sha256']!=row['sha256']:report['problems'].append({'file':row['file'],'error':'hash mismatch'})
 except Exception as e:report['problems'].append({'file':row['file'],'error':str(e)})
 if g.get('inner')!=[w,h]:report['problems'].append({'file':row['file'],'error':'viewport mismatch'})
 doc=g.get('document') or [w,h]
 if doc[0]>w+1:report['problems'].append({'file':row['file'],'error':'horizontal document overflow','document':doc})
 if row['label']=='portrait-390x844' and (not g.get('rotateVisible') or not (g.get('app') or {}).get('inert')):report['problems'].append({'file':row['file'],'error':'portrait barrier missing'})
 if row['label']=='same-page-rotation-844x390':
  proof=row.get('rotationProof') or {}
  if proof.get('marker',{}).get('marker')!='v19-audio-rotation' or proof.get('rotateVisible') or g.get('rotateVisible') or (g.get('app') or {}).get('inert'):report['problems'].append({'file':row['file'],'error':'same-page rotation restore failed'})
expected=10
report['coverage']={'expectedImages':expected,'images':len(report['images']),'viewports':['667x375','844x390','1440x900','390x844','same-page 844x390 rotation']}
report['pass']=cap.get('pass') is True and len(report['images'])==expected and not report['problems'] and not any(report['isolation'].values())
out.write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps({'report':str(out.relative_to(root)),'pass':report['pass'],'images':len(report['images']),'problems':report['problems'][:8]},ensure_ascii=False))
raise SystemExit(0 if report['pass'] else 1)
