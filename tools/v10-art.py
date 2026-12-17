"""Rebuild static art from an unmodified v9 assets directory. Pillow, NumPy, SciPy."""
import base64
import io
import re
import sys
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as blur, minimum_filter, maximum_filter

src = Path(sys.argv[1])
dst = Path('assets')
assert src.resolve() != dst.resolve()
manifest = json.loads((dst / 'manifest.json').read_text())
entries = {a['path']: a for a in manifest['assets']}
original = {a['path']: a for a in json.loads((src / 'manifest.json').read_text())['assets']}


def save(path, image, technique, quality):
    out = dst / path
    ref = original[str(out)]
    assert hashlib.sha256((src / path).read_bytes()).hexdigest() == ref['sha256']
    image.save(out, quality=quality, method=5)
    entries[str(out)].update(version='10.0.0', purpose='v10 ' + ('scene' if image.mode == 'RGB' else 'portrait'),
                            technique=ref.get('technique','') + ' | v10 ' + technique,
                            sourceSHA256=ref['sha256'], bytes=out.stat().st_size,
                            sha256=hashlib.sha256(out.read_bytes()).hexdigest(), dimensions=list(image.size))


def clip(x):
    return np.clip(x, 0., 1.)


def ramp(x, lo, hi):
    a = clip((x - lo) / (hi - lo))
    return a*a*(3 - 2*a)


def matte(name, rgb, a):
    y, x = np.indices(a.shape, dtype=np.float32)
    h, w = a.shape
    if name in ('warden', 'herbalist', 'lamplighter'):
        # The old heraldic frames are thin lines embedded in the alpha channel.
        floor = np.where(y > h * .94, .68, .24 if name != 'lamplighter' else .16)
        body = maximum_filter(minimum_filter(a, 7), 7)
        a = ramp(.78 * body + .22 * a, floor, .93)
        if name == 'warden':
            # Taper the squared-off cloak edges left by the original portrait crop.
            a *= ramp(np.minimum(x - 111, 528 - x), 0, 14 + 29*ramp(y, 590, 805))
    elif name == 'bat':
        # Only remove the dark negative space between the wings, retaining the horns.
        gap = Image.new('L',(w,h))
        ImageDraw.Draw(gap).polygon([(139,0),(141,49),(117,99),(105,177),(111,226),(137,259),
            (156,250),(145,135),(166,168),(181,204),(190,218),(194,199),
            (222,199),(227,213),(238,191),(266,145),(261,221),(274,258),
            (295,247),(310,193),(303,131),(292,91),(272,49),(276,0)],255)
        a *= 1 - blur(np.asarray(gap,dtype=np.float32)/255, 2) * (1-ramp(rgb.max(2), 5, 32))
        # The very ends of the wings were cropped vertically on the v9 plate.
        # Follow a shallow arc down to the last hooked quill.
        margin = 3 + 30*np.minimum(((y-285)/194)**2,1.3) + 3*np.cos(y*.065)
        a *= ramp(np.minimum(x, w-1-x)-margin, -3, 10)
    elif name == 'scribe':
        # Ghostly robe and trailing smoke, but a solid face, hands and book.
        core = Image.new('L', (w,h))
        ImageDraw.Draw(core).polygon([(141,60),(189,73),(206,50),(231,51),(240,60),(286,43),
            (264,75),(246,88),(242,136),(310,196),(367,301),(352,396),(385,571),
            (359,617),(388,744),(335,747),(297,732),(299,803),(260,803),(254,749),
            (194,733),(192,771),(105,786),(102,771),(148,732),(81,732),(103,611),(118,445),
            (53,440),(84,266),(53,239),(56,204),(107,264),(147,242),(180,171),(198,157),
            (177,91),(154,83)],255)
        a = np.maximum(blur(np.asarray(core,dtype=np.float32)/255, 3.2)*.98,
                       ramp(blur(a,1),.004,.12)*.86)
        rgb[:] *= .76
    elif name == 'widow':
        a = 1 - (1-a)**2.7
    if name in ('empress','ferryman','scribe','widow','paper','moth'):
        a *= ramp(np.minimum(x, w-1-x), 0, 24) * ramp(h-y, 0, 45)
    a = ramp(a,.055,.96)
    # Pull colour in from the opaque side of the boundary in premultiplied space.
    edge = clip(1-a*1.12)[:,:,None]
    weight = a**3
    norm = blur(weight,3) + .00001
    for c in range(3):
        avg = blur(rgb[:,:,c]*weight,3)/norm
        rgb[:,:,c] += (avg-rgb[:,:,c])*edge[:,:,0]
    return blur(a, 1.45)


