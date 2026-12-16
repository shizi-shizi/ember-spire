#!/usr/bin/env python3
"""Bundle readable sources and exact manifest artwork into one offline HTML.

The v7 package uses lossless DEFLATE for source text and a script-safe base85
alphabet for binary assets. Images are neither resized nor re-encoded: their
original pixels and WebP alpha are preserved. One Blob URL per unique resource
also keeps repeated portrait data out of transient DOM attributes.
"""
import argparse
import base64
import hashlib
import json
import re
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ALPHABET = '!#$%()*+,-.0123456789:;=@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz{|}~'


def base85(data):
    """Four bytes become five HTML/JSON-safe ASCII characters, without escapes."""
    standard = b'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_`{|}~'
    translation = bytes.maketrans(standard, ALPHABET.encode('ascii'))
    return [len(data), base64.b85encode(data, pad=True).translate(translation).decode('ascii')]



def compressed(text):
    data = text.encode('utf-8')
    compressor = zlib.compressobj(level=9, wbits=-15)
    packed = compressor.compress(data) + compressor.flush()
    return {'size': len(data), 'data': base85(packed)}


def uri(path):
    mime = 'image/svg+xml' if path.suffix == '.svg' else 'image/webp'
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode()


def portrait_variant(data, max_width):
    """Resize one embedded WebP without changing the source asset or manifest."""
    from io import BytesIO
    from PIL import Image
    with Image.open(BytesIO(data)) as source:
        if source.width <= max_width:
            return data
        ratio = max_width / source.width
        resized = source.convert('RGBA').resize((max_width, round(source.height * ratio)), Image.Resampling.LANCZOS)
        output = BytesIO()
        resized.save(output, format='WEBP', quality=90, method=6, alpha_quality=90)
        return output.getvalue()


