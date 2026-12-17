# 烬塔 · EMBER SPIRE

An original offline Chinese deckbuilding roguelike about a tower powered by burned memories. Choose a route through two acts, build around three card traditions, and decide which memories to keep, burn, or recover.

**v13 · 13.0.0** adds four pulse-loop cards, three relics, two events, and two enemies. The release contains 141 cards, 59 relics, 37 events, 35 enemies, and three characters while retaining save schema 3. Its new codex and weekly records track pulse loops and fuelled turns.

[Play in your browser](https://shizi-shizi.github.io/ember-spire/) · [Open the v13 single file](https://shizi-shizi.github.io/ember-spire/versions/v13.html)

![Combat in the first act, with enemy intents and five playable cards](docs/screenshots/v9-battle-844x390.webp)

![The last vow offers three guardians and lists the cost of each choice](docs/screenshots/v9-vow-667x375.webp)

## Play

For offline play, open `index.html` with the project folders beside it, or save and open just [versions/v13.html](versions/v13.html). The single file is byte-identical to `dist/ember-spire-single.html`. Saves and preferences stay in your browser. For an existing save, use the same browser profile and site or local file location. Browser storage for `file://` URLs varies by browser.

Each act has 12 floors. The game includes **141 cards, three characters, 35 enemies, 59 relics, and 37 events**. Ascension I–V unlocks progressively. The latest 20 runs retain seeds and build recaps.

## Controls and weekly play

- Play in landscape. Portrait shows “请横屏游玩” and pauses input. **⛶** toggles fullscreen. Automatic fullscreen retries after rejection and its settings switch acts immediately.
- Tap a card and an enemy, or press **出牌**. Drag a card onto an enemy to attack. Tap again, hold, hover, or right-click to inspect rules and upgrades. On desktop, **Space** ends the turn and **Esc** closes details.
- **燃牌** gains ember and removes a selected card from the battle cycle. Burned cards return after battle. Recovery retrieves cards actually burned in this battle.
- At two ember, **烬化** offers **烈燃** (double damage/block/burn/poison) or **回燃** (normal effects, recover the latest burned card, draw one, once per turn). Six ember pays for an ultimate. Shen Jin refunds two ember on the first recovery each turn.
- Ember-conversion cards can spend up to three stored ember for immediate attack or block. **余烬回环** returns one ember after the first conversion each turn. The pulse-loop route can prepare a same-turn burn, pulse conversion, and second burn to gain ember and draw once.
- Check the map for elite and boss modifiers. Tap a relic or an active combination in battle to see its effect. Rest to heal, upgrade, or temper.
- After collecting a boss reward, choose one of three vows. **继续旅程** on a vow screen takes the third option, **铁誓**. The final vow restores 20 HP before the guardian fight. Review vows and relic combinations in the run recap.
- **本周燃痕挑战** uses a fixed seed that changes each Monday at 00:00 UTC. Choose any unlocked character at ordinary difficulty and retry the week. Attempts, wins, best progress, fuelled turns, and pulse loops stay on this device for the latest 12 weeks. A saved challenge keeps its original week through reload or a week rollover.
- The first battle teaches six steps. Settings can replay it. Keywords, intents, statuses, and relics open explanations. The first gesture unlocks sound. Volume, mute, reduced dynamics, and automatic fullscreen persist.

## Build and verify

Run from the project root with Python 3 and Node.js. The build uses lossless DEFLATE/base85 and keeps image bytes intact.

    node tests/engine.test.cjs
    node tests/assets.test.cjs
    python3 build.py --output dist/ember-spire-single.html --report reports/v13-integration-build.json
    cp dist/ember-spire-single.html versions/v13.html
    cmp dist/ember-spire-single.html versions/v13.html

The browser checks use Playwright with Chromium installed under the local test environment. Set it up once with `npm install --prefix .tools playwright` and `.tools/node_modules/.bin/playwright install chromium`.

    node tools/v13-depth-engine.cjs
    node tools/v13-depth-simulate.cjs 1200
    node tools/v13-depth-offline.cjs
    node tools/v13-art-audit.cjs
    python3 tools/v13-art-static.py

Release verification covers 162 JavaScript/CJS/MJS syntax files, 24 Python AST checks, 82 engine checks, 17 card checks, 34 depth checks, and 254 manifest entries. Thirteen legacy versions passed 62 folder and single-file migration and continuation cases. Offline browser checks recorded zero errors, failed requests, or external HTTP requests.

The [fixed-seed simulation](reports/v13-depth-balance.json) cleared **374 of 1,200 runs (31.17%)** with zero timeouts. The target range applies to the scripted policy. [FX measurements](reports/v13-fx-performance.json) and [art measurements](reports/v13-art-performance.json) cover 667×375 and 844×390 during idle, effects, chain, and full-render samples. requestAnimationFrame p95 stayed at 16.7–16.8 ms in all samples, with host load and CPU pressure recorded. The [audio report](reports/v13-audio-levels.json) measures synthesized audio only. Nobody listened to it. Frame figures come from the test host, not a physical phone. See [STATUS.md](STATUS.md) for evidence.

## Credits and licenses

No project-wide reuse license has been assigned. Rules, writing, original SVG art, approved AI-assisted WebP art, and procedural audio were made for EMBER SPIRE. No third-party game art, code, writing, or sound assets are used. Sources, hashes, and provenance are in [`assets/manifest.json`](assets/manifest.json).

| Library | Version | License | Use |
| --- | --- | --- | --- |
| GSAP | 3.15.1 | Webflow Standard “No Charge” GSAP License | Local compatibility/animation library |
| tsParticles | 4.6.0 | MIT | Local particle library with compositor fallback |
| Tone.js | 15.1.22 | MIT | Legacy library for compatibility with native Web Audio playback |

Runtime files and notices are bundled locally. See [`vendor/LICENSES.md`](vendor/LICENSES.md). No runtime library was added for v13.
