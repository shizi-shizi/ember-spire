# 烬塔 · EMBER SPIRE

An original, offline Chinese deckbuilding roguelike about a tower powered by burned memories. Choose a route through two acts, build around one of three card traditions, and decide which cards to keep and which to burn.

**v6 · 6.0.0** keeps the v5 rules and content while merging the art and FX polish lanes: all 28 portraits are re-matted, scenes and UI share a deep teal, warm gold, and cinnabar grade, and combat timing, slash readability, and the 640ms death dissolve are refined.

![v5 desktop title screen](docs/screenshots/v5-menu-desktop.webp)

![v5 Lamplighter Azhu selection](docs/screenshots/v5-lamplighter-667x375.webp)

![v5 new enemy on a compact phone](docs/screenshots/v5-bat-667x375.webp)

![v5 large hit effect](docs/screenshots/v5-hit-844x390.webp)

![v5 boss entrance](docs/screenshots/v5-boss-entry-844x390.webp)

## Play

Open `index.html` in a modern browser, or open `dist/ember-spire-single.html` to play the portable single-file edition. Both builds work offline and save progress in the browser. No server, account, install, or network connection is needed.

A run crosses two acts of 12 floors each. The game includes 108 cards, three playable characters, 25 enemies, 40 relics, and 24 events. Combat, route choices, shops, rest stops, bosses, unlocks, and run saves are all playable.

## Controls

- Play in landscape. Portrait orientation shows “请横屏游玩” and pauses input until the device rotates back. On supported touch browsers, the first interaction attempts fullscreen and landscape lock; automatic fullscreen can be disabled in settings.
- Tap or click a card, then tap an enemy or press **Play**. Non-target cards can be played with the same button. Drag a card onto an enemy to attack.
- Tap a card again, long-press it, hover over it, or right-click it to read the full rules and compare its upgraded text. Looking at a card never uses it.
- Select a card and press **Burn** to remove it for the rest of that battle and gain one ember. Burned cards return to the deck after combat.
- Spend two ember to empower the next card, or save six to use the character's ultimate.
- Choose a reachable node on the map. Event and shop screens keep **Continue** at the bottom of the screen. Runs save automatically and can be resumed from the title screen.
- On desktop, **Space** ends the turn, **Enter** activates a focused card or enemy, and **Esc** closes a detail panel.
- The first battle teaches intent, attack, block, burn, empower, and end turn. Skip it or replay it from settings. Tap statuses, intents, relics, or highlighted card keywords to read their rules; the glossary has 77 entries.
- Clear normal difficulty to unlock ascension I, then clear each tier to unlock the next, up to V. Achievements and the latest 20 run records are available from the title screen. Enter a number or text seed when selecting a character; copy it from the run header or history. Azhu unlocks for 30 ash crystals.
- Rest stops offer healing, upgrades, or a permanent tempering branch. Burn deals 2 damage per stack after an enemy acts (after your turn for burn on the player), consumes block first, and clears. Poison deals its stack count before acting, bypasses block, then loses one stack.
- The first click, touch, or keypress unlocks sound and shows a visible notice. Settings provide a persistent volume slider and mute switch; menu, combat, elite, and boss music crossfade.

## Screenshots

The baseline images above show v5 at desktop 1440×900, landscape 844×390, and compact landscape 667×375. v6 acceptance captures cover the same three sizes plus the 390×844 portrait guide, rest/shop/event/boss flows, old saves, and mid-effect screenshots. The v6 review contact sheet and verdict are recorded in STATUS.md.

## Build and technology

The project uses plain JavaScript, CSS/Web Animations, SVG and alpha WebP art, Canvas particles, and native Web Audio synthesis. GSAP and tsParticles are bundled locally with native fallbacks; the legacy Tone.js bundle and its notices remain included. Build the offline single-file edition with Python 3:

```sh
python3 build.py
```

The build writes `dist/ember-spire-single.html` with all art, code, styles, and library notices embedded. The verified checkpoint is `versions/v6.html`; v1–v5 checkpoints remain byte-identical. There are no external fonts, images, audio files, or runtime requests.

Verification uses `node tests/engine.test.cjs`, `node tests/assets.test.cjs`, and `node tests/simulate-v5.cjs 1200`. Browser checks use the local Playwright installation in `.tools/node_modules/playwright`:

```sh
node tests/v6-acceptance.cjs index.html v6-folder
node tests/v6-acceptance.cjs dist/ember-spire-single.html v6-single
node tests/v6-performance.cjs
```

The deterministic 1,200-run batch remains unchanged at **441 wins (36.75%)**, zero timeouts, inside the 25–45% target. This is a greedy simulator. The performance harness uses headless Chromium in a shared VM; competing CPU work can put samples below its 48 FPS median threshold, so those results are not a physical-device measure. Hardware and human balance still need player feedback. Evidence and limits are in [STATUS.md](STATUS.md) and the v6 reports. Run `node tests/v5-integration.cjs` for the rules check and `node tests/v6-performance.cjs` for repeated frame samples.

## Credits and licenses

No project-wide reuse license has been assigned.

Game rules, writing, original SVG art, approved AI-assisted WebP art, and procedural audio are made for EMBER SPIRE. No third-party game art, game code, game writing, or sound assets are used. Art5 provides the approved portraits; the retired art/art2/art4 portrait lines are excluded. Runtime library notices and the exact bundled files are documented in [`vendor/LICENSES.md`](vendor/LICENSES.md).

| Library | Version | License | Use |
| --- | --- | --- | --- |
| GSAP | 3.15.1 | Webflow Standard “No Charge” GSAP License | Interface and combat animation |
| tsParticles | 4.6.0 | MIT | Ember and impact particles |
| Tone.js | 15.1.22 | MIT | Legacy compatibility bundle; v6 audio uses native Web Audio |

All 42 SVG and 33 WebP files, hashes, and generated-art provenance are listed in [`assets/manifest.json`](assets/manifest.json). No runtime library was added for v6.
