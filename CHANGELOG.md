# Changelog

## 19.0.0 · v19 — 2026-12-22

- Added six character cards, two relics, two events, and two enemies. Totals are 173 cards, 71 relics, 48 events (45 codex entries and three conditional vows), 46 enemies, and three characters; save schema remains 3. Saves from v1–v18 migrate and continue.
- Added the V19 codex counter, the 脉回余响 milestone, and a persistent next discovery target. 灰序罗针 rewards recovery before a pulse; 续芯棘轮 rewards a complete pulse-return and grants one extra burn that turn. 返灰甲 and 脉序监印 react to the sequence.
- Refined card illustration scale, character and enemy separation, codex navigation, event choice sizing, and combat lighting. Reduced-motion behavior and offline synthesized audio remain in place.
- Fixed-seed balance simulation cleared 523 of 1,200 runs (43.58%) with zero timeouts. Save schema remains 3.
- Integration evidence, source and single-file hashes, before/after screenshots, migration coverage, audio measurements, serial frame samples, and the model record are indexed in STATUS.md.

## 18.0.0 · v18 — 2026-12-22

- Added six character cards, two relics, two events, and two enemies. Totals are 167 cards, 69 relics, 46 events (43 codex entries and three conditional vows), 44 enemies, and three characters; save schema remains 3. Saves from v1–v17, including v2.1, migrate and continue in both editions.
- Added 回潮六拍 discovery progress and more burn → pulse → recovery combinations. 燃脉扣 grants block for a burn-fed pulse; 回火摆 rewards a completed pulse-return. 噬脉蛾 and 烬脉巡官 react to recovery order.
- Refined scene materials, rarity cues, combat feedback, and local synthesized music and cues. Fixed compact-landscape intent plates crossing the HUD and tightened three-enemy status spacing.
- Integration evidence, final single-file size and SHA-256, serial frame-budget results, and the actual model record (`jarvis gpt-6.1-sol max`) are indexed in [STATUS.md](STATUS.md).

## 17.0.0 · v17 — 2026-12-21

- Added six character cards, two relics, two events, and two enemies. The release contains 161 cards, 67 relics, 44 events (41 codex entries and three conditional vows), 42 enemies, and three characters; save schema remains 3.
- Added V17 codex discovery and burn-fed pulse/return combinations. 燃脉护符 rewards a burn followed by an actual pulse; 回页羽签 draws after pulse-return. 灰线游灯 and 回页征收官 react to the order of burn, pulse, and recovery.
- Refined the shared dark teal, candle-gold, and vermilion presentation with a registered original grain texture, clearer mobile combat geometry, reduced-motion feedback, and locally synthesized scene/cue layers.
- Release verification and model record are indexed in [STATUS.md](STATUS.md).

## 16.0.0 · v16 — 2026-12-20

- Added six character cards, two relics, two events, and two enemies. Totals are 155 cards, 65 relics, 42 events, 40 enemies, and three characters; save schema remains 3. V16 discovery progress keeps the earlier discoveries and milestones, and v1–v15 saves migrate and continue.
- Refined scene materials, card and modal layout, particle caching, and combat effect timing. Audio error cues use a separate deduplication group so a nearby cancellation cannot swallow them; synthesis and settings remain local.
- Verified 94 engine, 20 card, and 43 depth checks and 1,200 fixed-seed runs: 444 wins (37.00%), zero timeouts. Both editions decode all 310 card forms and pass 64 legacy map/battle continuations. Final build, offline, programmatic screenshot, audio, and frame-budget evidence is indexed in [STATUS.md](STATUS.md).
- Integration R3 used `jarvis gpt-6-astra ultra` and stopped on its daily quota ($20.18/$20.00, EXIT:1). R4 resumed the unfinished verification and release with `jarvis gpt-6.1-sol max` under the user's relay rule.

## 15.0.0 · v15 — 2026-12-18

