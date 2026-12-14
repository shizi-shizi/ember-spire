const E=require('./harness.cjs')();const result=E.selftest();console.log(JSON.stringify(result,null,2));if(!result.pass)process.exit(1);
