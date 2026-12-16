#!/usr/bin/env python3
"""Create half-size proof sheets from the real browser screenshots."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import argparse
p = argparse.ArgumentParser()
p.add_argument('--phase', default='after', choices=['before', 'after', 'single'])
a = p.parse_args()
root = Path(__file__).resolve().parents[1]
folder = root / 'shots/v7-art'
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 12)
names = ['menu','select','map','battle','shop','event','codex']
for size in ['844x390','667x375']:
    w, h = map(int, size.split('x')); w //= 2; h //= 2
    comparison = a.phase != 'before'
    phases = ['before', a.phase] if comparison else ['before']
    sheet = Image.new('RGB', ((w+16)*len(phases)+16, (h+32)*len(names)+16), '#101d20')
    draw = ImageDraw.Draw(sheet)
    for row, name in enumerate(names):
        for col, phase in enumerate(phases):
            src = folder / phase / f'{name}-{size}.png'
            image = Image.open(src).convert('RGB').resize((w,h),Image.Resampling.LANCZOS)
            x,y=16+col*(w+16),16+row*(h+32)
            draw.text((x,y),f'{phase} / {name} / {size} @ 50%',font=font,fill='#e2c18a')
            sheet.paste(image,(x,y+20))
    sheet.save(folder/f'{a.phase}-review-{size}.png')
# Additional node/act/meta scenes at true 50% thumbnail scale.
extra=['elite','boss','battle-act2','elite-act2','boss-act2','map-act2','rest','shop-act2','event-act2','rest-act2','achievements','history']
for size in ['844x390','667x375']:
    w,h=(int(n)//2 for n in size.split('x'))
    sheet=Image.new('RGB',(2*(w+16)+16,6*(h+32)+16),'#101d20'); draw=ImageDraw.Draw(sheet)
    for i,name in enumerate(extra):
        src=folder/a.phase/f'{name}-{size}.png'
        x,y=16+(i%2)*(w+16),16+(i//2)*(h+32)
        draw.text((x,y),f'{a.phase} / {name} / {size} @ 50%',font=font,fill='#e2c18a')
        sheet.paste(Image.open(src).convert('RGB').resize((w,h),Image.Resampling.LANCZOS),(x,y+20))
    sheet.save(folder/f'{a.phase}-scenes-review-{size}.png')
    if size=='844x390':sheet.save(folder/f'{a.phase}-scenes-review.png')
if a.phase!='before':
    w,h=422,195
    sheet=Image.new('RGB',(3*(w+16)+16,3*(h+32)+16),'#101d20'); draw=ImageDraw.Draw(sheet)
    for i in range(9):
        name=f'atlas-{i+1:02d}'
        x,y=16+(i%3)*(w+16),16+(i//3)*(h+32)
        draw.text((x,y),f'{a.phase} / {name} / 108 cards @ 50%',font=font,fill='#e2c18a')
        sheet.paste(Image.open(folder/a.phase/f'{name}-844x390.png').convert('RGB').resize((w,h),Image.Resampling.LANCZOS),(x,y+20))
    sheet.save(folder/f'{a.phase}-atlas-review.png')
print(f'Created {a.phase} thumbnail review sheets under {folder}')
