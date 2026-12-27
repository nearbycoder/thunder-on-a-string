// Encode smaller web deliveries from the committed full-resolution art.
// Keep the full atlases as source and on larger screens. Requires cwebp.
import {execFileSync} from 'node:child_process';
import {mkdirSync,statSync} from 'node:fs';
const mobile='docs/art/compact';
mkdirSync(mobile,{recursive:true});
for(const [key,width,quality] of [
  ['wordmark',1000,87],['bus',1152,82],['ridge',1728,72],
  ['sails',888,84],['pilot',1080,81],['clouds',1152,71],
  ['laundry',960,78],['cast',768,80]
]){
  const source='docs/art/'+key+'.webp',out=mobile+'/'+key+'.webp';
  execFileSync('cwebp',['-quiet','-mt','-m','6','-q',String(quality),'-alpha_q','84',
    '-resize',String(width),'0','-metadata','none',source,'-o',out]);
  console.log(key,statSync(source).size,'→',statSync(out).size,'bytes');
}
