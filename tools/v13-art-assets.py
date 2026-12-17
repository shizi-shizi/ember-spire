"""Rebuild the original Ember Spire v13 plates offline in this lane. Python 3 + Pillow."""
import base64, hashlib, io, json, math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageOps
root=Path(__file__).resolve().parents[1]
reg=root/'assets/manifest.json'
manifest=json.loads(reg.read_text())
digest=lambda b:hashlib.sha256(b).hexdigest()
made=[]
def plate(kind,key,title,w,h,body,origin=None):
    path=f'assets/{kind}/v13/{key}.svg'
    f=root/path
    f.parent.mkdir(exist_ok=True)
    content=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><title>{title}</title>{body}</svg>'.encode()
    f.write_bytes(content)
    rec=dict(id=f'{kind}.v13.{key}',path=path,purpose=title,version='13.0.0-art',author='Ember Spire project',license='original-project-art',sha256=digest(content),bytes=len(content),dimensions=[w,h],source='tools/v13-art-assets.py',technique='Original procedural SVG, ink contours and firelight')
    if origin:
        rec.update(derivedFrom=origin,sourceSHA256=digest((root/origin).read_bytes()),technique='Local project portrait, original painted costume, bronze and lighting, embedded transparent WebP')
    made.append(rec)
ink='#09191e'
gold='#ffcf78'
paper='#fff4c3'
red='#da4f22'
brass='url(#b)'
rim='url(#s)'
heat='url(#h)'
def p(d,c=ink,s='none',w=1):
    return f'<path d="{d}" fill="{c}"'+(f' stroke="{s}" stroke-width="{w}"' if s!='none' else '')+'/>'
def l(d,c=gold,w=1):return p(d,'none',c,w)
def dot(x,y,r,c):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
def grad(k,*colors,rad=False):
    t='radialGradient' if rad else 'linearGradient'
    return f'<{t} id="{k}">'+''.join(f'<stop offset="{i/(len(colors)-1):.2g}" stop-color="{color}"/>' for i,color in enumerate(colors))+f'</{t}>'
metal=grad('b','#7d3c1f','#f9bc62','#fff3b9','#d07b30','#632012')+grad('s','#9abaae','#20363d','#07151b','#40686a')
glow=grad('h','#ffde83','#f96a28','#ad3219','#5d3025','#122930','#09171c',rad=True)
def ember(x,y,size=1):
    return f'<g transform="translate({x} {y}) scale({size})">'+p('M0 0Q-21 -4 -11 -26L-7 -16Q3 -25 -4 -43Q9 -37 9 -20L14 -27Q20 -3 0 0',red)+p('M0 -1Q-13 -4 -3 -18L0 -12L5 -26Q15 -6 0 -1',paper)+'</g>'
def sparks(seed,x,y,xr,yr,n=21):
    r=random.Random(seed)
    return p(''.join(f'M{r.randint(x-xr,x+xr)} {r.randint(y-yr,y+yr)}l{r.randint(1,4)} -{r.randint(2,9)}v3Z' for _ in range(n)),gold)
# One readable silhouette per plate. The upper left and bottom carry live UI.
subjects={
 'emberpulse':('烬脉回声 · 铜轮震火',
  p('M150 147L169 93L144 101L192 32L184 68L213 59L200 90L226 81L183 144Z',ink,gold,3)+
  l('M50 101H135L158 70L177 128L201 47L219 104L236 86H307',red,12)+l('M25 101H135L158 70L177 128L201 47L219 104L236 86H332',paper,5)),
 'cinderloom':('灰烬织盾 · 铜丝甲',
  p('M135 57L191 36L245 57Q245 125 191 149Q135 122 135 57',brass,ink,5)+
  p('M144 62L191 45L237 62Q235 121 191 140Q148 117 144 62',rim,ink,3)+
  l('M148 66L218 117M146 91L202 132M169 56L230 97M234 68L165 119M233 93L181 131M212 56L152 99',brass,5)+
  p('M191 53L212 87L191 131L169 89Z',ink,paper,2)+ember(190,107,.82)),
 'ashweave':('余温织谱 · 锦卷',
  p('M128 65Q163 20 193 55T249 46L232 122Q189 141 169 116T110 133Z',brass,ink,5)+
  p('M131 75Q149 45 187 70T243 61L230 114Q192 128 175 106T119 118',ink)+
  l('M98 128Q146 63 182 100T269 51M106 112Q145 55 185 88T279 46',red,5)+
  l('M113 131L135 61M232 120L251 44',paper,7)+ember(193,115,1.45)),
 'returnflame':('回焰拾薪 · 飞火衔枝',
  p('M202 132Q144 151 133 104L110 109L140 55L158 110L145 102Q166 134 202 132M164 51Q223 21 244 81L263 77L238 126L208 82L232 84Q214 49 164 51',brass,ink,3)+
  p('M80 135Q168 127 215 86L189 114L230 103Q160 144 80 135',ink,gold,2)+ember(188,113,1.65)),
 'cinderkey':('窑门钥牌 · 双齿铜钥',
  '<g transform="rotate(41 188 94)">'+p('M180 70H197V164H161V151H178V142H165V131H180Z',brass,ink,4)+
  p('M187 8L225 48L188 88L150 48Z',brass,ink,4)+p('M187 22L213 48L188 75L162 48Z',ink,red,3)+
  l('M187 89V151M165 50L187 28L209 50',paper,3)+'</g>'+ember(218,74,.91)),
 'emberrake':('烬痕反刃 · 逆鳞刀',
  p('M96 124L138 112Q244 36 282 32Q251 84 150 128L114 157Z',rim,ink,6)+
  p('M138 114Q220 39 288 28L251 50L262 51L203 79L218 79L147 122Z',paper)+
  p('M155 124Q245 78 267 62Q218 114 143 138Z',red)+p('M106 87L170 150L153 151Z',brass,ink,2)+
  l('M79 136L224 42M151 147L261 98',gold,2))}
