#!/usr/bin/env python3
"""Record v7 ownership, lane/baseline/final hashes and immutable checkpoints."""
from pathlib import Path
import hashlib
import json
import subprocess

ROOT = Path(__file__).resolve().parents[1]
LANES = ROOT.parent.parent / 'hidden_files/lanes'
BASELINE = '7aeafec'


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def digest(data):
    return hashlib.sha256(data).hexdigest()


sources = {}


def source(lane, rel):
    sources[rel] = (lane, LANES / ('v7-' + lane) / rel)


for lane, paths in {
    'art': ['assets', 'css/style.css', 'index.html'],
    'depth': ['js/data', 'js/cards.js', 'js/combat.js', 'js/enemies.js', 'js/events.js',
              'js/relics.js', 'js/map.js', 'js/core.js', 'js/storage.js', 'js/ui.js', 'js/ai.js'],
    'perf': ['js/fx.js', 'js/audio.js', 'build.py'],
}.items():
    for rel in paths:
        path = LANES / ('v7-' + lane) / rel
        if path.is_dir():
            for item in sorted(path.rglob('*')):
                if item.is_file() and '__pycache__' not in item.parts and item.suffix != '.pyc':
                    source(lane, str(item.relative_to(LANES / ('v7-' + lane))))
        else:
            source(lane, rel)
    for pattern in ({'art': ['tools/v7-*'], 'depth': ['tests/v7-depth*.cjs'],
                     'perf': ['tools/v7-perf*', 'tests/v7-perf*.cjs']}[lane]):
        for path in sorted((LANES / ('v7-' + lane)).glob(pattern)):
            if path.is_file():
                source(lane, str(path.relative_to(LANES / ('v7-' + lane))))
    for path in sorted((LANES / ('v7-' + lane) / 'reports').glob('v7-*.json')):
        source(lane, str(path.relative_to(LANES / ('v7-' + lane))))

tracked = set(git('ls-tree', '-r', '--name-only', BASELINE).decode().splitlines())
changed = set(git('diff', '--name-only', BASELINE).decode().splitlines())
changed.update(git('ls-files', '--others', '--exclude-standard').decode().splitlines())
rows = []
for rel in sorted(set(sources) | changed):
    if rel == 'reports/v7-merge-audit.json':
        continue  # The report cannot include a hash of itself.
    path = ROOT / rel
    if not path.is_file():
        continue
    lane, src = sources.get(rel, (None, None))
    final = digest(path.read_bytes())
    original = digest(git('show', BASELINE + ':' + rel)) if rel in tracked else None
    lane_hash = digest(src.read_bytes()) if src and src.is_file() else None
    owner = lane or ('integration documentation' if path.suffix == '.md' else
                     'build output' if rel.startswith(('dist/', 'versions/')) else 'integration verification')
    rows.append({'path': rel, 'owner': owner, 'bytes': path.stat().st_size,
                 'mainSha256': final, 'v6BaselineSha256': original,
                 'v6BaselineStatus': 'added' if original is None else 'unchanged' if final == original else 'modified',
                 'laneSource': str(src) if src else None, 'laneSourceSha256': lane_hash,
                 'byteIdenticalToLane': final == lane_hash if lane_hash else None})

checkpoints = []
for rel in sorted(p for p in tracked if p.startswith('versions/') and p.endswith('.html')):
    current, original = (ROOT / rel).read_bytes(), git('show', BASELINE + ':' + rel)
    checkpoints.append({'path': rel, 'bytes': len(current), 'sha256': digest(current),
                        'baselineSha256': digest(original), 'byteIdentical': current == original})
manifest = json.loads((ROOT / 'assets/manifest.json').read_text())
preserved = [{'path': a['path'], 'byteIdenticalToArtLane':
              (ROOT / a['path']).read_bytes() == (LANES / 'v7-art' / a['path']).read_bytes()}
             for a in manifest['assets']]
