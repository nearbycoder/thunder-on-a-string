import {mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {photos,photoPath} from '../docs/photos.js';
import {folder,studio} from './camera.mjs';
const shot=(name,frame)=>folder+'/'+name+'/'+String(frame).padStart(5,'0')+'.jpg';
mkdirSync('docs/shots',{recursive:true});
// The gallery also includes one dedicated postgame still outside the edit.
await studio(async open=>{
 const d=await open('post',1.5);
 await d.press('routes');await d.press('post');
 await d.press('post-stop:4');await d.press('dispatch:4');
 await d.hold('pull');await d.advance(234);
 mkdirSync(folder+'/airmail',{recursive:true});
 await d.grab(shot('airmail',234));
 await d.finish();
});
for(const item of photos){
 const [,,,,key,frame]=item;
 execFileSync('cwebp',['-quiet','-mt','-sharp_yuv','-q','91','-m','5',shot(key,frame),'-o','docs/'+photoPath(item)]);
}
const still=(name,i,output,width)=>execFileSync('ffmpeg',['-v','error','-y','-i',shot(name,i),'-vf','scale='+width+':-2:flags=lanczos','-q:v','2','-frames:v','1','docs/'+output]);
still('near-miss',57,'video/poster.jpg',1280);
still('card',19,'art/share.jpg',1200);
