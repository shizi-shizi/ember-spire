#!/usr/bin/env python3
"""Audit recorded final PNGs and reuse matching migration evidence."""
import hashlib,json,math
from pathlib import Path
from datetime import datetime,timezone
from PIL import Image,ImageStat
root=Path(__file__).resolve().parents[1]
def read(p):return json.loads((root/p).read_text())
def sha(p):return hashlib.sha256((root/p).read_bytes()).hexdigest()
final=read('reports/v19-integration-final.json')
visual=read('reports/v19-integration-visual.json')
rotation=read('reports/v19-integration-orientation.json')
legacy=read('reports/v19-depth-compatibility-integration.json')
bundle=sha('dist/ember-spire-single.html')
assert final['pass'] and visual['pass'] and rotation['pass'] and legacy['pass']
assert sha('versions/v19.html')==bundle==legacy['inputs']['versions/v19.html']
assert legacy['inputs']['index.html']==sha('index.html')
assert all(sha(p)==h for p,h in final['inputs'].items())
assert all(sha(s['source'])==s['sha256'] for s in legacy['sources'])
assert len(legacy['sources'])==19
assert len(legacy['targets'])==2 and all(t['pass'] and len(t['migrated'])==38 and all(m['continued'] and m['rngPreserved'] and m['loadedSchema']==3 for m in t['migrated']) for t in legacy['targets'])
migration={
 'created':datetime.now(timezone.utc).isoformat(),'test':'v19 final migration evidence reuse',
 'method':'Existing completed 76 map/battle migration and continued-turn cases reused; no historical migration tests repeated. Final dist and tested versions/v19.html are byte-identical. All 19 historical source hashes verified.',
 'sourceReport':'reports/v19-depth-compatibility-integration.json','sourceReportSha256':sha('reports/v19-depth-compatibility-integration.json'),
 'testedAt':legacy['created'],'equivalence':{'testedSingle':'versions/v19.html','releaseSingle':'dist/ember-spire-single.html','sha256':bundle,'equal':True},
 'targets':[{'releaseTarget':'index.html' if t['target']=='index.html' else 'dist/ember-spire-single.html','testedTarget':t['target'],'cases':len(t['migrated']),'archives':list(dict.fromkeys(m['archive'] for m in t['migrated'])),'pass':t['pass']} for t in legacy['targets']],
 'totalCases':76,'archiveCount':19,'schema':3,'errors':legacy['errors'],'external':legacy['external'],'failed':legacy['failed'],
 'rotationScreenshotCaveat':'Original integration compatibility report reused folder-labelled screenshot paths for both targets. Its functional assertions remain recorded, but those PNGs are not used as per-target visual evidence. Fresh final orientation report uses six distinct paths.',
 'replacementOrientationReport':'reports/v19-integration-orientation.json','pass':True
}
(root/'reports/v19-integration-migration.json').write_text(json.dumps(migration,ensure_ascii=False,indent=2)+'\n')
report={
 'created':datetime.now(timezone.utc).isoformat(),
 'method':'Pillow PNG decode, dimensions, recorded hashes, byte length, RGB variance and luma entropy, combined with browser DOM bounds, ancestor clipping, 9-point intent hit tests, text clipping, document overflow and real interaction assertions. No screenshots viewed or attached.',
 'sources':['reports/v19-integration-visual.json','reports/v19-integration-final.json','reports/v19-integration-orientation.json'],
 'beforePaths':final['beforePaths'],'priorAfterPaths':[s['screenshot'] for s in visual['cases'] if s['edition']=='after'],'afterPaths':[],'orientationPaths':[],'beforeAfterPairs':[],'images':[],'problems':[],'pass':False
}
rows=[]
for c in final['cases']:
 for s in c['shots']: rows.append({**s,'viewport':c['viewport'],'group':'final-'+c['edition']})
for s in visual['cases']: rows.append({'file':s['screenshot'],'viewport':s['viewport'],'sha256':s['sha256'],'layout':s['layout'],'group':'baseline-'+s['edition']})
for r in rotation['orientations']:
 for k in ['portrait','actualRotation','landscapeResume']:
  s=r[k];rows.append({'file':s['screenshot'],'viewport':s['viewport'],'group':'orientation-'+k})
assert len(set(s['file'] for s in rows))==len(rows),'Screenshot paths collide'
for row in rows:
 p=root/row['file']
 if row['group'].startswith('final-'):report['afterPaths'].append(row['file'])
 if row['group'].startswith('orientation-'):report['orientationPaths'].append(row['file'])
 try:
  with Image.open(p) as im:
   im.load();rgb=im.convert('RGB');variance=ImageStat.Stat(rgb).var;hist=rgb.convert('L').histogram();total=sum(hist)
   entropy=-sum(n/total*math.log2(n/total) for n in hist if n)
   digest=sha(row['file'])
   info={'file':row['file'],'group':row['group'],'bytes':p.stat().st_size,'size':[im.width,im.height],'sha256':digest,'varianceRGB':variance,'lumaEntropyBits':entropy}
   report['images'].append(info)
   expected=[row['viewport']['width'],row['viewport']['height']]
   if info['size']!=expected:report['problems'].append({'file':row['file'],'error':'dimensions','expected':expected,'actual':info['size']})
   if info['bytes']<10000 or max(variance)<=100 or entropy<=2:report['problems'].append({'file':row['file'],'error':'blank/small image'})
   if row.get('sha256') and digest!=row['sha256']:report['problems'].append({'file':row['file'],'error':'hash mismatch'})
 except Exception as exc:report['problems'].append({'file':row['file'],'error':str(exc)})
 layout=row.get('layout',{})
 for k in ['outside','missed','hits','clipped','textClipped','intents','overflow']:
  if layout.get(k):report['problems'].append({'file':row['file'],'error':k,'details':layout[k]})
 if layout.get('handOverflow',0)>2:report['problems'].append({'file':row['file'],'error':'hand overflow'})
report['coverage']=[{'edition':c['edition'],'viewport':c['viewport'],'states':[s['state'] for s in c['shots']],'interactionPass':c['pass']} for c in final['cases']]
for width,height in [(667,375),(844,390),(1440,900)]:
 size=str(width)+'x'+str(height)
 report['beforeAfterPairs'].append({'viewport':[width,height],'baselineV18':'shots/v19-integration/before/combat-'+size+'.png','priorV19':'shots/v19-integration/after/combat-'+size+'.png','finalFolder':[s['file'] for c in final['cases'] if c['edition']=='folder' and c['viewport']=={'width':width,'height':height} for s in c['shots']],'finalSingle':[s['file'] for c in final['cases'] if c['edition']=='single' and c['viewport']=={'width':width,'height':height} for s in c['shots']]})
report['orientationPass']=len(rotation['orientations'])==2 and all(r['pass'] and r['portrait']['appInert'] and r['portrait']['attemptedInput']['before']==r['portrait']['attemptedInput']['after'] and r['actualRotation']['turnAfterInput']>r['actualRotation']['turn'] and r['actualRotation']['method'].startswith('same page') for r in rotation['orientations'])
report['isolation']={k:final[k]+rotation[k] for k in ['errors','external','failed']}
report['pass']=len(final['cases'])==6 and len(report['images'])==36 and report['orientationPass'] and not report['problems'] and not any(report['isolation'].values())
(root/'reports/v19-integration-screenshot-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'pass':report['pass'],'images':len(report['images']),'migrationCases':migration['totalCases'],'problems':report['problems'][:8]},ensure_ascii=False))
raise SystemExit(0 if report['pass'] else 1)
