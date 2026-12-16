# 烬塔 · EMBER SPIRE

An original offline Chinese deckbuilding roguelike about a tower powered by burned memories. Choose a route through two acts, build around three card traditions, and decide which memories to keep, burn, or recover.

**v9 · 9.0.0** adds a choice after each act boss. Each vow offers a lasting benefit at a price. Your second vow also picks the guardian you must defeat to escape. Three relic families unlock six combinations, and the map previews the modifiers you’ll face.

[Play in your browser](https://shizi-shizi.github.io/ember-spire/) · [Open the v9 single file](https://shizi-shizi.github.io/ember-spire/versions/v9.html)

![Combat in the first act, with enemy intents and five playable cards](docs/screenshots/v9-battle-844x390.webp)

![The last vow offers three guardians and lists the cost of each choice](docs/screenshots/v9-vow-667x375.webp)

## Play

For offline play, open `index.html` with the project folders beside it, or save and open just [versions/v9.html](versions/v9.html). The latter is byte-identical to `dist/ember-spire-single.html`. Saves and preferences stay in your browser. For an existing save, use the same browser profile and site or local file location. Browser storage for `file://` URLs varies by browser.

Each act has 12 floors. The game includes **126 cards, three characters, 29 enemies, 52 relics, 31 events including two vows, and 114 glossary entries**. Ascension I–V unlocks progressively. The latest 20 runs retain seeds and build recaps.

## Controls and weekly play

- Play in landscape. Portrait shows “请横屏游玩” and pauses input. **⛶** toggles fullscreen. Automatic fullscreen retries after rejection and its settings switch acts immediately.
- Tap a card and an enemy, or press **出牌**. Drag a card onto an enemy to attack. Tap again, hold, hover, or right-click to inspect rules and upgrades. On desktop, **Space** ends the turn and **Esc** closes details.
- **燃牌** gains ember and removes a selected card from the battle cycle. Burned cards return after battle. Recovery retrieves cards actually burned in this battle.
- At two ember, **烬化** offers **烈燃** (double damage/block/burn/poison) or **回燃** (normal effects, recover the latest burned card, draw one, once per turn). Six ember pays for an ultimate. Shen Jin refunds two ember on the first recovery each turn.
- Check the map for elite and boss modifiers. Tap a relic or an active combination in battle to see its effect. Rest to heal, upgrade, or temper.
- After collecting a boss reward, choose one of three vows. **继续旅程** on a vow screen takes the third option, **铁誓**. The final vow restores 20 HP before the guardian fight. Review vows and relic combinations in the run recap.
- **本周燃痕挑战** uses a fixed seed that changes each Monday at 00:00 UTC. Choose any unlocked character at ordinary difficulty and retry the week. Attempts, wins, best progress, and the latest result stay on this device for the latest 12 weeks. A saved challenge keeps its original week through reload or a week rollover.
- The first battle teaches six steps. Settings can replay it. Keywords, intents, statuses, and relics open explanations. The first gesture unlocks sound. Volume, mute, and automatic fullscreen persist.

## Build and verify

Run from the project root with Python 3 and Node.js. The build uses lossless DEFLATE/base85 and keeps image bytes intact.

    node tests/engine.test.cjs
    node tests/assets.test.cjs
    python3 build.py --report reports/v9-build.json
    cmp dist/ember-spire-single.html versions/v9.html

The browser checks use Playwright with Chromium installed under the local test environment. Set it up once with `npm install --prefix .tools playwright` and `.tools/node_modules/.bin/playwright install chromium`.

    node tools/v9-depth-offline.cjs
    node tools/v9-depth-verify.cjs
    node tools/v9-controls.cjs
    node tools/v9-art-check.cjs
    node tools/v9-art-check.cjs versions/v9.html
    node tools/v9-integration-shots.cjs
    node tools/v9-perf-probe-run.cjs

The offline test builds an independent package for migration checks. The verifier checks that package and the existing balance results. The release is **5,875,132 bytes** with 208 unique resources and 21 aliases. Both editions passed 61/61 browser self-tests and loaded saves from v1 through v8, including v2.1 and the v8 weekly challenge.

The [fixed-seed simulation](reports/v9-depth-balance.json) cleared **403 of 1,200 runs (33.58%)** with zero timeouts. The 25–45% target applies to the scripted policy. [Frame measurements](reports/v9-integrated-performance.json) were taken in headless Chromium. Audio verification was measurement only. Nobody listened to the audio. See [STATUS.md](STATUS.md) for the test conditions and evidence.

## Credits and licenses

No project-wide reuse license has been assigned. Rules, writing, original SVG art, approved AI-assisted WebP art, and procedural audio were made for EMBER SPIRE. No third-party game art, code, writing, or sound assets are used. Sources, hashes, and provenance are in [`assets/manifest.json`](assets/manifest.json).

| Library | Version | License | Use |
| --- | --- | --- | --- |
| GSAP | 3.15.1 | Webflow Standard “No Charge” GSAP License | Local compatibility/animation library |
| tsParticles | 4.6.0 | MIT | Local particle library with compositor fallback |
| Tone.js | 15.1.22 | MIT | Legacy library for compatibility with native Web Audio playback |

Runtime files and notices are bundled locally. See [`vendor/LICENSES.md`](vendor/LICENSES.md). No runtime library was added for v9.
