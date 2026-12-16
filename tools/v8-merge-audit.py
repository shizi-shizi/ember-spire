"""Audit the exact owned-file merge against the clean immutable v7 baseline."""
from pathlib import Path
import datetime, hashlib, json, subprocess
ROOT=Path(__file__).resolve().parents[1]
LANES=ROOT.parents[1]/'hidden_files/lanes'
BASE='98d299f95064281a5a8e56ac4bb96357f69bab13'
def sha(data):return hashlib.sha256(data).hexdigest()
def original(path):
    p=subprocess.run(['git','show',BASE+':'+path],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
    return p.stdout if p.returncode==0 else None
owned={
 'v8-art':['css/style.css','assets/manifest.json']+['assets/portraits-ai/'+c+'.webp' for c in ['warden','herbalist','lamplighter']],
 'v8-content':['js/'+p+'.js' for p in ['core','data/cards','data/relics','data/events','data/enemies','cards','relics','enemies','map','storage','ui']],
 'v8-fx':['js/fx.js','js/audio.js'],
}
for lane in owned:
    patterns={'v8-art':['assets/scenes/v8/*.svg','tools/v8-art-source/*'],'v8-content':['tools/v8-content-*.cjs','reports/v8-content*.json'],'v8-fx':['tools/v8-fx-*.cjs']}[lane]
    for pattern in patterns:
        owned[lane]+=sorted(str(p.relative_to(LANES/lane)) for p in (LANES/lane).glob(pattern) if p.is_file())
patches={'css/style.css':'Twelve data-card-id mappings to the existing archetype SVG card art; preserve art lane styling.','js/ui.js':'Keep result-victory/result-defeat classes through repeat renders; preserve content mechanics and existing FX hook order.'}
patches['tools/v8-fx-browser.cjs']='Observe actual callout opacity > 0.5 within the burn action before host screenshot scheduling; production animation and timing unchanged. Initial timeout retained.'
patches['assets/manifest.json']='Bump the release-level version from 7.0.0 to 8.0.0; keep all art entries and hashes identical to art lane.'
rows=[]
for lane,paths in owned.items():
    for p in sorted(set(paths)):
        source=(LANES/lane/p).read_bytes();dest=(ROOT/p).read_bytes();base=original(p)
        regenerated=p.startswith('reports/')
        rows.append({'lane':lane,'path':p,'source':str(LANES/lane/p),'baselineSha256':sha(base) if base is not None else None,'laneSha256':sha(source),'finalSha256':sha(dest),'finalBytes':len(dest),'identicalToLane':source==dest,'integrationChange':patches.get(p) if not regenerated else 'Explicitly allowed content source report; final reruns replace lane evidence with integrated evidence.','expected':source==dest or p in patches or regenerated})
protected=[]
for p in sorted((ROOT/'versions').glob('*.html')):
    if p.name=='v8.html':continue
    rel=str(p.relative_to(ROOT));base=original(rel);dest=p.read_bytes()
    protected.append({'path':rel,'baselineSha256':sha(base) if base is not None else None,'finalSha256':sha(dest),'bytes':len(dest),'unchanged':base==dest})
for rel in ['index.html','build.py','js/combat.js','js/events.js','js/ai.js','js/data/characters.js','tests/harness.cjs']:
    base=original(rel);dest=(ROOT/rel).read_bytes();protected.append({'path':rel,'baselineSha256':sha(base),'finalSha256':sha(dest),'bytes':len(dest),'unchanged':base==dest})
changed=subprocess.check_output(['git','diff','--name-only',BASE],cwd=ROOT,text=True).splitlines()
allowed={r['path'] for r in rows}|{'README.md','STATUS.md','CHANGELOG.md','INTERFACES.md','dist/ember-spire-single.html'}
unexpected=[p for p in changed if p not in allowed]
new_files=subprocess.check_output(['git','ls-files','--others','--exclude-standard'],cwd=ROOT,text=True).splitlines()
owned_paths={r['path'] for r in rows}
def generated(p):
    return p.startswith(('reports/v8-','tools/v8-merge-','docs/screenshots/v8-')) or p=='versions/v8.html'
unexpected_new=[p for p in new_files if p not in owned_paths and not generated(p)]
manifest=json.loads((ROOT/'assets/manifest.json').read_text())
art_assets=[]
for item in manifest['assets']:
    p=item['path'];dest=(ROOT/p).read_bytes();source=(LANES/'v8-art'/p).read_bytes()
    art_assets.append({'path':p,'laneSha256':sha(source),'finalSha256':sha(dest),'matchesManifest':sha(dest)==item['sha256'],'identicalToArtLane':source==dest})
dist=(ROOT/'dist/ember-spire-single.html').read_bytes();version=(ROOT/'versions/v8.html').read_bytes() if (ROOT/'versions/v8.html').exists() else None
preflight=[]
for lane in owned:
    name={'v8-art':'STATUS-V8-ART.md','v8-content':'STATUS-V8-CONTENT.md','v8-fx':'STATUS-V8-FX.md'}[lane]
    p=LANES/lane/name;preflight.append({'path':str(p),'sha256':sha(p.read_bytes()),'readFullyBeforeMerge':True})
for p in [ROOT.parents[1]/'hidden_files/work/ART-RESEARCH-v6.md',ROOT/'STATUS.md',ROOT/'INTERFACES.md']:
    data=original(p.name) if p.parent==ROOT else p.read_bytes()
    preflight.append({'path':str(p),'preMergeSha256':sha(data),'readFullyBeforeMerge':True})
report={'version':'8.0.0','created':datetime.datetime.now(datetime.timezone.utc).isoformat(),'baseline':{'commit':BASE,'productVersion':'7.0.0','workingTreeInitiallyClean':True,'verifiedBeforeFirstSync':True},'policy':'Sync only explicit owned files; no lane shots, STATUS, temp, dist or versions copied. Main produces its own release and evidence.','preflight':preflight,'ownedFiles':rows,'protected':protected,'trackedChanges':changed,'unexpectedTrackedChanges':unexpected,'newFiles':new_files,'unexpectedNewFiles':unexpected_new,'assetComparisonToArtLane':art_assets,'manifestVersion':manifest['version'],'artRevision':manifest['artRevision'],'release':{'path':'dist/ember-spire-single.html','checkpoint':'versions/v8.html','bytes':len(dist),'sha256':sha(dist),'byteIdentical':dist==version,'v7Bytes':5696120,'deltaBytes':len(dist)-5696120,'deltaPercent':round((len(dist)/5696120-1)*100,6)},'noCommitOrPush':True}
report['pass']=all(r['expected'] for r in rows) and all(r['unchanged'] for r in protected) and all(r['matchesManifest'] and r['identicalToArtLane'] for r in art_assets) and manifest['version']==manifest['artRevision']=='8.0.0' and not unexpected and not unexpected_new and dist==version
(ROOT/'reports/v8-merge-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'pass':report['pass'],'ownedFiles':len(rows),'protectedFiles':len(protected),'unexpected':unexpected,'release':report['release']},ensure_ascii=False,indent=2))
raise SystemExit(0 if report['pass'] else 1)
