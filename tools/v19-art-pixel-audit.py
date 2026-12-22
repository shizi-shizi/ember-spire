"""Audit v19 art screenshots numerically; never display or export previews."""
import json, math, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
ROOT=Path(__file__).resolve().parents[1]
edition=sys.argv[1] if len(sys.argv)>1 else 'before'
if edition not in ('before','after'): raise SystemExit('edition must be before or after')
shot_dir=ROOT/'shots/v19-art'/edition
source=ROOT/'reports'/('v19-art-'+edition+'.json')
capture=json.loads(source.read_text()) if source.exists() else {'shots':[]}
by_file={Path(x.get('file','')).as_posix():x for x in capture.get('shots',[])}
rows=[]
for path in sorted(shot_dir.glob('*.png')):
    rel=path.relative_to(ROOT).as_posix()
    with Image.open(path) as image:
        image.load(); rgb=image.convert('RGB'); stat=ImageStat.Stat(rgb)
        hist=rgb.convert('L').histogram(); total=sum(hist)
        entropy=-sum((n/total)*math.log2(n/total) for n in hist if n)
        expected=(844,390) if path.name=='resumed-390.png' else (390,844) if path.name=='combat-390.png' else (667,375) if '-667.png' in path.name else (844,390) if '-844.png' in path.name else (1440,900) if '-1440.png' in path.name else None
        item={'file':rel,'bytes':path.stat().st_size,'dimensions':[image.width,image.height],
              'expectedDimensions':list(expected) if expected else None,
              'varianceRGB':[round(x,2) for x in stat.var],
              'meanRGB':[round(x,2) for x in stat.mean],
              'lumaEntropyBits':round(entropy,4),
              'nonblank':path.stat().st_size>10000 and max(stat.var)>100 and entropy>2,
              'dimensionsPass':expected is not None and image.size==expected}
        shot=by_file.get(rel) or next((v for k,v in by_file.items() if Path(k)==Path(rel)),None)
        if shot:
            layout=shot.get('layout',{})
            item['geometry']={'checked':layout.get('checked',0),'outside':layout.get('outside',[]),
                              'hitObstructions':layout.get('hits',[]),'overflow':layout.get('overflow',[]),
                              'actors':layout.get('actors',[]),'costly':layout.get('costly',[])}
            if shot.get('interaction') is not None: item['interaction']=shot['interaction']
        base=ROOT/'shots/v19-art/before'/path.name
        if edition=='after' and base.exists():
            with Image.open(base) as old:
                if old.size==rgb.size:
                    diff=ImageChops.difference(old.convert('RGB'),rgb)
                    item['beforeDifferenceMeanRGB']=[round(x,3) for x in ImageStat.Stat(diff).mean]
        rows.append(item)
expected_horizontal={'667x375':0,'844x390':0,'1440x900':0}
for item in rows:
    w,h=item['dimensions']
    if (w,h)==(667,375): expected_horizontal['667x375']+=1
    if (w,h)==(844,390): expected_horizontal['844x390']+=1
    if (w,h)==(1440,900): expected_horizontal['1440x900']+=1
portrait=sum(1 for x in rows if x['dimensions']==[390,844])
browser_clean=not capture.get('errors') and not capture.get('external') and not capture.get('failed')
layout_clean=all(not x.get('geometry',{}).get('outside') and not x.get('geometry',{}).get('hitObstructions') and not x.get('geometry',{}).get('overflow') for x in rows)
report={'created':'2026-12-22','edition':edition,
        'method':'Pillow decode, dimensions, bytes, per-channel variance, luma entropy and captured DOM geometry/computed style; no screenshot opened or attached',
        'coverage':{'horizontalFilesByViewport':expected_horizontal,'portrait390x844':portrait,'shots':len(rows)},
        'browser':{'errors':capture.get('errors',[]),'externalRequests':capture.get('external',[]),'failedRequests':capture.get('failed',[])},
        'checks':{'coverage':len(rows)>=4 and all(expected_horizontal.values()) and portrait>=1,
                  'nonblankAndSized':all(x['nonblank'] and x['dimensionsPass'] for x in rows),
                  'browserClean':browser_clean,'geometryClean':layout_clean},
        'shots':rows}
codex=[x.get('interaction') for x in rows if x.get('interaction') is not None]
report['checks']['codexNavigation']=edition!='after' or (len(codex)>=3 and all(x.get('navInsideHeader') and x.get('navVisible') and not x.get('horizontalOverflow') and x.get('navRect',{}).get('width',0)>0 and x.get('navRect',{}).get('height',0)>0 for x in codex))
report['pass']=bool(rows) and all(report['checks'].values())
out=ROOT/'reports'/('v19-art-'+edition+'-audit.json')
out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'report':out.relative_to(ROOT).as_posix(),'shots':len(rows),'coverage':report['coverage'],'checks':report['checks'],'pass':report['pass']}))
