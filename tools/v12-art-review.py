"""Verify the captured PNGs and make side-by-side reviews from them."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import hashlib
import json

base = Path('shots/v12-art')
out = base / 'compare'
out.mkdir(exist_ok=True)
images = {}
for edition, count in [('before',40), ('after',47)]:
    shots = json.loads(Path(f'reports/v12-art-{edition}.json').read_text())
    assert not (shots['errors'] or shots['external'] or shots['failed'] or shots.get('error'))
    assert len(shots['shots']) == count and shots['rotation'] and shots['resume']
    for row in shots['shots']:
        path = Path(row['file'])
        assert hashlib.sha256(path.read_bytes()).hexdigest() == row['sha256']
        with Image.open(path) as im:
            assert im.size == (row['viewport']['width'], row['viewport']['height'])
        images[edition, row['viewport']['width'],row['name']] = path

title = ImageFont.truetype('DejaVuSerif.ttf', 18)
def sheet(path, pairs, w, h, labels=('V11','V12 ART')):
    page = Image.new('RGB',(w*2+30,50+(h+10)*len(pairs)), '#0c1b22')
    draw = ImageDraw.Draw(page)
    for i, lab in enumerate(labels):
        draw.text((10+i*(w+10),12),lab,fill='#f9d28a',font=title)
    for j, pair in enumerate(pairs):
        for i, key in enumerate(pair):
            x,y = 10+i*(w+10), 46+j*(h+10)
            with Image.open(images[key]) as im:
                im.thumbnail((w,h),Image.Resampling.LANCZOS)
                page.paste(im,(x+(w-im.width)//2,y+(h-im.height)//2))
    page.save(path,quality=92,subsampling=0)

for width,height in [(667,375),(844,390),(1440,900)]:
    w = min(width,640)
    h = round(w*height/width)
    for k,group in enumerate(['menu combat hand2 reward','chest shop map map2','codex relics achievements','victory defeat']):
        sheet(out/f'{width}-{k+1}.jpg',[[('before',width,name),('after',width,name)] for name in group.split()],w,h)
    sheet(out/f'{width}-5.jpg',[[('after',width,'event2'),('after',width,'bestiary')]],w,h,('V12 ART    /    EVENT','V12 ART    /    BESTIARY'))
    for k, group in enumerate(['menu combat hand2 reward chest shop map map2','codex relics achievements victory defeat bestiary event2']):
        names=group.split()
        sheet(base/f'after/review-{width}-{k}.jpg',[[('after',width,n) for n in names[j:j+2]] for j in range(0,len(names),2)],w,h,('V12 ART    /    '+str(width),''))
sheet(out/'390.jpg',[[('before',390,'combat'),('after',390,'combat')]],390,844)
sheet(out/'highlights.jpg',[[('before',844,n),('after',844,n)] for n in ['hand2','reward','chest','map2','victory']],844,390)
print(len(images),'verified')
