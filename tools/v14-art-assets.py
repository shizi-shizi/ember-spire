"""Local, reproducible pulse-cycle art. Run from the lane root."""
import base64, hashlib, io, json, math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from xml.etree import ElementTree

manifest = Path('assets/manifest.json')
catalog = json.loads(manifest.read_text())
version = '14.0.0-art'
catalog['assets'] = [a for a in catalog['assets'] if a['version'] != version]
catalog['artRevision'] = version+'-r1'

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def paint(folder, key, title, size, body, base=None):
    w,h=size
    asset=Path('assets',folder,'v14',key+'.svg')
    asset.parent.mkdir(exist_ok=True)
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'+body+'</svg>'
    ElementTree.fromstring(svg)
    asset.write_text(svg)
    info=dict(id=f'{folder}.v14.{key}',path=str(asset),purpose=title,version=version,
              author='Ember Spire project',license='original-project-art',sha256=digest(asset),
              bytes=asset.stat().st_size,dimensions=[w,h],source='tools/v14-art-assets.py',
              technique='Original vector paths and deterministic engraving')
    if base:
        info.update(derivedFrom=str(base),sourceSHA256=digest(base),technique='Project portrait, Pillow recolour, drawn costume and lighting, embedded WebP')
    catalog['assets'].append(info)

ink='#091a21'
gold='#ffc570'
ivory='#fff2bd'
red='#cd4120'
cold='#94d1c3'
def line(d, color=gold, width=2):
    return f'<path fill="none" stroke="{color}" stroke-width="{width}" d="{d}"/>'
def cut(d, fill, border='',width=2):
    rim=f' stroke="{border}" stroke-width="{width}"' if border else ''
    return f'<path fill="{fill}"{rim} d="{d}"/>'
def ring(x,y,r,color=gold,w=2,fill='none',dash=''):
    pattern=f' stroke-dasharray="{dash}"' if dash else ''
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{color}" stroke-width="{w}"{pattern}/>'
def tint(name,colors,kind='linear'):
    stops=''.join(f'<stop offset="{round(i/(len(colors)-1),2)}" stop-color="{c}"/>' for i,c in enumerate(colors))
    return f'<{kind}Gradient id="{name}">{stops}</{kind}Gradient>'
metal=tint('m',['#67321d',ivory,'#cc7838',gold,'#8e4322'])
brass='url(#m)'
bell=ring(32,12,7,gold,5)+ring(32,50,7,ink,3,'#fc5e21')+cut('M5 47C21 35 9 14 32 14S43 35 59 47Z',brass,ink,3)+cut('M15 42Q22 34 22 26L32 37 42 26Q42 34 49 42Z',ink)+line('M6 48H58',ivory,4)
core=cut('M31 3L57 15 60 42 35 61 8 50 4 23Z',ink,gold,4)+cut('M35 8C38 22 12 29 24 48Q34 58 49 41L43 21 38 28Z','#ff6529')+cut('M31 51Q24 44 36 31L41 44 36 51Z',ivory)+line('M5 22L18 25M58 40L47 39',gold,4)
dial=ring(32,32,26,brass,6,ink)+ring(32,32,18,cold,5,'none','2 5')+cut('M13 50L26 26 52 12 38 38Z',gold)+cut('M13 50L32 32 38 38Z',red)+ring(32,32,4,ink,2,ivory)
for key,title,body in [('pulsebell','脉鸣铃',bell),('loopcinder','回环炭芯',core),('ashdial','灰脉刻盘',dial)]:
    paint('icons',key,title,(64,64),metal+body)

def flakes(seed,w,h,n):
    rng=random.Random(seed)
    return cut(''.join(f'M{rng.randrange(w)} {rng.randrange(h)}l{rng.randrange(2,8)} -4 -2 4z' for _ in range(n)),gold)

def panel(key,title,body,cool=False):
    flare=tint('f',[ivory,'#ed863c','#893119',ink] if not cool else [gold,'#518783','#23505a',ink],'radial')
    horizon=cut('M0 0H320V168H0Z','url(#f)')+cut('M0 81L40 103 88 79 157 144 236 91 268 110 320 54V168H0Z','#10252b')
    peaks=cut('M0 98L37 125 58 111 114 155 217 140 274 115 293 121 320 94V168H0Z',ink)
    etch=ring(160,99,74,'#dd9b55',1)+ring(160,99,69,'#d4944b',5,'none','1 8')
    paint('cards',key,title,(320,168),metal+flare+horizon+peaks+etch+flakes(key,320,158,20)+body)

