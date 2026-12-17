"""Run the two unmodified 5.2 s/mode workloads serially when Chromium is free."""
import datetime, json, os, subprocess, sys, time
from pathlib import Path
def activity():
    # Snapshot aggregate CPU only. Avoid running our browser over concurrent simulations.
    line=Path('/proc/stat').read_text().splitlines()[0].split()
    user,nice,system,idle,io,irq,soft,steal=map(int,line[1:9])
    return user+nice+system+irq+soft+steal
def host():
    pressure=Path('/proc/pressure/cpu')
    avg=float(pressure.read_text().split()[1].split('=')[1]) if pressure.exists() else 0
    chromium=subprocess.run(['ps','-C','chrome-headless,chromium,chrome','-o','stat='],text=True,capture_output=True)
    return dict(utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),average=os.getloadavg(),pressure10=avg,
                otherBrowserProcesses=sum(not state.strip().startswith('Z') for state in chromium.stdout.splitlines()))
prefix=Path('reports/v13-art-performance-host.json')
report=json.loads(prefix.read_text()) if prefix.exists() else []
def save():
    prefix.write_text(json.dumps(report,indent=2)+'\n')
for case in sys.argv[1:] or ['base','pulse']:
    assert case in ['base','pulse']
    target='v13-art-performance'+('-pulse' if case=='pulse' else '')
    attempt=dict(case=case,wait=[])
    report.append(attempt)
    last=activity()
    for _ in range(140):
        time.sleep(3)
        current=activity()
        status=host()
        status['busyCores']=round((current-last)/os.sysconf('SC_CLK_TCK')/3,2)
        last=current
        attempt['wait'].append(status)
        save()
        if len(attempt['wait'])>=3 and all(not h['otherBrowserProcesses'] and h['busyCores']<0.36 for h in attempt['wait'][-3:]) and status['pressure10']<=2:break
    else:
        print('No idle slot',case)
        sys.exit(2)
    print(case,'start',status,flush=True)
    result=subprocess.run(['node','tools/v13-art-perf.cjs',case])
    attempt['end']=host()
    attempt['exitCode']=result.returncode
    file=Path('reports/'+target+'.json')
    if result.returncode!=0:
        archive=file.with_stem(target+'-attempt-'+str(len(report)))
        if file.exists():archive.write_bytes(file.read_bytes())
        attempt['archive']=str(archive)
    save()
    if result.returncode:sys.exit(result.returncode)
