#!/usr/bin/env python3
import ast, base64, datetime, hashlib, json, re, zlib
from pathlib import Path
root = Path(__file__).resolve().parents[1]
def sha(data):
    return hashlib.sha256(data).hexdigest()
def read(name):
    return (root / name).read_bytes()
def package(name):
    raw = read(name)
    match = re.search(rb'<script type="application/json" id="ember-package">(.*?)</script>', raw, re.S)
    assert match, name + ' missing package payload'
    return raw, json.loads(match[1])
def unpack(pair):
    size, text = pair
    standard = b'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_' + bytes([96]) + b'{|}~'
    alphabet = b'!#$%()*+,-.0123456789:;=@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz{|}~'
    result = base64.b85decode(text.encode().translate(bytes.maketrans(alphabet, standard)))
    return result[:size]
def decode(field):
    result = zlib.decompress(unpack(field['data']), -15)
    assert len(result) == field['size']
    return result
entry = read('index.html').decode()
scripts = re.findall(r'<script src="([^"]+)"></script>', entry)
source_parts = [re.sub(r'(?m)^//# sourceMappingURL=.*$', '', read(name).decode()) for name in scripts]
expected_js = bytes([59, 10]).join(part.encode() for part in source_parts)
single = 'shots/v19-audio/build/ember-spire-v19.html'
raw, current = package(single)
_, baseline = package('dist/ember-spire-single.html')
current_js, old_js = decode(current['js']), decode(baseline['js'])
assert current_js == expected_js, 'reused bundle differs from current source'
audio = read('js/audio.js')
position = expected_js.index(audio)
prefix, suffix = expected_js[:position], expected_js[position+len(audio):]
assert old_js.startswith(prefix) and old_js.endswith(suffix), 'non-audio JS differs from v18'
old_audio = old_js[len(prefix):-len(suffix)]
assert decode(current['css']) == decode(baseline['css']), 'CSS differs from v18'
for name in ['assets','aliases','backgrounds']:
    assert current[name] == baseline[name], name + ' differs from v18'
python_files = sorted({*root.glob('*.py'), *root.glob('tools/**/*.py'), *root.glob('tests/**/*.py')})
python_failures = []
for file in python_files:
    try: ast.parse(file.read_text(), filename=str(file))
    except Exception as error: python_failures.append({'file':str(file.relative_to(root)), 'error':str(error)})
tests = json.loads(read('reports/v19-audio-existing-tests.json'))
test_logs_valid = all(sha(read(t['log'])) == t['outputSha256'] and t['pass'] for t in tests['tests'])
build = json.loads(read('reports/v19-audio-build.json'))
report = {'created':datetime.datetime.now(datetime.timezone.utc).isoformat(), 'method':'Reuse completed r1 build and tests; decode the package and compare every bundled JS source. Compare all non-audio JS, CSS and assets to v18. Python AST check creates no cache files.',
 'single':single, 'bytes':len(raw), 'sha256':sha(raw), 'buildReportMatches':build['sha256']==sha(raw) and build['bytes']==len(raw),
 'sourceScripts':scripts, 'sourceJsByteEquality':current_js==expected_js, 'sourceAudioSha256':sha(audio), 'v18AudioSha256':sha(old_audio),
 'onlyAudioJsChangedFromV18':old_audio!=audio, 'allOtherJsEqualV18':True, 'cssEqualV18':True, 'assetsAliasesAndBackgroundsEqualV18':True,
 'reusedNodeTests':{'report':'reports/v19-audio-existing-tests.json','pass':tests['pass'],'logHashesValid':test_logs_valid},
 'pythonSyntax':{'checked':len(python_files),'failures':python_failures,'pass':not python_failures}}
report['pass'] = report['buildReportMatches'] and test_logs_valid and not python_failures
(root/'reports/v19-audio-provenance.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+chr(10))
print(json.dumps({k:v for k,v in report.items() if k not in ['sourceScripts','method']},ensure_ascii=False))
raise SystemExit(0 if report['pass'] else 1)
