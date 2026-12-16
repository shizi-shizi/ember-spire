const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
let src=fs.readFileSync('tools/v9-audio-ablation.cjs','utf8');
const css='.combat.scene:after{mix-blend-mode:normal;background-image:radial-gradient(ellipse at 50% 48%,transparent 54%,rgba(3,8,10,.5) 100%),linear-gradient(118deg,rgba(104,151,176,.035),transparent 48%,rgba(238,160,91,.05));opacity:.7}.combat .combat-ambient:before{filter:saturate(.65) brightness(.58);transform:none}.combat.act2 .combat-ambient:before{filter:saturate(.7) brightness(.68);transform:none}.combat .combat-ambient:after{display:none!important}.combat:before{animation:none!important}.combat .scene-layer{animation:none!important;transform:none!important}.combat .scene-layer img{filter:none!important}.battlefield:before,.battlefield:after{filter:none!important}.combat .portrait{animation:none!important}.combat .portrait>img{filter:drop-shadow(0 4px 3px #010910b3)!important}.combat .enemy.targeted .portrait{filter:none!important}';
src=src.replace(/const ablations=\{[\s\S]*?\n\};/,'const ablations={optimized:'+JSON.stringify(css)+'};');
src=src.replace("report.frameBudget={targetP95Ms:17,integratedBaseline:assess('baseline'),artLayersNeutralized:assess('artLayersNeutralized')};", "report.frameBudget={targetP95Ms:17,optimized:assess('optimized')};");
src=src.replace("report.frameBudget.artLayersNeutralized.allWithinP95", "report.frameBudget.optimized.allWithinP95");
src=src.replace("'reports/v9-audio-ablation.json'", "'reports/v9-integrated-performance.json'");
src=src.replace("fs.writeFileSync(path.join(root,'reports/v9-audio-ablation.json')", "fs.writeFileSync(path.join(root,'reports/v9-integrated-performance.json')");
fs.writeFileSync('tools/v9-perf-probe-run.cjs',src);
