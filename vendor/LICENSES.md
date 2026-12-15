# Runtime library notices

The game runs these libraries from local `vendor/` files. It makes no runtime network requests.

| Library | Version | License | Local browser file | Source / license record | Use in Ember Spire |
| --- | --- | --- | --- | --- | --- |
| GSAP | 3.15.1 | Webflow Standard “No Charge” GSAP License (proprietary terms; free use for permitted website, web app, or digital interface use) | `gsap.min.js` | https://gsap.com/standard-license ; https://webflow.com/legal/product-terms#gsap-software-license-agreement | Combat, map, and transition timelines |
| tsParticles | 4.6.0 | MIT | `tsparticles.bundle.min.js` | https://github.com/tsparticles/tsparticles ; see `TSPARTICLES-LICENSE` | Ember and hit particle layer |
| Tone.js | 15.1.22 | MIT | `Tone.js` | https://github.com/Tonejs/Tone.js ; see `TONE-LICENSE.md` and `TONE-BUNDLE-NOTICES.txt` | Legacy compatibility bundle; v4 music and SFX use native Web Audio |

All three runtime builds were obtained from their exact-version npm packages (`gsap@3.15.1`, `tsparticles@4.6.0`, `tone@15.1.22`) and are redistributed unchanged. GSAP is not represented as open source; its applicable Standard license terms are linked above. The project uses GSAP only to animate its game interface, not to provide a no-code animation builder.

If a vendor script is missing or fails to initialize, the game keeps working through CSS/Web Animations, a native canvas particle layer, and Web Audio.
