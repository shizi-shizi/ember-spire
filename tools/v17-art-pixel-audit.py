"""Inspect screenshot evidence numerically; never display or export image previews."""
import json, math, sys
from pathlib import Path
from PIL import Image, ImageStat, ImageChops
ROOT = Path(__file__).resolve().parents[1]
shot_root=ROOT/(sys.argv[2] if len(sys.argv)>2 else 'shots/v17-art')
rows=[]
for path in sorted(shot_root.rglob('*.png')):
    with Image.open(path) as image:
        image.load()
        rgb=image.convert('RGB'); stats=ImageStat.Stat(rgb)
        histogram=rgb.convert('L').histogram(); total=sum(histogram)
        entropy=-sum((count/total)*math.log2(count/total) for count in histogram if count)
        row={'file':str(path.relative_to(ROOT)), 'bytes':path.stat().st_size,
             'width':image.width,'height':image.height,'varianceRGB':stats.var,
             'meanRGB':stats.mean,'lumaEntropyBits':entropy,
             'nonblank':max(stats.var)>100 and entropy>2 and path.stat().st_size>10000}
        before=shot_root/'before'/path.name
        if path.parent.name.startswith('after') and before.exists():
            with Image.open(before) as base:
                if base.size==rgb.size:
                    diff=ImageChops.difference(base.convert('RGB'),rgb)
                    row['beforeDifferenceMeanRGB']=ImageStat.Stat(diff).mean
                    row['beforeDifferenceBounds']=diff.getbbox()
        rows.append(row)
report={'method':'Pillow decode, dimensions, byte size, per-channel variance and luma entropy; no images viewed',
        'visualReview':'PENDING supervisor integration; numerical checks do not establish visual quality',
        'shots':rows,'pass':bool(rows) and all(row['nonblank'] for row in rows)}
out=ROOT/(sys.argv[1] if len(sys.argv)>1 else 'reports/v17-art-pixel-audit.json')
out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'report':str(out.relative_to(ROOT)),'count':len(rows),'pass':report['pass']}))
