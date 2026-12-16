"""Reproducible integrated verification, retaining commands, logs and exit status."""
from pathlib import Path
import datetime, hashlib, json, subprocess, sys, time

ROOT=Path(__file__).resolve().parents[1]
REPORTS=ROOT/'reports'
REPORTS.mkdir(exist_ok=True)
phase=sys.argv[1] if len(sys.argv)>1 else 'unit'
commands=[]
if phase=='unit':
    commands=[['node','tests/engine.test.cjs']]
    for suite in ['assets.test.cjs','v7-depth-integration.cjs','v7-depth-cards.cjs','v7-depth-world.cjs','v7-depth-ai.cjs','v7-perf-fx.cjs']:
        commands.append(['node','tools/v8-merge-regression.cjs','tests/'+suite])
    commands.append(['node','tools/v8-content-engine.cjs'])
    commands.append(['node','tools/v8-merge-retention.cjs'])
elif phase=='build':
    commands=[['python3','build.py','--report','reports/v8-build.json'],['node','tools/v8-merge-regression.cjs','tools/v7-perf-package-check.cjs']]
elif phase=='balance':
    commands=[['node','tools/v8-content-simulate.cjs','1200']]
elif phase=='visual':
    commands=[['node','tools/v8-merge-contracts.cjs'],['node','tools/v8-merge-hooks.cjs'],['node','tools/v8-merge-regression.cjs','tests/v7-depth-browser.cjs','index.html','folder'],['node','tools/v8-merge-regression.cjs','tests/v7-depth-browser.cjs','dist/ember-spire-single.html','single']]
elif phase=='aux':
    commands=[['node','tests/audio-measure.cjs','index.html','v8-folder'],['node','tests/audio-measure.cjs','dist/ember-spire-single.html','v8-single'],['node','tools/v8-merge-regression.cjs','tests/rapid-touch.cjs','index.html'],['node','tools/v8-merge-regression.cjs','tests/rapid-touch.cjs','dist/ember-spire-single.html'],['node','tools/v8-merge-regression.cjs','tests/robustness.cjs','index.html'],['node','tools/v8-merge-regression.cjs','tests/robustness.cjs','dist/ember-spire-single.html']]
elif phase=='browser':
    commands=[
        ['node','tools/v8-merge-acceptance.cjs','index.html','v8-folder'],
        ['node','tools/v8-merge-acceptance.cjs','dist/ember-spire-single.html','v8-single'],
        ['node','tools/v8-content-browser.cjs','index.html'],
        ['node','tools/v8-content-browser.cjs','dist/ember-spire-single.html'],
        ['node','tools/v8-merge-regression.cjs','tools/v8-content-fullscreen.cjs','index.html','dist/ember-spire-single.html'],
        ['node','tools/v8-merge-legacy.cjs','index.html','dist/ember-spire-single.html'],
        ['node','tools/v8-fx-browser.cjs','--file=index.html','--edition=folder','--out=reports/v8-fx-browser-folder.json'],
        ['node','tools/v8-fx-browser.cjs','--file=dist/ember-spire-single.html','--edition=single','--out=reports/v8-fx-browser-single.json'],
        ['node','tools/v8-fx-verify.cjs','--file=index.html','--out=reports/v8-fx-verify-folder.json'],
        ['node','tools/v8-fx-verify.cjs','--file=dist/ember-spire-single.html','--out=reports/v8-fx-verify-single.json'],
        ['node','tools/v8-fx-smoke.cjs','dist/ember-spire-single.html'],
    ]
elif phase=='syntax':
    files=subprocess.check_output(['rg','--files','-g','*.js','-g','*.cjs'],cwd=ROOT,text=True).splitlines()
    commands=[['node','--check',f] for f in sorted(files)]
else: raise SystemExit('Unknown phase '+phase)
report={'phase':phase,'created':datetime.datetime.now(datetime.timezone.utc).isoformat(),'results':[],'pass':False}
only=next((int(x.split('=')[1]) for x in sys.argv[2:] if x.startswith('--only=')),None)
report_path=REPORTS/('v8-'+phase+'-validation.json')
if only is not None and report_path.exists():
    report=json.loads(report_path.read_text())
    (REPORTS/('v8-'+phase+'-before-recheck.json')).write_text(json.dumps(report,indent=2)+'\n')
for i,cmd in enumerate(commands):
    if only is not None and i+1!=only: continue
    start=time.monotonic()
    completed=subprocess.run(cmd,cwd=ROOT,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    log=REPORTS/('v8-'+phase+'-'+str(i+1)+'.log')
    log.write_text(completed.stdout)
    report['results']=[x for x in report['results'] if x['command']!=cmd]
    report['results'].append({'command':cmd,'exitCode':completed.returncode,'seconds':round(time.monotonic()-start,3),'log':str(log.relative_to(ROOT)),'logSha256':hashlib.sha256(log.read_bytes()).hexdigest()})
    (REPORTS/('v8-'+phase+'-validation.json')).write_text(json.dumps(report,indent=2)+'\n')
    print(str(i+1)+'/'+str(len(commands)),completed.returncode,' '.join(cmd),flush=True)
    if completed.returncode: print(completed.stdout[-6000:],flush=True)
report['pass']=len(report['results'])==len(commands) and all(x['exitCode']==0 for x in report['results'])
(REPORTS/('v8-'+phase+'-validation.json')).write_text(json.dumps(report,indent=2)+'\n')
if phase=='balance' and report['pass']:
    (REPORTS/'v8-balance.json').write_bytes((REPORTS/'v8-content-balance.json').read_bytes())
print('PASS' if report['pass'] else 'FAIL',phase,flush=True)
sys.exit(0 if report['pass'] else 1)