build = json.loads((ROOT / 'reports/v7-build.json').read_text())
baseline_bytes = (ROOT / 'versions/v6.html').stat().st_size
art_bytes = (LANES / 'v7-art/shots/v7-art/ember-spire-single.html').stat().st_size
perf_bytes = (LANES / 'v7-perf/dist/ember-spire-single.html').stat().st_size
current_head = git('rev-parse', 'HEAD').decode().strip()
baseline_head = git('rev-parse', BASELINE).decode().strip()
audit = {
    'version': '7.0.0', 'date': '2026-12-16', 'baseline': baseline_head,
    'initialGitStatus': 'clean; independently verified before any copy/edit',
    'headAfterMerge': current_head, 'noCommitOrPush': current_head == baseline_head,
    'scopeCount': len(rows), 'files': rows,
    'sourceStatuses': [{'lane': lane, 'path': str(LANES / ('v7-' + lane) / ('STATUS-V7-' + lane.upper() + '.md')),
                        'sha256': digest((LANES / ('v7-' + lane) / ('STATUS-V7-' + lane.upper() + '.md')).read_bytes())}
                       for lane in ['art', 'depth', 'perf']],
    'excludedLaneContent': ['shots/**', 'STATUS*.md', '.tools/**', 'temporary files', 'lane dist and versions snapshots'],
    'integrationDecisions': [
        'Depth mechanics and schema 2 retained. core VERSION normalized from 7.0.0-depth to 7.0.0.',
        'nodeScreen derives data-act=String(run.act) on every render for event/shop/rest/chest.',
        'cardHTML exposes stable data-card-id; 108 original card selectors use it; six new depth cards reuse their declared legacy SVG art so the art layer never hides their only illustration.',
        'Achievement is-locked/data-locked hooks drive the existing readable 0.74 opacity treatment.',
        'All 215 manifest asset bytes exactly match art lane; no resize/re-encoding/regeneration of finished artwork.',
        'Perf build.py adopted with a packed HTML-shell blank-line whitespace cleanup, applied before inserting payloads. One base85 binary per unique resource and shared CSS Blob URLs remove art CSS/resolver double embedding; source and asset payload bytes stay exact.',
        'v7-perf-smoke asset total follows the merged manifest; all other lane tests retain their mechanisms.',
        'Complete v6 acceptance inherited with only deliberate v7 contracts adapted: explicit flare branch, 88 glossary entries, v7 balance winner and compositor fallback.',
        'Lane reports copied as provenance; merged reruns overwrite matching report names. Lane status and screenshots never copied.',
        'Historical asset item versions remain provenance; release manifest/artRevision and product VERSION are 7.0.0.',
    ],
    'historicalCheckpoints': checkpoints, 'allHistoricalCheckpointsUnchanged': all(x['byteIdentical'] for x in checkpoints),
    'assetPreservation': preserved, 'allAssetsByteIdenticalToArtLane': all(x['byteIdenticalToArtLane'] for x in preserved),
    'build': build,
    'sizeComparison': {'v6Bytes': baseline_bytes, 'perfLaneOnlyBytes': perf_bytes, 'artLaneOnlyBytes': art_bytes,
                       'mergedBytes': build['bytes'], 'mergedVsV6Bytes': build['bytes'] - baseline_bytes,
                       'mergedVsV6Percent': round((build['bytes'] / baseline_bytes - 1) * 100, 2),
                       'mergedVsArtLaneBytes': build['bytes'] - art_bytes},
    'v7CheckpointByteIdentical': (ROOT / 'versions/v7.html').read_bytes() == (ROOT / 'dist/ember-spire-single.html').read_bytes(),
}
audit['pass'] = (audit['allHistoricalCheckpointsUnchanged'] and audit['allAssetsByteIdenticalToArtLane']
                 and audit['v7CheckpointByteIdentical'] and audit['noCommitOrPush'])
(ROOT / 'reports/v7-merge-audit.json').write_text(json.dumps(audit, ensure_ascii=False, indent=2) + '\n')
print('PASS' if audit['pass'] else 'FAIL', len(rows), 'audited files;', len(checkpoints), 'immutable checkpoints;',
      len(preserved), 'exact art assets;', build['bytes'], 'bytes')
if not audit['pass']:
    raise SystemExit(1)
