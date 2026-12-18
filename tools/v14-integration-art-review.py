"""Build indexed contact sheets and paired comparisons from offline screenshots."""
import hashlib, json, sys
from pathlib import Path
from PIL import Image, ImageDraw
root=Path('shots/v14-integration-art')
order='menu combat hand hand2 reward shop event event2 chest map map2 codex bestiary record folio achievements weekly victory defeat archive chronicle depth-hand depth-event depth-relic depth-progress resumed'.split()
reports={}
for version in sys.argv[1:] or ['before','after']:
    files={}
    info=json.loads(Path(f'reports/v14-integration-art-{version}.json').read_text())
    for shot in info['shots']:
        file=Path(shot['file'])
        assert Image.open(file).size==tuple(shot['viewport'].values())
        assert hashlib.sha256(file.read_bytes()).hexdigest()==shot['sha256']
        files[shot['name'],shot['viewport']['width']]=file
    reports[version]=files
def sheet(name,files,cols,width):
    images=[]
    for f in files:
        im=Image.open(f).convert('RGB')
        im.thumbnail((width,420),Image.Resampling.LANCZOS)
        images.append(im)
    h=max(im.height for im in images)+19
    out=Image.new('RGB',(cols*width,h*((len(files)+cols-1)//cols)),'#060e12')
    for i,(im,f) in enumerate(zip(images,files)):
        x=i%cols*width;y=i//cols*h
        out.paste(im,(x+(width-im.width)//2,y+18))
        ImageDraw.Draw(out).text((x+6,y+2),str(f.relative_to(root)),fill='#edce9c')
    out.save(root/(name+'.jpg'),quality=92,subsampling=0)
for width in (667,844,1440,390):
    for version,files in reports.items():
        items=[files[k,width] for k in order if (k,width) in files]
        if items:sheet(f'{version}-{width}',items,2 if width==390 else 4,450)
    if len(reports)==2:
        keys=[(k,width) for k in order if all((k,width) in files for files in reports.values())]
        for i in range(0,len(keys),4):
            sheet(f'pair-{width}-{1+i//4}',[files[key] for key in keys[i:i+4] for files in reports.values()],2,700)

# Standalone offline viewer uses the captured reports as its sole image index.
if set(reports)=={'before','after'}:
    mapping={}
    for edition in ('before','after'):
        info=json.loads(Path(f'reports/v14-integration-art-{edition}.json').read_text())
        for shot in info['shots']:
            width=Path(shot['file']).stem.rsplit('-',1)[1]
            mapping.setdefault(width,{}).setdefault(shot['name'],{})[edition]=str(Path(shot['file']).relative_to(root))
    html='<!doctype html><meta charset="utf-8"><title>EMBER SPIRE v13 / v14</title><style>body{background:#0b171c;color:#eed4aa;font:15px sans-serif}nav{display:flex;gap:16px;padding:10px}.frames{display:flex;gap:8px;align-items:flex-start}figure{margin:0;flex:1}img{max-width:100%;height:auto}figcaption{padding:8px}select{font:inherit}</style><nav><label>Viewport <select id="size"></select></label><label>Scene <select id="scene"></select></label><label><input id="slider" type="checkbox"> Pair</label></nav><main class="frames"><figure><figcaption>v13 before</figcaption><img id="before"></figure><figure><figcaption>v14 after</figcaption><img id="after"></figure></main><script>const data='+json.dumps(mapping)+';const size=document.querySelector("#size"),scene=document.querySelector("#scene");for(const w of ["667","844","1440","390"]){size.add(new Option(w,w))}function show(){const pair=data[size.value][scene.value];for(const id of ["before","after"]){const im=document.querySelector("#"+id);im.hidden=!pair[id];if(pair[id])im.src=pair[id]}}function list(){scene.replaceChildren();for(const name of Object.keys(data[size.value]))scene.add(new Option(name,name));show()}size.onchange=list;scene.onchange=show;list();</script>'
    (root/'compare.html').write_text(html)
