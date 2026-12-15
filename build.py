#!/usr/bin/env python3
"""Bundle manifest art, local styles/scripts and licenses into one offline HTML."""
import argparse, base64, json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent

def uri(path):
    mime = 'image/svg+xml' if path.suffix == '.svg' else 'image/webp'
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode()

def build(entry='index.html', output='dist/ember-spire-single.html'):
    html = (ROOT / entry).read_text()
    manifest = json.loads((ROOT / 'assets/manifest.json').read_text())
    assets, aliases = {}, {}
    for item in manifest['assets']:
        key = item['path']; path = ROOT / key
        # Art5 SVG compatibility wrappers alias the same WebP; embed each portrait once.
        if path.suffix == '.svg' and key.startswith('assets/portraits/'):
            webp = 'assets/portraits-ai/' + path.stem + '.webp'
            if (ROOT / webp).exists():
                aliases[key] = webp
                continue
        assets[key] = uri(path)
    def css(match):
        source = (ROOT / match[1]).read_text()
        source = re.sub(r'''url\((["']?)\.\./(assets/[^"')]+)\1\)''', lambda m: 'url("' + assets[m[2]] + '")', source)
        return '<style>\n' + source + '\n</style>'
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, html)
    def script(match):
        source = (ROOT / match[1]).read_text()
        source = re.sub(r'(?m)^//# sourceMappingURL=.*$', '', source)
        return '<script>\n' + source.replace('</script', '<\\/script') + '\n</script>'
    html = re.sub(r'<script src="([^"]+)"></script>', script, html)
    html = re.sub(r'href="(assets/[^"]+\.svg)"', lambda m: 'href="' + assets[m[1]] + '"', html)
    resolver = '<script>window.__ASSETS__=' + json.dumps(assets, ensure_ascii=False, separators=(',', ':')) + ';'
    resolver += 'for(const [alias,path] of Object.entries(' + json.dumps(aliases, separators=(',', ':')) + '))window.__ASSETS__[alias]=window.__ASSETS__[path];</script>'
    notices = {name: (ROOT / 'vendor' / name).read_text() for name in ['LICENSES.md', 'TSPARTICLES-LICENSE', 'TONE-LICENSE.md', 'TONE-BUNDLE-NOTICES.txt']}
    notice_json = json.dumps(notices, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    html = html.replace('<body>', '<body><script type="application/json" id="runtime-notices">' + notice_json + '</script>' + resolver)
    out = ROOT / output; out.parent.mkdir(parents=True, exist_ok=True); out.write_text(html)
    print(str(out.relative_to(ROOT) if out.is_relative_to(ROOT) else out) + ' · ' + str(out.stat().st_size) + ' bytes · ' + str(len(assets)) + ' assets + ' + str(len(aliases)) + ' portrait aliases')
    return out

if __name__ == '__main__':
    parser = argparse.ArgumentParser(); parser.add_argument('--entry', default='index.html'); parser.add_argument('--output', default='dist/ember-spire-single.html')
    args = parser.parse_args(); build(args.entry, args.output)