- Added six cards, three relics, two events, and two enemies. The release contains 149 cards, 63 relics, 40 events, 38 enemies, and three characters; save schema remains 3. Saves from v1–v14 migrate and continue.
- Added V15 card discovery and fuel/pulse/return milestones to codex, weekly progress, and recaps. Extended music scenes and synthesized cues for codex and UI actions, and completed the art and FX lanes’ new presentation pass.
- Verified 90 engine, 20 card, and 39 depth checks, 273 manifest assets, and 1,200 fixed-seed runs: 418 wins (34.83%), zero timeouts. The 5,075,685-byte single file matches `dist/ember-spire-single.html` byte for byte. Screenshot, migration, offline, and audio evidence is indexed in [STATUS.md](STATUS.md).
- Model record: the requested `12zx gpt-6.3-astra xhigh` dispatch returned paused. Integration and art execution used `gpt-6-astra ultra` / `jarvis gpt-6-astra ultra`; FX and depth used `jarvis gpt-6.1-sol max`. The audio lane did not record its model. The coordinating runtime did not expose a more specific served model ID.

## 14.0.0 · v14 — 2026-12-18

- Added 回脉账笺 and 灰序回函 for two burn/pulse/recovery orders, 燃痕签, 回声缝页, and 回账灯吏. Totals are 143 cards, 60 relics, 38 events, 36 enemies, and three characters. Save schema remains 3.
- Added pulse-return milestones and counters to the codex, current and historical weekly records, results, and recaps. Existing v1–v13 saves keep their seed and remain playable.
- Added 11 independent loop illustrations and refined map routes, grounded actors, card materials, shops, achievements, and results. Extended card, reward, route, milestone, and settlement FX with reduced-motion support.
- Added character counterpoint, elite/Boss layers, ambience, and progress/relic audio cues. Fixed the integration order so cues are consumed before FX drains the queue, including repeated renders within the same music scene; cue deduplication remains intact.
- Verified 84 engine, 19 card, and 34 depth checks, 265 manifest assets, and 1,200 fixed-seed runs: 407 wins (33.92%), zero timeouts. The single file, migration, four-size visual, offline, audio, and frame-budget evidence is indexed in [STATUS.md](STATUS.md).

## 13.0.0 · v13 — 2026-12-17

- Added four pulse-loop cards, three relics, two events, and two enemies. The release contains 141 cards, 59 relics, 37 events, 35 enemies, and three characters while retaining save schema 3.
- Added same-turn pulse-loop progression, codex milestones, and weekly fuelled-turn and pulse-loop records. v1–v12 saves migrate to schema 3 and remain playable.
- Expanded the card, character, event, enemy, map, shop, codex, and settlement art. Added map, reward, upgrade, combo, and settlement FX while retaining reduced-motion behavior. Music, ambience, and new cues are synthesized locally.
- Verified 82 engine, 17 card, and 34 depth checks, 254 manifest entries, 62 legacy migration continuations, and 1,200 fixed-seed games (374 wins, 31.17%, zero timeouts). The 4,912,759-byte single file has 233 unique resources and 21 aliases and matches `dist/ember-spire-single.html` byte for byte.
- Headless Chromium verified offline play, portrait pause and landscape recovery, and 59 before/after scene pairs across 667×375, 844×390, and 1440×900. FX and art requestAnimationFrame p95 stayed at 16.7–16.8 ms in quiet serial runs. Audio was measured automatically. Nobody listened to it. Evidence is indexed in [STATUS.md](STATUS.md).

## 12.0.0 · v12 — 2026-12-17

- Added six ember-pulse cards, the Salvage Scale and Ember Casket relics, two events, and two enemies. The release contains 137 cards, 56 relics, 35 events, 33 enemies, and three characters while retaining save schema 3.
- Added ember-loop codex milestones and the weekly ember-trail challenge. Existing v1–v11 saves migrate to schema 3 and can continue in both folder and single-file editions.
- Refined the combat art and interface for new content. Added synthesized audio cues through the existing Web Audio system and retained reduced-motion support.
- Verified 78 engine checks, 15 card checks, 32 depth checks, 242 manifest assets, 56 legacy migration continuations, and 1,200 fixed-seed games (409 wins, 34.08%, zero timeouts). The 4,802,995-byte single file matches `dist/ember-spire-single.html` byte for byte. Headless Chromium measured requestAnimationFrame p95 at 16.7–16.8 ms across both phone sizes and idle, FX, chain, and full-render samples. Audio was measured automatically; nobody listened to it. Evidence is indexed in [STATUS.md](STATUS.md).

## 11.0.0 · v11 — 2026-12-17