# The crossing strand passes over the under-strand only at the central knot.
knot=''
for curve,col in [('M-5 73C87 147 86 50 160 94S240 120 331 49',gold),('M-8 122C85 50 95 138 160 94S249 64 325 105',red),('M114 78Q133 77 160 94T205 112',gold)]:
    knot+=line(curve,ink,23)+line(curve,col,15)+line(curve,ivory,3)
knot+=cut('M160 42L184 92 160 146 136 92Z',ink,ivory,4)+cut('M160 61L176 93 160 132 144 93Z',red)+cut('M160 79L168 94 160 111 152 94Z',ivory)
panel('pulsebraid','脉火编绳 · 双股缚火',knot,True)
blade=cut('M222 122C146 187 65 109 129 52Q111 72 123 80C150 14 232 34 227 87L200 82C205 38 124 66 171 117L158 91 186 106 305 54 216 120Z',red,ink,6)
blade+=cut('M219 85C211 15 88 62 157 127C114 59 210 41 208 88ZM52 143L180 95 167 113 281 68 181 128 189 112Z',ivory)
blade+=line('M32 135L106 107M57 149L137 119M202 137L278 92',gold,3)
panel('loopflare','环焰回声 · 破环弧刃',blade)
orbit=cut('M160 36L213 62 202 113 160 152 118 113 107 62Z',ink,brass,6)+cut('M160 48L198 68 189 106 160 136 131 106 123 68Z','#36615e',cold,3)
orbit+=cut('M160 53L186 90 160 130 136 90Z',ink)+cut('M160 66L171 89 160 116 149 89Z',ivory)
orbit+=line('M103 85C-68 208 364 51 211 69',ink,16)+line('M103 85C-68 208 364 51 211 69',gold,9)+cut('M189 77L217 54 224 75Z',ivory)
panel('cinderorbit','灰烬回轨 · 星轨圆盾',orbit,True)
leaf=cut('M91 49L171 62 224 39 220 119 164 148 92 127Z',brass,ink,6)+cut('M104 60L162 74 160 135 103 117ZM174 73L214 54 209 111 171 132Z',ivory)
leaf+=line('M114 79L150 89M113 93L145 101M181 83L204 72M180 95L201 85',ink,4)
leaf+=cut('M53 139Q126 134 194 26L200 53 181 58 196 60 151 101 155 88Q133 125 53 139Z',red,ink,3)+line('M57 138Q128 125 184 59',gold,4)
panel('ashloop','灰环借页 · 朱羽翻书',leaf)

# Event vignettes. Both sources have a die-cut silhouette against the existing lake.
def vignette(key,title,subject):
    body=metal+tint('a',[ivory,'#f08b36','#8c331c','#293337',ink],'radial')
    body+=cut('M0 0H480V480H0Z','url(#a)')
    body+=ring(240,240,181,'#956342',2)+ring(240,240,173,'#c68d56',10,'none','1 12')
    body+=cut('M0 311L163 295 480 318V480H0Z',ink)+line('M0 331L450 319M71 370L416 354M122 394L320 381','#754332')
    body+='<ellipse cx="241" cy="348" rx="178" ry="23" fill="#050e14"/>'
    paint('scenes',key,title,(480,480),body+subject+flakes(key,480,440,58))

chime=line('M68 82L242 93 405 69M240 90V158M112 83V224M368 77V192',ink,8)
chime+=line('M65 78L242 89 405 65M238 90V158M110 83V224M366 77V192',gold)
for x,y,s in [(82,212,1),(334,181,1.1),(128,112,3.5)]:
    chime+=f'<g transform="translate({x} {y}) scale({s})">'+bell+'</g>'
chime+=cut('M220 97L261 96 251 142 228 147Z',red,ink,3)+line('M229 106L252 126M251 108L232 132',gold,4)
chime+=line('M60 278L186 282 205 248 235 328 264 240 280 280 419 275',red,9)+line('M60 278L186 282 205 248 235 328 264 240 280 280 419 275',ivory,3)
chime+=line('M121 306Q240 381 349 305M107 322Q228 404 365 315',gold)
vignette('pulsechoir','脉环谣 · 灰炉三铃',chime)
book=cut('M47 319L112 174 250 189 372 156 427 312 231 367Z','#8e3720',ink,7)
book+=cut('M60 305L116 157Q188 149 246 185Q309 132 366 135L414 288 238 350Z',brass,ink,5)
book+=cut('M65 288L116 144Q218 137 246 179L237 333Q184 279 65 288ZM249 179Q297 134 364 126L407 269Q319 275 242 331Z',ivory,'#84401d',3)
for i in range(7):
    book+=line(f'M{131-i*6} {163+17*i}l80 {10+i*2}M274 {189+i*15}l{72+i*4} -29','#ab7249',4)
