"""Side by side thumbnails made only from existing captures."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import hashlib, json

root=Path('shots/v9-art')
font=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',13,index=2)
labels=['地图','烬市','奇遇','歇脚','淬炼','奖励','图鉴','手牌','手牌近景','地图 II','奇遇 II','升级','条目','遗物']
names='map shop event rest temper reward codex hand close-hand map2 event2 upgrade detail relics'.split()
records={}
for w,h in [(844,390),(667,375)]:
    size=f'{w}x{h}'
    for start,stop,suffix in [(0,4,'scenes'),(4,9,'cards'),(9,14,'extra')]:
        width=390
        heights=[round((136 if name=='close-hand' else h)*width/w) for name in names[start:stop]]
        canvas=Image.new('RGB',(2*width+28,sum(heights)+34*len(heights)+10),'#0b1c22')
        draw=ImageDraw.Draw(canvas)
        y=0
        for idx,hh in enumerate(heights,start):
            for col,version in enumerate(['before','after']):
                x=10+col*(width+8)
                draw.text((x+3,y+5),f'{"v8" if not col else "v9"}   /   {labels[idx]}    {size}',font=font,fill='#d3cec2' if not col else '#ffce82')
                src=root/version/(names[idx]+'-'+size+'.png')
                with Image.open(src) as im:
                    assert im.size==(w,136 if names[idx]=='close-hand' else h)
                    canvas.paste(im.resize((width,hh),Image.Resampling.LANCZOS),(x,y+31))
                records[str(src)]=hashlib.sha256(src.read_bytes()).hexdigest()
            y+=hh+34
        canvas.save(root/f'compare-{size}-{suffix}.png')
assert len(records)==56
print('56 captures / 6 sheets')
Path('reports/v9-art-shots.json').write_text(json.dumps(records,indent=2)+'\n')
