#!/usr/bin/env python3
"""Audit asset delta, ownership, offline size and original SVG budget against immutable v6."""
from pathlib import Path
import json,re,hashlib,base64
ROOT=Path(__file__).resolve().parents[1]
sha=lambda b:hashlib.sha256(b).hexdigest()
baseline=json.loads((ROOT/'reports/v7-art-scope.json').read_text())
protected=[{'path':p,'unchanged':sha((ROOT/p).read_bytes())==h} for p,h in baseline['protected'].items()]
v6=(ROOT/'versions/v6.html').read_text(); old=json.loads(re.search(r'window\.__ASSETS__=(.*?);for\(',v6).group(1))
manifest=json.loads((ROOT/'assets/manifest.json').read_text()); current={a['path']:a for a in manifest['assets']}
added=[];changed=[];hashed=[]
for p,a in current.items():
 b=(ROOT/p).read_bytes();hashed.append(sha(b)==a['sha256'])
 if p.startswith('assets/portraits/'):continue
 if p not in old:added.append({'path':p,'bytes':len(b)})
 elif b!=base64.b64decode(old[p].split(',')[1]):changed.append({'path':p,'before':len(base64.b64decode(old[p].split(',')[1])),'after':len(b)})
single=ROOT/'shots/v7-art/ember-spire-single.html';size=single.stat().st_size;delta=size-baseline['v6SingleBytes']
svg=[ROOT/p for p in current if p.endswith('.svg') and (p in [x['path'] for x in added+changed])]
css=(ROOT/'css/style.css').read_text().split('/* === V7 ART GENERATED LAYER === */')[1]
report={'pass':all(p['unchanged'] for p in protected) and all(hashed),'protectedFiles':protected,'gameplayAndSavesUnchanged':all(p['unchanged'] for p in protected if p['path'].startswith('js/')),'manifest':{'count':len(current),'hashesPass':sum(hashed),'svg':sum(p.endswith('.svg') for p in current),'webp':sum(p.endswith('.webp') for p in current)},'added':added,'changed':changed,'addedAssetBytes':sum(x['bytes'] for x in added),'assetNetDeltaBytes':sum(x['bytes'] for x in added)+sum(x['after']-x['before'] for x in changed),'newArtSvgBudget':{'count':len(svg),'filters':sum(len(re.findall(r'<filter\b',p.read_text())) for p in svg),'animations':sum(len(re.findall(r'<animate\b|<animateTransform\b',p.read_text())) for p in svg)},'newCssBudget':{'bytes':len(css.encode()),'keyframes':css.count('@keyframes'),'fontFaceRequests':css.count('@font-face'),'imports':css.count('@import')},'build':{'command':'python3 build.py --output shots/v7-art/ember-spire-single.html','bytes':size,'sha256':sha(single.read_bytes()),'v6Bytes':baseline['v6SingleBytes'],'deltaBytes':delta,'deltaPercent':round(delta/baseline['v6SingleBytes']*100,2),'embeddedUniqueAssets':len(current)-21,'portraitAliases':21,'growthJustification':'108 original vector illustrations, 25 pictograms, 7 new scene overlays and 9 deepened scene SVGs. Existing build.py embeds CSS image references and manifest resolver data separately; kept untouched for perf lane ownership. No new raster images or runtime libraries.'},'integrationHooks':{'required':'.node-screen[data-act="1"|"2"] from run.act for node scene act differentiation; v6 DOM lacks act and safely uses act1.','optional':['.card[data-card-id="<stable card id>"] for localization-independent artwork mapping','.relic-entry.is-locked for achievement contrast instead of v6 inline opacity selector']}}
(ROOT/'reports/v7-art-validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print('PASS' if report['pass'] else 'FAIL',len(protected),'protected files;',len(added),'added,',len(changed),'changed assets;',size,'bytes;',f'+{delta} ({report["build"]["deltaPercent"]}%)')
if not report['pass']:raise SystemExit(1)