- Added three ember loop cards, the Retort Seal relic, the Uncooled Kiln Mark event, and the Cinder Winder enemy. The release contains 131 cards, 54 relics, 33 events, and 31 enemies while retaining save schema 3.
- Refined the Act II combat scene and shared interface materials. Added synthesized cues for block cracks, ember conversion, combo hits, and boss phase shifts.
- Verified 70 engine checks, 11 card checks, 28 depth checks, 229 manifest assets, 50 legacy-save migration and continuation cases across folder and single-file editions, and zero external requests or timeouts.
- The fixed-seed greedy simulation cleared 339 of 1,200 games (28.25%) with zero timeouts. Released a 4,713,697-byte single file; `versions/v11.html` matches `dist/ember-spire-single.html` byte for byte. Audio was measured automatically. Nobody listened to it. Evidence is indexed in [STATUS.md](STATUS.md).

## 10.0.0 · v10 — 2026-12-16

- Added ember conversion cards and the Ember Sieve relic, plus the Kiln Ledger event and Kiln Marshal elite. The release contains 128 cards, 53 relics, 32 events, and 30 enemies while retaining save schema 3.
- Refined character and enemy portraits, all 108 card illustrations, both combat scenes, and the shared interface materials. Added tiered anticipation, impact, and recovery effects while preserving existing FX event and save interfaces.
- Added seven adaptive music scenes, tiered hit sounds, custom synthesized sound registration, and a persistent reduced-dynamics setting. Audio was measured automatically. Nobody listened to it.
- Verified v1–v9 save migration, including v2.1, with 44 folder and single-file cases. The fixed-seed run cleared 373 of 1,200 games (31.08%) with zero timeouts.
- Released a 4,719,022-byte single file with 208 unique resources and 21 compatibility aliases. Its contents match `dist/ember-spire-single.html` byte for byte. Final phone-size rAF p95 measurements were 16.7–16.8 ms. Evidence is indexed in [STATUS.md](STATUS.md).

## 9.0.0 · v9 — 2026-12-16

- Added two post-boss vow events. Choose one of three benefits and costs each time. The last choice determines the final guardian. Added four modifiers, three rare relics, six relic combinations, and battle and recap details.
- Updated card illustrations, icons, and scene art. Precomposed the combat backgrounds for both acts. All three vow descriptions fit above the footer at 667×375.
- Added adaptive music across seven scenes, layered impact effects, and audio transitions. Audio was checked by measurement only. Nobody listened to it.
- Kept schema 3 and the existing storage keys. Verified 38 migrations from nine releases and tested v8 battle continuation and settings persistence through the controls in both editions.
- Verified 403 clears in 1,200 fixed-seed runs (33.58%) with zero timeouts. Headless Chromium measured 16.8 ms p95 in each of six idle, effects, and full-redraw samples.
- Released the 5,875,132-byte [single file](versions/v9.html). Its bytes match the distribution and the independently built migration target. See [verification details](STATUS.md).

## 8.0.0 · v8 — 2026-12-16

- Merged art/content/fx strictly by owned files from the clean v7 98d299f baseline. Added layered title/character staging, three revised hero portraits, seven static scene SVGs, stronger intent/HP materials, and refined hand frames.
- Added 12 cards, six relics, five events, and four enemies: totals are 126 cards, 49 relics, 29 events, and 29 enemies. Explicit data-card-id mappings give all new cards visible existing archetype art; new enemies reuse declared portraits.
- Added 本周燃痕: UTC Monday fixed seeds, unlocked-character selection, ordinary difficulty, local attempts/wins/best progress, and the latest 12 weekly records. Schema 3 migrates real v1–v7 saves and preserves v7 recovery provenance.
- Integrated tiered anticipation/impact/recoil, weighted numbers, burn-chain feedback, draw/play/discard flow, optional audio pitch/gain, and BGM ducking. Preserved pre-render card/burn/discard hooks and post-render FX queue consumption; repeated result renders retain victory/defeat classes.
- Re-ran 1,200 fixed-seed greedy runs: 416 clears (34.67%), zero timeouts. Built a lossless 5,695,883-byte single file, 237 bytes smaller than v7; versions/v8.html matches dist exactly.
- Retained v1–v7 checkpoints, index.html, and build.py unchanged. Integrated browser, legacy-save, offline, fullscreen, visual, and audio evidence is indexed in STATUS.md and reports/v8-validation.json. No commit/push.

## 7.0.0 · v7 — 2026-12-16

