import assert from 'node:assert/strict';
import {mkdirSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {studio,record,folder,rate} from './camera.mjs';

const shot={name:'press',scene:'storm',from:28,frames:468};
mkdirSync('press',{recursive:true});
await studio(async open=>{
 const log=await record(open,shot,{scale:1});
 const strikes=log.filter(e=>e.name==='rumble');
 assert.ok(strikes.length>=2);
 console.log(strikes);
});
const video='press/gameplay.mp4';
execFileSync('ffmpeg',['-v','error','-y','-framerate',String(rate),'-i',folder+'/press/%05d.jpg',
 '-frames:v',String(shot.frames),'-an','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
 '-c:v','libx264','-preset','slow','-crf','18','-g','120','-maxrate','10M','-bufsize','15M',
 '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',video]);
assert.ok(statSync(video).size<12e6);
console.log('Finished',video);
