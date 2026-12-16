#!/usr/bin/env node
/* Review the authored art at the intended small visual scale. */
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),report=require('../reports/v7-art-cards.json');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--allow-file-access-from-files']});
 const page=await browser.newPage({viewport:{width:1500,height:980},deviceScaleFactor:1});
 await page.goto('file://'+path.join(root,'index.html'));
 await page.setContent(`<style>body{background:#091b20;color:#d8c598;display:grid;grid-template-columns:repeat(12,120px);gap:4px;margin:8px}figure{margin:0}img{width:120px;height:90px;object-fit:cover}figcaption{font:10px monospace;text-align:center}</style>`+report.cards.map(c=>`<figure><img src="file://${path.join(root,c.path)}" alt="${c.name}"><figcaption>${c.id}</figcaption></figure>`).join(''));
 await page.evaluate(async()=>Promise.all([...document.images].map(i=>i.decode())));
 fs.mkdirSync(path.join(root,'shots/v7-art'),{recursive:true});
 await page.screenshot({path:path.join(root,'shots/v7-art/card-art-contact.png'),fullPage:true});
 await browser.close();
 console.log('108 original vignettes decoded and photographed at 120×90.');
})().catch(error=>{console.error(error);process.exitCode=1});
