'use strict';
// Exercise the shipping controls in a fresh offline profile per build.
// All game and storage access from the test is read-only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require('../.tools/node_modules/playwright');

async function check(browser, file, report) {
  const context = await browser.newContext({
    offline: true, viewport: { width: 844, height: 390 }, hasTouch: true
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => report.errors.push(String(error)));
  page.on('requestfailed', req => report.failed.push(req.url().slice(0, 160)));
  page.on('request', req => {
    if (/^https?:/i.test(req.url())) report.external.push(req.url());
  });
  const tap = action => page.locator('[data-action="' + action + '"]').tap();
  const waitForAssets = () => page.waitForLoadState('networkidle');
  const dialog = page.locator('.modal');
  const setting = action => dialog.locator('[data-action="' + action + '"]');
  const volume = dialog.locator('[data-audio-volume]');
  const battle = () => page.evaluate(() => {
    const r = ES.UI.run, b = r.battle;
    return { seed: r.seed, rng: r.rng, hp: r.hp, node: r.current.id,
      turn: b.turn, energy: b.energy, hand: b.hand.map(c => [c.id, c.uid]),
      enemies: b.enemies.map(e => [e.id, e.hp]) };
  });
  const checkSettings = async (value, muted) => {
    await tap('pause');
    assert.equal(Number(await volume.inputValue()), value);
    assert.equal(await setting('audio').innerText(), muted ? '♫ 关' : '♫ 开');
    assert.equal(await setting('fullscreen').innerText(), '自动全屏：关');
    assert.equal(await page.evaluate(() => !!document.fullscreenElement), false);
    assert.deepEqual(await page.evaluate(() => {
      const { volume, muted, autoFullscreen } = JSON.parse(localStorage.getItem('emberspire.settings'));
      return { volume, muted, autoFullscreen };
    }), { volume: value, muted, autoFullscreen: false });
    await dialog.getByRole('button', { name: '继续旅程' }).tap();
  };

  await page.goto(pathToFileURL('versions/v8.html').href);
  await tap('select');
  await page.locator('#run-seed').fill('909090');
  await tap('start:warden');
  await tap('pause');
  await setting('fullscreen').tap();
  await volume.fill('0.37');
  await setting('audio').tap();
  await dialog.getByRole('button', { name: '继续旅程' }).tap();
  await page.locator('[data-action^="node:"]:enabled').first().tap();
  await tap('tutorialSkip');
  await tap('end');
  const before = await battle();
  assert.equal(before.turn, 2);
  assert.equal(before.seed, 909090);
  assert.equal(await page.evaluate(() => ES.VERSION), '8.0.0');

  await waitForAssets();
  await page.goto(pathToFileURL(file).href);
  await tap('continue');
  await page.locator('.combat').waitFor();
  assert.equal(await page.evaluate(() => ES.VERSION), '9.0.0');
  assert.deepEqual(await battle(), before);
  await checkSettings(0.37, true);
  await tap('pause');
  await setting('audio').tap();
  await volume.fill('0.23');
  await dialog.getByRole('button', { name: '继续旅程' }).tap();
  await tap('end');
  const after = await battle();
  assert.equal(after.turn, before.turn + 1);
  await waitForAssets();
  await page.reload();
  await tap('continue');
  await page.locator('.combat').waitFor();
  assert.deepEqual(await battle(), after);
  await checkSettings(0.23, false);
  await waitForAssets();
  await context.close();
  return { file, seed: before.seed, v8Turn: before.turn, v9TurnAfterReload: after.turn,
    battlePreserved: true, settingsInherited: true, settingsPersisted: true };
}

(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const report = { browser: browser.version(), offline: true, builds: [], errors: [], external: [], failed: [] };
  try {
    for (const file of ['index.html', 'versions/v9.html']) {
      report.builds.push(await check(browser, file, report));
      console.log('PASS', file);
    }
    for (const key of ['errors', 'external', 'failed']) assert.deepEqual(report[key], []);
    fs.writeFileSync('reports/v9-controls.json', JSON.stringify(report, null, 2) + '\n');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