for j,(k,(title,shape)) in enumerate(subjects.items()):
    body=metal+glow+p('M0 0H320V168H0Z')+dot(187,98,157,heat)
    body+=p('M0 28L61 74L92 59L159 132L249 98L285 60L320 72V168H0Z','#192a2f')
    body+=p('M0 64L35 84L49 80L160 150L254 123L320 84V168H0Z')
    body+=l('M116 100a71 71 0 1 1 142 0a71 71 0 0 1 -142 0M120 100a67 67 0 1 1 134 0','#d19250',1.5)
    body+=sparks(410+j,175,90,141,64,17)+shape
    plate('cards',k,title,320,168,body)
# Brass balance and wooden reliquary share their outlines with the second event.
scale=p('M32 3L39 14L34 20V51L47 57H17L30 51V20L25 14Z',gold)+l('M4 19L60 12',paper,4)+l('M4 38L13 18L22 38M41 35L50 14L59 35',gold,2)+p('M0 37H26Q14 57 0 37M37 33H63Q52 54 37 33',gold)+dot(32,15,4,red)
casket=p('M4 23L13 11H51L60 23V53H4Z',ink,gold,4)+p('M4 25H60V32H4ZM11 16H17V52H11ZM47 16H53V52H47Z',gold)+p('M32 15L44 31L32 47L20 31Z',red,paper,2)+dot(32,31,4,paper)
plate('icons','salvagescale','拾灰秤',64,64,scale)
plate('icons','embercasket','封火匣',64,64,casket)
# Night forge. Timber ribs, brickwork, anvil reflected on a low table.
def stage(forge):
    sky=metal+glow+grad('floor','#07181d','#604432','#1a2428')
    sky+=p('M0 0H480V480H0Z','#0a191e')+dot(238,234,300,heat)
    sky+=l('M40 290V54H439V290M50 285V65H429V285M78 255V87H402V255','#432a22',5)
    sky+=l('M73 259V81H408V259M81 146H398M80 122H398M80 181H401M144 82V121M168 122V146M293 146V181M268 82V121M360 122V145','#976242')
    sky+=p('M0 25L163 0V18L69 76V305H39V88L0 105M480 35L320 0V18L415 76V305H451V88L480 105')
    sky+=p('M0 345L105 287H368L480 345V480H0Z','url(#floor)')
    sky+=l('M20 343H462M16 349H469M25 404H438M144 295L30 411M350 295L454 412M84 367H197M243 379H418M300 366H323M67 358H139M193 398H321','#936c40',2)
    if forge:
        sky+=p('M80 292V184L159 111H321L394 184V292Z',rim,ink,7)
        sky+=p('M104 294V192L167 130H312L371 192V294Z',heat,brass,6)
        sky+=l('M87 230H104M375 230H393M134 138L147 154M332 150L344 137M208 112V128M268 112V128',ink,4)
        sky+=''.join(ember(i,286,v) for i,v in [(142,2),(191,2.9),(287,2.12),(336,1.8)])
        sky+=p('M146 269H325L295 289L269 293L266 310L302 326H166L199 306L189 285Z',rim,ink,5)
        sky+=p('M96 248L344 247L331 270L155 274Q116 268 96 248')+l('M100 246L345 245M171 323H301',gold,3)
        sky+=p('M173 239L387 221L365 240L173 249Z',red)+l('M171 243L333 235',paper,4)
        sky+='<g transform="rotate(-22 223 205)">'+p('M221 170H437L430 189H215Z','#592c19',ink,4)+l('M231 174H431',gold,2)
        sky+=p('M186 144H254L265 151V219L256 231H186L177 220V153Z',rim,ink,5)
        sky+=p('M212 145H238V229H212Z',brass)+p('M225 159L244 185L225 213L206 186Z',ink,gold,2)+ember(225,200,.78)+l('M182 224H259',paper,4)+'</g>'
        sky+=p('M243 243L129 214L228 232L151 156L243 231L306 151L257 232L388 183L251 245Z',paper)
        sky+=sparks(71,235,178,178,97,58)
    else:
        sky+=dot(238,221,130,'#efb462')+dot(238,221,123,'#ffda90')
        sky+=p('M71 214L123 199L131 203L174 173L210 225L293 195L343 211L405 173V298H71Z','#96482b')
        sky+=p('M0 208L79 236L124 221L199 270L339 251L413 201L480 229V297H0Z')
        sky+=p('M141 240L152 137L311 157L300 248Z','#461d15',ink,7)
        sky+=p('M151 232L164 151L299 167L291 244Z',rim,brass,3)
        sky+=p('M143 236L299 251L365 224L207 209Z','#341814',gold,3)
        sky+=p('M143 237L297 252V330L143 309ZM298 251L365 224V299L298 330Z','#54231b',ink,4)
        sky+=p('M143 237L297 252V273L143 257ZM298 251L365 224V244L298 273Z',brass)
        sky+=l('M160 239V309M282 252V326M348 231V304',brass,9)
        sky+=p('M221 241L240 266L221 289L201 263Z',ink,gold,3)+dot(221,265,5,gold)
        sky+=dot(248,220,33,heat)+ember(247,237,2.24)+sparks(371,231,163,99,65)
        sky+='<g transform="translate(60 220) scale(2.1)">'+scale+'</g>'
        sky+=l('M287 349L375 338M311 362L395 349',brass,8)
    return sky+p('M0 322L49 354L80 341L130 410L237 428L351 410L456 337L480 348V480H0Z')
