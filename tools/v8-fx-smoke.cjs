'use strict';
// Run the established package smoke against the lane build without editing its test.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const filename=path.resolve(__dirname,'../tests/v7-perf-smoke.cjs');
const target=path.resolve(process.argv[2]||'/tmp/ember-spire-v8-fx-r5.html');
let source=fs.readFileSync(filename,'utf8');
source=source.replace("const entry='file://'+path.join(root,'dist/ember-spire-single.html');","const entry='file://'+"+JSON.stringify(target)+";");
source=source.replace("report.inputs=inputs(['dist/ember-spire-single.html','tests/v7-perf-smoke.cjs']);","report.inputs=inputs(["+JSON.stringify(target)+",'tests/v7-perf-smoke.cjs','tools/v8-fx-smoke.cjs']);");
source=source.replaceAll('reports/v7-perf-smoke.json','reports/v8-fx-smoke.json');
const runner=new Module(filename,module);runner.filename=filename;runner.paths=Module._nodeModulePaths(path.dirname(filename));runner._compile(source,filename);
