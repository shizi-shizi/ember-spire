# 烬塔 · EMBER SPIRE

An original offline Chinese deckbuilding roguelike about a tower powered by burned memories. Choose a route through two acts, build around three card traditions, and decide which memories to keep, burn, or recover.

**v19 · 19.0.0** adds six character cards, two relics, two events, and two enemies. The release contains 173 cards, 71 relics, 48 events, 46 enemies, and three characters while retaining save schema 3. 灰序罗针 and 续芯棘轮 reward different burn → pulse → recovery orders; 返灰甲 and 脉序监印 respond to them. V19 discovery progress and the 脉回余响 milestone preserve earlier codex progress. Saves from v1–v18 remain playable.

[Play in your browser](https://shizi-shizi.github.io/ember-spire/) · [Open the v19 single file](https://shizi-shizi.github.io/ember-spire/versions/v19.html)

![Combat in the first act, with enemy intents and five playable cards](docs/screenshots/v9-battle-844x390.webp)

![The last vow offers three guardians and lists the cost of each choice](docs/screenshots/v9-vow-667x375.webp)

## Play

For offline play, open index.html with the project folders beside it, or save and open just [versions/v19.html](versions/v19.html). The single file is byte-identical to dist/ember-spire-single.html. Saves and preferences stay in your browser. For an existing save, use the same browser profile and site or local file location. Browser storage for file URLs varies by browser.

Each act has 12 floors. The game includes **173 cards, three characters, 46 enemies, 71 relics, and 48 events**. Ascension I–V unlocks progressively. The latest 20 runs retain seeds and build recaps.

## Controls and weekly play

- Play in landscape. Portrait shows “请横屏游玩” and pauses input. **⛶** toggles fullscreen. Automatic fullscreen retries after rejection and its settings switch acts immediately.
- Tap a card and an enemy, or press **出牌**. Drag a card onto an enemy to attack. Tap again, hold, hover, or right-click to inspect rules and upgrades. On desktop, **Space** ends the turn and **Esc** closes details.
- **燃牌** gains ember and removes a selected card from the battle cycle. Burned cards return after battle. Recovery retrieves cards actually burned in this battle.
- At two ember, **烬化** offers **烈燃** (double damage/block/burn/poison) or **回燃** (normal effects, recover the latest burned card, draw one, once per turn). Six ember pays for an ultimate. Shen Jin refunds two ember on the first recovery each turn.
- Ember-conversion cards can spend up to three stored ember for immediate attack or block. **余烬回环** returns one ember after the first conversion each turn. The pulse-loop route can prepare a same-turn burn, pulse conversion, and second burn to gain ember and draw once.
- **回脉账笺** supports burn → pulse → recovery; **灰序回函** and **燃痕签** reward recovery before the pulse. Against **回账灯吏**, a successful recovery after the pulse removes its newly gained charge.
- **燃脉护符** grants block after a turn's first burn-fed pulse; **回页羽签** draws after a completed pulse-return. The **灰线游灯** changes its guard response based on whether recovery came before or after the pulse. The elite **回页征收官** can be discharged by a successful recovery after its burn-fed pulse, then raises a guard.
- **燃脉扣** grants two block for the turn's first burn-fed pulse; **回火摆** returns one ember after the turn's first complete pulse-return. Recover before a pulse to stop **噬脉蛾** stealing ember; complete a pulse-return to remove **烬脉巡官**'s pulse shield. Discover all six V18 character cards to earn **回潮六拍**.
- **灰序罗针** rewards recovering a burned card before the pulse; **续芯棘轮** rewards completing a pulse-return, then grants one extra burn that turn. **返灰甲** and **脉序监印** adjust their guard or charge when that sequence completes. Discover all six V19 character cards to earn **脉回余响**.
- Check the map for elite and boss modifiers. Tap a relic or an active combination in battle to see its effect. Rest to heal, upgrade, or temper.
- After collecting a boss reward, choose one of three vows. **继续旅程** on a vow screen takes the third option, **铁誓**. The final vow restores 20 HP before the guardian fight. Review vows and relic combinations in the run recap.
- **本周燃痕挑战** uses a fixed seed that changes each Monday at 00:00 UTC. Choose any unlocked character at ordinary difficulty and retry the week. Attempts, wins, best progress, fuelled turns, pulse loops, and pulse returns stay on this device for the latest 12 weeks. A saved challenge keeps its original week through reload or a week rollover.
- The first battle teaches six steps. Settings can replay it. Keywords, intents, statuses, and relics open explanations. The first gesture unlocks sound. Volume, mute, reduced dynamics, and automatic fullscreen persist.

## Build and verify

Run from the project root with Python 3 and Node.js. The build uses lossless DEFLATE/base85 and keeps image bytes intact.

    node tests/engine.test.cjs
    node tests/assets.test.cjs
    python3 build.py --output dist/ember-spire-single.html --report reports/v19-integration-build.json
    cp dist/ember-spire-single.html versions/v19.html
    cmp dist/ember-spire-single.html versions/v19.html

The browser checks use Playwright with Chromium installed under the local test environment. Set it up once with `npm install --prefix .tools playwright` and `.tools/node_modules/.bin/playwright install chromium`.

    node tools/v19-depth-simulate.cjs 1200
    V19_DEPTH_COMPAT_STAGE=integration node tools/v19-depth-compatibility.cjs index.html versions/v19.html
    node tools/v19-depth-offline.cjs versions/v19.html
    V19_AUDIO_REPORT=reports/v19-integration-audio-folder.json node tools/v19-audio-measure.cjs index.html
    V19_AUDIO_REPORT=reports/v19-integration-audio-single.json node tools/v19-audio-measure.cjs versions/v19.html

Release evidence is indexed in [STATUS.md](STATUS.md): engine and asset checks, legacy migration and continued play in both editions, offline request checks, reviewed before/after screenshots, portrait pause and recovery, audio measurements, and serial frame measurements with host load and CPU pressure recorded. The v19 before/after combat captures and lane evidence are archived under shots/.

The [fixed-seed simulation](reports/v19-depth-balance.json) records **523 of 1,200 runs (43.58%)** with zero timeouts. The 25–45% target applies to this scripted policy. Final single-file frame measurements and folder/single synthesized-audio measurements are recorded in [STATUS.md](STATUS.md) and the v19 integration reports; audio was measured programmatically.

## Credits and licenses

No project-wide reuse license has been assigned. Rules, writing, original SVG art, approved AI-assisted WebP art, and procedural audio were made for EMBER SPIRE. No third-party game art, code, writing, or sound assets are used. Sources, hashes, and provenance are in [`assets/manifest.json`](assets/manifest.json).

| Library | Version | License | Use |
| --- | --- | --- | --- |
| GSAP | 3.15.1 | Webflow Standard “No Charge” GSAP License | Local compatibility/animation library |
| tsParticles | 4.6.0 | MIT | Local particle library with compositor fallback |
| Tone.js | 15.1.22 | MIT | Legacy library for compatibility with native Web Audio playback |

Runtime files and notices are bundled locally. See [vendor/LICENSES.md](vendor/LICENSES.md). V19 adds no runtime library or external asset dependency.
