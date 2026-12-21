"""Assert v17 art screenshot coverage and computed layout evidence without viewing images."""
import hashlib, json, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
reports=ROOT/'reports'
shot_file=ROOT/(sys.argv[1] if len(sys.argv)>1 else 'reports/v17-art-after.json')
pixel_file=ROOT/(sys.argv[2] if len(sys.argv)>2 else 'reports/v17-art-after-pixel-audit.json')
output_file=ROOT/(sys.argv[3] if len(sys.argv)>3 else 'reports/v17-art-after-programmatic-audit.json')
report={'created':__import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat(),'method':'JSON geometry and Pillow pixel statistics only; no screenshot displayed or attached','checks':{},'failures':[]}
def load(path):
    if not path.exists():
        report['failures'].append(f'missing {path.relative_to(ROOT)}'); return {}
    return json.loads(path.read_text())
shots=load(shot_file); pixels=load(pixel_file)
rows=[s for s in shots.get('shots',[]) if s.get('edition')=='after']
expected={(w,n) for w in (667,844,1440) for n in ('menu','combat','hand','hand2','boss','boss2','trio','map','map2','interlude','event','event2','shop','reward','victory','defeat')}
expected|={(390,'combat'),(390,'resumed')}
found={(s.get('viewport',{}).get('width') if s.get('name')!='resumed' else 390,s.get('name')) for s in rows}
missing=sorted(expected-found)
report['checks']['shotCoverage']={'expected':len(expected),'found':len(found),'missing':missing,'pass':not missing and len(rows)==len(expected)}
if missing or len(rows)!=len(expected): report['failures'].append('after screenshot coverage mismatch')
geometry=[]
for s in rows:
    layout=s.get('layout') or {}
    problems={'outside':layout.get('outside',[]),'hits':layout.get('hits',[]),'overflow':layout.get('overflow',[])}
    if not layout or not layout.get('checked') or any(problems.values()): geometry.append({'name':s.get('name'),'viewport':s.get('viewport'),'checked':layout.get('checked',0),**problems})
    p=ROOT/s.get('file','')
    if not p.is_file() or p.stat().st_size<=10000: geometry.append({'name':s.get('name'),'missingOrSmall':s.get('file')})
    elif hashlib.sha256(p.read_bytes()).hexdigest()!=s.get('sha256'): geometry.append({'name':s.get('name'),'hashMismatch':s.get('file')})
report['checks']['geometryAndFiles']={'checkedScreens':len(rows),'failures':geometry,'pass':len(rows)>0 and not geometry}
if geometry: report['failures'].append('layout bounds/hit/overflow or screenshot integrity check failed')
shot_prefix=(rows[0].get('file','').split('/after/')[0]+'/after/') if rows else 'shots/v17-art/after/'
pixel_rows=[r for r in pixels.get('shots',[]) if r.get('file','').startswith(shot_prefix)]
bad_pixels=[{'file':r.get('file'),'bytes':r.get('bytes'),'dimensions':[r.get('width'),r.get('height')],'varianceRGB':r.get('varianceRGB'),'entropy':r.get('lumaEntropyBits')} for r in pixel_rows if not r.get('nonblank')]
report['checks']['pixelDecode']={'afterImages':len(pixel_rows),'bad':bad_pixels,'pass':len(pixel_rows)==len(expected) and not bad_pixels}
if len(pixel_rows)!=len(expected) or bad_pixels: report['failures'].append('after image pixel decode/blank check failed')
report['checks']['browserIsolation']={'pageErrors':shots.get('errors',[]),'externalRequests':shots.get('external',[]),'failedRequests':shots.get('failed',[]),'portraitBlocked':shots.get('portraitBlocked') is True,'rotation':shots.get('rotation') is True,'resume':shots.get('resume') is True}
iso=report['checks']['browserIsolation']
iso['pass']=not iso['pageErrors'] and not iso['externalRequests'] and not iso['failedRequests'] and iso['portraitBlocked'] and iso['rotation'] and iso['resume']
if not iso['pass']: report['failures'].append('offline/page-error/portrait rotation assertion failed')
report['checks']['sha256Input']=shots.get('sha256')
report['checks']['costlyComputedEffects']={'samples':sum(len((s.get('layout') or {}).get('costly',[])) for s in rows),'records':[{'name':s.get('name'),'viewport':s.get('viewport'),'effects':(s.get('layout') or {}).get('costly',[])} for s in rows if (s.get('layout') or {}).get('costly')]}
report['pass']=not report['failures']
output_file.write_text(json.dumps(report,indent=2)+chr(10))
print(json.dumps({'report':str(output_file.relative_to(ROOT)),'pass':report['pass'],'coverage':len(rows),'geometryFailures':len(geometry),'pixelFailures':len(bad_pixels),'isolationPass':iso['pass']}))
raise SystemExit(0 if report['pass'] else 1)
