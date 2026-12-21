"""Create lane-local verification tools from the v16 acceptance contract."""
from pathlib import Path
import json, hashlib
ROOT = Path(__file__).resolve().parents[1]
for name in ['shots.cjs', 'pixel-audit.py', 'perf.cjs', 'validate.cjs', 'presentation.cjs']:
    source = (ROOT / ('tools/v16-art-' + name)).read_text()
    source = source.replace('v16-art', 'v17-art').replace('V16_ART_', 'V17_ART_')
    if name == 'shots.cjs':
        source = source.replace("return {checked:items.length,outside,hits,overflow};", """const geometry = selector => [...document.querySelectorAll(selector)].map(el => {
      const r=rect(el), s=getComputedStyle(el);
      return {selector, class:el.className, key:el.dataset.portrait||el.dataset.cardId||null,
       rect:[r.x,r.y,r.width,r.height].map(v=>+v.toFixed(2)), areaRatio:+(r.width*r.height/(innerWidth*innerHeight)).toFixed(5),
       filter:s.filter, backdrop:s.backdropFilter, blend:s.mixBlendMode, shadow:s.boxShadow,
       font:s.fontSize, color:s.color, background:s.backgroundColor, objectFit:s.objectFit};
     });
     const actors=['.hero .portrait','.enemy .portrait','.hero .portrait>img','.enemy .portrait>img','.intent','.battle-caption','.topbar','.energy-display','.combat-actions','.hand .card','.hand .card-art','.hand .card-art img','.node-illustration','.map-note','.journey-hero'].flatMap(geometry);
     const costly=[...document.querySelectorAll('main.scene *, .topbar *')].flatMap(el=>{
      const s=getComputedStyle(el),r=rect(el);
      if(!r.width||!r.height||s.display==='none')return [];
      return [null,'::before','::after'].flatMap(pseudo=>{const q=pseudo?getComputedStyle(el,pseudo):s;
       if(pseudo && (q.content==='none'||q.content==='normal'))return [];
       return q.filter!=='none'||q.backdropFilter!=='none'||q.mixBlendMode!=='normal'?
        [{tag:el.tagName,cls:el.className,pseudo,filter:q.filter,backdrop:q.backdropFilter,blend:q.mixBlendMode,area:Math.round(r.width*r.height)}]:[];
      });
     });
     return {checked:items.length,outside,hits,overflow,actors,costly};""")
    (ROOT / ('tools/v17-art-' + name)).write_text(source)
protected = [p for folder in ['js','tests','versions'] for p in (ROOT/folder).rglob('*')
             if p.is_file() and p.suffix in ['.js','.cjs','.html'] and str(p.relative_to(ROOT)) != 'js/ui.js'
             and not str(p.relative_to(ROOT)).startswith('js/art')]
protected += [ROOT/p for p in ['index.html','build.py','STATUS.md','INTERFACES.md']]
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
out = {'createdBy':'tools/v17-art-prepare.py','baseline':'af62eed / 16.0.0',
       'files':{str(p.relative_to(ROOT)):sha(p) for p in protected},
       'ownedInputs':{p:sha(ROOT/p) for p in ['css/style.css','js/ui.js','assets/manifest.json']}}
(ROOT/'reports/v17-art-validation-protected-baseline.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({'tools':5,'protectedFiles':len(protected),'playwright':(ROOT/'.tools/node_modules/playwright').exists()}))
