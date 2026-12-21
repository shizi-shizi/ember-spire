#!/usr/bin/env python3
"""Audit integration screenshots numerically; never display or attach images."""
import hashlib, json, math, sys
from pathlib import Path
from PIL import Image, ImageStat
ROOT=Path(__file__).resolve().parents[1]
shot_report=ROOT/(sys.argv[1] if len(sys.argv)>1 else 'reports/v17-integration-screenshots.json')
pixel_report=ROOT/(sys.argv[2] if len(sys.argv)>2 else 'reports/v17-integration-screenshot-pixels.json')
out=ROOT/(sys.argv[3] if len(sys.argv)>3 else 'reports/v17-integration-screenshot-audit.json')
expected={(667,'menu'),(667,'combat'),(667,'hand'),(844,'menu'),(844,'combat'),(844,'hand'),(1440,'menu'),(1440,'combat'),(1440,'hand'),(390,'combat'),(390,'resumed')}
report={'created':__import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat(),'method':'JSON geometry plus Pillow decode, dimensions, byte size, variance and entropy; no screenshot viewed or attached','checks':{},'failures':[]}
if not shot_report.exists():
 report['failures'].append('missing '+str(shot_report.relative_to(ROOT))); out.write_text(json.dumps(report,indent=2)+'\n'); raise SystemExit(1)
shots=json.loads(shot_report.read_text())
rows=shots.get('shots',[])
found={(390 if r.get('name')=='resumed' else int(r.get('viewport',{}).get('width',0)),r.get('name')) for r in rows}
report['checks']['coverage']={'expected':sorted([list(x) for x in expected]),'found':sorted([list(x) for x in found]),'pass':expected.issubset(found)}
if not expected.issubset(found): report['failures'].append('missing required viewport/state screenshot')
problems=[]; metrics=[]
for row in rows:
 p=ROOT/row.get('file','')
 layout=row.get('layout') or {}
 if not p.is_file(): problems.append({'file':row.get('file'),'reason':'missing'}) ; continue
 try:
  with Image.open(p) as im:
   im.load(); rgb=im.convert('RGB'); st=ImageStat.Stat(rgb); hist=rgb.convert('L').histogram(); total=sum(hist); entropy=-sum((n/total)*math.log2(n/total) for n in hist if n)
   expected_size=(int(row.get('viewport',{}).get('width',0)),int(row.get('viewport',{}).get('height',0)))
   item={'file':row.get('file'),'bytes':p.stat().st_size,'width':im.width,'height':im.height,'varianceRGB':st.var,'lumaEntropyBits':entropy,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'expectedSize':expected_size}
   metrics.append(item)
   if (im.width,im.height)!=expected_size: problems.append({'file':row.get('file'),'reason':'dimension','actual':[im.width,im.height],'expected':list(expected_size)})
   if p.stat().st_size<=10000 or max(st.var)<=100 or entropy<=2: problems.append({'file':row.get('file'),'reason':'blankOrSmall','bytes':p.stat().st_size,'varianceRGB':st.var,'entropy':entropy})
   if row.get('sha256') and item['sha256']!=row['sha256']: problems.append({'file':row.get('file'),'reason':'sha256'})
 except Exception as exc: problems.append({'file':row.get('file'),'reason':'decode','error':str(exc)})
 if not layout.get('checked'): problems.append({'file':row.get('file'),'reason':'noGeometrySample'})
 for key in ('outside','hits','overflow'):
  if layout.get(key): problems.append({'file':row.get('file'),'reason':key,'values':layout.get(key)})
report['checks']['geometryFilesPixels']={'images':metrics,'problems':problems,'pass':bool(rows) and not problems}
if problems: report['failures'].append('screenshot dimensions/bytes/pixels/geometry failed')
report['checks']['browserIsolation']={'pageErrors':shots.get('errors',[]),'externalRequests':shots.get('external',[]),'failedRequests':shots.get('failed',[]),'portraitBlocked':shots.get('portraitBlocked') is True,'rotation':shots.get('rotation') is True,'resume':shots.get('resume') is True}
iso=report['checks']['browserIsolation']; iso['pass']=not iso['pageErrors'] and not iso['externalRequests'] and not iso['failedRequests'] and iso['portraitBlocked'] and iso['rotation'] and iso['resume']
if not iso['pass']: report['failures'].append('offline/error/rotation isolation failed')
if pixel_report.exists():
 pixels=json.loads(pixel_report.read_text()); bad=[x for x in pixels.get('shots',[]) if not x.get('nonblank')]; report['checks']['pixelReport']={'count':len(pixels.get('shots',[])),'bad':bad,'pass':len(bad)==0 and len(pixels.get('shots',[]))==len(rows)}
 if bad or len(pixels.get('shots',[]))!=len(rows): report['failures'].append('pixel audit count/nonblank failed')
else:
 report['checks']['pixelReport']={'pass':False,'missing':str(pixel_report.relative_to(ROOT))}; report['failures'].append('missing pixel report')
report['pass']=not report['failures']; out.write_text(json.dumps(report,indent=2)+'\n'); print(json.dumps({'report':str(out.relative_to(ROOT)),'pass':report['pass'],'shots':len(rows),'problems':len(problems)})); raise SystemExit(0 if report['pass'] else 1)
