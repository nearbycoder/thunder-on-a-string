# Thunder on a String

[Play free](https://nearbycoder.github.io/thunder-on-a-string/play/) · [Visit the valley](https://nearbycoder.github.io/thunder-on-a-string/) · [Watch the 54-second trailer](https://nearbycoder.github.io/thunder-on-a-string/video/trailer-720.mp4) · [Read the transcript](docs/video/transcript.txt)

[![Pip flies a hand-sewn storm kite from the roof of a traveling laundromat](docs/art/cover.webp)](https://nearbycoder.github.io/thunder-on-a-string/play/)

The taps on the Dry Mile have been coughing up dust for forty days. Pip has one red kite, a laundromat on wheels and a very good idea about what to do with the roof.

This is a single-player incremental flight game by NearbyCoder. The first flight starts with a tug. The later ones might involve three little paper kites, a tow net, a singing whale and a very full washing machine. Everything runs in your browser. No account, ads, tracking, purchases or time gates.

## Your first flight

1. **Launch** and aim for a curl of blue rain. The kite travels forward on its own. A dive winds the spool.
2. **Follow the double arrows.** Dive into the wind, then pull while the spool shines gold. You can hold Pull before you reach the gust. Try tracing the line of beads as you climb.
3. **Decide at the copper hoop.** Thread it for a 50% bonus, or hold Ride to pass through and continue. A lost kite returns immediately with at least 75% of the base haul. Pause and choose Reel home to finish early.
4. **Spend rain in the Workshop.** Start with Hempen heart for more time or Thirsty silk for wider catches. A Dew kettle runs while you fly, shop or take a break. Any branch can be refunded for its full cost, including mastery.

## Controls

| Action | Touch or mouse | Keyboard | Standard controller |
| --- | --- | --- | --- |
| Steer | Tap a height, drag, or hold Rise or Dive | ↑ ↓ or W S | Left stick or D-pad vertically |
| Change pace | Hold near the left or right edge | ← → or A D | Left stick or D-pad horizontally |
| Pull | Pull button or secondary mouse button | Space | A / south or right trigger |
| Pass a hoop | Hold Ride | Shift | B / east |
| Pause | Top-right pause button | Esc, P or Tab in flight | Start |
| Select | Tap or click | Enter or Space | A / south |
| Move through menus | Tap choices | Arrow keys, Tab or Shift+Tab | Stick, D-pad or LB/RB |
| Scroll | Swipe or wheel | Page Up, Page Down, Home, End | Right stick |
| Back | Back or close button | Esc | B / east |

In the Eye and on postal routes there are no copper hoops. The Ride control becomes a brake. Press a button to connect a standard gamepad. You can change devices mid-flight. Disconnecting the active controller pauses the flight. Some browsers require a click, tap or keypress for sound. M toggles mute in flight.

In **Settings**, turn on sticky on-screen controls to replace holds with taps. For switch and speech tools that send a single click, activate a flight control once to hold it and again to release it. Slower wind, wider catches, automatic slingshots and guided steering can be combined without losing rewards. You can still take the controls while guided. After three unsuccessful flights of more than ten seconds on a story goal, Bram offers help. The last seal always needs your pull.

There are individual music, effects and speech levels, captions, high contrast, fewer flashes, reduced motion, a 30 fps low power option and a switch for flight tips. Check **Guide → Journal** for the quilt, past conversations and career records.

## What grows

- **Five skies.** Twenty route goals lead to a playable finale. Each new square of the old pilot’s patchwork shows a little more of what happened to the rain. Progress through the final seals survives a short flight. The choice after the Eye changes the landscape and a gameplay bonus. You can revisit it from Routes.
- **90 distinct stitches.** Explore nine branching diagrams of ten upgrades each. The last stitch in each branch unlocks 25 additional mastery levels, for 225 repeatable levels in total. The price, requirements and effect are visible before purchase. [Browse the exact catalog](docs/upgrades.json).
- **Four builds.** The balanced red diamond, a glider that can stay aloft indefinitely, a lightning diver and a slower box kite with a trailing net. Try a lightning shield with a reward for blocking a strike, or let your flock build the chain that pays out at a hoop.
- **Afterrain.** Choose one of six weather patterns and a seed from 1 to 999999. Race the 45-second clock, beat your record, collect 18 stamps and earn new ribbons. Share sky makes a link with only the two course settings. Your equipment, assists and choices stay your own.
- **Valley post.** Open Airmail under Afterrain. Catch a winged letter and pull at its mailbox. Three deliveries in one run earn a reply. Six replies earn pilot wings. A four-for-four run in each weather makes them shine.

The [clothesline](https://nearbycoder.github.io/thunder-on-a-string/#story) has its own weather forecast.

## Saves and recovery

Progress autosaves locally during play, on major actions and when the page is hidden. A backgrounded flight and its audio stop. Reloading puts an interrupted run on the pause screen. The roof continues at a reduced rate, credited on return. It starts at 25% of production for at most 30 minutes or 1,800 rain, whichever comes first. Upgrades raise those limits to 50%, two hours and 12,000 rain. The recap shows what counted.

**Settings → Save & restore** exports a JSON file, loads a checked backup, or starts fresh. A checksum detects accidental damage, and Blood validates the model, route, counters, inventory, prices and purchases. File imports do not earn offline time. Confirming an import or restart keeps one undo copy. A separate last good checkpoint protects routine autosaves. A tab that sees another tab’s save stops writing and offers to export its copy.

Storage belongs to this browser, profile and site. Export before clearing site data or moving devices. If site storage is unavailable you can still play and export a file. No saves are uploaded. Forecast links work after the story and ask before changing the selected weather.

On a phone, the game loads smaller sprite sheets. It fetches later skies as you reach them. With Save Data enabled, it skips prefetching the next route. The line clock waits for the scenery. If a transfer drops, the game retries the artwork, sound or simulation once. A stalled launch offers a **Try again** button that leaves the save in place.

## Run locally

The complete static release is in [docs](docs). A modern browser with JavaScript, WebAssembly and Canvas 2D is enough to play. Serve it over HTTP so module and asset requests work. With Node.js 22 or later, run `npm run serve` and open [the local site](http://127.0.0.1:41761/thunder-on-a-string/) or [play directly](http://127.0.0.1:41761/thunder-on-a-string/play/). No package installation is required for this step. Set `PORT` to change the port.

## Rebuild the simulation

Install [Blood](https://blood-lang.org/) [v0.0.24](https://github.com/anomalyco/blood/releases/tag/v0.0.24) with its standard library, LLVM Clang and wasm-ld. Run from the repository root in a POSIX shell.

```sh
npm run build
npm test
npm run benchmark
```

[tools/build.sh](tools/build.sh) looks for `~/.blood/toolchains/v0.0.24/blood` and then `blood` on PATH. Set `BLOOD`, `BLOOD_CC` and `BLOOD_WASM_LD` for other locations. The Darwin defaults use LLVM and LLD 22 under `/opt/homebrew/opt`. Point `THUNDER_CACHE` at a writable directory **outside** the checkout for an isolated compiler store. The build refreshes the memory bindings, release feed and two guide files. Its compiler step is equivalent to the following from [sim](sim).

```sh
blood build sim --emit cdylib --target wasm32-unknown-unknown -o ../docs/play/game.wasm
```

Blood owns the 120 Hz simulation, generated courses, collisions, flight controls, helper recordings, branching prerequisites and pricing, training, refunds, passive income, goals, weather, delivery records, endings and save validation. The Wasm module has no host imports. [The JS bridge](docs/play/engine.js) passes commands and reads one table in module memory. [The layout](docs/play/layout.js) is generated from [Blood constants](sim/layout.blood). Rendering, art animation, browser input, sound, storage and accessible menus live in [docs/play](docs/play).

## Test and publish

`npm test` and `npm run benchmark` use the committed Wasm and Node built-ins. For browser tests, install the locked development dependencies with `npm ci` and provide Chrome. The optional extra engines use `npx playwright install webkit firefox`. See [the testing notes](TESTING.md) for the full matrix, timing measurements and coverage limits.

```sh
npm run test:browser
npm run test:flight
npm run test:site
npm run test:audio
npm run test:accessibility
npm run test:network
npm run test:startup
npm run test:frames
npm run test:media
npm run test:release
```

GitHub Pages serves `main` at `/docs` with `.nojekyll`. Other static hosts can serve the contents of that directory at a project subpath. Use `application/wasm` for Wasm, `text/vtt` for captions and byte ranges for video. The browser loads its own assets from relative paths.

- [Arcade and press guide](INTEGRATION.md) · [Release data](docs/release.json) · [Three verified upgrade pairings](docs/guide-pairs.json)
- [Trailer production, original sounds and art](production/README.md) · [Image prompts](production/art-direction.md)
- [MIT code license](LICENSE) · [Media and third-party credits](MEDIA.md) · [Support NearbyCoder](https://buymeacoffee.com/nearbycoder)
