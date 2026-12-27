# From the laundry roof to the final cut

The [game](../docs/play), [finished release](../docs), sound stems, [shot list](cut.mjs), [narration](dialogue.mjs), [mix](mix.mjs) and [encoding decisions](encode.mjs) are in this checkout. The release does not need media generation, accounts or a build service to run.

## Paint and animation

The cover came first. The [art direction sheet](art-direction.md) gives the ImageGen prompts for the original paintings. [docs/art](../docs/art) holds 21 production WebPs, including the wide and tall covers, brush lettering, six sky plates, foreground pieces, character poses, and independent sheets of kites, clouds, pickups, patches, post and laundry. The postcard and pickup artwork share the same source style. WebP files are the source textures used by the renderer.

[art.js](../docs/play/art.js) lists sprite rectangles and builds the paint layers. [rig.js](../docs/play/rig.js) solves two cloth tails with independent position and velocity histories and repeated length constraints. [scene.js](../docs/play/scene.js), [weather.js](../docs/play/weather.js) and [return.js](../docs/play/return.js) project the flight, move the camera, draw weather and turn Blood events into animation. The marketing page uses its own [interactive clothesline](../docs/clothesline.js). Change the drawings, anchors and parameters there to edit a shot.

## Music and sound

All three instrumental themes were made for the game with OpenAI Sound. They share plucked strings, moving bowed lines, warm bass and broken drum patterns.

| File | Title | Direction |
| --- | --- | --- |
| [rooftop.mp3](../docs/music/rooftop.mp3) | Boiler on the Roof · 90 s | A warm workshop groove with room for roof banter and machine sounds |
| [spool.mp3](../docs/music/spool.mp3) | Catch a Thread · 100 s | Bright string runs over a buoyant breakbeat, with clean lift on the downbeats |
| [eye.mp3](../docs/music/eye.mp3) | The Long Eye · 96 s | A darker string pulse for the storm, turning upward as the sky opens |

[Ten dedicated effects](../docs/sound) from Sound cover air, the storm bed, thunder, a dry snap, the rising line, launch, the copper bank, beads, the sewing machine and a cloud whale. The game varies the bead pitch with the live chain. It crossfades the music and ambience and remembers the position of each track. [audio.js](../docs/play/audio.js) contains the buses, envelopes, cues, ducking and suspension behavior.

The 37 [individual performances](../docs/speech) also came from Sound. Pip is bright, delighted and a little impulsive. Bram is a laconic mechanic with a kind streak. Marlo takes her time, as if she were reading from a well-traveled letter. The [caption sheet](../docs/play/lines.js) provides the script and measured length of each performance. Four additional Marlo takes for the trailer are in [voice](voice). The characters are original. No real person was used as a voice reference.

The source stems for editing are 44.1 kHz MP3. The voices were cut to individual lines, high-passed at 78 Hz, level-matched, given short fades and encoded mono. Music and effects remain stereo. The production edit uses a separate stereo bus at 48 kHz, mixes captured event times with the voice takes, ducks ahead of speech, and soft-limits the loudest transients. The 720p release measures about −15.7 LUFS integrated and −1.5 dB true peak.

## Mobile artwork

Run `npm run art:mobile` with `cwebp` to rebuild the eight compact WebP deliveries in [docs/art/compact](../docs/art/compact) from the full-size art. The [encoder script](mobile.mjs) specifies the width and quality for each one. Keep the original aspect ratios and atlas positions. The renderer scales source rectangles for the compact sheets. The marketing cover and trailer captures keep their large originals.

## Recut the trailer

From the repository root, provide Node 22+, Chrome, FFmpeg with libx264 and AAC, ffprobe and cwebp. Allow roughly 4 GB of scratch space for a full shoot. Build the game first if the Blood source has changed.

```sh
npm ci
npm run film
npm run test:media
```

The script visits the game through a local server bound to loopback. All temporary frames, audio event logs and the uncompressed mix stay in the ignored `.work/movie/` directory. `CAMERAS=1 npm run film` uses one recording tab at a time. The game runs in one tab per take. No test controls are part of the website.

| Stage | Editable source |
| --- | --- |
| Play the campaign, earn upgrades, choose builds | [session.mjs](session.mjs) and [the deterministic pilots](../tests/flights.mjs) |
| Arrange 13 gameplay and menu takes plus the end card | [cut.mjs](cut.mjs) |
| Photograph the real game at 60 frames per second | [camera.mjs](camera.mjs) and [shoot.mjs](shoot.mjs) |
| Animate the closing title | [card.mjs](card.mjs) |
| Place narration, cast, music and effects | [dialogue.mjs](dialogue.mjs) and [mix.mjs](mix.mjs) |
| Encode two fast-start MP4s | [encode.mjs](encode.mjs) |
| Select the poster, gallery frames and social image | [stills.mjs](stills.mjs) and [photos.js](../docs/photos.js) |
| Record a separate uninterrupted silent take | [press.mjs](press.mjs) |

The capture starts with legal checkpoints obtained by playing the game and spending earned rain. The recording driver uses guided steering and normal control events. The display clock advances by one sixtieth of a second per image, independent of encoder speed. Sound effects are logged from the actual scene, then laid under Marlo’s narration and the cast in the mix. The footage keeps the in-game HUD. Game speech captions are off during capture. The final track has [English WebVTT](../docs/video/trailer.en.vtt) and a [time-coded transcript with picture descriptions](../docs/video/transcript.txt).

After a complete shoot, individual shots can be replaced. For example, run `node production/shoot.mjs seal rainbow`, then `node production/mix.mjs`, `node production/encode.mjs` and `node production/stills.mjs`. Update the descriptions and timecodes when changing the edit. `PROOF=1` captures sparse low-resolution samples for choosing in-points. Use a full capture before encoding. Browser rasterization and the local encoder version can affect pixels and file sizes.

The final shot in the gallery is an extra in-game Airmail capture. The independent [press take](../press/gameplay.mp4) runs 7.8 seconds and contains no narration, music, end card or added overlay. See [integration notes](../INTEGRATION.md) for the reel timing and [media credits](../MEDIA.md) for reuse terms.
