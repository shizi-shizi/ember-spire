'use strict';
// Keep the full inherited UI flow. Adapt only declared v8 counts and portrait aliases.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const filename=path.resolve(__dirname,'../tests/v7-acceptance.cjs');
let wrapper=fs.readFileSync(filename,'utf8');
assert(wrapper.includes('glossaryCount===88'));
wrapper=wrapper.replaceAll("'7.0.0'","'8.0.0'").replace('glossaryCount===88','glossaryCount===95').replace('reports/v7-depth-balance.json','reports/v8-balance.json');
const additions='source=source.replaceAll('+JSON.stringify("'assets/portraits-ai/'+id")+','+JSON.stringify("'assets/portraits-ai/'+(ES.enemies[id]?.portrait||id)")+').replace("decoded.length===28","decoded.length===32");';
wrapper=wrapper.replace('const suite=new Module(file,module);',additions+'\nconst suite=new Module(file,module);');
const suite=new Module(filename,module);suite.filename=filename;suite.paths=Module._nodeModulePaths(path.dirname(filename));suite._compile(wrapper,filename);