- Merged art/depth/perf by file ownership. Added 108 original card illustrations, layered act scenery, 25 icons, rarity/archetype shapes, clearer numerals, and unified map/shop/meta panels. Stable card IDs cover all 114 cards; six depth additions reuse their declared existing illustrations.
- Added 烈燃/回燃 decisions, tracked burn recovery, six synergistic cards, three relics, Shen Jin recovery refunds, three deterministic elite modifiers, build recaps, and seed replay. Content totals: 114 cards, 43 relics, three characters, 25 enemies, 24 events, 88 glossary entries.
- Fixed fullscreen: retries after rejected gestures, immediate settings ON/OFF, visible ⛶ controls, landscape locking after entry, and silent unsupported-API fallback. All node screens synchronize act scenery on every render.
- Adopted the ambient FX governor and lossless DEFLATE/base85 packaging. CSS shares Blob assets with the resolver, removing duplicate art embedding. Original art bytes and transient FX contracts are preserved; reduced-motion disables continuous decoration.
- Fixed-seed greedy balance: 439/1,200 clears (36.58%), zero timeouts. The merged single file is 5,696,120 bytes, 9.62% smaller than v6; performance evidence remains a shared-VM proxy.
- Kept schema 2/storage keys compatible and v1–v6 checkpoints unchanged. Release checkpoint versions/v7.html matches dist/ember-spire-single.html; validation and ownership evidence are in STATUS.md and reports/v7-*.json. No commit/push in this merge.

## 6.0.0 · v6 — 2026-12-15

- Merged the art polish lane: 28 rematted alpha WebP portraits, shared deep teal / warm gold / cinnabar grading, background retreat, grounded contact shadows and fog, unified card and panel materials, and static grain/vignette treatment across menu, map, event, shop, rest, and combat.
- Merged the FX polish lane in `js/fx.js`: wider mobile slash arcs, refined timing and layering, 640ms portrait death dissolve with ash/ember lift, capped temporary nodes at 96, reduced-motion handling, and tuned ember budgets.
- Kept gameplay rules, save schema 2, and v1–v5 checkpoints unchanged; built the offline versions/v6.html checkpoint after browser acceptance. Shared-VM performance limits are recorded in STATUS.md.
- Recorded v6 acceptance, balance, performance, offline request, portrait orientation, old-save, and visual review evidence in STATUS.md and reports/v6-*.json.

## 5.0.0 · v5 — 2026-12-15

- Expanded 71→108 cards, 19→25 enemies, 14→24 events, and 28→40 relics. Added innate, retained, burn-hand and colorless cards, weighted rewards, enemy summons/enrage, a conditional event chain, reserved ember, and new map/rest/shop/relic interactions.
- Added Lamplighter Azhu with ashguard/tailsting starter cards, first-burn bonus ember and the Long Light ultimate; seven approved art5 alpha WebP portraits bring the cast to 28 portraits. All 75 assets have hashes and provenance.
- Added cumulative ascensions I–V, 25 achievements, the latest 20 run records, and numeric/text shareable seeds. Kept schema 2 and verified real v4 snapshot map/battle saves in both editions.
- Integrated the 77-entry glossary and colorless labels; connected card/burn/status/boss/result FX. Reduced mobile glow cost, bounded particles/nodes, limited shake to the battlefield, and corrected Azhu's ultimate banner.
- Fixed burn-hand resolution interrupted by a lethal burn passive and restored legacy victory relic healing/gold after reward transition. Updated the test-only AI draw/energy scoring and headless Azhu rules to match gameplay.
- Final ascension-0 balance: 441/1,200 (36.75%), all three characters, 100% first-three-floor survival, zero timeouts. Warden HP 78→88 and one cut→firstspark; full distributions and limitations are in STATUS.md.
- Passed 35 JS/CJS syntax checks, 39 engine checks, 14 integration groups, 75 asset hashes, both offline browser editions and 146 final screenshots. Recorded repeated FX frame samples, portrait rotation/input guards, old/corrupt saves, native fallbacks and zero script/external/resource errors. Saved versions/v5.html; v4 and earlier checkpoints remain byte-identical.

## 4.0.0 · v4 — 2026-12-15

