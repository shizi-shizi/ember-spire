'use strict';
// Run the existing visual contracts on v7 -> integrated v8 at all required sizes.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=path.resolve(__dirname,'../tests/v7-merge-hooks.cjs');let source=fs.readFileSync(file,'utf8');
source=source.replaceAll("'7.0.0'","'8.0.0'").replaceAll('versions/v6.html','versions/v7.html').replaceAll("'v6'","'v7'").replaceAll('"v6"','"v7"');
source=source.replaceAll('shots/v7-merge','shots/v8-merge').replaceAll('reports/v7-merge-hooks.json','reports/v8-merge-hooks.json').replaceAll('v6-v7-comparison.png','v7-v8-comparison.png').replace('v6/v7 comparison','v7/v8 comparison');
source=source.replace('[[844,390],[667,375]]','[[1440,900],[844,390],[667,375]]').replace('mappings.length,228','mappings.length,252').replace('depthReusedArt:6','reusedArt:18');
const anchor="await page.evaluate(()=>ES.UI.action('achievements'));";assert(source.includes(anchor));
source=source.replace(anchor,"row.resultRerender=await page.evaluate(()=>{const r=ES.UI.run;const out={};for(const phase of ['won','lost']){r.phase=phase;ES.UI.render();ES.UI.render();out[phase]=!!document.querySelector(phase==='won'?'.result-victory':'.result-defeat');}return out;});assert(row.resultRerender.won&&row.resultRerender.lost,'result classes survive repeat render');"+anchor);
const suite=new Module(file,module);suite.filename=file;suite.paths=Module._nodeModulePaths(path.dirname(file));suite._compile(source,file);
