# Thunder on a String · Arcade and press guide

**Catch a storm on a kite string. Bring the rain home.**

Pip takes off from the roof of a traveling laundromat with a red kite and a very dry town below. Dive for an updraft, bank through a copper hoop, then spend the catch on better sails, rooftop machinery and a flock of paper helpers. A missed landing still brings home rain.

[Landing page](https://nearbycoder.github.io/thunder-on-a-string/) · [Play](https://nearbycoder.github.io/thunder-on-a-string/play/) · [Repository](https://github.com/nearbycoder/thunder-on-a-string) · [Support](https://buymeacoffee.com/nearbycoder)

## Public feeds

Use the project root including its final slash as the base URL. The feeds are small static files. [tools/guide.mjs](tools/guide.mjs) builds all three directly from the catalog, voice script and shot list.

- [release.json](https://nearbycoder.github.io/thunder-on-a-string/release.json) supplies the title, slug, tagline, play URL, repository, cover, screenshots in gallery order, trailer, poster, English captions, transcript, preview voice, voice text, character name, Wasm URL and count of named upgrades.
- [upgrades.json](https://nearbycoder.github.io/thunder-on-a-string/upgrades.json) contains `title` and `upgrades`. Each item has a stable string `id`, `branch`, `name` and `description`. There are 90 named upgrades in nine branches. The 225 optional additional training levels are excluded.
- [guide-pairs.json](https://nearbycoder.github.io/thunder-on-a-string/guide-pairs.json) is an array of three combinations. Each `ids` array indexes two compatible items by their string ID. Use `name` and `tip` as the combination title and advice.

```js
const base = new URL('https://nearbycoder.github.io/thunder-on-a-string/');
const read = async name => {
  const response = await fetch(new URL(name, base));
  if (!response.ok) throw new Error('Could not load ' + name);
  return response.json();
};
const [release, {upgrades}, pairs] = await Promise.all(
  ['release.json', 'upgrades.json', 'guide-pairs.json'].map(read)
);
const absolute = path => new URL(path, base).href;
const catalog = new Map(upgrades.map(item => [item.id, item]));
const cards = pairs.map(pair => ({
  ...pair, items: pair.ids.map(id => catalog.get(id))
}));
const play = absolute(release.play);
const images = release.screenshots.map(absolute);
```

The [play directory](https://nearbycoder.github.io/thunder-on-a-string/play/) is the stable start and resume link. Open it as a top-level page so players keep their local save and can grant a first sound gesture. The game accepts mouse, touch, keyboard and standard gamepad controls. The [freestanding Wasm](https://nearbycoder.github.io/thunder-on-a-string/play/game.wasm) owns the simulation, progression, unlocks and economy.

## Media picks

| Use | Source |
| --- | --- |
| Clean widescreen cover | [1672 × 941 WebP](https://nearbycoder.github.io/thunder-on-a-string/art/cover.webp) |
| Vertical cover | [941 × 1672 WebP](https://nearbycoder.github.io/thunder-on-a-string/art/portrait.webp) |
| Social card with title | [JPEG](https://nearbycoder.github.io/thunder-on-a-string/art/share.jpg) |
| Early flight | [Dry Mile](https://nearbycoder.github.io/thunder-on-a-string/shots/dry-mile.webp) or [hoop](https://nearbycoder.github.io/thunder-on-a-string/shots/hoop.webp) |
| Upgrade before and after | [Workshop](https://nearbycoder.github.io/thunder-on-a-string/shots/workshop.webp) followed by [Orchard Rise](https://nearbycoder.github.io/thunder-on-a-string/shots/orchard.webp) |
| Dramatic action | [Thunder Loom](https://nearbycoder.github.io/thunder-on-a-string/shots/thunder.webp) |
| Friendly encounter | [Silver Shoal](https://nearbycoder.github.io/thunder-on-a-string/shots/shoal.webp) |
| Voice button | [Pip, 3.37 s, dry mono MP3](https://nearbycoder.github.io/thunder-on-a-string/speech/pip0.mp3) · “One red kite. One very dry town.” |

All ten screenshots are real 1920 × 1080 game captures. The last three show later skies and postgame rewards. Use the first seven for a lighter reveal. [docs/photos.js](docs/photos.js) has alt text and captions. The cover has room for a headline at upper left. Keep the kite and bus in view.

**Trailer.** [720p30](https://nearbycoder.github.io/thunder-on-a-string/video/trailer-720.mp4) is the feed default. [1080p60](https://nearbycoder.github.io/thunder-on-a-string/video/trailer.mp4) is available for a larger player. Both run 54.5 seconds with H.264 video, stereo AAC and fast-start indexing. Use the [poster](https://nearbycoder.github.io/thunder-on-a-string/video/poster.jpg), [English WebVTT](https://nearbycoder.github.io/thunder-on-a-string/video/trailer.en.vtt) and [transcript](https://nearbycoder.github.io/thunder-on-a-string/video/transcript.txt). For an external player, set `crossorigin="anonymous"` on the video before assigning cross-origin sources and tracks. Keep sound behind a user gesture.

**Collection reel.** [Download the separate silent take](https://raw.githubusercontent.com/nearbycoder/thunder-on-a-string/main/press/gameplay.mp4) from the repository. It is a 7.8-second 1280 × 720 H.264 take at 60 fps, 468 distinct frames, with the original HUD and no added text or audio. A clean short cut is 0.00–5.90 seconds, frames 0 through 353 inclusive. The first two grazes land at frame 48 and frame 238. For the third, keep frame 428 and the remaining reaction. Download for editing. The Pages trailer has its own audio and edit.

## Credit

Thunder on a String by NearbyCoder. Original media [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) where applicable. Link the game, identify edits and keep the credit with reused material. [Media details](MEDIA.md) · [Editable production sources](production/README.md)
