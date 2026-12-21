"""Programmatic PNG audit only; screenshots are never opened into model context."""
import json, math, sys
from pathlib import Path
from PIL import Image, ImageStat

ROOT=Path(__file__).resolve().parents[1]
phase=sys.argv[1] if len(sys.argv)>1 else 'before'
rows=[]
for path in sorted((ROOT/'shots'/'v17-audio'/phase).glob('*.png')):
    with Image.open(path) as image:
        image.load(); rgb=image.convert('RGB'); stats=ImageStat.Stat(rgb)
        histogram=rgb.convert('L').histogram(); total=sum(histogram)
        entropy=-sum((count/total)*math.log2(count/total) for count in histogram if count)
        rows.append({'file':str(path.relative_to(ROOT)),'bytes':path.stat().st_size,
                     'width':image.width,'height':image.height,'varianceRGB':stats.var,
                     'meanRGB':stats.mean,'lumaEntropyBits':entropy,
                     'nonblank':max(stats.var)>100 and entropy>2 and path.stat().st_size>10000})
expected={(667,375),(844,390),(1440,900),(390,844)}
sizes={(r['width'],r['height']) for r in rows if r['file'].endswith('.png')}
report={'test':'v17-audio-pixel-audit','phase':phase,
        'method':'Pillow PNG decode, dimensions, byte size, RGB variance and luma entropy; no image viewing',
        'visualReview':'PENDING supervisor review; numerical evidence is not a visual-quality claim',
        'shots':rows,'pass':len(rows)>=4 and expected.issubset(sizes) and all(r['nonblank'] for r in rows)}
out=ROOT/(sys.argv[2] if len(sys.argv)>2 else 'reports/v17-audio-'+phase+'-pixel-audit.json')
out.write_text(json.dumps(report,indent=2)+chr(10))
print(json.dumps({'report':str(out.relative_to(ROOT)),'count':len(rows),'sizes':sorted(sizes),'pass':report['pass']}))
if not report['pass']: raise SystemExit(1)
