# Credits and reuse

**Thunder on a String** was created for NearbyCoder with OpenAI Codex. Pip, Bram and Marlo are fictional characters. The site and game serve their own media and fonts.

## Code

The original Blood, JavaScript, HTML, CSS, build, test and production code is available under the [MIT license](LICENSE). The compiled module includes support code emitted by [Blood 0.0.28](https://github.com/anomalyco/blood/releases/tag/v0.0.28). The release carries the compiler’s [MIT notice](docs/licenses/blood/LICENSE), [third-party notices](docs/licenses/blood/THIRD-PARTY-NOTICES.md) and [Unicode notice](docs/licenses/blood/UNICODE-LICENSE.txt), including the notice for the Wasm math implementation. The compiler itself is a development tool.

## Original media

To the extent NearbyCoder holds rights in them, the illustrations, wordmark, original story and dialogue, music, effects, fictional voice recordings, screenshots, trailer, captions, transcript, press footage and other original media in this repository are offered under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) ([license text](https://creativecommons.org/licenses/by/4.0/legalcode.en)). Retain credit and the license link, and indicate any changes. This grant covers the finished recordings. There are no voice profiles or model files in this project.

Suggested credit for a screenshot or clip

> [Thunder on a String](https://nearbycoder.github.io/thunder-on-a-string/) by NearbyCoder. Original media [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) where applicable. Created with OpenAI ImageGen and Sound.

For an edit, append a short note such as “Cropped and shortened for this reel.”

### Illustrations

The 21 painted WebP assets in [docs/art](docs/art) were created for this game with OpenAI ImageGen, starting with the widescreen cover. The [production prompts](production/art-direction.md) describe the assets and reference lineage. Eight [compact renditions](docs/art/compact) of those same paintings are encoded for smaller displays by [mobile.mjs](production/mobile.mjs). The characters, vehicles, laundry, creature poses, weather symbols, stamps, skies and sails are individual layers and atlases. The icon and interface glyphs are original SVG paths. The program draws the moving line, cloth rig, camera movement, spinning washes, light, glints, gusts, rain, parallax and delivery effects.

The [OpenGame Game UI Database](https://opengame.io/gui) was consulted for interface composition. Reference screens included [ferry deck](https://opengame.io/gui?set=marshlight-garden&screen=sunlit-hand-painted-ferryboat-deck-crafting-and-sailing-gameplay-hud), [flight](https://opengame.io/gui?set=blue-ruin-swim-route&screen=sunlit-spire-flight), [upgrade shrine](https://opengame.io/gui?set=the-bough-at-worlds-end&screen=skill-branch-upgrade-shrine), [clue notebook](https://opengame.io/gui?set=cloudpost-island-club&screen=clue-notebook) and [briefing card](https://opengame.io/gui?set=tempo-pop-beat-boulevard&screen=minigame-briefing-card). No reference images or clips from the database are included.

### Sound and footage

OpenAI Sound generated the instrumental score, effects, ambience and three fictional character performances. The [production notes](production/README.md) cover the music, casting direction, edit and levels. [The voice script](docs/play/lines.js) gives each clip’s character, spoken text and duration. The trailer has [additional narration](production/voice) and [an editable script](production/dialogue.mjs).

The screenshots and all gameplay in the two trailer renditions and [silent press take](press/gameplay.mp4) were recorded in Chrome from this game. The closing title card is animated separately. The trailer music and sound effects come from the game. See [the edit](production/cut.mjs) and [mix](production/mix.mjs).

## Fonts

Four unmodified Latin WOFF2 files are self-hosted. Their own SIL Open Font License 1.1 terms and credits apply. The versions below are the Fontsource package versions from [the development lockfile](package-lock.json).

| Face | Source | Credit and license |
| --- | --- | --- |
| Lilita One, regular | `@fontsource/lilita-one` 6.0.0 | [Juan Montoreano](docs/fonts/lilita-one-OFL.txt) |
| Barlow Condensed, 700 | `@fontsource/barlow-condensed` 6.0.1 | [The Barlow Project Authors](docs/fonts/barlow-condensed-OFL.txt) |
| Fraunces, variable weight | `@fontsource-variable/fraunces` 6.0.1 | [The Fraunces Project Authors](docs/fonts/fraunces-OFL.txt) |
| Nunito Sans, variable weight | `@fontsource-variable/nunito-sans` 6.0.1 | [The Nunito Sans Project Authors](docs/fonts/nunito-sans-OFL.txt) |

Chrome, Playwright, Node, FFmpeg, Clang, LLD and cwebp are local development tools. None is bundled into the browser game.
