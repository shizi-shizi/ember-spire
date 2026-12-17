# 烬塔 · EMBER SPIRE

An original offline Chinese deckbuilding roguelike about a tower powered by burned memories. Choose a route through two acts, build around three card traditions, and decide which memories to keep, burn, or recover.

**v10 · 10.0.0** adds ember-conversion cards that turn stored ember into immediate attack or block, plus the Kiln Ledger event and Kiln Marshal elite. Ember Sieve returns ember after the first conversion each turn. Adaptive audio now covers seven scenes with tiered hit sounds, and reduced dynamics can be enabled in settings.

[Play in your browser](https://shizi-shizi.github.io/ember-spire/) · [Open the v10 single file](https://shizi-shizi.github.io/ember-spire/versions/v10.html)

![Combat in the first act, with enemy intents and five playable cards](docs/screenshots/v9-battle-844x390.webp)

![The last vow offers three guardians and lists the cost of each choice](docs/screenshots/v9-vow-667x375.webp)

## Play

For offline play, open `index.html` with the project folders beside it, or save and open just [versions/v10.html](versions/v10.html). The latter is byte-identical to `dist/ember-spire-single.html`. Saves and preferences stay in your browser. For an existing save, use the same browser profile and site or local file location. Browser storage for `file://` URLs varies by browser.

Each act has 12 floors. The game includes **128 cards, three characters, 30 enemies, 53 relics, and 32 events**. Ascension I–V unlocks progressively. The latest 20 runs retain seeds and build recaps.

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
    python3 build.py --report reports/v10-integration-build.json
    cmp dist/ember-spire-single.html versions/v10.html

The browser checks use Playwright with Chromium installed under the local test environment. Set it up once with `npm install --prefix .tools playwright` and `.tools/node_modules/.bin/playwright install chromium`.

    node tools/v10-depth-engine.cjs
    node tools/v10-depth-offline.cjs
    node tools/v10-fx-offline.cjs
    node tools/v10-audio-offline.cjs
    node tools/v10-integration-check.cjs

The integration report records 83 JavaScript/tool syntax files, 29 test files, 68/68 engine checks, 229 manifest assets, and 44 folder and single-file legacy-save cases. The release is **4,719,022 bytes** with 208 unique resources and 21 aliases. Folder and single-file offline checks recorded zero errors, failed cases, and external requests.

The [fixed-seed simulation](reports/v10-depth-balance.json) cleared **373 of 1,200 runs (31.08%)** with zero timeouts. The 25–45% target applies to the scripted policy. [Frame measurements](reports/v10-fx-performance.json) in headless Chromium recorded 16.7–16.8 ms p95 at 667×375 and 844×390 for idle, effects, and full redraw. Audio measurement covered 48 kHz stereo, seven scenes, 18 sound effects, four hit tiers, and 42 transitions. Nobody listened to the audio. See [STATUS.md](STATUS.md) for the test conditions and evidence.

## Credits and licenses

No project-wide reuse license has been assigned. Rules, writing, original SVG art, approved AI-assisted WebP art, and procedural audio were made for EMBER SPIRE. No third-party game art, code, writing, or sound assets are used. Sources, hashes, and provenance are in [`assets/manifest.json`](assets/manifest.json).

| Library | Version | License | Use |
| --- | --- | --- | --- |
| GSAP | 3.15.1 | Webflow Standard “No Charge” GSAP License | Local compatibility/animation library |
| tsParticles | 4.6.0 | MIT | Local particle library with compositor fallback |
| Tone.js | 15.1.22 | MIT | Legacy library for compatibility with native Web Audio playback |

Runtime files and notices are bundled locally. See [`vendor/LICENSES.md`](vendor/LICENSES.md). No runtime library was added for v10.
