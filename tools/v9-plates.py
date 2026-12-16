"""Rebuild the v9 transparent foregrounds, glyphs and their manifest entries."""
import hashlib
import json
import random
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
assets = root / 'assets'
manifest = json.loads((assets / 'manifest.json').read_text())
records = {a['path']: a for a in manifest['assets']}
rng = random.Random(979)
pick = rng.randint


def save(path, data, purpose):
    file = assets / path
    file.parent.mkdir(exist_ok=True, parents=True)
    data = re.sub(r'>\s+<', '><', data.strip())
    if file.exists() and data == file.read_text():
        return
    file.write_text(data)
    key = 'assets/' + path
    if key not in records:
        a = dict(id=path[:-4].replace('/', '.'), path=key, author='Ember Spire project',
                 license='original-project-art')
        records[key] = a
        manifest['assets'].append(a)
    records[key].update(purpose=purpose, version='9.0.0', sha256=hashlib.sha256(data.encode()).hexdigest())


# Preserve nine independent brush strokes and the original compositing group.
# Hoist repeated presentation attributes onto the group without joining paths.
for f in sorted((assets / 'cards/v7').glob('*.svg')):
    def grain(m):
        child, style = m.group(1), ' fill="none" stroke="#b7ba99" stroke-width="0.6"'
        if child.count(style) != 9 or child.count('<path') != 9:
            return m[0]
        return '<g opacity=".32"' + style + '>' + child.replace(style, '') + '</g>'
    source = re.sub('<g opacity=".32">(.*?)</g>', grain, f.read_text())
    save(f.relative_to(assets).as_posix(), source, 'original v7 card illustration, grouped grain attributes')

ink = '#09171c'
gold = '#e6b675'
red = '#ac4330'


def p(d, f=ink, s=None, w=1):
    pen = f' stroke="{s}" stroke-width="{w}"' if s else ''
    return f'<path d="{d}" fill="{f}"{pen}/>'


def oval(x, y, w, h, c, a=1):
    return f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="{h}" fill="{c}" opacity="{a}"/>'


def place(i, x, y, k=1, r=0):
    return f'<use href="#{i}" transform="translate({x} {y}) rotate({r}) scale({k})"/>'


def grad(i, *colors, radial=False):
    kind = 'radialGradient' if radial else 'linearGradient'
    axis = '' if radial else ' x2="0" y2="1"'
    out = f'<{kind} id="{i}"{axis}>'
    for index, c in enumerate(colors):
        color, _, alpha = c.partition('/')
        out += f'<stop offset="{round(index/(len(colors)-1),2)}" stop-color="#{color}"'
        if alpha:
            out += f' stop-opacity="{alpha}"'
        out += '/>'
    return out + f'</{kind}>'


fire = grad('f','fff8c4','ffd27e','d85927','8c2719')
halo = grad('a','ffce66/.95','e66b26/.58','c95227/.22','ac3925/0',radial=True)
metal = grad('m','ffdf99','865135','3f3028','161c1c')
lantern = ('<g id="l">' + oval(0,5,105,115,'url(#a)') +
           p('M0-370V-41m0 84v24','none','#291d19',3) +
           p('M-24-34l18-6 6-8 7 9 17 5v5h-48zM-24 33h48l-8 7h-32z', 'url(#m)', '#ba7544',1.5) +
           p('M-20-29H20Q44-1 19 32H-19Q-43 0-20-29Z','url(#f)',gold,1.3) +
           p('M-21-29Q-31 1-18 32M-10-29Q-15 3-9 32M10-29Q16 0 9 32M21-29Q31 0 18 32M-28-16H28M-28 18H28','none','#a64520',1.6) +
           p('M0-13 10 1 0 14-10 0Z','#ad3a1e') + p('M0-7 6 1 0 7-5 0Z','#ffe7a0') +
           p('M0 46 5 52 0 58-5 52ZM-3 60H4L9 96 2 89-1 100-8 95Z',red) +
           p('M-4 59H5M-4 63H5','none',gold,2) + '</g>')


