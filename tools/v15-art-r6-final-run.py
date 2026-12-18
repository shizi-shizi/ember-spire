"""Serial final validation; every subprocess has a persistent report and log."""
from pathlib import Path
import subprocess,json,datetime,os
root=Path(__file__).resolve().parents[1];os.chdir(root)
report={'created':datetime.datetime.now(datetime.timezone.utc).isoformat(),'steps':[]}
steps=[('build',['python3','build.py','--output','shots/v15-art/ember-spire-single.html','--report','reports/v15-art-build.json']),('screenshots',['python3','tools/v15-art-final-capture.py']),('pairs',['python3','tools/v15-art-review.py','before','after']),('screenshot-audit',['python3','tools/v15-art-package-review.py']),('edge-shots',['node','tools/v15-art-edge-shots.cjs']),('narrative-audit',['node','tools/v15-art-narrative-audit.cjs']),('validation',['node','tools/v15-art-verify.cjs','all']),('performance',['python3','tools/v15-art-run-perf.py'])]
for name,cmd in steps:
 log=Path('reports/v15-art-final-'+name+'.log');entry={'name':name,'start':datetime.datetime.now(datetime.timezone.utc).isoformat(),'log':str(log)};report['steps'].append(entry)
 with log.open('w')as stream:result=subprocess.run(cmd,stdout=stream,stderr=subprocess.STDOUT)
 entry.update(exitCode=result.returncode,end=datetime.datetime.now(datetime.timezone.utc).isoformat());Path('reports/v15-art-final-pipeline.json').write_text(json.dumps(report,indent=2)+chr(10));print(name,result.returncode,flush=True)
 if result.returncode:print(log.read_text()[-2400:],flush=True)
report['completed']=datetime.datetime.now(datetime.timezone.utc).isoformat();report['pass']=all(s['exitCode']==0 for s in report['steps']);Path('reports/v15-art-final-pipeline.json').write_text(json.dumps(report,indent=2)+chr(10))