def relight(rgb, a, name):
    # A narrow gold contour faces the lamp at left, blue bounce faces the river.
    h, w = a.shape
    y, x = np.indices(a.shape, dtype=np.float32)
    hero = name in ('warden','herbalist','lamplighter')
    def facing(dx, dy, sigma):
        v = blur(a,sigma)
        o = np.pad(v, ((dy,0),(abs(dx),abs(dx))))
        return clip((a - o[:h,abs(dx)-dx:abs(dx)-dx+w]) * 1.24)
    contour = facing(6, 4, 3)
    gold = contour*.94 + facing(20,8,12)*.36 + facing(53,28,35)*.16
    cool = facing(-8, 6, 4)*.80 + facing(-26,10,18)*.22
    # Light grazes inked shapes, falling off at the feet. Avoid a solid outline.
    value = rgb.mean(2)
    light = (.67 + .42*clip(blur(value,4)/60)) * (1 - .67*ramp(y/h,.57,1))
    key = np.exp(-((x/w-.43)**2/.098 + (y/h-.21)**2/.086))
    reflectance = 1 - ramp(value,95,225)
    lift = 1 + (.35 if hero else .25) * reflectance + .32*key*reflectance
    low = blur(value, 1.7)
    for c,(warm, cold, ink, face) in enumerate(zip((176,118,58),(54,116,141),(4,10,12),(12,7,2))):
        v = rgb[:,:,c]
        diffuse = (v*.92 + .08*low + .13*(value-low)) * lift
        rim = (warm*gold + cold*cool)*light * (.42 + .125*ramp(value,62,9))
        lit = diffuse + reflectance*(ink + face*key) + rim*(1-.63*ramp(v,45,225))
        rgb[:,:,c] = lit * (1-.3*ramp(y/h,.87,1))


def portrait(path):
    raw = np.asarray(Image.open(src/path).convert('RGBA'), dtype=np.float32)
    rgb = raw[:,:,:3].copy()
    a = matte(path.stem, rgb, raw[:,:,3]/255)
    relight(rgb, a, path.stem)
    rgba = np.dstack([rgb, a*255])
    image = Image.fromarray(np.clip(rgba+.5, 0, 255).astype(np.uint8))
    save(path, image, 'weighted colour pull and hand-shaped feather matte, left lamp and cool reflected light', 86)


