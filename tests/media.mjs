// Extended release QA with FFmpeg. The normal npm test does not require it.
import {execFileSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {lines} from '../docs/play/lines.js';
import {photos,photoPath} from '../docs/photos.js';
import {duration} from '../production/cut.mjs';
const probe=path=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',path]));
const all=folder=>readdirSync(folder).filter(p=>p.endsWith('.mp3')).map(p=>folder+'/'+p);
const audio=['docs/music','docs/sound','docs/speech','production/voice'].flatMap(all);
for(const path of audio){
 const {streams:[a,...extra],format}=probe(path);
 assert.equal(extra.length,0);
 assert.equal(a.codec_name,'mp3');assert.equal(+a.sample_rate,44100);
 assert.ok(+a.duration>.12);
 if(path.startsWith('docs/speech/')){
   const id=path.split('/').pop().slice(0,-4);
   assert.ok(Math.abs(+a.duration-lines[id][2])<.06,path);
 }
 // Encoder strings are fine. Do not distribute service or client metadata.
 for(const tag of Object.keys(format.tags||{}))assert.ok(['encoder'].includes(tag),path+' · '+tag);
 execFileSync('ffmpeg',['-xerror','-v','error','-i',path,'-f','null','-']);
}
console.log(audio.length,'MP3s decoded, voice lengths and metadata checked.');
for(const path of photos.map(v=>'docs/'+photoPath(v))){
 const {streams:[v]}=probe(path);
 assert.deepEqual([v.codec_name,v.width,v.height],['webp',1920,1080]);
}
for(const [path,w,h,fps,length,silent] of [
 ['docs/video/trailer-720.mp4',1280,720,30,duration,false],
 ['docs/video/trailer.mp4',1920,1080,60,duration,false],
 ['press/gameplay.mp4',1280,720,60,7.8,true]
]){
 const {streams:[v,a,...extra]}=probe(path);
 assert.deepEqual([v.width,v.height,v.codec_name,v.pix_fmt,v.r_frame_rate,+v.nb_frames],[w,h,'h264','yuv420p',fps+'/1',fps*length]);
 assert.equal(+v.duration,length);assert.equal(extra.length,0);
 if(silent){
    assert.equal(a,undefined);
    // Frame digests detect dropped or repeated frames in the raw take.
    const stamps=execFileSync('ffmpeg',['-v','error','-i',path,'-f','framecrc','-'],{encoding:'utf8'})
     .split('\n').filter(line=>/^[0-9]/.test(line)).map(line=>line.split(',').at(-1).trim());
    assert.equal(new Set(stamps).size,468);
 }else{
   assert.deepEqual([a.codec_name,+a.sample_rate,a.channels],['aac',48000,2]);
   assert.ok(Math.abs(+a.duration-length)<.04);
   execFileSync('ffmpeg',['-xerror','-v','error','-i',path,'-f','null','-']);
 }
 console.log(path,w+'×'+h,fps+' fps,',length+' s,',silent?'silent, all frames distinct':'stereo AAC, decoded through last frame');
}
