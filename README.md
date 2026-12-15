# 烬塔 · EMBER SPIRE

An original, offline Chinese deckbuilding roguelike about a tower powered by burned memories. Choose a route through two acts, build around one of three card traditions, and decide which cards to keep and which to burn.

**v4 · 4.0.0** adds 21 approved AI-assisted character portraits, two painted battle scenes, a new title visual, combat effects, audible procedural music, a six-step tutorial, and branching card tempering.

![v4 desktop title screen](docs/screenshots/v4-menu-desktop.webp)

![v4 combat on a compact landscape phone](docs/screenshots/v4-combat-667x375.webp)

![v4 Act II boss on a landscape phone](docs/screenshots/v4-boss-844x390.webp)

![v4 first-battle tutorial](docs/screenshots/v4-tutorial-667x375.webp)

![v4 status glossary](docs/screenshots/v4-glossary-844x390.webp)

## Play

Open `index.html` in a modern browser, or open `dist/ember-spire-single.html` to play the portable single-file edition. Both builds work offline and save progress in the browser. No server, account, install, or network connection is needed.

A run crosses two acts of 12 floors each. The game includes 71 cards, two playable characters, 19 enemies, 28 relics, and 14 events. Combat, route choices, shops, rest stops, bosses, unlocks, and run saves are all playable.

## Controls

- Play in landscape. Portrait orientation shows “请横屏游玩” and pauses input until the device rotates back. On supported touch browsers, the first interaction attempts fullscreen and landscape lock; automatic fullscreen can be disabled in settings.
- Tap or click a card, then tap an enemy or press **Play**. Non-target cards can be played with the same button. Drag a card onto an enemy to attack.
- Tap a card again, long-press it, hover over it, or right-click it to read the full rules and compare its upgraded text. Looking at a card never uses it.
- Select a card and press **Burn** to remove it for the rest of that battle and gain one ember. Burned cards return to the deck after combat.
- Spend two ember to empower the next card, or save six to use the character's ultimate.
- Choose a reachable node on the map. Event and shop screens keep **Continue** at the bottom of the screen. Runs save automatically and can be resumed from the title screen.
- On desktop, **Space** ends the turn, **Enter** activates a focused card or enemy, and **Esc** closes a detail panel.
- The first battle teaches intent, attack, block, burn, empower, and end turn. Skip it or replay it from settings. Tap statuses, intents, relics, or highlighted card keywords to read their rules; the glossary has 61 entries.
- Rest stops offer healing, upgrades, or a permanent tempering branch. Burn deals 2 damage per stack after an enemy acts (after your turn for burn on the player), consumes block first, and clears. Poison deals its stack count before acting, bypasses block, then loses one stack.
- The first click, touch, or keypress unlocks sound and shows a visible notice. Settings provide a persistent volume slider and mute switch; menu, combat, elite, and boss music crossfade.

## Screenshots

The images above show v4 at desktop 1440×900, landscape 844×390, and compact landscape 667×375. Both editions generate the same acceptance captures in `shots/v4-folder-*` and `shots/v4-single-*`, including menus, character selection, tutorials, glossary, elite encounters, both bosses, phase transitions, effects, results, and the portrait guide. Optimized captures for this README live in `docs/screenshots/`.

## Build and technology

The project uses plain JavaScript, CSS/Web Animations, SVG and alpha WebP art, Canvas particles, and native Web Audio synthesis. GSAP and tsParticles are bundled locally with native fallbacks; the legacy Tone.js bundle and its notices remain included. Build the offline single-file edition with Python 3:

```sh
python3 build.py
```

The build writes `dist/ember-spire-single.html` with all art, code, styles, and library notices embedded. The verified checkpoint is `versions/v4.html`. There are no external fonts, images, audio files, or runtime requests.

Verification uses `node tests/engine.test.cjs`, `node tests/assets.test.cjs`, and `node tests/simulate.cjs 1200 v4`. Browser checks use the local Playwright installation in `.tools/node_modules/playwright`:

```sh
node tests/v4-acceptance.cjs index.html v4-folder
node tests/v4-acceptance.cjs dist/ember-spire-single.html v4-single
node tests/audio-measure.cjs index.html v4-folder
node tests/audio-measure.cjs dist/ember-spire-single.html v4-single
```

The deterministic 1,200-run greedy AI batch clears 36.17% (434 wins, zero timeouts), inside the 25–45% target. Archetypes: ember 32.75%, poison 43.75%, guard 32.00%; characters: Shen Jin 31.00%, Su Heng 41.33%. These are simulator results; real phone frame rate, speakers, and human balance still need device/player feedback. Detailed evidence and limits are recorded in [`STATUS.md`](STATUS.md) and `reports/v4-*.json`.

## Credits and licenses

No project-wide reuse license has been assigned.

Game rules, writing, original SVG art, approved AI-assisted WebP art, and procedural audio are made for EMBER SPIRE. No third-party game art, game code, game writing, or sound assets are used. Art5 provides the approved portraits; the retired art/art2/art4 portrait lines are excluded. Runtime library notices and the exact bundled files are documented in [`vendor/LICENSES.md`](vendor/LICENSES.md).

| Library | Version | License | Use |
| --- | --- | --- | --- |
| GSAP | 3.15.1 | Webflow Standard “No Charge” GSAP License | Interface and combat animation |
| tsParticles | 4.6.0 | MIT | Ember and impact particles |
| Tone.js | 15.1.22 | MIT | Legacy compatibility bundle; v4 audio uses native Web Audio |

All 42 SVG and 26 WebP files, hashes, and generated-art provenance are listed in [`assets/manifest.json`](assets/manifest.json). No runtime library was added for v4.
