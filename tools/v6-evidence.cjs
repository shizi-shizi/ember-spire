const { chromium } = require('../.tools/node_modules/playwright');
const path = require('node:path');
const fs = require('node:fs');
const browserPath = chromium.executablePath();
const base = path.resolve(__dirname, '..');
const out = path.join(base, 'shots');
const target = 'file://' + path.join(base, 'index.html');
async function waitImages(page) {
  await page.evaluate(async () => {
    await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  });
}
async function settle(page) {
  await waitImages(page);
  await page.waitForFunction(() => {
    const toast = document.querySelector('#toast');
    return !toast || !toast.classList.contains('visible');
  }, null, { timeout: 6000 }).catch(() => {});
  await page.evaluate(() => {
    const toast = document.querySelector('#toast');
    if (toast) { toast.classList.remove('visible'); toast.textContent = ''; }
  });
  await page.waitForTimeout(220);
}
async function captureSelect(page, sizeLabel) {
  for (const hero of ['warden', 'herbalist', 'lamplighter']) {
    if (hero !== 'warden') {
      await page.locator('[data-action="character:' + hero + '"]').click();
    }
    await settle(page);
    const suffix = hero === 'warden' ? '' : '-' + hero;
    await page.screenshot({path:path.join(out,'v6-select' + suffix + '-' + sizeLabel + '.png')});
  }
  await page.locator('[data-action="character:warden"]').click();
  await settle(page);
}
async function stage(page, screen) {
  await page.evaluate(screen => {
    const E = window.ES;
    E.UI.meta.tutorialSeen = true;
    const r = E.newRun('warden', 'v6-art-proof', ['firepack','poisonpack','guardpack'], 0);
    r.act = 1;
    r.floor = 4;
    r.stats.battles = 5;
    if (screen === 'map') {
      r.phase = 'map';
    } else {
      r.current = { id: 'v6-' + screen, type: screen === 'battle' ? 'fight' : screen };
      if (screen === 'battle') {
        E.startBattle(r, ['bandit','sentry']);
      } else if (screen === 'event') {
        r.phase = 'event';
        E.chooseEvent(r);
      } else if (screen === 'shop') {
        r.phase = 'shop';
        E.createShop(r);
      }
    }
    E.UI.run = r;
    E.UI.render();
  }, screen);
  await settle(page);
  if (screen === 'battle') await page.waitForTimeout(900);
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: browserPath, args: ['--no-sandbox','--allow-file-access-from-files'] });
  const errors=[];
  for (const size of [{width:844,height:390},{width:667,height:375}]) {
    const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(String(e)));
    const label = String(size.width) + 'x' + String(size.height);
    await page.goto(target);
    await settle(page);
    await page.screenshot({path:path.join(out,'v6-menu-' + label + '.png')});
    await page.locator('[data-action="select"]').first().click();
    await captureSelect(page,label);
    await stage(page,'map');
    await page.screenshot({path:path.join(out,'v6-map-' + label + '.png')});
    await stage(page,'battle');
    await page.screenshot({path:path.join(out,'v6-battle-' + label + '.png')});
    await stage(page,'event');
    await page.screenshot({path:path.join(out,'v6-event-' + label + '.png')});
    await stage(page,'shop');
    await page.screenshot({path:path.join(out,'v6-shop-' + label + '.png')});
    await page.evaluate(() => {
      const E = window.ES;
      const r = E.newRun('warden', 'v6-matte-proof', ['firepack','poisonpack','guardpack'], 0);
      r.act = 2;
      r.floor = 3;
      r.stats.battles = 5;
      r.phase = 'battle';
      r.current = { id: 'v6-moth-paper', type: 'fight' };
      E.startBattle(r, ['moth','paper']);
      E.UI.run = r;
      E.UI.render();
    });
    await settle(page);
    await page.waitForTimeout(1350);
    await page.screenshot({path:path.join(out,'v6-battle-moth-paper-' + label + '.png')});
    await context.close();
  }
  await browser.close();
  if(errors.length) { console.error(errors.join('\n')); process.exitCode=1; }
  else console.log('Captured menu, hero select, map, battle, event and shop at both phone landscape sizes.');
})().catch(e=>{console.error(e);process.exitCode=1});