def dust(x,y,rx,ry,n):
    def sparks():
        return ''.join(f'M{pick(x-rx,x+rx)} {pick(y-ry,y+ry)}l{pick(0,3)}-{pick(1,6)}' for _ in range(n//3))
    return ''.join(p(sparks(),'none',c,w) for c,w in [(gold,1.2),('#ffdf97',2),('#d56136',3)])


def scene(name,title,body,defs='',size='600 520'):
    source = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size}" stroke-linejoin="round"><title>{title}</title><defs>{halo}{defs}</defs>{body}</svg>'
    save('scenes/'+name+'.svg',source,title)


# The ferry. Make a broken reflection from short horizontal knife marks.
water = grad('w','28444b/0','345357/.85','172f36','09191e')
lake = p('M-30 251H642V530H-30Z','url(#w)')
lake += oval(287,216,230,235,'url(#a)',.68) + oval(285,198,108,108,'#ffdd96',.85)
lake += p('M178 208q12 84 107 99-103-15-107-99M364 129q29 35 29 69-5-32-29-69M210 134l38-26 21-4-39 18Z','#efba72')
lake += p('M0 208l100 40 44-4 22 8 35 2 28 12 48 7 91-22 11 2 21-13 57-12 76-43 86-15v129H0Z','#345153')
lake += p('M0 215l49-6 73 29 15-1 36 23 77 17 76 4 71-15 41-16 33-3 40-29 99-25v97H0Z','#1a343c')
lake += oval(298,289,288,9,'#81a097',.23)
for x,y,c,n in [(314,320,'#739492',28),(280,297,'#ffcb7d',13),(397,380,'#ffa452',19)]:
    lake += p(''.join(f'M{x+pick(-155,155) if n==28 else x+pick(-30,21)} {y+pick(0,87)}h{pick(5,44)}' for _ in range(n)),'none',c,1.6)
boat = oval(300,391,185,6,ink,.9) + oval(394,320,123,112,'url(#a)')
boat += p('M115 323Q253 383 422 350L499 319 445 379 192 389Z',ink,'#9f623e',2)
boat += p('M141 340Q300 396 479 339L432 359Q263 395 141 340M178 366l43 10 49 3-64 1Z','#b07645')
boat += p('M226 302Q287 286 313 314L310 360 220 357Z','#132428','#9c794b',2)
boat += p('M227 303Q265 288 276 314H217ZM235 312l-6 40m19-39-3 40m14-40v41',ink,'#533e2d',3)
boat += p('M376 320 429 93 403 192','none',ink,5)
boat += p('M330 192l34 2-5 16 11 18 4 19 30-32 3 13-33 41-14-2 18 78-19 8-10-26-4 30-20 1-6-34-26 22 16-40-23 13 24-50-4-24 9-21 16-14Z',ink,'#612f20',2)
boat += p('M350 213l17 15 5 25 12-22 17-11-2 9-24 33-15-3 9 33-18-22 6 39-21-71ZM306 290l29-67-16 65-15 16Z','#233237')
boat += p('M357 203l12 25 4 22 29-32m-45 38 19 82M306 263l9-36 17-18','none','#eeb468',3)
boat += p('M360 211Q299 224 278 184Q291 221 322 221L277 214Q317 239 357 225L371 216Z',red)
boat += p('M286 201 338 162 405 197 365 194 331 201Z',ink,'#814327',2)
boat += p('M304 193 339 162 400 195 348 180 362 188 339 180Z','#a7703e')
boat += p('M336 163 398 194M364 206l-7 4','none','#ffd782',2)
boat += place('l',432,218,.59) .replace('<use ', '<use clip-path="url(#trim)" ')
# Limit the cord to the pole tip in local lantern coordinates.
boat += p('M409 135l26-24 13 5m-40 20 20 1','none',ink,5)
boat += p('M405 135q42 8 76-13l-13 12 25-7q-21 19-88 8',red)
boat += dust(318,276,178,149,42)
reeds = p('M0 300Q94 370 94 494L62 382 114 481Q129 420 98 366Q148 402 127 470L179 411 145 478 267 500 359 510 514 475 567 376 542 450 600 319V520H0Z')
reeds += p('M0 103 96 87 177 23 220 0H0M468 0l79 57 53 14V0Z')
reeds += p('M37 22Q108 66 204 50L179 48 246 17 206 31 170 36ZM104 500Q120 366 50 306M45 308l29 12M526 509Q535 382 589 334','none',ink,5)
reeds += p('M39 283 62 300 48 296 69 319 43 307ZM83 356Q113 368 121 394L105 379 110 398Z')
scene('event','夜渡 · 借灯',lake+boat+reeds,water+fire+metal+lantern+'<clipPath id="trim"><path d="M-130-174h260v320h-260Z"/></clipPath>')

# Camp shelter, hanging kettle and the fire pit.
camp = p('M0 0H600V42L421 80 406 68Q307 112 225 67L121 93 33 62 0 68Z')
camp += p('M0 24 111 56 249 36 145 74 46 63ZM383 43 577 16 528 49 400 73 326 60Z','#253033')
camp += p('M42 0 54 431 0 490V0ZM0 63 174 119 94 451 0 492Z','#14242a')
camp += p('M0 67 171 115 160 161 144 155 147 185 95 389 111 211 48 340 52 321 17 374 0 316Z','#572923')
camp += p('M47 83 146 123 102 283 129 137 18 85M48 305l62-133-26 75-21 31Z',red)
camp += p('M130 0Q236 120 442 92L570 57M426 16 204 376M383 98l120 304','none',ink,10)
camp += p('M394 82 214 375M391 107 499 393M125 14Q224 120 441 96L570 61','none','#a16e4d',2)
camp += place('l',158,145,.75,-7) + place('l',528,124,.5,4)
camp += oval(330,363,290,126,'url(#a)') + oval(331,420,250,25,ink,.86)
camp += p('M0 442 118 415 159 432 227 453 393 451 450 442 501 415 578 422 600 382V520H0Z')
camp += p('M38 438l82-16 49 18 63 13-108-13ZM360 468l128-29 56 4-88 12-39 14Z','#53372c')
camp += oval(325,314,204,211,'url(#a)')
camp += p('M208 357Q330 386 450 357L421 405 383 420H260L229 400Z','url(#m)','#a56736',3)
camp += oval(329,356,121,20,'#dd6234')+oval(325,359,103,12,'#ffdc75')
camp += p('M269 366Q220 321 262 270Q247 309 296 306Q264 256 334 198Q307 248 351 262L349 240Q390 267 378 316L410 285Q391 333 401 339L373 365Z','url(#f)')
camp += p('M260 365Q291 353 272 317Q310 328 304 344Q334 304 316 263Q368 286 353 349L385 310 373 361Z','#ffd575')
camp += p('M282 363Q329 358 332 302L359 362Z','#fff2b6')
camp += p('M224 387l173-44 6 16-159 38ZM260 337l154 47-7 15-151-46Z','#251e1c','#bf6734',2)
camp += p('M287 398h84l-42 12ZM388 393l37-13-6 10Z','#b67739')
camp += p('M334 95v45q-55 12-50 76M337 140q50 8 45 73','none','#302223',6)
camp += p('M295 172h78l-8 14q32 36-6 55h-55q-45-20-1-54zM287 193l-39-17 30 39Z',ink,gold,2)
camp += p('M296 229q57 19 82-19l-9 21-19 10h-36ZM298 193l63-5-57 11-12 14ZM304 174l32 4 32-4Z','#865138')
camp += dust(316,268,126,172,78)
scene('rest','歇脚 · 风炉夜茶',camp,fire+metal+lantern)

# Trade stall. The roof and racked wares frame a hanging silk lantern.
shelf = p('M0 0H300V600H0Z','#0c191de0')
shelf += p('M0 339H300M0 460H300M34 0V600M267 0V600','none','#604336',16)
shelf += p('M0 337H300M0 455H300M52 0V520M249 0V520','none','#ce9052',2)
shelf += p('M0 0H300V118L238 81 180 95 132 78 30 116 0 105Z','#802f24')
shelf += p('M0 44 74 88 153 48 215 69 300 47V0H0ZM32 104 89 22 82 84ZM183 86 208 37 206 86Z','#421f20')
shelf += p('M0 95 38 106 129 72 180 86 235 74 300 106','none',gold,3)
shelf += place('l',155,190,1.9)
shelf += place('l',58,130,.48) + place('l',257,154,.64)
jar = '<g id="j">'+p('M-19 0 20 0 13 21Q50 39 24 81H-24Q-50 38-15 22Z','url(#m)','#be8545',2)+p('M-31 43H31M-29 65H29M0 40 15 54 0 70-15 54Z',red,gold,2)+'</g>'
coin = '<g id="c">'+oval(0,3,23,9,'#6c3828')+oval(0,0,22,8,'#d2954e')+p('M-8 0 0-4 8 0 0 4Z',ink)+'</g>'
shelf += place('j',72,368) + place('j',141,383,.8)+place('j',211,353,1.2)
shelf += p('M0 466H300V600H0Z','url(#m)')
shelf += p('M0 487Q150 474 300 482M0 531 274 522M0 572 192 559','none',ink,4)
shelf += ''.join(place('c',pick(61,204),pick(472,517),.92,pick(-23,23)) for _ in range(14))
shelf += dust(153,300,136,188,36)
scene('shop','长夜烬市 · 金灯柜台',shelf,fire+metal+lantern+jar+coin,'300 600')

# An incense arch used for reward and codex.
ring = oval(0,0,272,268,'url(#a)',.47)
ring += ''.join(f'<circle r="{r}" fill="none" stroke="{gold}" stroke-width="{w}" stroke-dasharray="{d}"/>' for r,w,d in [(191,1,'none'),(210,1,'2 6'),(228,2,'103 16'),(239,1,'none')])
ring += ''.join(place('r',0,0,1,i*15) for i in range(24))
ring += dust(0,0,247,245,57)
scene('v9/aureole','归火 · 铭环','<g transform="translate(265 265)">'+ring+'</g>','<g id="r">'+p('M0-259 6-234 0-215-6-234ZM0-207V-148','none',gold,1.5)+'</g>','530 530')
tiles = '<g id="e">'+p('M-43 0H43V76H-43Z','#112127')+p('M-88-7Q-66 12 0-36Q67 12 88-7L68 13H-68Z',ink,'#94734e',1.6)+p('M-24 19v17m8-17v17m12-17v17m8-17v17m12-17v17m8-17v17','none','#c68c51',4)+'</g>'
spire = oval(153,185,158,162,'url(#a)',.65)+oval(153,186,92,92,'#ffda86',.63)
spire += p('M143 159 153 24 162 155ZM145 62 153 47 162 62 153 75Z')
spire += ''.join(place('e',153,115+43*i,round(.68+i*.09,2)) for i in range(6))
spire += p('M0 324 51 345 74 338 129 365 205 337 264 342 300 301V480H0Z')+dust(148,281,137,153,48)
scene('v9/pagoda','雾中烬塔',spire,tiles,'300 480')


# Filled two-tone silhouettes with an engraved counter, legible down to 14 px.
glyphs = {
'attack':'M8 13 16 4 22 2 20 8 11 16ZM3 11 5 9 15 19 13 21 9 18 5 22 2 19 6 15Z',
'guard':'M12 1 22 5 20 16 12 23 4 16 2 5ZM11 6V10H7V13H11V17H14V13H17V10H14V6Z',
'buff':'M2 13 12 2 22 13 17 12 17 21H7V12ZM10 12V18H14V12Z',
'debuff':'M2 11 12 22 22 11 17 12V3H7V12ZM10 6V12H14V6Z',
'burn':'M13 1C14 7 22 9 20 16Q19 22 12 22C1 22 2 11 8 7L9 12Q13 9 13 1M13 13Q6 18 12 21Q17 21 13 13Z',
'poison':'M7 2H17V5H15V9L22 18 20 22H4L2 18 9 9V5H7ZM11 5V10L8 14H16L13 10V5ZM9 16H6V19H9Z',
'charge':'M13 1H20L13 10H21L5 23 10 14H3Z',
'weak':'M2 3H10L8 10 13 9 7 20 4 16ZM14 3H22L20 16 11 22 18 7 13 8Z',
'vulnerable':'M11 2H14V5Q19 6 20 11H23V14H20Q19 19 14 20V23H11V20Q6 19 5 14H2V11H5Q6 6 11 5ZM12 7 7 12 12 17 17 12ZM12 10 14 12 12 14 10 12Z',
'strength':'M2 10 6 9V4H10V10H11V2H15V10H16V5H20V14L17 17V22H7V17Z',
'dex':'M1 9Q12 10 22 2L19 10 8 13 17 13 14 17 8 17 12 20 8 22Z',
'thorns':'M1 6 7 12 6 3 12 10 18 3 17 12 23 6 18 19 12 22 6 19ZM12 13 8 16 12 19 16 16Z',
'regen':'M8 2H16V8H22V16H16V22H8V16H2V8H8Z',
'ritual':'M12 1 16 9 21 6 19 17 12 23 5 17 3 6 8 9ZM12 10 8 15 12 19 16 15Z',
'retain':'M4 3H10V10H14V3H20V21H4ZM7 14V17H17V14Z',
'junk':'M4 2H20V22L15 18 12 22 7 18 4 21ZM7 6 11 11 7 15H11L13 13 17 16V13L15 11 18 6 13 9 10 6Z',
'summon':'M12 2C1 4 4 18 2 22L9 18 12 22 15 18 22 22C20 18 23 4 12 2M7 8V13L11 12V10ZM17 8V13L13 12V10Z',
'event':'M4 8Q4 1 13 2C23 3 22 11 15 14L14 16H10Q9 12 14 10C18 7 13 3 10 7L9 10ZM12 17 15 20 12 23 9 20Z',
'rest':'M3 18 12 15 21 18 20 21 12 19 4 21ZM12 1Q12 6 16 7L18 4Q22 16 12 14Q4 16 5 7L8 9ZM12 8 10 12 14 12Z',
'shop':'M6 2H18L22 9Q20 13 16 10Q12 14 8 10Q4 13 2 9ZM5 13H19V22H5ZM9 14V20H15V14Z',
'chest':'M2 10V7Q2 3 7 3H17Q22 3 22 7V10ZM2 12H9V16H15V12H22V21H2Z',
'elite':'M1 3 9 7 12 2 15 7 23 3 19 13 20 19 12 22 4 19 5 13ZM6 10 8 15H11V13ZM18 10 16 15H13V13Z',
'boss':'M12 1 16 6 12 11 8 6ZM2 3 7 8 5 10 10 12 12 16 14 12 19 10 17 8 22 3 21 13 16 20 12 23 8 20 3 13ZM5 13 8 18H10ZM19 13 16 18H14Z',
'ember':'M11 1 14 9 21 5 19 17 12 23 4 17 2 9 8 12ZM12 11 8 17 12 20 16 17Z',
'neutral':'M12 1 23 12 12 23 1 12ZM12 6 6 12 12 18 18 12Z',
'cash':'M12 1a11 11 0 1 1-.1 0M8 8V16H16V8Z',
}
for name,d in glyphs.items():
    icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill-rule="evenodd">'
    icon += '<defs>'+grad('g','ffedbe','e9b768')+'</defs>'+p(d,'url(#g)')+'</svg>'
    save('icons/v7/'+name+'.svg' if name!='cash' else 'icons/v9/cash.svg',icon,'gilt pictogram · '+name)

# Each item has an independent silhouette on a 7 x 7 sheet.
relics = {
'emberpin':'M3 20 12 7 11 3 20 3 20 12 16 11ZM15 5V8H18V5Z',
'cinderseal':glyphs['burn'],
'glassmask':'M2 4 12 6 22 4 20 16 12 23 4 16ZM6 9 11 12 7 14ZM18 9 13 12 17 14Z',
'bronzeleaf':'M3 18Q1 5 22 2Q21 23 6 20L16 8Z',
'thornring':glyphs['thorns'],
'ashvial':glyphs['poison'],
'starmap':'M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9ZM12 8 9 12 12 16 15 12Z',
'sootboots':'M3 3H17L14 14 22 17V21H5V7ZM7 6V9H13V6Z',
'jadejar':'M6 2H18L16 7Q25 12 18 22H6Q-1 12 8 7ZM12 10 8 14 12 18 16 14Z',
'twinbell':'M2 7 6 4 10 7 12 17H1ZM12 17 14 7 18 4 22 7 23 17ZM5 19H9V22H5ZM16 19H20V22H16Z',
'coppercoin':glyphs['cash'],
'lastpage':'M4 2H15L21 8V22H4ZM7 10V12H17V10ZM7 15V17H14V15Z',
'nightseed':'M11 22V13Q3 12 2 4Q11 3 13 11Q14 3 22 3Q22 12 15 13V22Z',
'wardknot':'M12 1 22 8 17 17 15 17 18 23 12 20 6 23 9 17 7 17 2 8ZM12 5 7 9 12 15 17 9Z',
'sunshard':'M2 11 7 8 6 3 12 6 17 2 18 8 22 11 17 15 19 21 12 18 6 21 7 15ZM12 7 7 12 12 16 16 12Z',
'bloodwax':'M4 21V9H18V21ZM8 7 14 1 15 7ZM19 11H22V19H19Z',
'mothwing':'M12 11Q3 0 1 5L3 15 10 13 5 17 7 22 12 16 17 22 19 17 14 13 21 15 23 5Q21 0 12 11Z',
'irontooth':'M4 3H20L18 16 14 22 12 12 8 22Z',
'teacup':'M2 6H18V8H23V15L16 17 14 20H6L2 14ZM17 10V14L21 13V10Z',
'mirrorplate':glyphs['neutral'],
'charmscroll':'M2 2H22V6H19V18H22V22H2V18H5V6H2ZM8 6V18H16V6ZM12 7 15 12 12 17 9 12Z',
'threadring':'M12 2A10 10 0 1 1 11 2M12 6A6 6 0 1 1 11 6M2 2H6V6H2Z',
'hollowflute':'M2 17 17 2 22 7 7 22ZM14 7V10H17V7ZM8 13V16H11V13Z',
'obsidian':'M12 1 22 10 12 23 2 10ZM11 6 6 10 11 17Z',
'silverhook':'M11 2H16V7H11ZM11 9H16V15Q11 28 2 16L6 12Q6 25 12 16Z',
'moonpearl':'M13 2Q3 18 22 14A10 10 0 1 1 13 2ZM17 4 21 8 17 12 13 8Z',
'rustcompass':glyphs['vulnerable'],
'soulwick':glyphs['ember'],
'coalclip':'M4 3H8L14 14 17 3H22L16 17 20 21H14L12 19 10 21H4L8 16Z',
'cindertray':'M2 13H22L19 20H5ZM8 10 11 4 15 10ZM16 9 19 3 22 9Z',
'venombead':'M12 1Q31 22 12 22Q-7 22 12 1M8 11 6 15 10 16Z',
'sporecharm':'M1 13Q12-8 23 13ZM9 15H15L17 22H7ZM12 5V9H16Z',
'temperednail':'M3 19 14 6 12 3H18L22 8V12L18 10Z',
'hundredfold':'M2 6 8 2 12 5 16 2 22 6V22L16 18 12 21 8 18 2 22ZM10 8V16H14V8Z',
'wickreserve':glyphs['rest'],
'aftercinder':glyphs['charge'],
'ashpillow':'M2 4Q12 9 22 4L20 12 22 20Q12 16 2 20L4 12ZM8 10V14H16V10Z',
'tallyhook':'M3 3H20V7H14V16Q10 26 3 16L6 13Q8 22 10 15V7H3Z',
'roadtoken':'M7 2H17L22 12 17 22H7L2 12ZM12 5 6 12 12 19 18 12ZM12 9 15 12 12 15 9 12Z',
'waystone':'M4 21 6 6 13 2 19 6 21 21ZM10 8V16H14V8Z',
'returnclasp':'M5 5H19V9H10V15H19V19H5ZM16 11H22V13H16Z',
'emberloom':'M2 3H6V6H18V3H22V21H18V18H6V21H2ZM6 9V15H18V9ZM10 10H14V14H10Z',
'mouldwick':'M9 21V13Q4 10 4 4L11 7 14 2 15 8 21 6 15 14V21Z',
'emberglass':'M3 2H21L15 12 21 22H3L9 12ZM8 5 12 10 16 5ZM12 14 8 19H16Z',
'ashscribe':'M3 19 8 6 22 2 18 16 6 22 13 12Z',
'returnloop':'M4 5 1 1V12H12L8 8Q20 2 18 15Q14 22 6 15L3 17Q12 28 21 17Q26-2 4 5Z',
'greenledger':'M2 4 12 6 22 4V20L12 22 2 20ZM10 8V18H14V8Z',
'emberdebt':'M3 2H21V22L17 19 13 22 8 19 3 22ZM7 6V13H17V6Z',
'coalreader':'M2 6 12 9 22 6V18L12 22 2 18ZM10 11V18H14V11ZM12 1 15 4 12 7 9 4Z',
}
assert len(set(relics.values())) == len(relics) == 49
atlas = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 168 168" fill-rule="evenodd" fill="url(#g)"><defs>'+grad("g","ffedbe","e9b768")+"</defs>"
css = ''
for index,(item,d) in enumerate(relics.items()):
    x,y = index%7,index//7
    atlas += f'<path transform="translate({x*24} {y*24})" d="{d}"/>'
    css += f'[data-glossary="relic:{item}"]{{--stamp:{x*100/6:.4g}% {y*100/6:.4g}%}}\n'
save('icons/v9/relics.svg',atlas+'</svg>','49 engraved relic silhouettes')
manifest['artRevision'] = '9.0.0'
sheet = root/'css/style.css'
marker = '/* v9 relic stamp coordinates */'
s = sheet.read_text()
if marker in s:
    s = s.split(marker)[0]+marker+'\n'+css+s[s.index('/* end stamps */'):]
else:
    s += '\n'+marker+'\n'+css+'/* end stamps */\n'
sheet.write_text(s)

# A lantern in the high court. This is the act-two setting for any encounter.
# Build in a separate pass so its random ink flecks don't move the earlier ones.
window = oval(294,232,243,242,'url(#a)',.6)
window += '<circle cx="300" cy="234" r="192" fill="none" stroke="#0c181e" stroke-width="36"/><circle cx="300" cy="234" r="182" fill="none" stroke="#bd8751" stroke-width="3"/>'
window += p('M0 14H600V51H0ZM0 0H82V505H0ZM516 0H600V510H516ZM38 393H543V417H38Z')
window += p('M93 42V386M502 39V418M161 103V365M440 112V352','none',ink,7)
window += p('M129 107 105 161 117 267M469 129Q533 243 442 349','none','#cf9053',3)
window += place('l',304,195,2.15)+place('l',93,113,.73)+place('l',511,126,.62)
window += p('M0 412 308 381 600 401V520H0Z',ink)
window += oval(285,404,256,28,'url(#a)',.56)
window += p('M94 376 244 363 289 378 292 411 129 422 93 406Z','#50332a','#ae7041',3)
window += p('M98 386 242 376 248 400 98 408ZM187 364 234 361 253 367 208 370Z','#eab679')
window += p('M101 398 222 389M137 403 244 395M169 382 174 408','none','#855938',3)
window += p('M381 373Q401 321 391 310Q442 256 479 313L486 385Q429 424 381 373Z',ink,'#643922',3)
window += p('M389 310Q435 283 478 312Q424 329 389 310M397 333 405 370 423 391 399 381Z','#b47e4e')
window += p('M426 304V281','none','#352824',6)
window += oval(429,271,72,79,'url(#a)')+p('M425 282Q405 272 434 230Q451 272 425 282Z','url(#f)')
window += dust(302,211,233,171,60)
scene('v9/court','忘川天阙 · 掌灯',window,fire+metal+lantern)
(assets/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
