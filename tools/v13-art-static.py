"""Integrated v13 syntax, source-scope, build, balance and asset checks."""
import ast
import base64
import hashlib
import json
import re
import subprocess
import zlib
from datetime import datetime, timezone
from pathlib import Path

report = {
    'created': datetime.now(timezone.utc).isoformat(),
    'syntax': [],
    'python': [],
    'protectedSources': [],
    'pass': False,
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def payload(path):
    text = Path(path).read_text()
    packed = text.split('id="ember-package">', 1)[1].split('</script>', 1)[0]
    return json.loads(packed)


def unpack(pair):
    length, data = pair
    alphabet = re.search(r"ALPHABET = '([^']+)'", Path('build.py').read_text())[1].encode()
    translation = bytes.maketrans(alphabet, base64._b85alphabet)
    return base64.b85decode(data.encode().translate(translation))[:length]


changed_sources = {
    'js/ui.js', 'js/fx.js', 'js/audio.js', 'js/ai.js', 'js/cards.js',
    'js/combat.js', 'js/core.js', 'js/data/cards.js', 'js/data/enemies.js',
    'js/data/events.js', 'js/data/relics.js', 'js/enemies.js', 'js/map.js',
    'js/relics.js', 'js/storage.js',
}
try:
    for folder in ['js', 'tools', 'tests']:
        for path in sorted(Path(folder).rglob('*')):
            if path.suffix in ['.js', '.mjs', '.cjs']:
                subprocess.run(['node', '--check', str(path)], check=True)
                report['syntax'].append(str(path))

    python_files = [Path('build.py')]
    python_files.extend(sorted(Path('tools').rglob('*.py')))
    python_files.extend(sorted(Path('assets').rglob('*.py')))
    for path in python_files:
        ast.parse(path.read_text(), filename=str(path))
        report['python'].append(str(path))

    tests = subprocess.run(
        ['node', '--test', *sorted(str(p) for p in Path('tests').glob('*.test.cjs'))],
        text=True, capture_output=True,
    )
    report['tests'] = {'status': tests.returncode, 'output': tests.stdout, 'errors': tests.stderr}
    assert tests.returncode == 0

    build = json.loads(Path('reports/v13-integration-build.json').read_text())
    assert digest(Path(build['output']).read_bytes()) == build['sha256']
    assert Path('versions/v13.html').read_bytes() == Path(build['output']).read_bytes()
    old_path = Path('versions/v12.html')
    assert digest(old_path.read_bytes()) == '6c7be52c066274dddfb62408426c8f5d3a0117a04c55e8a9ae4c8bb1903fb9ed'
    old = payload(old_path)
    new = payload(build['output'])
    before_js = zlib.decompress(unpack(old['js']['data']), -15).decode()
    after_js = zlib.decompress(unpack(new['js']['data']), -15).decode()
    scripts = re.findall(r'<script src="([^"]+)"></script>', Path('index.html').read_text())
    for source_path in scripts:
        source = re.sub(r'(?m)^//# sourceMappingURL=.*$', '', Path(source_path).read_text())
        assert source in after_js, source_path
        if source_path not in changed_sources:
            assert source in before_js, source_path
            report['protectedSources'].append({'path': source_path, 'sha256': digest(source.encode())})

    manifest = json.loads(Path('assets/manifest.json').read_text())
    assert len(manifest['assets']) == manifest['assetCount'] == len(new['assets']) + len(new['aliases']) == 254
    assert all(new['assets'][key] == value for key, value in old['assets'].items())
    for asset_path, record in new['assets'].items():
        assert unpack(record['data']) == Path(asset_path).read_bytes(), asset_path
    added = sorted(set(new['assets']) - set(old['assets']))
    assert len(added) == 12
    report['assets'] = {
        'count': manifest['assetCount'], 'unchanged': len(old['assets']),
        'aliases': len(new['aliases']), 'added': added, 'exactBytes': True,
    }

    balance = json.loads(Path('reports/v13-depth-balance.json').read_text())
    summary = balance['summary']
    rows = balance['records']
    assert len(rows) == summary['runs'] == 1200
    assert sum(row['win'] for row in rows) == summary['wins'] == 374
    assert all(row['seed'] == (index * 7919 + 12345) & 0xffffffff for index, row in enumerate(rows))
    assert summary['timeouts'] == 0 and 25 <= summary['clearRate'] <= 45
    assert all(summary['checks'].values())
    report['balance'] = {
        'sha256': digest(Path('reports/v13-depth-balance.json').read_bytes()),
        'runs': len(rows), 'wins': summary['wins'], 'clearRate': summary['clearRate'],
        'timeouts': summary['timeouts'], 'checkedSeeds': True,
    }

    offline = json.loads(Path('reports/v13-depth-offline.json').read_text())
    assert offline['pass'] and len(offline['sources']) == 13 and len(offline['targets']) == 62
    assert not offline['errors'] and not offline['external'] and not offline['failed']
    report['offline'] = {'sources': 13, 'migrations': 62, 'external': 0, 'errors': 0, 'failed': 0}
    report['pass'] = True
finally:
    Path('reports/v13-art-static.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print('pass', report['pass'], 'scripts', len(report['syntax']), 'python', len(report['python']),
          'protected scripts', len(report['protectedSources']))
