"""Rebuild the original v12 plates. Run from the lane root with Python 3 + Pillow."""
import base64
import hashlib
import io
import math
import json
import random
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw, ImageFilter

manifest = Path('assets/manifest.json')
data = json.loads(manifest.read_text())
rng = random.Random(1203)


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def register(file, title, source=None, technique=None):
    entry = dict(id=file.with_suffix('').as_posix()[7:].replace('/', '.'), path=str(file),
                 purpose=title, version='12.0.0', author='Ember Spire project',
                 license='original-project-art', sha256=digest(file), bytes=file.stat().st_size, source='tools/v12-art.py')
    if source:
        ref = next(a for a in data['assets'] if a['path'] == str(source))
        entry.update(derivedFrom=str(source), sourceSHA256=digest(source), dimensions=[416,832], technique=technique, license=ref['license'])
    data['assets'] = [a for a in data['assets'] if a['path'] != str(file)]
    data['assets'].append(entry)


def plate(folder, name, title, w, h, body, source=None, technique=None):
    file = Path('assets') / folder / 'v12' / (name + '.svg')
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><title>{title}</title>{body}</svg>\n')
    register(file, title, source, technique)


def path(d, fill, edge='none', width=2):
    return f'<path d="{d}" fill="{fill}" stroke="{edge}" stroke-width="{width}" stroke-linejoin="round"/>'


def gradient(kind, colors):
    return f'<linearGradient id="{kind}" x2=".3" y2="1">' + ''.join(
        f'<stop offset="{i/(len(colors)-1):.2f}" stop-color="#{c}"/>' for i, c in enumerate(colors)) + '</linearGradient>'


def sparks(count, x, y):
    return '<path fill="#ffd591" d="' + ''.join(f'M{rng.randrange(x)} {rng.randrange(y)}l3-5-1 6z' for _ in range(count)) + '"/>'


defs = ('<defs>' + gradient('brass', ['fff4bd','db9d53','70331d','ffc676'])
        + gradient('steel',['f9e9b2','83b7ae','254249','0b202a'])
        + gradient('red',['e38447','8b3723','311b20'])
        + '<radialGradient id="sun"><stop stop-color="#ffdc80"/><stop offset=".44" stop-color="#dc6531" stop-opacity=".69"/><stop offset="1" stop-color="#882e13" stop-opacity="0"/></radialGradient></defs>')
gold, metal, red = ('url(#'+k+')' for k in ['brass','steel','red'])
ink, light = '#0a191e', '#ffdd8e'
fire = path('M124 114Q92 105 110 73L116 86Q132 66 126 49Q153 70 146 89L154 75Q162 105 133 114Z','#fa792e',ink,3)
fire += path('M124 110Q113 102 127 87L132 95L139 78Q152 109 124 110','#fff3b2')
flute = path('M38 130L169 42L218 31L189 65L68 135Z',metal,ink,4)
flute += path('M73 128L218 31L177 68Z','#ffe7a8') + path('M56 87L74 96L105 135L80 131Z',gold,ink,3)
arcs = ''.join(f'<path transform="rotate({i*120} 130 84)" d="M83 93A48 48 0 0 1 153 43L146 31L171 52L143 59L152 52A43 43 0 0 0 83 93" fill="#ffdb8e" stroke="#692d1f"/>' for i in range(3))
gate = path('M62 140V70L45 57L96 60L131 35L170 62L215 56L196 72V144Z',metal,ink,4)
gate += path('M47 57L85 67L132 47L175 66L213 56L183 80L134 68L83 80Z',gold,ink,3)
gate += path('M99 139V98Q132 61 164 98V139Z',ink,light,3)
plates = {
    'kilnscript': ('窑心铭 · 三环篆火',path('M130 25L189 84L130 143L71 84Z',red,ink,4)+arcs+fire),
    'ashrake': ('拾薪断 · 破薪',path('M0 129L164 40L110 88L224 57L91 126L152 119L7 172Z',red)+flute+path('M182 96L196 76L204 82ZM83 77L90 49L98 66ZM138 120L169 96L164 109Z',light)),
    'kilnveil': ('回炉成垒 · 炉关',gate+'<g transform="translate(37 41) scale(.72)">'+fire+'</g>'),
    'emberstrike': ('烬潮穿炉 · 潮刃',path('M1 98Q80 131 121 78L93 83L202 27L181 62L230 39L170 108L176 96Q108 168 1 98',red,ink,3)+path('M13 107Q130 135 191 42L174 81L204 65Q134 155 13 107',light)+fire),
    'cinderward': ('余烬折甲 · 迸裂',path('M66 51L132 31L117 81L136 83L108 133Q69 112 66 51M151 30L202 51Q194 117 122 142L157 77L134 72Z',metal,light,4)+path('M132 29L147 16L127 71L150 80L108 148L134 85L115 80Z',light))
}
for key, (title, glyph) in plates.items():
    ridge = 'M0 108' + ''.join(f'L{x} {rng.randrange(62,108)}' for x in range(0,251,10)) + 'V180H0Z'
    sky = '<rect width="240" height="180" fill="#18343b"/><circle cx="129" cy="86" r="106" fill="url(#sun)"/>'
    sky += path(ridge,'#17272a')+path('M0 125L76 101L113 127L175 117L240 94V180H0Z',ink)
    sky += '<circle cx="130" cy="84" r="64" fill="none" stroke="#ffce7a" stroke-opacity=".53" stroke-dasharray="19 3 2 3"/>'
    plate('cards',key,title,240,180,defs+sky+glyph+sparks(22,240,150))

