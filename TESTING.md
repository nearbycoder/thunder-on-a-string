# Verification notes

All simulation tests instantiate [the served Wasm](docs/play/game.wasm). The shipped page has no test menu, injected score, challenge bypass or external command channel.

## Reproduce

From the repository root, run `npm run build` with Blood 0.0.24, followed by `npm test`. These steps use Node built-ins. Install development packages with `npm ci` for the browser scripts. The default engine is the installed Chrome channel. The alternative engines below use Playwright WebKit and Firefox.

| Command | Coverage |
| --- | --- |
| `npm test` | Wasm API, 90 upgrade effects plus all nine mastery types, story and postgame, save validation, portability, release contracts, fast-start indexes and caption coverage |
| `npm run benchmark` | Four pilots, first catch, first purchase, automation, flights, active time, total rain and scores in six weathers |
| `npm run test:browser` | Guided campaigns, browser save files, offline recap, recovery, completed Workshop, forecast links, postal runs, multiple simultaneous contacts and controller triggers |
| `npm run test:flight` | Campaign with steering, wider catches, automatic pull and slow motion assists off in all six input configurations |
| `npm run test:site` | Marketing page, galleries, controls, voices, weather trick, player at both resolutions, captions, actual play link, pause and reload |
| `npm run test:audio` | Real-time Web Audio bus capture, captions, loop and effect starts, gesture gating, mute and unmute |
| `npm run test:accessibility` | axe-core audits of 33 states in each of three viewports, including captions on and off, Workshop, Guide, flight, ending and Afterrain |
| `npm run test:network` | Transfer failures and recovery, cold resumes of all five campaign skies and six forecasts, an in-transit letter and a deliberately slow sky |
| `npm run test:startup` | Two fresh 390 × 844 Chrome sessions with a 6 Mbps download limit, 80 ms latency and Save Data on and off |
| `npm run test:frames` | Live frame cadence and flight clock in early, storm, postgame and low power scenes |
| `npm run test:media` | Full FFmpeg decode of all 54 MP3s and both trailers, image dimensions, frame counts, metadata, silent take with no repeated frames |
| `npm run test:release` | Served project paths, content types, byte ranges, byte comparison and flight with the fetched Wasm |

The scripts start loopback servers on ephemeral ports. The full edit and media test additionally need FFmpeg and ffprobe. [The production guide](production/README.md) covers rebuilding the footage.

Run one set of devices or another browser directly when isolating a problem.

```sh
node tests/browser.mjs keys mouse pad phone tablet landscape
MANUAL=1 node tests/browser.mjs keys phone
SAVE_DATA=1 MANUAL=1 node tests/browser.mjs
BROWSER=webkit node tests/skies.mjs
BROWSER=webkit node tests/browser.mjs phone
BROWSER=firefox node tests/browser.mjs keys
BROWSER=webkit node tests/switch-input.mjs
BROWSER=firefox node tests/switch-input.mjs
BROWSER=webkit node tests/site.mjs 1440 390
BROWSER=firefox node tests/site.mjs 1440
SHOTS=1 node tests/post.mjs 390 320 568
```

For a Pages release, use a clean checkout at the current public commit. Include the trailing slash in `SITE`.

```sh
export SITE=https://nearbycoder.github.io/thunder-on-a-string/
node tests/public.mjs
FULL=1 HD=1 node tests/site.mjs
MANUAL=1 node tests/browser.mjs keys phone pad
SAVE_DATA=1 MANUAL=1 node tests/browser.mjs
BROWSER=webkit node tests/skies.mjs
node tests/forecast.mjs
node tests/post.mjs 390
node tests/switch-input.mjs
BROWSER=webkit node tests/switch-input.mjs
node tests/accessibility.mjs
node tests/network.mjs
node tests/skies.mjs
node tests/cold-start.mjs
node tests/listen.mjs
```

## How the checks work

[flights.mjs](tests/flights.mjs) simulates time by calling the public step function at 120 Hz. Purchases, upgrades, respecs, contracts and flights all use the same public actions as gameplay. In particular, the full-inventory test funds **all 90 stitches and 225 mastery levels** from actual flight earnings, then refunds the branches and checks the balance. It does not require offline income.

