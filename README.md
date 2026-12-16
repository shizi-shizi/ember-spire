# 烬塔 · EMBER SPIRE

An original offline Chinese deckbuilding roguelike about a tower powered by burned memories. Choose a route through two acts, build around three card traditions, and decide which memories to keep, burn, or recover.

**v7 · 7.0.0** merges the art, depth, and performance lanes: 108 original card illustrations, act scenery, six new cards and three relics for burn/recovery builds, elite modifiers, run recaps, fullscreen controls, and a lossless offline package.

![v7 landscape menu](docs/screenshots/v7-menu-844x390.webp)

![v7 compact battle](docs/screenshots/v7-battle-667x375.webp)

![v7 burn branch choice](docs/screenshots/v7-branches-844x390.webp)

## Play

Open `index.html` or the portable `dist/ember-spire-single.html`. The release checkpoint is `versions/v7.html`. Both editions run from `file://`, work offline, and save in the browser. No server, account, or install is needed.

A run crosses two acts of 12 floors. There are **114 cards, three characters, 25 enemies, 43 relics, 24 events, 25 achievements, and 88 glossary entries**. Ascension I–V unlocks progressively. The latest 20 records retain seeds and optional build recaps.

## Controls

- Play in landscape. Portrait shows “请横屏游玩” and pauses input. **⛶** enters/exits fullscreen. Automatic fullscreen retries on subsequent gestures after rejection; the settings switch acts immediately. Landscape locking is attempted when supported.
- Tap/click a card and an enemy, or press **出牌**. Dragging a card onto an enemy also attacks. Tap again, hold, hover, or right-click to inspect rules and upgrades.
- **燃牌** gains one ember and removes the selected card from the battle cycle. Burned cards return after battle; recovery can retrieve cards actually burned during the current battle.
- At two ember, **烬化** offers **烈燃** (double damage/block/burn/poison) or **回燃** (normal effects, recover the latest burned card, draw one; once per turn). Six ember pays for an ultimate. Shen Jin refunds two ember on the first successful recovery each turn.
- Elite nodes preview **封薪 / 照影 / 索忆**. Tap the modifier for its rules. Shops/events keep **继续旅程** at the bottom; rest offers healing, upgrading, or tempering.
- The first battle teaches six steps; settings can replay it. Tap keywords, intents, statuses, and relics for explanations. Results/history offer build recaps and seed replay through character selection. Azhu unlocks for 30 ash crystals.
- Desktop: **Space** ends the turn, **Enter** activates a focused card/enemy, **Esc** closes details. The first gesture unlocks sound; settings persist volume/mute.

## Build and verify

```sh
python3 build.py --report reports/v7-build.json
node tests/engine.test.cjs
node tests/assets.test.cjs
node tests/v7-depth-integration.cjs
node tests/v7-depth-cards.cjs
node tests/v7-depth-world.cjs
node tests/v7-depth-ai.cjs
node tests/v7-depth-simulate.cjs 1200
node tests/v7-perf-fx.cjs
node tools/v7-perf-package-check.cjs
```

Browser checks use local Playwright in `.tools/node_modules/playwright`:

```sh
node tests/v7-acceptance.cjs index.html v7-folder
node tests/v7-acceptance.cjs dist/ember-spire-single.html v7-single
node tests/v7-depth-browser.cjs index.html folder
node tests/v7-depth-browser.cjs dist/ember-spire-single.html single
node tests/v7-depth-fullscreen.cjs index.html dist/ember-spire-single.html
node tests/v7-depth-legacy.cjs index.html dist/ember-spire-single.html
node tests/v7-perf-smoke.cjs
node tests/v7-merge-hooks.cjs
node tests/v7-perf.cjs --file=dist/ember-spire-single.html --out=reports/v7-performance.json
```

The build losslessly compresses source text with DEFLATE/base85 and shares Blob URLs for assets. All **215 manifest resources** retain original bytes: 182 SVG + 33 WebP, including 28 portraits. Six new cards reuse declared existing art. No art is resized or re-encoded. Historical v1–v6 checkpoints remain byte-identical.

The merged single file is **5,696,120 bytes**, **9.62% smaller than v6**. Art lane alone was 7,389,972 bytes; perf lane alone was 5,160,584 bytes. The merged figure includes both new art and mechanics.

The fixed-seed greedy simulation clears **439 / 1,200 runs (36.58%)**, zero timeouts. Archetypes: ember 30.85%, poison 43.11%, guard 35.84%; characters: Shen Jin 28.75%, Su Heng 42.00%, Azhu 39.00%. These are simulator results. Shared-VM browser performance does not establish physical phone FPS. Evidence and limits are in [STATUS.md](STATUS.md) and `reports/v7-*.json`.

## Credits and licenses

No project-wide reuse license has been assigned. Rules, writing, original SVG art, approved AI-assisted WebP art, and procedural audio were made for EMBER SPIRE. No third-party game art, code, writing, or sound assets are used. Sources, hashes, and provenance are in [`assets/manifest.json`](assets/manifest.json).

| Library | Version | License | Use |
| --- | --- | --- | --- |
| GSAP | 3.15.1 | Webflow Standard “No Charge” GSAP License | Local compatibility/animation library |
| tsParticles | 4.6.0 | MIT | Local particle library with compositor fallback |
| Tone.js | 15.1.22 | MIT | Legacy compatibility bundle; native Web Audio handles audio |

Runtime files and notices are bundled locally; see [`vendor/LICENSES.md`](vendor/LICENSES.md). No runtime library was added for v7.
