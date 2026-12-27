import {shots} from './cut.mjs';
import {studio,record} from './camera.mjs';

const args=process.argv.slice(2);
const selected=shots.filter(s=>!s.slate&&(!args.length||args.includes(s.name)));
const proof=!!process.env.PROOF;
if(!selected.length)throw Error('No shots match these names.');
await studio(async open=>{
 async function run(){
   while(selected.length){
     const shot=selected.shift();
     await record(open,shot,{proof,scale:proof?1:shot.scale||1.5});
   }
 }
 await Promise.all(Array.from({length:Number(process.env.CAMERAS)||3},run));
});
