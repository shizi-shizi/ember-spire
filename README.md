# 烬塔 · EMBER SPIRE

An original offline Chinese deckbuilding roguelike about a tower powered by burned memories. Choose a route through two acts, build around three card traditions, and decide which memories to keep, burn, or recover.

**v12 · 12.0.0** adds six ember-pulse cards, two relics, two events, and two enemies. The game now has 137 cards, 56 relics, 35 events, and 33 enemies, with a codex for fuel-loop milestones and a weekly ember-trail challenge.

[Play in your browser](https://shizi-shizi.github.io/ember-spire/) · [Open the v12 single file](https://shizi-shizi.github.io/ember-spire/versions/v12.html)

![Combat in the first act, with enemy intents and five playable cards](docs/screenshots/v9-battle-844x390.webp)

![The last vow offers three guardians and lists the cost of each choice](docs/screenshots/v9-vow-667x375.webp)

## Play

For offline play, open `index.html` with the project folders beside it, or save and open just [versions/v12.html](versions/v12.html). The single file is byte-identical to `dist/ember-spire-single.html`. Saves and preferences stay in your browser. For an existing save, use the same browser profile and site or local file location. Browser storage for `file://` URLs varies by browser.

Each act has 12 floors. The game includes **137 cards, three characters, 33 enemies, 56 relics, and 35 events**. Ascension I–V unlocks progressively. The latest 20 runs retain seeds and build recaps.

## Controls and weekly play

- Play in landscape. Portrait shows “请横屏游玩” and pauses input. **⛶** toggles fullscreen. Automatic fullscreen retries after rejection and its settings switch acts immediately.
- Tap a card and an enemy, or press **出牌**. Drag a card onto an enemy to attack. Tap again, hold, hover, or right-click to inspect rules and upgrades. On desktop, **Space** ends the turn and **Esc** closes details.
- **燃牌** gains ember and removes a selected card from the battle cycle. Burned cards return after battle. Recovery retrieves cards actually burned in this battle.
- At two ember, **烬化** offers **烈燃** (double damage/block/burn/poison) or **回燃** (normal effects, recover the latest burned card, draw one, once per turn). Six ember pays for an ultimate. Shen Jin refunds two ember on the first recovery each turn.
- Ember-conversion cards can spend up to three stored ember for immediate attack or block. **余烬回环** returns one ember after the first conversion each turn. The **窑心账页** event can forge a conversion card or grant that relic, while the **守炉监** elite cycles burn, charge, heavy attacks, and recovery windows.
- Check the map for elite and boss modifiers. Tap a relic or an active combination in battle to see its effect. Rest to heal, upgrade, or temper.
- After collecting a boss reward, choose one of three vows. **继续旅程** on a vow screen takes the third option, **铁誓**. The final vow restores 20 HP before the guardian fight. Review vows and relic combinations in the run recap.
- **本周燃痕挑战** uses a fixed seed that changes each Monday at 00:00 UTC. Choose any unlocked character at ordinary difficulty and retry the week. Attempts, wins, best progress, and the latest result stay on this device for the latest 12 weeks. A saved challenge keeps its original week through reload or a week rollover.
- The first battle teaches six steps. Settings can replay it. Keywords, intents, statuses, and relics open explanations. The first gesture unlocks sound. Volume, mute, reduced dynamics, and automatic fullscreen persist.

## Build and verify

Run from the project root with Python 3 and Node.js. The build uses lossless DEFLATE/base85 and keeps image bytes intact.

    node tests/engine.test.cjs
    node tests/assets.test.cjs
    python3 build.py --output dist/ember-spire-single.html
    python3 build.py --output versions/v12.html
    cmp dist/ember-spire-single.html versions/v12.html

The browser checks use Playwright with Chromium installed under the local test environment. Set it up once with `npm install --prefix .tools playwright` and `.tools/node_modules/.bin/playwright install chromium`.

    node tools/v12-depth-engine.cjs
    node tools/v12-depth-simulate.cjs 1200
    node tools/v12-depth-offline.cjs

The release verification covers 144 JavaScript/CJS/MJS syntax files, 20 Python AST checks, 78 engine checks, 15 card checks, 32 depth checks, 242 manifest assets, and 56 folder and single-file legacy-save cases. The single file is **4,802,995 bytes** with 221 unique resources and 21 aliases. Folder and single-file offline checks recorded zero errors, failed requests, and external HTTP requests.

The [fixed-seed simulation](reports/v12-integration-balance.json) cleared **409 of 1,200 runs (34.08%)** with zero timeouts. The target range applies to the scripted policy. [FX frame measurements](reports/v12-integration-fx-performance.json) cover 667×375 and 844×390 during idle, FX, chain, and full-render samples; requestAnimationFrame p95 stayed at 16.7–16.8 ms in all eight samples. Audio measurement covered 48 kHz stereo, ten scenes, 24 sound effects, four hit tiers, and 90 transitions. Nobody listened to the audio. Frame figures are from the test host, not a physical phone. See [STATUS.md](STATUS.md) for evidence.

## Credits and licenses

No project-wide reuse license has been assigned. Rules, writing, original SVG art, approved AI-assisted WebP art, and procedural audio were made for EMBER SPIRE. No third-party game art, code, writing, or sound assets are used. Sources, hashes, and provenance are in [`assets/manifest.json`](assets/manifest.json).

| Library | Version | License | Use |
| --- | --- | --- | --- |
| GSAP | 3.15.1 | Webflow Standard “No Charge” GSAP License | Local compatibility/animation library |
| tsParticles | 4.6.0 | MIT | Local particle library with compositor fallback |
| Tone.js | 15.1.22 | MIT | Legacy library for compatibility with native Web Audio playback |

Runtime files and notices are bundled locally. See [`vendor/LICENSES.md`](vendor/LICENSES.md). No runtime library was added for v12.
