#!/usr/bin/env python3
"""Assemble reviewable art CSS and refresh manifest without touching gameplay/build files."""
from pathlib import Path
import json,hashlib
ROOT=Path(__file__).resolve().parents[1]
css=ROOT/'css/style.css'; marker='/* === V7 ART GENERATED LAYER === */'
base=css.read_text().split(marker)[0].rstrip()
parts=['v7-card-mapping.css','v7-scenes.css','v7-icons.css','v7-ui.css']
missing=[p for p in parts if not (ROOT/'tools'/p).exists()]
if missing: raise SystemExit('Missing snippets: '+', '.join(missing))
css.write_text(base+'\n\n'+marker+'\n'+'\n'.join((ROOT/'tools'/p).read_text().rstrip() for p in parts)+'\n')
manifestPath=ROOT/'assets/manifest.json'; manifest=json.loads(manifestPath.read_text()); listed={a['path']:a for a in manifest['assets']}
paths=list((ROOT/'assets/cards/v7').glob('*.svg'))+list((ROOT/'assets/scenes/v7').glob('*.svg'))+list((ROOT/'assets/icons/v7').glob('*.svg'))
for p in sorted(paths):
 rel=str(p.relative_to(ROOT))
 if rel not in listed:
  item={'id':rel.removeprefix('assets/').removesuffix('.svg').replace('/','.'),'path':rel,'purpose':'original v7 '+('card illustration' if '/cards/' in rel else 'environment illustration' if '/scenes/' in rel else 'small-scale pictogram'),'version':'7.0.0','author':'Ember Spire project','license':'original-project-art','sha256':''}
  manifest['assets'].append(item);listed[rel]=item
for item in manifest['assets']:
 digest=hashlib.sha256((ROOT/item['path']).read_bytes()).hexdigest()
 if digest!=item['sha256']:
  item['sha256']=digest;item['version']='7.0.0'
manifest['version']='7.0.0';manifest['artRevision']='7.0.0';manifest['externalAssets']=False;manifest['assetCount']=len(manifest['assets'])
manifestPath.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print('Assembled',len(manifest['assets']),'assets;',css.stat().st_size,'CSS bytes')