stamps = {
    'embersieve': ('余烬回环','M25 10A12 12 0 1 0 27 20M25 3V11H17M16 9L12 18L16 23L20 18Z'),
    'retortseal': ('回薪扣','M16 2L29 16L16 30L3 16Z M11 16L16 10L21 16L16 22ZM2 16H9M23 16H30'),
    'ironloom': ('铸誓机','M4 6H28M4 26H28M7 3V29M25 3V29M8 9L24 23M24 9L8 23'),
    'venompress': ('百毒瓮','M6 4H26L18 11V15Q30 26 16 29Q2 26 14 15V11ZM12 22H20'),
    'phoenixquill': ('还魂笔','M3 29L20 12M8 23Q2 7 29 3L26 12L19 16H25Q21 24 8 23Z')
}
for key,(label,d) in stamps.items():
    plate('icons',key,label,32,32,path(d,'none','#ffd792',3))

# The lantern coffer. Rivets and brasswork follow the same vanishing lines.
coffer = '<ellipse cx="161" cy="199" rx="123" ry="18" fill="#06141b" opacity=".84"/>'
coffer += '<circle cx="160" cy="110" r="156" fill="url(#sun)"/>'
coffer += '<defs><linearGradient id="rays" x2="0" y2="1"><stop stop-color="#ffe9a1" stop-opacity="0"/><stop offset="1" stop-color="#ffe9a1" stop-opacity=".25"/></linearGradient></defs>'
for x in [76,112,200,235]:
    coffer += path(f'M{130+x//5} 137L{x-31} 0L{x+14} 0Z','url(#rays)')
coffer += path('M54 105L209 121L270 92L265 183L207 208L61 191Z',red,ink,5)
coffer += path('M209 121L270 92L265 183L207 208Z','#132028',gold,4)
coffer += path('M54 101Q48 55 112 46L230 56Q264 57 273 95L210 121Z',red,ink,6)
coffer += path('M54 101L210 121Q210 62 237 56L108 46Q53 48 54 101Z',metal,gold,4)
coffer += path('M62 97L210 116L209 104L68 87M63 151L207 170V180L63 163Z',ink)
for x in [75,178]:
    y = 104+int((x-75)*.12)
    coffer += path(f'M{x} {y+87}l-3-89q1-42 34-55l19 2q-33 18-36 55l1 89Z',gold,ink)
    for dy in [-25,18,68]:
        coffer += f'<circle cx="{x+6}" cy="{y+dy}" r="3.7" fill="#f2c375" stroke="#46281d" stroke-width="2"/>'
coffer += path('M50 101L208 120L274 94L275 104L210 133L52 113Z','#ffbd53','#9e4520',4)
coffer += path('M52 104L209 124L272 99','none','#fffbd2',5)
coffer += path('M132 97L161 133L132 171L102 132Z',gold,ink,4)+path('M132 109L151 133L132 157L112 132Z',ink)
coffer += '<g transform="translate(83 101) scale(.37)">'+fire+'</g>'
coffer += path('M59 181L208 197L266 173V182L208 208L59 192Z',gold,ink)
plate('scenes','coffer','灯匣 · 炉心未熄',320,240,defs+coffer+sparks(36,320,164))

# Water, broken slate and a few reeds sit in front of the lowest edge of the figure.
bank = path('M0 53L63 50L74 39L128 49L179 43L226 48L274 33L307 47L360 50V60H0Z','#08191ee6')
bank += path('M55 51L79 39L117 48L75 44ZM216 49L270 33L303 43L268 38Z','#71908a')
for start in [47,72,104,269,293]:
    for i in range(7):
        x,y = rng.randint(-30,31),rng.randint(9,39)
        bank += path(f'M{start} 55q0-{y//2} {x}-{y}q{-x+3} {y//2} 4 {y}',ink)
plate('scenes','shore','渡口 · 前景芦石',360,60,bank)