- Integrated the approved art5 portraits for both heroes and all 19 enemies, alpha WebP cutouts, enlarged combat figures, breathing/lunge/hit/death motion, layered battle scenes, and the new title visual. Added the supplied Act II scene, ember attack illustration, and poison illustration; other card art retains its existing mapping. All 68 art files are registered with hashes and provenance.
- Added tiered slash/impact effects, shields, poison mist, fire, healing/status numbers, draw/discard/burn motion, enemy attack feedback, boss entry/phase transitions, and victory/defeat presentation.
- Rebuilt four looping musical arrangements and distinct SFX with native Web Audio, crossfades, persistent volume/mute controls, canonical audio-ready events, and visible first-input unlock feedback. Offline RMS checks cover the actual arrangements; unregistered SFX kinds are silent.
- Added a six-step replayable tutorial, 61 glossary/status/relic entries, clickable card keywords, reward synergy cues, and permanent tempering branches at rest stops. Poison now ticks before action and decays by one; burn bursts for 2 per stack after action, consumes block first, and clears.
- Enforced landscape with a portrait guide and paused input, optional automatic fullscreen/orientation lock, and compact 844×390 / 667×375 hands and controls. Fixed tutorial highlighting that moved enemy intent under the topbar on compact screens.
- Repeated the deterministic 1,200-run balance batch: 434 wins (36.17%), 100% first-three-floor survival, zero timeouts. Archetype and character differences are recorded in STATUS.md and reports/v4-balance.json.
- Bundling now embeds WebP art once and aliases the 21 compatibility portrait paths. Folder and single-file acceptance use the same tutorial, combat, boss, audio, rotation, old/corrupt save, offline-resource, and native-fallback checks; reports and the versions/v4.html checkpoint accompany delivery.

## 2.2.0 — 2026-12-15

- Reworked compact landscape combat so actions and five-card hands remain visible at 844×390 and 667×375; added boss phase cues and improved selected-card guidance.
- Added a two-step first-battle burn/empower lesson and a full card inspection panel with current and upgraded rules. Event and shop screens keep their continue action on screen.
- Added six original card illustrations across the three archetypes and two choice-driven events; the game now contains 14 events.
- Added rapid action suppression and verified corrupted, partial, and v1 saves, resize/rotation, and repeated screen changes.
- Deterministic greedy AI balance batch: 1,200 runs, 485 wins (40.42%), 100% first-three-floor survival, 0 timeouts; details in reports/v3-balance.json.
- Verified the folder and single-file builds, full loss/restart and two-act win flows, save/reload, local-library fallbacks, and zero external requests.

## 2.1.0 — 2026-12-15

- 收窄构筑与角色的贪心 AI 胜率差：同策略 1,200 局基线 44.58% → 37.0%，前三层存活率 100%，0 超时；完整分布见 STATUS.md 与 reports/v2.1-balance.json。
- 微调过强的幽毒常见牌、持续毒伤与青玉蛊；给苏蘅补足开局生命/防守节奏，并提高双幕 Boss 压力，避免沈烬与苏蘅的胜率断层。
- 修正测试 AI 会燃尽最后一张伤害牌、并低估持续毒伤的问题；模拟策略保留最后一个伤害来源。
- 22 项引擎自检、JS 语法、文件夹版和单文件版完整流程通过；单文件 823,899 bytes，保存 versions/v2.1.html。

## 2.0.0 — 2026-12-15

- 将 v1 骨架扩成完整的两幕原创牌组冒险：71 张牌、3 种构筑、2 位角色、19 种敌人、2 位分阶段 Boss、12 个事件、28 件机制遗物与 7 项局外解锁。
- 接通数据驱动的卡牌效果、地图节点、事件、商店、休息、幕间、存档迁移、双角色天赋/绝式和结算。
- 引入 GSAP 3.15.1、tsParticles 4.6.0、Tone.js 15.1.22 的本地构建，并提供原生动画、粒子、音频回退。
- 新增分层 SVG 立绘和双幕视差场景、移动横屏布局、动画/音乐、风格契约、素材清单及完整许可证记录。
- 修复紧凑横屏手牌裁切、解锁后选人画面不刷新、旧立绘图层不足等最终验收发现的问题。
- 验证：确定性引擎自检 21 项通过；文件夹版与单文件版都通过完整浏览器流程与双幕胜利；1,200 局贪心 AI 普通难度通关率 44.5%，前三层存活率 100%，0 超时。
- 交付 index.html 文件夹版与 dist/ember-spire-single.html 单文件版；保存 versions/v1.html、versions/v2.html。

## 1.0.0 — 2026-12-15

- 保存并验证首个可玩骨架，包含基础战斗、燃牌、路线、奖励、死亡/重开。
