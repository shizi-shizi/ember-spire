# Ember Spire visual and interaction contract

Version 4.0 · 2026-12-15

## Palette and hierarchy

Ink `#111716`; deep jade `#1b2a22`; ash jade `#71816a`; bone `#e4dcc4`; ember orange `#dd9359`; cinnabar `#bc5544`; bronze `#b3a46d`; poison jade `#91b8a1`. Light comes from the upper left and from the character's fire. Backgrounds stay muted; intent, health, and actionable controls have the strongest contrast. System serif fonts convey the printed story; system sans-serif UI text carries numerical rules. No downloadable fonts.

## Cards and components

Cards use a tall chamfer-like rounded frame, circular cost seal at upper left, illustrated archetype panel, readable rules, and lower archetype / burn label. The ember attack and poison-applying cards use dedicated generated WebP art; other cards use the existing original SVG illustrations. Common frames use subdued bronze; rare frames add a gold hairline; legendary frames add a warm illuminated edge. Upgraded names carry `⁺`, and the inspection view presents original and upgraded text together.

Energy is pale jade, ember is orange, poison is green, block is steel jade, danger is cinnabar. Every status shows an icon, number, and a Chinese name or inspection description; color alone never carries the rule.

## Original vector art

The 21 approved art5 portraits are alpha WebP images shown inside the existing `.portrait` containers; the SVG files in `assets/portraits/` remain compatibility wrappers. Each figure has its own silhouette, weapon, posture, and material. The two battle scenes, title art, both card illustrations, dimensions, hashes, and generation provenance are registered in `assets/manifest.json`. Existing original SVG scene and card art remains supported. Build-time packing embeds each portrait WebP once and aliases its compatibility path.

## Motion and sound

GSAP owns transition/combat timelines when available. Native Web Animations and CSS cover missing-library behavior. Breathing is slow (3–5 s), attacks travel toward the target, hit reactions are short (120–220 ms), and major hits get a brief pause plus restrained shake. Dead units fade into particles. Particles use one persistent tsParticles canvas with device-sized counts; native canvas is the fallback. Reduced-motion disables camera motion and ambient particles.

Music uses four native Web Audio arrangements with harmony, bass, percussion, and melody; scene changes crossfade. SFX use distinct synth/noise voices. Tone.js is retained as a local legacy bundle but is not used by v4 audio. Audio starts after the first trusted user gesture, reports `ember-audio-ready` and `ember-audio-unlocked`, and persists mute and volume settings. Offline RMS and peak measurements run through the same scheduling code used by the game.

## Phone landscape first

Primary test viewports: 844×390 and 932×430; compact fallback 667×375; desktop 1440×900. Enemy intentions sit above illustrations, hero at left, enemies in the upper center/right, hand at the bottom. Cards scroll inside the hand when necessary; the document never scrolls horizontally. Critical combat controls stay visible, with paired resource actions on short landscapes. The portrait `.rotate-overlay` covers the game and makes the app inert until landscape returns. A highlighted `.intent` keeps its absolute anchor so the short-screen topbar cannot intercept it.

The first battle uses six tutorial steps: read intent, attack, block, burn for ember, empower a card, and end the turn. It can be skipped and replayed from settings. The glossary contains 61 status, mechanism, intent, and relic entries. Long-press/hover inspection is informational and never consumes the card; clicking a keyword, status, intent, or relic opens its definition. Dragging onto an enemy plays a selected attack; dragging below the hand is not an automatic burn. All modal screens have a close route. Persist after meaningful actions and on page hide.