[effects.test.mjs](tests/effects.test.mjs) separately isolates specific encounters. After buying each item legally, it positions controlled targets in a test instance and compares results with and without the item. This allows exact tests of rare interactions such as a last-second line recovery, a reflected bolt, a helper catch at the hoop or the third tug. These isolated contacts are not used to estimate pacing or film the game.

The browser tests operate the actual page controls. In accelerated runs Playwright supplies animation timestamps, a simulated standard controller and, for the unassisted pilot, an observer of the scene’s last paint. The observer chooses a visible target and sends normal key, pointer or controller events. It never writes to simulation state. The other campaign test enables guided flight and wide catches **after** checking individual steering and pull controls. Both start at the roof, purchase and refund stitches, enter the Eye, choose an ending, view credits, earn a forecast stamp, choose a ribbon and change the allocation of the rain.

[Browser save checks](tests/browser-save.mjs) include file download and upload, damaged import, confirmation and undo, restart, suspension, a second tab, an old checkpoint, restoration from the last good save, preference changes and denied storage. [Forecast](tests/forecast.mjs) and [airmail](tests/post.mjs) scripts start from legally earned late-game checkpoints. The forecast script stubs clipboard support and denial so the tests leave the system clipboard alone.

[Mixed input checks](tests/switch-input.mjs) leave the standard controller connected after pausing and resuming with Start. The first contact from a mouse or touchscreen must pause the game. The test also checks that changing prompts preserves the button receiving the press, that a previous gamepad direction can be released, and that a non-pointer activation can hold and release a control. The compact keyboard case reaches the Workshop description and scrolls with an arrow key. A controller can select a menu item on the first frame of an automatic landing. An already held Pull must be released before it can select anything.

[Accessibility checks](tests/accessibility.mjs) load axe-core from the locked developer dependencies into a test tab only. The checks include the visible-label match rule and evaluate 390 × 844, 1440 × 900 and 568 × 320 viewports. Automated audits catch specific problems. They cannot certify accessibility or replace testing with people who use assistive technology.

[Network checks](tests/network.mjs) intercept the first transfer of selected assets inside the test browser. They verify one retry and actual music and speech playback. They then stop all attempts to load the simulation or a script and verify that Try again returns to the saved paused state without changing the flight.

[Cold-start checks](tests/cold-start.mjs) measure time from navigation to the Launch button. The first unplayed roof must transfer less than 2 MiB, including art, fonts, code and Wasm. Music and speech wait for the first gesture. The script launches, catches rain and pauses. [Resume checks](tests/skies.mjs) watch the first canvas draw in a new browser context for each saved flight. A held-back forecast must accept Pause with zero time elapsed, then resume with the right background.

## Pacing sample

These are deterministic software pilots. Times are accumulated **airborne time**, excluding the time a person will spend in menus, at the workshop, listening to characters or watching the ending. Runs complete the 20 contracts and finale without Bram’s skip.

| Strategy | Flights | Stitches | Flight minutes | First spend | First roof automation | Stamps after six forecasts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Guided, frequent upgrades | 42 | 87 | 11.1 | 13.9 s | 13.9 s | 18 |
| Point steering, collector | 43 | 82 | 11.8 | 13.7 s | 27.4 s | 16 |
| Keyboard, storm specialist | 43 | 83 | 10.7 | 13.7 s | 27.4 s | 18 |
| Guided, 14 stitches | 45 | 14 | 11.4 | 13.9 s | 55.6 s | 13 |

Every pilot caught the first bead at about 0.47 seconds. The first copper hoop precedes the landing animation, receipt and Workshop. Even the first no-input flight earns enough for the cheapest stitch. The browser campaigns follow a different shopping plan with 20 paid upgrades.

## Coverage limits

The browser matrix includes desktop Chrome, Playwright WebKit and Firefox. It covers phone and tablet layouts, portrait and landscape, keyboard navigation, mouse-only play, browser-dispatched touch including two fingers, and a synthetic standard gamepad including analog input and disconnect. Touch and gamepad tests are emulation. These results do not certify physical devices, Safari on an iPhone, a particular controller mapping or OS-level audio policies.

Frame tests run on a desktop host at the specified viewport and pixel ratio. They measure the game’s draw cadence and clock drift, not the speed of a physical handset. The real-time audio script records the page’s Web Audio master only. Its local recording, screenshot diagnostics, editor caches and temporary media are ignored by Git.
