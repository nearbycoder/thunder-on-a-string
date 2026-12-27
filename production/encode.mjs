import {execFileSync} from 'node:child_process';
import {statSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {shots,frames} from './cut.mjs';
import {folder} from './camera.mjs';
const args=['-hide_banner','-v','error','-y','-filter_complex_threads','4'];
const steps=[],keys=shots.map(s=>(s.first/60).toFixed(5)).join(',');
const dimensions=file=>execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height','-of','csv=p=0',file]).toString().trim();
for(const [i,shot] of shots.entries()){
 const base=folder+'/'+shot.name+'/';
 assert.equal(dimensions(base+'00000.jpg'),shot.scale===2?'2560,1440':'1920,1080',shot.name);
 args.push('-framerate','60','-threads','2','-i',base+'%05d.jpg');
 let resize='';
 if(shot.crop){
   const [x,y,w]=shot.crop.map(v=>v*shot.scale);
   resize='crop='+w+':'+(w*9/16)+':'+x+':'+y+',';
 }
 steps.push('['+i+':v]trim=end_frame='+shot.frames+',setpts=PTS-STARTPTS,'+resize+
  'scale=w=1920:h=1080:flags=lanczos:in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=tv,setsar=1,format=yuv420p[v'+i+']');
}
steps.push(shots.map((_,i)=>'[v'+i+']').join('')+'concat=n='+shots.length+':v=1:a=0,split=2[large][both]');
steps.push('[both]fps=30,scale=1280:720:flags=lanczos,setsar=1[small]');
args.push('-i',folder+'/master.wav','-filter_complex',steps.join(';'));
const versions=[
 ['large','docs/video/trailer.mp4',60,'11200k','19','192k'],
 ['small','docs/video/trailer-720.mp4',30,'3350k','20','144k']
];
mkdirSync('docs/video',{recursive:true});
for(const [tag,path,fps,ceiling,q,audio] of versions){
 args.push('-map','['+tag+']','-map',shots.length+':a:0','-map_metadata','-1','-c:v','libx264','-profile:v','high',
  '-threads',fps===60?'8':'4','-preset','medium','-crf',q,'-maxrate',ceiling,'-bufsize',(parseInt(ceiling)*2)+'k',
  '-pix_fmt','yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
  '-r',String(fps),'-g',String(fps*2),'-force_key_frames',keys,'-c:a','aac','-ar','48000','-b:a',audio,'-movflags','+faststart',path);
}
execFileSync('ffmpeg',args,{stdio:'inherit'});
for(const [tag,path,fps] of versions){
 const {streams:[v,a]}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',path]));
 assert.equal(+v.nb_frames,frames*fps/60);
 assert.equal(v.codec_name,'h264');assert.equal(a.codec_name,'aac');
 assert.ok(statSync(path).size<100e6);
 console.log(tag,v.width,v.height,v.nb_frames+' frames',v.duration+' seconds',statSync(path).size+' bytes');
}