# Adapt the project's kiln armour. Render enamel, a woven ash hat and a hanging cord at source scale.
source = Path('assets/portraits-ai/kiln.webp')
base = Image.open(source).convert('RGBA')
grade = ImageOps.colorize(base.convert('L'), '#03111b','#ffcd8a','#437373',midpoint=95).convert('RGBA')
grade.putalpha(base.getchannel('A'))
im = Image.blend(base,grade,.60)
# A soft oval restores the ungraded fire, avoiding a rectangular mask.
window = Image.new('L', im.size)
ImageDraw.Draw(window).ellipse((79,48,301,197),fill=255)
im.paste(base,mask=window.filter(ImageFilter.GaussianBlur(15)))
layer = Image.new('RGBA', im.size)
draw = ImageDraw.Draw(layer)
draw.ellipse((57,76,349,155), fill='#040e17b5')
shade = layer.filter(ImageFilter.GaussianBlur(12))
shade.putalpha(Image.composite(shade.getchannel('A'),Image.new('L',im.size),im.getchannel('A')))
im = Image.alpha_composite(im,shade)

# Woven conical hat lit from the left with a reflected orange glow under its rim.
layer = Image.new('RGBA', im.size)
draw = ImageDraw.Draw(layer)
def brim(t):
    return 19+379*t, 122+32*t-116*t*(1-t)

def straw(t, h):
    x,y=brim(t)
    return 175+(x-175)*h, 16+(y-16)*h+15*h*(1-h)

draw.polygon([(19,122),(135,138),(398,154),(172,18)],fill='#221918')
for i in range(190):
    t=i/189
    warm=math.exp(-((t-.18)*3.8)**2)
    lum=rng.randrange(-19,16)
    color=(int(40+96*warm)+lum, int(53+53*warm)+lum, int(54+9*warm)+lum)
    draw.line([straw(t,j/10) for j in range(11)],fill=color,width=3)
    draw.line([straw(t,.82),straw(t,1)],fill='#34241ed5',width=1)
for h in [.24,.29,.58,.93,.995]:
    points=[straw(j/100,h) for j in range(101)]
    draw.line(points,fill='#1d1b15',width=4)
    draw.line([(x,y-2) for x,y in points],fill='#ad8855',width=1)
draw.line([brim(j/100) for j in range(101)],fill='#be7b3c',width=4)
draw.line([brim(j/100) for j in range(14,69)],fill='#ffda89',width=2)
draw.line([straw(0,j/10) for j in range(11)],fill='#f1c479',width=3)
draw.line([straw(1,j/10) for j in range(11)],fill='#82968a',width=2)
draw.ellipse((165,10,189,25),fill='#3c2c1a',outline='#b1894b',width=3)
# A braided sash follows the bend of the breastplate.
def cord(t):
    return 59+311*t, 385-28*t-152*t*t

for dx,dy,width,color in [(2,9,23,'#090d10bb'),(0,0,20,'#1e1c19'),(0,0,16,'#733619')]:
    draw.line([(x+dx,y+dy) for x,y in (cord(j/100) for j in range(101))],fill=color,width=width)
for i in range(50):
    t=i/50
    x,y=cord(t)
    draw.line([(x,y-6),(x+1+5*t,y+6-t*5)],fill=rng.choice(['#a76e32','#aa4d27','#803b20']),width=6)
    draw.line([(x-1,y-6),(x+3*t,y+1)],fill=rng.choice(['#e89748','#ddaf60','#a8793e']),width=2)
for x,y in [cord(.19),cord(.77),(334,128)]:
    draw.polygon([(x-8,y),(x+14,y),(x+9,y+78),(x-18,y+87)],fill='#100e0ace')
    draw.polygon([(x-9,y),(x+11,y),(x+3,y+77),(x-8,y+68),(x-23,y+79)],fill='#812d17',outline='#bf8642',width=2)
    draw.line([(x+4,y+6),(x-5,y+28),(x+3,y+34),(x-10,y+59)],fill='#edaf53',width=3)
    draw.line([(x-9,y+18),(x+7,y+23)],fill='#f7bc66',width=2)
    draw.ellipse((x-4,y-4,x+6,y+6),fill='#411f15',outline='#dfa35c',width=2)
# Hide the old helmet crown above the sloping bamboo weave.
cutout=Image.new('L',im.size)
ImageDraw.Draw(cutout).polygon([(0,130),(175,22),(415,164),(415,832),(0,832)],fill=255)
im=Image.composite(im,Image.new('RGBA',im.size),cutout.filter(ImageFilter.GaussianBlur(2)))
im=Image.alpha_composite(im,layer)
# Resolve the woven edges and the coat of mail together at display scale.
buf = io.BytesIO()
im.resize((176,352), Image.Resampling.LANCZOS).save(buf,'WEBP',quality=77,method=6)
raster = base64.b64encode(buf.getvalue()).decode('ascii')
soldier = f'<image href="data:image/webp;base64,{raster}" width="416" height="832"/>'
plate('actors','cinderwinder','搬灰窑卒 · 斗笠、炉绳与朱符',416,832,soldier,source,
      'Pillow relighting, procedural straw, braided sash and talismans composited into embedded 176x352 WebP')
data['artRevision'] = '12.0.0-art-r3'
data['assetCount'] = len(data['assets'])
manifest.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
