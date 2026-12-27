import {writeFileSync} from 'node:fs';
import {stitches} from '../docs/play/stitches.js';
import {photos,photoPath,tagline} from '../docs/photos.js';
import {lines} from '../docs/play/lines.js';
const upgrades=stitches.map(({id,branch,name,text})=>({id:String(id),branch,name,description:text}));
const tips=[
 ['Five for gold',['Thirsty silk','Pearl cotton'],'Skim a string of blue beads. The wider catch helps keep the chain going, and every fifth bead turns gold.'],
 ['Thunder pocket',['Thunder jar','Tin roof'],'Graze a bolt to store a shield. If you touch the next bolt head-on, that shield absorbs the hit and earns 22 drops.'],
 ['Last-second delivery',['Double act','Open gates'],'Let your helpers scoop up missed beads on the way to a hoop. Bank before the chain fades for 8 extra drops per link, including theirs, before the route multiplier.']
];
const pairs=tips.map(([name,items,tip])=>{
 const ids=items.map(title=>upgrades.find(a=>a.name===title)?.id);
 if(!ids.every(Boolean)||new Set(ids).size!==2)throw Error('Check tip '+name);
 return {name,ids,tip};
});
writeFileSync('docs/guide-pairs.json',JSON.stringify(pairs)+'\n');
writeFileSync('docs/upgrades.json',JSON.stringify({title:'Thunder on a String',upgrades})+'\n');
const slug='thunder-on-a-string';
const release={
 title:'Thunder on a String',slug,play:'play/',repo:'https://github.com/nearbycoder/'+slug,
 cover:'art/cover.webp',screenshots:photos.map(photoPath),trailer:'video/trailer-720.mp4',
 poster:'video/poster.jpg',captions:'video/trailer.en.vtt',transcript:'video/transcript.txt',
 voice:'speech/pip0.mp3',voiceText:lines.pip0[1],voiceName:lines.pip0[0],
 wasm:'play/game.wasm',upgradeCount:upgrades.length,tagline
};
writeFileSync('docs/release.json',JSON.stringify(release,null,2)+'\n');
