'use strict';
// Reuse the v7 foreground-page/control harness verbatim; only baseline and labels change.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const filename=path.resolve(__dirname,'../tests/v7-perf.cjs');
let source=fs.readFileSync(filename,'utf8');
source=source.replace(/^const files = .*$/m,"const files = [['v6','versions/v7.html'],['v7',args.file || 'index.html']];");
source=source.replace("baseline:'Immutable versions/v6.html, 6.0.0'","baseline:'Immutable versions/v7.html, 7.0.0; internal v6/v7 labels mean v7 baseline/v8 FX'");
source=source.replace("'tests/v7-perf.cjs']);","'tests/v7-perf.cjs','tools/v8-fx-perf.cjs']);");
source=source.replace('const save = () => writeReport(output, report);',"if(args.resume&&fs.existsSync(output)){const old=JSON.parse(fs.readFileSync(output,'utf8'));fs.writeFileSync(output.replace(/\\.json$/, '-interrupted.json'),JSON.stringify(old,null,2));report.cases=old.cases;report.resumption={created:old.created,failure:old.failure,inputs:old.inputs,samplesRetained:old.cases.reduce((n,c)=>n+c.samples.length,0),note:'Completed sample windows retained unchanged; resume skips only matching case/rep samples.'};}const save = () => writeReport(output, report);");
source=source.replace('row.samples.push(await sample(page,cdp,file,kind,ablation,rep));',"if(row.samples.some(s=>s.rep===rep))continue;row.samples.push(await sample(page,cdp,file,kind,ablation,rep));");
const runner=new Module(filename,module);runner.filename=filename;runner.paths=Module._nodeModulePaths(path.dirname(filename));runner._compile(source,filename);
