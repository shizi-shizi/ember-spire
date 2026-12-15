'use strict';
const { chromium } = require('../.tools/node_modules/playwright');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const shots = path.join(root, 'shots');
const errors = [];
const external = [];
const assert = (ok, message) => { if (!ok) throw new Error(message); };

(async () => {
  fs.mkdirSync(shots, { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push(String(e)));
    page.on('request', r => { if (/^https?:/i.test(r.url())) external.push(r.url()); });
    await page.goto('file://' + path.join(root, 'index.html'));
    await page.waitForFunction(() => window.ES?.UI && window.ES?.fx);
    await page.evaluate(() => { ES.UI.meta.tutorialSeen = true; });

    async function stage(label, char = 'warden') {
      await page.evaluate(({ label, char }) => {
        const E = ES, r = E.newRun(char, 'v6-fx-' + label, [], 0);
        r.current = { id: 'v6-fx-' + label, type: 'fight' };
        E.startBattle(r, ['bandit', 'sentry']);
        E.UI.run = r; E.UI.render();
      }, { label, char });
      await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
      await page.waitForTimeout(240);
    }
    async function capture(label, delay) {
      await page.waitForTimeout(delay);
      await page.screenshot({ path: path.join(shots, 'v6-fx-' + label + '-844x390.png'), animations: 'allow' });
    }

    await stage('slash');
    const slash = await page.evaluate(() => {
      const r=ES.UI.run,e=r.battle.enemies[0];e.hp=e.maxHp=500;
      const c=r.battle.hand.find(card => ES.getCard(card).cost<=r.battle.energy && ES.getCard(card).effects.some(effect => ['damage','damageEmber','damagePoison','damageBlock'].includes(effect.kind)));
      if(!c)throw new Error('no playable attack card in slash evidence hand');
      return {card:c.uid,target:e.uid};
    });
    await page.locator('[data-card="' + slash.card + '"]').click();
    await page.locator('[data-enemy="' + slash.target + '"]').click();
    await capture('slash', 105);

    await stage('burn');
    await page.evaluate(() => { const r=ES.UI.run,e=r.battle.enemies[0];ES.applyStatus(r,e,'burn',3);ES.UI.render(); });
    await capture('burn', 190);

    await stage('ultimate', 'lamplighter');
    await page.evaluate(() => { const r=ES.UI.run;r.battle.ember=6;if(!ES.ultimate(r))throw new Error('ultimate did not activate');ES.UI.render(); });
    await capture('ultimate', 250);

    await stage('death');
    await page.evaluate(() => { const r=ES.UI.run,e=r.battle.enemies[0];e.hp=5;ES.hitEnemy(r,e,12,true);ES.UI.render(); });
    await capture('death', 240);

    await stage('card-burn');
    await page.locator('.hand .card-head').first().click();
    await page.locator('[data-action="burn"]').click();
    await capture('card-burn', 165);

    const metrics = await page.evaluate(() => ({ ...ES.fx.metrics }));
    assert(metrics.damage > 0 && metrics.burn > 0 && metrics.ultimate > 0 && metrics.death > 0 && metrics.burnCard > 0, 'missing FX metric: ' + JSON.stringify(metrics));
    assert(errors.length === 0, 'page errors: ' + errors.join('; '));
    assert(external.length === 0, 'external requests: ' + external.join('; '));
    console.log('PASS v6 FX evidence: slash, burn, ultimate, death and card-burn captured at 844x390; zero page errors/external requests.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
