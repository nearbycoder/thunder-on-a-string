// The edit decision list. All in and out points are in sixtieths of a
// second. Crops are editorial punch-ins on the captured browser viewport.
const shop=async d=>{await d.press('shop');await d.press('branch:4');};
const hold=d=>d.hold('pull');
export const shots=[
  {name:'near-miss',scene:'storm',from:215,frames:210},
  {name:'wash',scene:'title',play:false,frames:150,crop:[16,276,656],scale:2},
  {name:'pilot',scene:'title',play:false,from:150,frames:285},
  {name:'climb',scene:'title',from:0,frames:345,pull:false,actions:{106:hold}},
  {name:'brass',scene:'title',from:692,frames:165},
  {name:'stitch',scene:'before-flock',play:false,frames:204,prepare:shop,actions:{112:d=>d.press('buy')}},
  {name:'origami',scene:'orchard',from:21,frames:249},
  {name:'wink',scene:'shoal',from:47,frames:240},
  {name:'trawl',scene:'tow',from:32,frames:252},
  {name:'delta',scene:'diver',from:179,frames:192},
  {name:'bolt',scene:'storm',from:35,frames:210},
  {name:'seal',scene:'eye-red',from:205,frames:210},
  {name:'rainbow',scene:'after',from:32,frames:273},
  {name:'card',frames:285,slate:true}
];
let frame=0;
for(const shot of shots){shot.first=frame;frame+=shot.frames;}
export const frames=frame;
export const duration=frames/60;