book+=cut('M275 350L240 374 216 342 228 333 240 185 254 176 249 332Z',red)
book+=ring(238,211,101,ink,8)+ring(238,211,88,red,8,'none','250 38')+ring(238,211,71,ink,4,'none','92 16')
book+=cut('M95 324L278 163Q301 83 415 72L360 125 336 128 348 138 290 176 299 158 106 324Z',ink,gold)
book+=line('M268 176L380 95',gold,4)
vignette('loopledger','回环账页 · 未合的墨迹',book)

def actor(wisp):
    key,title,source=('pulsewisp','脉灯妖 · 垂铃与引魂幡','wisp') if wisp else ('loopwarden','回环守门人 · 玄甲与门环重盾','rust')
    src=Path('assets/portraits-ai',source+'.webp')
    raw=Image.open(src).convert('RGBA')
    raw=raw.crop(raw.getbbox())
    raw.thumbnail((343,508 if wisp else 556),Image.Resampling.LANCZOS)
    w,h=420,600
    img=Image.new('RGBA',(w,h))
    rng=random.Random(key)
    pen=ImageDraw.Draw(img)
    def path(pts,col,width=2):
        pen.line(pts,col,width,joint='curve')
    def poly(pts,col,edge=ink):
        pen.polygon(pts,col,edge,3)
    def light(x,y,r,color,opacity):
        glow=Image.new('RGBA',img.size)
        ImageDraw.Draw(glow).ellipse((x-r,y-r,x+r,y+r),color+(opacity,))
        img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(r*.7)))
    def wheel(x,y,r,shade):
        for radius,width,col in [(r+7,16,ink),(r+5,10,'#713421'),(r,5,gold),(r-9,2,'#ec8642')]:
            pen.ellipse((x-radius,y-radius,x+radius,y+radius),outline=col,width=width)
        for i in range(48):
            t=math.tau*i/48
            def pt(d): return x+math.sin(t)*d,y+math.cos(t)*d
            path([pt(r-11),pt(r-(29 if i%4==0 else 18))],shade if i%4 else ivory,4)
    wheel(210,207,162 if wisp else 179,gold if wisp else cold)
    # Keep the outer arcs in the distance. Leave a break where the light turns.
    for x in range(w):
        for y in range(405):
            r,g,b,a=img.getpixel((x,y))
            if a:
                q=.5+.32*math.cos((x+y)/73)+.13*math.sin(x*.091-y*.04)
                img.putpixel((x,y),(r,g,b,int(a*q)))
    if not wisp:
        poly([(108,193),(285,163),(397,474),(312,437),(360,498),(192,420),(48,498)],'#481d19')
    tone=ImageOps.colorize(raw.convert('L'),black='#07161c',mid='#40716f' if wisp else '#385361',white='#ffebbb')
    tone=tone.convert('RGBA')
    tone.putalpha(raw.getchannel('A'))
    x=(w-raw.width)//2
    y=(550 if wisp else 598)-raw.height
    img.alpha_composite(Image.blend(raw,tone,.76),(x,y))
    if wisp:
        for side in (-1,1):
            x=210+163*side
            path([(x,215),(x,309)],gold,4)
            poly([(x-7,290),(x+7,290),(x+19,325),(x-19,325)],'#d08142')
            path([(x-15,320),(x+15,320)],ivory,4)
            poly([(x-4,326),(x+6,326),(x+side*13,419),(x+side*8,390),(x,449)],red)
        poly([(130,145),(152,83),(199,99),(218,37),(242,95),(285,80),(269,146),(210,111)],'#2d1918',gold)
        poly([(130,145),(152,83),(177,117)],'#63401e')
        poly([(197,105),(218,37),(233,91)],'#946534')
        poly([(242,95),(285,80),(269,146)],'#233b42')
        path([(125,143),(200,102),(279,142)],gold,7)
        poly([(209,78),(224,115),(206,158),(195,110)],red,ivory)
        for j in (0,12):
            path([(33,385+j),(102,372+j),(139,328+j),(175,344+j),(259,330+j),(306,278+j),(379,268+j)],gold if j else red,3 if j else 7)
        pen.ellipse((187,297,241,363),fill='#713118',outline=gold,width=4)
        poly([(195,335),(220,294),(211,320),(226,314),(236,338),(215,356)],ivory,gold)
        for j in (0,1,2,3):
            path([(193+j*13,300),(199+j*10,356)],'#b56922',3)
        light(218,325,46,(255,113,24),198)
        light(218,325,22,(255,235,135),240)
        path([(208,486),(213,542),(201,582),(224,560)],'#efb16e',4)
    else:
        poly([(139,118),(105,43),(161,79),(192,71),(213,10),(226,69),(262,73),(314,38),(276,118),(205,166)],'#22282a','#bb7d48')
        poly([(107,45),(152,106),(164,82)],'#88633d')
        poly([(139,118),(177,84),(205,166)],'#58351f')
        poly([(278,110),(240,133),(205,166),(224,76)],'#0b1a20')
        poly([(310,43),(277,108),(250,91)],'#42606a')
        poly([(190,87),(213,14),(210,117)],'#916441')
        for side in (-1,1):
            for j in range(4):
                path([(207+side*20,134+j*6),(207+side*(70-j*7),105+j*7)],'#bc8356' if side<0 else '#4e7177',3)
            path([(213,24),(212+side*23,87),(213+side*78,59)],gold,6)
            path([(208,129),(205+side*39,96)],red,13)
            path([(208,127),(209+side*34,103)],ivory,4)
        path([(205,79),(207,157)],'#d08a38',5)
        poly([(174,158),(226,154),(181,292),(124,325),(102,366),(49,362),(164,266)],'#712820')
        for j in range(4):
            path([(180+j*11,162),(154+j*8,252),(87+j*13,334)],'#c25a2a',3)
        poly([(203,224),(301,170),(394,209),(368,373),(281,457),(211,372)],'#18242b','#d7964c')
        poly([(203,224),(301,170),(281,457),(211,372)],'#433023')
        poly([(301,170),(394,209),(368,373),(281,457)],'#263842')
        path([(212,233),(300,185),(381,217),(358,370),(281,437),(217,370),(212,233)],'#8b6544',3)
        for x,y in [(222,241),(369,222),(358,359),(281,424),(226,358)]:
            pen.ellipse((x-6,y-6,x+6,y+6),fill='#7e502e',outline=gold,width=2)
        wheel(300,289,89,'#db9755')
        poly([(244,274),(297,193),(355,273),(304,393)],'#57321f',gold)
        wheel(301,295,51,'#d16a36')
        poly([(280,290),(301,260),(322,290),(304,342)],'#fb8825',ivory)
        light(300,294,30,(253,94,21),180)
        light(206,115,20,(251,95,21),168)
    # Fine, directional rim highlights follow opaque edges, including the added regalia.
    alpha=img.getchannel('A')
    for x in range(3,w-3):
        for y in range(6,h-6):
            if alpha.getpixel((x,y))>164 and alpha.getpixel((x+(-3 if x<207 else 3),y-2))<38:
                if rng.random()<.8:
                    pen.point((x,y),gold if x<207 else cold)
    # The metal fades towards the cold shore. Quantised alpha keeps the
    # fine spirit wisps without paying for hundreds of nearly identical levels.
    pixels=img.load()
    for y in range(h):
        for x in range(w):
            r,g,b,a=pixels[x,y]
            if not a: continue
            lamp=math.exp(-((x-127)**2+(y-301)**2)/20100)
            haze=max(0,(y-430)/170)
            facet=math.sin(x*.035+y*.018)*.09
            gain=.97+lamp*.24+facet+rng.uniform(-.11,.11)-.14*haze
            pixels[x,y]=(min(255,round(r*gain+lamp*16)),min(255,round(g*gain+haze*18)),min(255,round(b*gain+x/21+haze*23)),a)
    img.putalpha(alpha.filter(ImageFilter.GaussianBlur(.9)))
    stream=io.BytesIO()
    tile=img.resize((182,260),Image.Resampling.LANCZOS)
    tile.putalpha(tile.getchannel('A').point(lambda v: round(v/17)*17))
    tile.save(stream,format='WEBP',quality=74,method=6)
    data=base64.b64encode(stream.getvalue()).decode()
    paint('actors',key,title,(w,h),f'<image width="{w}" height="{h}" href="data:image/webp;base64,{data}"/>',src)

actor(True)
actor(False)
catalog['assetCount']=len(catalog['assets'])
manifest.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