plate('scenes','pulseforge','两拍之间 · 砧上双响',480,480,stage(True))
plate('scenes','sealedember','寄到明夜的火 · 灰秤与木匣',480,480,stage(False))

# Hand-built ornaments are baked once, so FX still moves a single image.
def costume(listener):
    key,src,title=('kilnlistener','candle','听炉童 · 铜耳与风巾') if listener else ('ashlock','archivist','锁灰司库 · 玄铁面与缄门锁')
    origin='assets/portraits-ai/'+src+'.webp'
    raw=Image.open(root/origin).convert('RGBA')
    art=Image.new('RGBA',raw.size)
    pen=ImageDraw.Draw(art)
    def stroke(pts,c=gold,w=3):pen.line(pts,fill=c,width=w,joint='curve')
    def poly(pts,c,edge=ink,w=3):
        pen.polygon(pts,fill=c)
        stroke(pts+[pts[0]],edge,w)
    def disc(x,y,r,c,ol=ink,w=2):pen.ellipse((x-r,y-r,x+r,y+r),c,ol,w)
    def charm(x,y,s):
        poly([(x,y-s),(x+s,y),(x,y+s),(x-s,y)],'#522617',gold)
        poly([(x,y-s*.7),(x+s*.55,y),(x,y+s*.7),(x-s*.55,y)],red,'#c68c45')
        disc(x,y,s//5,paper)
    def chain(x,y,xx,yy,n):
        for i in range(n+1):
            a=i/n
            X=x+(xx-x)*a
            Y=y+(yy-y)*a+math.sin(a*math.pi)*42
            r=10 if i%2 else 6
            pen.ellipse((X-r,Y-13,X+r,Y+13),ink,'#4d3325',5)
            pen.arc((X-r,Y-13,X+r,Y+13),100,336,gold,4)
    if listener:
        # Drum on the back and fluttering vermilion stove cloth.
        disc(250,260,148,'#10262c','#ae6b39',9)
        for r,c in [(135,gold),(125,'#8d3e21'),(113,'#cb7335'),(99,'#e2a85d')]: disc(250,260,r,'#1a2426',c,4)
        for a in range(-90,60,18):
            t=math.radians(a)
            disc(250+119*math.cos(t),260+119*math.sin(t),6,gold)
        for i in range(3):
            poly([(60,292),(14,276+i*15),(5,158+i*41),(26,230+i*30),(71,248+i*22)],'#a02d1b','#e57c37')
        art.alpha_composite(raw)
        poly([(51,245),(147,283),(196,261),(177,318),(105,320),(50,279)],'#a4281a','#4d1c16')
        stroke([(52,251),(116,283),(166,295),(187,275)],'#ef7631',6)
        stroke([(86,294),(117,306),(174,314)],gold,3)
        pen.arc((62,57,209,297),165,334,'#281817',22)
        pen.arc((62,57,209,297),165,327,gold,5)
        for x,y,r,c in [(81,210,48,'#713419'),(78,210,42,'#e5aa57'),(75,210,36,'#102127'),(73,210,26,'#93441e'),(71,210,20,'#1f2928')]:
            disc(x,y,r,c)
        charm(71,210,17)
        for x,y in [(63,137),(90,83),(132,63),(173,84)]:disc(x,y,7,gold)
        # Flame cage, and long alternating bands on the winding bell.
        stroke([(184,309),(258,331)],'#693310',10)
        stroke([(184,306),(258,328)],gold)
        charm(216,320,22)
        for x,y in [(102,609),(197,606)]:
            for i in range(4):
                stroke([(x-27,y+11*i),(x+24,y+11*i+6)],'#6a2417',11)
                stroke([(x-24,y+11*i),(x+21,y+11*i+5)],'#c77539')
        art=art.crop((0,28,416,776))
    else:
        art.alpha_composite(raw)
        # A keeper bound to a heavy lock. Metal visor below a tall magistrate's crest.
        poly([(137,109),(164,79),(178,108),(209,31),(241,110),(265,75),(276,127),(245,149),(176,149)],'#173036','#bd8452',6)
        charm(209,101,37)
        poly([(163,144),(209,162),(257,137),(247,202),(209,237),(172,202)],'#0c171d','#dea661',4)
        poly([(209,168),(228,193),(209,231),(193,195)],'#8a5833')
        stroke([(174,160),(198,178)],'#ff9331',9)
        stroke([(242,158),(218,178)],'#ff9331',9)
        stroke([(173,157),(194,173)],paper)
        stroke([(243,156),(222,173)],paper)
        for x,d in [(34,1),(382,-1)]:
            poly([(x,158),(x+136*d,308),(x+97*d,371),(x+7*d,277)],'#132931','#bb8d55',5)
            for i in range(4):
                stroke([(x+d*(10+i*5),216+i*24),(x+110*d,315+i*15)],'#a36e3b',4)
            charm(x+52*d,269,24)
            chain(x+5*d,195,209,345,13)
            chain(x+22*d,362,209,403,11)
        pen.arc((160,284,258,415),180,360,ink,27)
        pen.arc((160,284,258,415),180,360,'#d8ac69',15)
        poly([(127,346),(288,346),(298,425),(210,489),(119,421)],'#532616',ink,7)
        poly([(139,359),(279,359),(283,417),(210,472),(132,414)],'#192e32',gold,5)
        charm(208,405,51)
        disc(208,394,17,ink)
        poly([(208,391),(221,432),(195,432)],ink)
        for x in (149,267):disc(x,379,7,gold)
    # Split-tone the metal and lift the inside edges facing the scene's light.
    w,h=art.size
    alpha=art.getchannel('A')
    rgb=art.convert('RGB')
    rnd=random.Random(1321)
    noise=Image.frombytes('L',(w,h),rnd.randbytes(w*h))
    rgb=Image.blend(rgb,ImageOps.colorize(noise,'#031924','#836144'),.09)
    edge=ImageChops.subtract(alpha,alpha.filter(ImageFilter.MinFilter(9)))
    ramp=Image.linear_gradient('L').rotate(90).resize((w,h))
    light=Image.composite(Image.new('RGB',(w,h),'#7bb6b5'),Image.new('RGB',(w,h),'#ffba63'),ramp)
    rgb=Image.composite(light,rgb,edge.point(lambda x:x*.53))
    rgb.putalpha(alpha.filter(ImageFilter.GaussianBlur(.65)))
    stream=io.BytesIO()
    rgb.resize((168,round(h*168/w)),Image.Resampling.LANCZOS).save(stream,'WEBP',quality=78,method=6,alpha_quality=80)
    data=base64.b64encode(stream.getvalue()).decode()
    plate('actors',key,title,w,h,f'<image href="data:image/webp;base64,{data}" width="{w}" height="{h}"/>',origin)
for flag in [True,False]:costume(flag)
for item in made:
    manifest['assets']=[old for old in manifest['assets'] if old['path']!=item['path']]
    manifest['assets'].append(item)
manifest.update(assetCount=len(manifest['assets']),artRevision='13.0.0-art-r2')
reg.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print(len(made),'plates,',sum(i['bytes'] for i in made),'bytes')
