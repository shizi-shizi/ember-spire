# Ember Spire visual and interaction contract

Version 2.2 · 2026-12-15

## Palette and hierarchy

Ink `#111716`; deep jade `#1b2a22`; ash jade `#71816a`; bone `#e4dcc4`; ember orange `#dd9359`; cinnabar `#bc5544`; bronze `#b3a46d`; poison jade `#91b8a1`. Light comes from the upper left and from the character's fire. Backgrounds stay muted; intent, health, and actionable controls have the strongest contrast. System serif fonts convey the printed story; system sans-serif UI text carries numerical rules. No downloadable fonts.

## Cards and components

Cards use a tall chamfer-like rounded frame, circular cost seal at upper left, illustrated archetype panel, readable rules, and lower archetype / burn label. Each archetype has multiple small original SVG scenes to keep repeated cards visually varied: ember seals and hanging lanterns, poison lotus and moth, guard mirrors and woven knots. Common frames use subdued bronze; rare frames add a gold hairline; legendary frames add a warm illuminated edge. Upgraded names carry `⁺`, and the inspection view presents original and upgraded text together.

Energy is pale jade, ember is orange, poison is green, block is steel jade, danger is cinnabar. Every status shows an icon, number, and a Chinese name or inspection description; color alone never carries the rule.

## Original vector art

Portraits use `viewBox=0 0 300 380`, transparent background, a ground shadow, 2–4 unit main outlines, and 1–2 unit pattern lines. Each enemy silhouette, weapon, posture, and motif is distinct. Author semantic groups `data-layer=halo`, `body`, `weapon`, `detail`; use stable SVG IDs for future animation. Scene art uses 1200×800 and separately authored distant silhouette, middle architecture, and foreground planes. These layers may move subtly at different speeds.

## Motion and sound

GSAP owns transition/combat timelines when available. Native Web Animations and CSS cover missing-library behavior. Breathing is slow (3–5 s), attacks travel toward the target, hit reactions are short (120–220 ms), and major hits get a brief pause plus restrained shake. Dead units fade into particles. Particles use one persistent tsParticles canvas with device-sized counts; native canvas is the fallback. Reduced-motion disables camera motion and ambient particles.

Music is procedural, quiet, and layered: menu drone/motif; combat adds pulses; elite adds a low rhythm; boss adds a tense upper voice. Tone.js is the preferred synthesizer; Web Audio is the fallback. Start audio only after a trusted user gesture and persist mute settings. No external sound files.

## Phone landscape first

Primary test viewports: 844×390 and 932×430; compact fallback 667×375; desktop 1440×900. Enemy intentions sit above illustrations, hero at left, enemies in the upper center/right, hand at the bottom. Cards scroll inside the hand when necessary; the document never scrolls horizontally. Critical combat controls stay visible, with paired resource actions on short landscapes. Touch target areas are at least 32 px on short landscapes and 44 px where space allows. Portrait retains all controls with a rotation hint.

The first battle teaches burning and empowerment in two short prompts that advance as the player acts. Long-press/hover inspection is informational and never consumes the card; tapping a selected card opens its complete rule and upgrade comparison. Dragging onto an enemy plays a selected attack; dragging below the hand is not an automatic burn. All modal screens have a close route. Persist after meaningful actions and on page hide.
