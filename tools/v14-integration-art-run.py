from pathlib import Path
import json,subprocess,time,sys
root=Path.cwd()
for attempt in range(300):
    before=root/'reports/v14-integration-art-before.json'
    if before.exists():break
    time.sleep(2)
else:raise RuntimeError('v13 before capture did not complete')
info=json.loads(before.read_text())
assert not info.get('error'),info.get('error')
assert len(info['shots'])==65,len(info['shots'])
steps=[['node','tools/v14-integration-art-shots.cjs','after','versions/v14.html'],['node','tools/v14-integration-art-interaction.cjs'],['python3','tools/v14-integration-art-review.py'],['node','tools/v14-integration-art-audit.cjs']]
for cmd in steps:
    print('RUN',cmd,flush=True)
    r=subprocess.run(cmd,cwd=root)
    print('EXIT',r.returncode,flush=True)
    if r.returncode:sys.exit(r.returncode)