def build(entry='index.html', output='dist/ember-spire-single.html', packed=True, report=None, portrait_width=None):
    html = (ROOT / entry).read_text()
    manifest = json.loads((ROOT / 'assets/manifest.json').read_text())
    assets, asset_data, aliases, hashes = {}, {}, {}, {}
    for item in manifest['assets']:
        key = item['path']
        path = ROOT / key
        # Compatibility wrappers resolve to the same WebP and decoded image cache.
        if path.suffix == '.svg' and key.startswith('assets/portraits/'):
            webp = 'assets/portraits-ai/' + path.stem + '.webp'
            if (ROOT / webp).exists():
                aliases[key] = webp
                continue
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if packed and digest in hashes:
            aliases[key] = hashes[digest]
        else:
            assets[key] = path
            hashes[digest] = key
            data = path.read_bytes()
            if portrait_width and key.startswith('assets/portraits-ai/') and path.suffix == '.webp':
                data = portrait_variant(data, portrait_width)
            asset_data[key] = data

    backgrounds, styles, scripts = {}, [], []

    def css(match):
        source = (ROOT / match[1]).read_text()
        def background(match):
            key = match[2]
            if not packed:
                return 'url("' + uri(assets[key]) + '")'
            name = '--ember-art-' + hashlib.sha256(key.encode()).hexdigest()[:12]
            backgrounds[name] = key
            return 'var(' + name + ')'
        source = re.sub(r'''url\((["']?)\.\./(assets/[^"')]+)\1\)''', background, source)
        styles.append(source)
        return '' if packed else '<style>\n' + source + '\n</style>'

    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, html)

    def script(match):
        source = (ROOT / match[1]).read_text()
        source = re.sub(r'(?m)^//# sourceMappingURL=.*$', '', source)
        scripts.append(source)
        return '' if packed else '<script>\n' + source.replace('</script', '<\\/script') + '\n</script>'

    html = re.sub(r'<script src="([^"]+)"></script>', script, html)
    if packed:
        # Removed external tags leave indented blank lines in the HTML shell.
        # Source payloads have not been inserted yet, so their exact bytes stay intact.
        html = re.sub(r'(?m)^[ \t]+$', '', html)
    # Keep the tiny favicon directly in <head>; it cannot issue a file request.
    html = re.sub(r'href="(assets/[^"]+\.svg)"', lambda m: 'href="' + uri(assets[m[1]]) + '"', html)
    notices = {name: (ROOT / 'vendor' / name).read_text() for name in
               ['LICENSES.md', 'TSPARTICLES-LICENSE', 'TONE-LICENSE.md', 'TONE-BUNDLE-NOTICES.txt']}
    notice_json = json.dumps(notices, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    html = html.replace('<body>', '<body><script type="application/json" id="runtime-notices">' + notice_json + '</script>')
    if packed:
        payload = {
            'assets': {key: {'mime': 'image/svg+xml' if path.suffix == '.svg' else 'image/webp',
                             'data': base85(asset_data[key])} for key, path in assets.items()},
            'aliases': aliases, 'backgrounds': backgrounds,
            'css': compressed('\n'.join(styles)), 'js': compressed(';\n'.join(scripts)),
        }
        encoded = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
        runtime = (ROOT / 'tools/v7-perf-package-runtime.js').read_text()
        loader = '<script type="application/json" id="ember-package">' + encoded + '</script>'
        loader += '<script>\n' + runtime.replace('</script', '<\\/script') + '\n</script>'
        html = html.replace('</body>', loader + '</body>')
    else:
        resolver = '<script>window.__ASSETS__=' + json.dumps({key: 'data:' + ('image/svg+xml' if path.suffix == '.svg' else 'image/webp') + ';base64,' + base64.b64encode(asset_data[key]).decode() for key, path in assets.items()}, ensure_ascii=False, separators=(',', ':')) + ';'
        resolver += 'for(const [alias,path] of Object.entries(' + json.dumps(aliases, separators=(',', ':')) + '))window.__ASSETS__[alias]=window.__ASSETS__[path];</script>'
        html = html.replace('<body>', '<body>' + resolver)
    out = ROOT / output
    out.parent.mkdir(parents=True, exist_ok=True)
    temporary = out.with_name(out.name + '.writing')
    temporary.write_text(html)
    temporary.replace(out)
    details = {
        'format': 'lossless-deflate-base85' if packed else 'v6-data-uri',
        'output': str(out.relative_to(ROOT) if out.is_relative_to(ROOT) else out),
        'bytes': out.stat().st_size, 'sha256': hashlib.sha256(out.read_bytes()).hexdigest(),
        'uniqueAssets': len(assets), 'aliases': len(aliases),
        'assetBytes': sum(len(data) for data in asset_data.values()),
        'sourceJsBytes': sum(len(source.encode()) for source in scripts),
        'sourceCssBytes': sum(len(source.encode()) for source in styles),
        'imageTransform': f'portraits resized to <= {portrait_width}px, Lanczos, WebP quality=90 alpha_quality=90' if portrait_width else 'none; embedded asset bytes match originals exactly',
        'portraitWidth': portrait_width,
        'encodedAssetBytes': sum(len(base85(data)[1]) for data in asset_data.values()) if packed else None,
        'sourceJsPackedBytes': len(json.dumps(payload['js'], separators=(',', ':')).encode()) if packed else None,
        'sourceCssPackedBytes': len(json.dumps(payload['css'], separators=(',', ':')).encode()) if packed else None,
        'runtimeBytes': len(runtime.encode()) if packed else None,
    }
    if report:
        report_path = ROOT / report
        report_path.parent.mkdir(parents=True, exist_ok=True)
        temporary_report = report_path.with_name(report_path.name + '.writing')
        temporary_report.write_text(json.dumps(details, ensure_ascii=False, indent=2) + '\n')
        temporary_report.replace(report_path)
    print(details['output'] + ' · ' + str(details['bytes']) + ' bytes · ' + str(len(assets)) + ' assets + ' + str(len(aliases)) + ' aliases · ' + details['format'])
    return out


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--entry', default='index.html')
    parser.add_argument('--output', default='dist/ember-spire-single.html')
    parser.add_argument('--unpacked', action='store_true', help='emit the v6-style readable bundle for comparisons')
    parser.add_argument('--portrait-width', type=int, help='experimental build-only maximum portrait WebP width; requires Pillow; default preserves original asset bytes')
    parser.add_argument('--report', help='optional JSON build metrics')
    args = parser.parse_args()
    build(args.entry, args.output, packed=not args.unpacked, report=args.report, portrait_width=args.portrait_width)
