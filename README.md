# 烬塔 · EMBER SPIRE

An original offline Chinese deckbuilding roguelike about a tower powered by burned memories. Choose a route through two acts, build around three card traditions, and decide which memories to keep, burn, or recover.

**v8 · 8.0.0** merges the art, content, and FX/audio lanes: a deeper battle stage, three character treatments, a layered title scene, clearer card frames, 12 new burn/recovery cards, six relics, five events, four enemies, and the local weekly challenge 本周燃痕.

![v8 landscape menu](docs/screenshots/v8-menu-844x390.webp)

![v8 compact battle](docs/screenshots/v8-battle-667x375.webp)

![v8 weekly challenge](docs/screenshots/v8-weekly-844x390.webp)

## Play

Open `index.html` or `dist/ember-spire-single.html`. The release checkpoint is `versions/v8.html`, byte-identical to dist. Both editions work from `file://`, run offline, and save in the browser. No server, account, or install is needed.

A run crosses two acts of 12 floors. There are **126 cards, three characters, 29 enemies, 49 relics, 29 events, 25 achievements, and 95 glossary entries**. Ascension I–V unlocks progressively; the latest 20 run records retain seeds and build recaps.

## Controls and weekly play

- Play in landscape. Portrait shows “请横屏游玩” and pauses input. **⛶** enters/exits fullscreen; automatic fullscreen retries after rejection and its settings switch acts immediately.
- Tap a card and an enemy, or press **出牌**. Drag a card onto an enemy to attack. Tap again, hold, hover, or right-click to inspect rules and upgrades. Desktop: **Space** ends the turn; **Esc** closes details.
- **燃牌** gains ember and removes a selected card from the battle cycle. Burned cards return after battle; recovery retrieves cards actually burned in this battle.
- At two ember, **烬化** offers **烈燃** (double damage/block/burn/poison) or **回燃** (normal effects, recover the latest burned card, draw one; once per turn). Six ember pays for an ultimate. Shen Jin refunds two ember on the first recovery each turn.
- Elite nodes preview **封薪 / 照影 / 索忆**. Shops/events keep **继续旅程** accessible; rest offers healing, upgrades, or tempering. Results/history offer build recaps and seed replay.
- **本周燃痕挑战** uses a fixed seed that changes each Monday at 00:00 UTC. Choose any unlocked character at ordinary difficulty and retry the week. Attempts, wins, best progress, and the latest result stay on this device for the latest 12 weeks. A saved challenge keeps its original week through reload or a week rollover.
- The first battle teaches six steps; settings can replay it. Keywords, intents, statuses, and relics open explanations. The first gesture unlocks sound; volume/mute persist.

## Build and verify

    python3 tools/v8-merge-run.py build
    python3 tools/v8-merge-run.py syntax
    python3 tools/v8-merge-run.py unit
    python3 tools/v8-merge-run.py balance
    python3 tools/v8-merge-run.py browser
    python3 tools/v8-merge-run.py visual
    python3 tools/v8-merge-run.py aux
    python3 tools/v8-merge-audit.py

Browser checks use the local `.tools/node_modules/playwright` installation. Inherited v7 tests run through explicit v8 count/schema and current six-step tutorial adapters; their gameplay assertions remain intact. The engine has 39 self-checks. Real map and battle saves from v1, v2, v2.1, v3, v4, v5, v6, and v7 migrate to schema 3; storage keys remain compatible.

The original build.py losslessly compresses source with DEFLATE/base85 and shares Blob URLs. All **222 manifest resources** retain their original art bytes: 189 SVG + 33 WebP, including 28 unique portraits. Four new enemy IDs reuse declared portraits. All 126 card IDs map to visible artwork; the 12 v8 additions reuse existing archetype SVGs. No image is re-encoded by the build. Historical v1–v7 checkpoints, index.html, and build.py remain unchanged.

The integrated single file is **5,695,883 bytes**, **237 bytes smaller (0.0042%) than v7’s 5,696,120 bytes**. It contains 201 unique assets and 21 compatibility aliases. This is the merged release size, rather than any lane’s independent package size.

The fixed-seed greedy simulation clears **416 / 1,200 runs (34.67%)**, with zero timeouts. Archetypes: ember 28.36%, poison 42.61%, guard 33.08%; characters: Shen Jin 29.00%, Su Heng 39.75%, Azhu 35.25%. The overall 25–45% acceptance band applies to this scripted policy; it does not estimate human win rates. Shared-VM browser measurements do not establish physical phone FPS.

Evidence, screenshot review, and limits are in [STATUS.md](STATUS.md), [the merge audit](reports/v8-merge-audit.json), and [the validation index](reports/v8-validation.json). No commit or push is part of this merge.

## Credits and licenses

No project-wide reuse license has been assigned. Rules, writing, original SVG art, approved AI-assisted WebP art, and procedural audio were made for EMBER SPIRE. No third-party game art, code, writing, or sound assets are used. Sources, hashes, and provenance are in [`assets/manifest.json`](assets/manifest.json).

| Library | Version | License | Use |
| --- | --- | --- | --- |
| GSAP | 3.15.1 | Webflow Standard “No Charge” GSAP License | Local compatibility/animation library |
| tsParticles | 4.6.0 | MIT | Local particle library with compositor fallback |
| Tone.js | 15.1.22 | MIT | Legacy compatibility bundle; native Web Audio handles audio |

Runtime files and notices are bundled locally; see [`vendor/LICENSES.md`](vendor/LICENSES.md). No runtime library was added for v8.
