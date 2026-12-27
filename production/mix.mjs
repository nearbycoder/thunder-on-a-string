// Stereo 48 kHz edit. Pre-roll and release the music duck around each phrase
// instead of pumping to every syllable. All samples are the game's own.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {folder} from './camera.mjs';
import {duration,shots} from './cut.mjs';
import {captions,dialog} from './dialogue.mjs';

const hz=48000,N=Math.round(duration*hz);
const bus=()=>new Float32Array(N*2);
const music=bus(),speech=bus(),effects=bus(),master=bus();
const cache=new Map();
function pcm(path){
 if(!cache.has(path)){
   const data=execFileSync('ffmpeg',['-v','error','-i',path,'-vn','-ac','2','-ar','48000','-f','f32le','-'],{maxBuffer:120e6});
   cache.set(path,new Float32Array(data.buffer,data.byteOffset,data.length/4));
 }
 return cache.get(path);
}
const clamp=t=>Math.max(0,Math.min(1,t));
const ramp=t=>.5-.5*Math.cos(Math.PI*clamp(t));
function layer(bus,path,at,gain,{pan=0,pitch=1,offset=0,len=1e5,attack=.002,fade=.021}={}){
 const input=pcm(path);
 const start=Math.round(at*hz);
 const count=Math.min(N-start,Math.round(hz*len),Math.floor((input.length/2-offset*hz-1)/pitch));
 const L=gain*Math.sqrt(1-pan),R=gain*Math.sqrt(1+pan);
 for(let n=0;n<count;n++){
   const f=n*pitch+offset*hz,i=Math.floor(f),a=f-i;
   const env=ramp(n/(hz*attack))*ramp((count-n)/(hz*fade));
   const k=(start+n)*2;
   bus[k]+=env*L*(input[i*2]*(1-a)+input[i*2+2]*a);
   bus[k+1]+=env*R*(input[i*2+1]*(1-a)+input[i*2+3]*a);
 }
}

// Join Marlo's “grew” directly to “wings”, removing an extra article.
for(const d of dialog){
 if(d.file.endsWith('/wings.mp3')){
   layer(speech,d.file,d.at,1.09,{len:2.423,fade:.03});
   layer(speech,d.file,d.at+2.393,1.09,{offset:2.632,attack:.03});
 }else layer(speech,d.file,d.at,1.09);
}
// Jump ahead by twelve bars to put the closing bell on the title card.
const tune='docs/music/spool.mp3',entry=2.90,join=49.62;
layer(music,tune,entry,.83,{len:join-entry+.17,fade:.34,attack:.066});
layer(music,tune,join-.17,.86,{offset:join-entry+20-.17,attack:.34,len:duration-join+.17,fade:.57});
const air='docs/sound/breeze.mp3';
for(const at of [3.29,19.05,34.9,45.1])layer(effects,air,at,.36,{attack:.9,fade:1.15,len:at===34.9?7:17.5});
for(const [at,len] of [[0,3.95],[34.57,8.14]]){
 layer(effects,'docs/sound/storm.mp3',at,.61,{len,attack:at?.61:.03,fade:.85});
}
const level={whizz:.42,rumble:1.36,bead:.6,sew:.43,launch:.62,snap:.66,bank:.61,whale:.46};
const balance={whizz:-.28,rumble:.16,bead:.16,sew:-.14,launch:-.15,snap:-.12,bank:.08,whale:.28};
let n=0,last={};
for(const shot of shots){
 const events=JSON.parse(readFileSync(folder+'/'+shot.name+'/cues.json','utf8'));
 for(const {frame,name,gain,pitch} of events){
   const at=(frame+shot.first)/60;
   if(name==='whale'&&shot.name==='near-miss')continue;
   if(at-(last[name]??-1)<(name==='bead'?.09:.067))continue;
   last[name]=at;
   const vol=shot.name==='stitch'?.97:shot.name==='brass'?.9:shot.name==='near-miss'?(name==='rumble'||name==='snap'?1.34:.93):1;
   const len=name==='whizz'?.62:name==='whale'?2.92:name==='rumble'?3.83:4;
   layer(effects,'docs/sound/'+name+'.mp3',at,gain*level[name]*vol,{
    pitch,pan:balance[name],len,offset:name==='rumble'?1.08:0,
    fade:name==='whizz'?.45:name==='whale'?.89:name==='rumble'?.82:.03
   });
   n++;
 }
}
// A short look-ahead on dialogue leaves space for initial consonants.
let peak=0;
for(let i=0;i<N;i++){
 const t=i/hz;
 let duck=0;
 for(const d of dialog){
   if(t<d.start-.2||t>d.end+.34)continue;
   duck=Math.max(duck,ramp((t-d.start+.2)/.183)*ramp((d.end+.34-t)/.34));
 }
 for(const c of [0,1]){
   const j=i*2+c;
   const mix=music[j]*(1-duck*.511)+effects[j]*(1-duck*.33)+speech[j];
   const v=Math.abs(mix);
   // Only soft-limit the loudest physical transients.
   master[j]=v<.62?mix:Math.sign(mix)*(.62+.215*Math.tanh((v-.62)/.215));
   peak=Math.max(peak,Math.abs(master[j]));
 }
}
execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','-','-c:a','pcm_s24le',folder+'/master.wav'],{input:Buffer.from(master.buffer)});
console.log(n+' synced effects · peak '+(20*Math.log10(peak)).toFixed(1)+' dBFS');
captions();
