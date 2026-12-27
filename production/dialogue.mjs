import {lines} from '../docs/play/lines.js';
import {writeFileSync,mkdirSync} from 'node:fs';
// [audio in, visible caption in, caption out, stem, Marlo's narration text]
export const dialog=[
  [.98,1.17,3.4,'pip3'],
  [3.66,3.89,8.5,'dry',"It hadn't rained on the Dry Mile in forty days."],
  [8.63,8.86,13.18,'pilot','So Pip took my old kite up to the laundry roof.'],
  [13.20,13.42,16.61,'bram1'],
  [16.68,16.92,21.13,'thread','Every drop she caught bought another stitch.'],
  [22.29,22.58,25.63,'wings','Those stitches grew wings.'],
  [26.76,26.99,30.16,'pip8'],
  [30.71,31.02,34.51,'bram8'],
  [35.38,35.62,40.27,'marlo4'],
  [44.51,44.75,50.04,'marlo5']
].map(([at,start,end,id,script])=>{
  const [name,text]=script?['Marlo',script]:lines[id];
  return {at,start,end,file:(script?'production/voice/':'docs/speech/')+id+'.mp3',name,text};
});
const sounds=[
 [0,1.15,'Rain whistles past. Thunder cracks.'],
 [10.67,12.37,'The line sings.'],
 [5,7.3,'Plucked strings and a breakbeat.'],
 [17.83,19.69,'A brass ring chimes.'],
 [21.16,22.48,'A sewing machine rattles.'],
 [28.69,30.13,'A cloud whale calls.'],
 [40.42,42.66,'Thunder rolls. The music swells.'],
 [50.28,54.38,'Strings and percussion end on a bright bell.']
];
const pictures=[
 [0,'A red kite skims a thundercloud and a bolt leaps down the line.'],
 [3.5,'Washers spin in a yellow laundromat on wheels. Pip flies from its roof.'],
 [10.75,'The kite dives through beads and springs off a ribbon of wind.'],
 [16.5,'The red diamond passes through a copper hoop, banking the catch.'],
 [19.25,'In the Workshop, the pilot spends 195 rain on a Paper twin.'],
 [22.65,'A winged kite and its small companions sweep the floating orchards.'],
 [26.80,'A whale with a blue, starry back swims through the clouds.'],
 [30.80,'A box kite tows a net, scooping up rain.'],
 [35,'A dart-shaped diver threads a storm. A red kite takes the next bolt.'],
 [41.70,'Pip flies into a gold seal high above the valley.'],
 [45.20,'The sky blooms. A flock trails multicolored ribbons and chases gold.'],
 [49.75,'Thunder on a String. Play free in your browser.']
];
const stamp=s=>new Date(Math.round(s*1000)).toISOString().slice(11,23);
const short=s=>stamp(s).slice(3,8);
const wrap=s=>{
 if(s.length<=41)return s;
 const spaces=Array.from(s.matchAll(/ /g),m=>m.index);
 const i=spaces.sort((a,b)=>Math.abs(a-s.length*.5)-Math.abs(b-s.length*.5))[0];
 return s.slice(0,i)+'\n'+s.slice(i+1);
};
export function captions(){
 mkdirSync('docs/video',{recursive:true});
 const copy=dialog.map(({start,end,name,text})=>[start,end,'['+name+'] '+text]);
 const fx=sounds.map(([start,end,s])=>[start,end,'['+s+']']);

 // Keep description and speech on a shared cue when the screen is busy.
 const cuts=[...copy,...fx].sort((a,b)=>a[0]-b[0]);
 const entries=[];
 for(const [start,end,text] of cuts){
    const prev=entries.at(-1);
    if(prev&&prev[1]>start){
       prev[2]+='\n'+text;prev[1]=Math.max(prev[1],end);
    }else entries.push([start,end,wrap(text)]);
 }
 const vtt='WEBVTT\n\n'+entries.map(([a,b,s])=>stamp(a)+' --> '+stamp(b)+'\n'+s+'\n').join('\n');
 writeFileSync('docs/video/trailer.en.vtt',vtt);
 const plain=[...cuts,...pictures.map(([at,s])=>[at,null,'('+s+')'])]
   .sort((a,b)=>a[0]-b[0]).map(([a,,s])=>short(a)+'  '+s).join('\n\n');
 writeFileSync('docs/video/transcript.txt','Thunder on a String\nGameplay trailer · English transcript and picture descriptions\n\n'+plain+'\n\nPlay at https://nearbycoder.github.io/thunder-on-a-string/play/\n');
}
