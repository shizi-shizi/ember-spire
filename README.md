# 烬塔 · EMBER SPIRE

An original, offline Chinese deckbuilding roguelike about a tower powered by burned memories. Choose a route through two acts, build around one of three card traditions, and decide which cards to keep and which to burn.

![EMBER SPIRE desktop title screen](docs/screenshots/menu-desktop.png)

![Combat on a compact landscape phone](docs/screenshots/combat-667x375.png)

![A roadside event on a compact landscape phone](docs/screenshots/event-667x375.png)

![Card rules and upgrade comparison](docs/screenshots/card-detail-667x375.png)

## Play

Open `index.html` in a modern browser, or open `dist/ember-spire-single.html` to play the portable single-file edition. Both builds work offline and save progress in the browser. No server, account, install, or network connection is needed.

A run crosses two acts of 12 floors each. The game includes 71 cards, two playable characters, 19 enemies, 28 relics, and 14 events. Combat, route choices, shops, rest stops, bosses, unlocks, and run saves are all playable.

## Controls

- Play in landscape on phones for the clearest view. The interface also adapts to portrait and desktop screens.
- Tap or click a card, then tap an enemy or press **Play**. Non-target cards can be played with the same button. Drag a card onto an enemy to attack.
- Tap a card again, long-press it, hover over it, or right-click it to read the full rules and compare its upgraded text. Looking at a card never uses it.
- Select a card and press **Burn** to remove it for the rest of that battle and gain one ember. Burned cards return to the deck after combat.
- Spend two ember to empower the next card, or save six to use the character's ultimate.
- Choose a reachable node on the map. Event and shop screens keep **Continue** at the bottom of the screen. Runs save automatically and can be resumed from the title screen.
- On desktop, **Space** ends the turn, **Enter** activates a focused card or enemy, and **Esc** closes a detail panel.

## Screenshots

The compact combat and event views above show the 667×375 landscape layout. Full screen captures for 17 game states at desktop, 844×390, and 667×375 are generated in `shots/` during verification; selected optimized captures for this README live in `docs/screenshots/`.

## Build and technology

The project uses plain JavaScript modules, CSS, hand-authored SVG illustrations, Canvas particles, and Web Audio. GSAP, tsParticles, and Tone.js are bundled locally with native fallbacks. Build the offline single-file edition with Python 3:

```sh
python3 build.py
```

The build writes `dist/ember-spire-single.html`. There are no external fonts, images, audio files, or runtime requests.

## Credits and licenses

No project-wide reuse license has been assigned.

Game rules, writing, original SVG art, and procedural audio are made for EMBER SPIRE. No third-party game art or sound assets are used. Runtime library notices and the exact bundled files are documented in [`vendor/LICENSES.md`](vendor/LICENSES.md).

| Library | Version | License | Use |
| --- | --- | --- | --- |
| GSAP | 3.15.1 | Webflow Standard “No Charge” GSAP License | Interface and combat animation |
| tsParticles | 4.6.0 | MIT | Ember and impact particles |
| Tone.js | 15.1.22 | MIT | Procedural music and sound effects |

All original SVG files and their hashes are listed in [`assets/manifest.json`](assets/manifest.json).