def scene(act):
    # Start with the clean landscape, never with a rasterized UI screenshot.
    path = Path('scenes') / f'combat-composite-act{act}.webp'
    source = Path('scenes') / f'act{act}-art5.webp'
    base = Image.open(src/source).convert('RGB').resize((1600,506), Image.Resampling.LANCZOS)
    rgb = np.asarray(base, dtype=np.float32)
    rgb = np.pad(rgb, ((0,136),(0,0),(0,0)), mode='edge')
    r = np.random.default_rng(22190+act)
    y, x = np.indices(rgb.shape[:2],dtype=np.float32)
    x /= 1600
    y /= 642
    luma = rgb.mean(2)
    far = 1-ramp(y,.28,.64)
    shadows = ramp(luma, 2, 50)
    heat = clip((rgb[:,:,0] - rgb[:,:,2])/78)
    # Diffuse detail as a function of depth, preserve the bridge at mid-distance.
    soft = blur(rgb,(1.5,1.5,0))
    rgb += (soft-rgb) * (.13+.72*far[:,:,None])
    haze = np.zeros_like(x)
    for z, gain in [(9,.42),(24,.23),(55,.18),(133,.1)]:
        field = Image.fromarray(r.standard_normal((z,z//2+5)).astype('f'))
        haze += np.asarray(field.resize((1600,642),Image.Resampling.BICUBIC))*gain
    def glow(cx,cy,rx,ry):
        return np.exp(-((x-cx)/rx)**2 - ((y-cy)/ry)**2)
    dusk = glow(.35,.30,.26,.28)
    fog = (.74+.32*haze)*(glow(.57,.37,.51,.089)*.85 +
                          glow(.52,.54,.60,.049)*1.2 + glow(.49,.62,.39,.038)*.6)
    light = glow(.083,.358,.11,.21)+glow(.90,.425,.083,.19) if act==1 else glow(.37,.36,.17,.16)
    shade = (1-.57*clip(((x-.49)/.58)**2+((y-.33)/.61)**2)**1.5)*(1-ramp(y,.57,.80))
    grain = r.standard_normal(x.shape)*2.15
    for c,(offset,tint,mist,key) in enumerate(zip((6,16,22),(.32,.43,.46),(28,45,45),(94,50,13))):
        layer = luma*.24 + (rgb[:,:,c] - luma)*(.32+.35*heat)
        layer += shadows*14*tint + (luma-28)*tint*(.35 if act==2 else .56)
        layer += fog*mist + (dusk*.19+light*.52)*key + heat*key*.49
        rgb[:,:,c] = offset + shade*(layer+grain)
    image = Image.fromarray(np.clip(rgb,0,255).astype('uint8'))
    save(path, image,'clean plate, depth blur, lamp grade, river mist and grain', 89)
    ref = original[str(dst/source)]
    entries[str(dst/path)].update(source=ref['path'], sourceSHA256=ref['sha256'],
                                  license=ref['license'], author=ref['author'])


def card(full):
    # The v7 illustrations share an inked silhouette group and a painted backdrop.
    out = dst / full.relative_to(src)
    ref = original[str(out)]
    assert ref['sha256'] == hashlib.sha256(full.read_bytes()).hexdigest()
    art = full.read_text()
    defs = '<radialGradient id="sun"><stop stop-color="#ffedaa"/><stop offset=".82" stop-color="#edac5d"/><stop offset="1" stop-color="#ca6942"/></radialGradient>'
    seed = int(ref['sha256'][:6],16)
    r = np.random.default_rng(seed)
    sun = 70 if seed%2 else 177
    hills = f'<circle cx="{sun}" cy="74" r="39" fill="url(#sun)" opacity=".65" stroke="none"/>'
    for base, color in ((95,'#365054'), (117,'#13262e')):
        line = ' '.join(f'{x} {base+int(r.integers(-24,23))}' for x in range(0,241,15))
        hills += f'<path fill="{color}" opacity=".8" stroke="none" d="M0 180L{line}V180Z"/>'
    flecks = ''.join(f'M{r.integers(10,231)} {r.integers(28,124)}l{r.integers(1,6)} -2' for _ in range(15))
    rays = f'<path d="{flecks}" stroke="#ffda85" opacity=".72" stroke-width="2"/>'
    art = art.replace('</defs>',defs+'</defs>').replace('fill="url(#glow)" stroke="none"/>',
        'fill="url(#glow)" stroke="none"/>'+hills)
    art = art.replace('<g stroke-linecap="round">',rays+'<g stroke-linecap="round" transform="translate(31 5) scale(.9)">')
    out.write_text(art)
    entries[str(out)].update(version='10.0.0', sourceSHA256=ref['sha256'],
        purpose='v10 landscape card, project ink illustration', source='v9 '+ref['path'],
        technique='Original vector sun, seeded ridge lines, sparks and recomposed motif',
        sha256=hashlib.sha256(out.read_bytes()).hexdigest(), bytes=out.stat().st_size)


def fibre():
    # Embedded to preserve the asset-count contract of v9.
    r = np.random.default_rng(101)
    a = r.normal(size=(64,64))
    a = .62*a + .22*np.roll(a,1,axis=1) + .16*np.roll(a,2,axis=1)
    stamp = Image.fromarray(np.where(a[:,:,None]>0, [249,212,152],[0,9,17]).astype('uint8'))
    stamp.putalpha(Image.fromarray(np.clip(np.abs(a)*5.3,0,13).astype('uint8')))
    buffer = io.BytesIO()
    stamp.save(buffer,format='WEBP',quality=12,alpha_quality=25,method=6)
    data = buffer.getvalue()
    css = Path('css/style.css')
    token = '--fibre:url("data:image/webp;base64,' + base64.b64encode(data).decode() + '");'
    text, count = re.subn(r'--fibre:url\("data:image/webp;base64,[^"]+"\);',token,css.read_text())
    assert count == 1
    css.write_text(text)
    manifest['embeddedArt'] = [dict(id='v10.fibre', path='css/style.css#--fibre', version='10.0.0',
        purpose='tileable paper grain', license='original-project-art', author='Ember Spire project',
        source='tools/v10-art.py fibre() seed 101', sha256=hashlib.sha256(data).hexdigest(),
        dimensions=[64,64], bytes=len(data))]


def main():
    for full in sorted((src/'portraits-ai').glob('*.webp')):
        if len(sys.argv) < 3 or full.stem in sys.argv[2:]:
            portrait(full.relative_to(src))
    for act in (1,2):
        if len(sys.argv) < 3 or 'scene' in sys.argv[2:]:
            scene(act)
    if len(sys.argv) < 3 or 'cards' in sys.argv[2:]:
        for full in sorted((src/'cards/v7').glob('*.svg')):
            card(full)
    if len(sys.argv) < 3 or 'fibre' in sys.argv[2:]:
        fibre()
    manifest['artRevision'] = '10.0.0'
    # The legacy generation list is also used by tooling that validates current bytes.
    manifest['generatedArt'] = [entries[a['path']].copy() for a in manifest['generatedArt']]
    (dst/'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n')


if __name__ == '__main__':
    main()
