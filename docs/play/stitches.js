// Presentation only. Unlocks, prices, stacking rules and effects live in Blood.
export const work = [
  ['Spool', 'Stay out longer', 'thread', '+1 second of line', [
    ['Hempen heart', 'Splice 5 more seconds of line onto every flight.'],
    ['Deep bobbin', 'Raise the charge limit from 100% to 150%.'],
    ['Waxed cord', 'A shield stops the first shock or scrape of each flight.'],
    ['Ball bearings', 'A pull costs 34% charge instead of 45%.'],
    ['Slip knot', 'Catch the heart of an updraft to wind back 1 second.'],
    ['Flying start', 'Launch with a full spool and a 2-second speed burst.'],
    ['Twin braid', 'Fit a second shield at launch.'],
    ['Third hand', 'Every third charged pull gives back 1.5 seconds.'],
    ['Last stitch', 'Once a flight, run out on a chain of 6 or more to get 6 extra seconds.'],
    ['Homeward loop', 'Line ran out? Recover the full haul instead of 75%.']
  ]],
  ['Lift', 'Climb on the wind', 'wind', '+4% climbing speed', [
    ['Willow spars', 'Change direction 30% faster when you steer.'],
    ['Silk panels', 'Gain 3 more meters of altitude every second.'],
    ['Bell mouth', 'Widen updraft entry by 8 flight units on both sides.'],
    ['Kingfisher', 'Dive to store tension 65% faster.'],
    ['Toe skim', 'Touch the bottom fog to spring upwards instead of losing line.'],
    ['Pocket gale', 'Add 38 meters to each slingshot.'],
    ['Long breath', 'Give yourself 0.6 more seconds to pull after an updraft.'],
    ['Sun sail', 'Fly in the upper quarter of the sky to climb 9 m/s faster.'],
    ['Backstitch', 'A well-timed dive into an updraft also refills a shield.'],
    ['Sky ladder', 'Successive slingshots add 12 meters each, up to 120 extra per shot.']
  ]],
  ['Rain', 'Weave long chains', 'drop', '+5% bead value', [
    ['Thirsty silk', 'Catch beads from 35% farther away.'],
    ['Tin thimble', 'Each blue bead is worth 1 extra drop before multipliers.'],
    ['Pearl cotton', 'Every fifth bead in a chain turns gold.'],
    ['Waterproofing', 'Keep your chain for an extra 1.2 seconds between beads.'],
    ['Side pocket', 'Add a pair of bonus blue beads to every updraft exit.'],
    ['Blue ribbon', 'At a chain of 8, your bead value doubles.'],
    ['Rain check', 'Gold beads restore 0.75 seconds of line.'],
    ['Wide weave', 'Pull to sweep beads within 36 flight units into your pockets.'],
    ['Prism stitch', 'Every tenth bead in a chain releases a 30-drop shower.'],
    ['Cloudburst', 'A slingshot turns the next 3 blue beads gold.']
  ]],
  ['Roof', 'Collect while away', 'roof', '+10% roof output', [
    ['Dew kettle', 'Collect 0.6 drops per second on the roof. Earn a quarter of that while away.'],
    ['Copper coil', 'Double the base stream to 1.2 drops per second.'],
    ['Night shift', 'Raise the away rate from 25% to 50% of roof output.'],
    ['Laundry wheel', 'Every 25 beads collected adds 0.08 drops/s, up to +4/s.'],
    ['Rain barrel', 'Extend the away limit from 30 minutes to 2 hours.'],
    ['Hot wash', 'Riding an updraft runs the roof at triple output for 5 seconds.'],
    ['Filter sock', 'Keep half the rain usually lost on a short return.'],
    ['Steam engine', 'For each sky opened beyond the first, earn 1.5 more drops/s.'],
    ['Spare tank', 'Raise your offline collection ceiling from 1,800 to 12,000 drops.'],
    ['Cloud laundry', 'Each helper also powers a second condenser worth 2 drops/s.']
  ]],
  ['Flock', 'Echo a good route', 'flock', '+6% helper yield', [
    ['Paper twin', 'A helper replays your richest route and catches missed beads.'],
    ['Bright thread', 'Your twin can also pick up gold beads and storm pearls.'],
    ['Pinwheel', 'A second helper flies 15 units above your twin.'],
    ['Wind mail', 'Helpers bring home 0.25 drops/s each, even while away.'],
    ['Thread mimic', 'A helper catching a bead also restores 8% spool charge.'],
    ['Box swallow', 'Helpers can catch patch scraps you miss.'],
    ['Slipstream', 'Fly within 6 units of your twin to gain an extra 5 m/s.'],
    ['Little dipper', 'A third helper sweeps 15 units below your twin.'],
    ['Double act', 'Your helpers now build and refresh your chain.'],
    ['V formation', 'Each helper adds 10% to your flight payout.']
  ]],
  ['Wings', 'Build a different kite', 'kite', '+3% equipped sail earnings', [
    ['Sun swallow', 'Build the glider. Drafts restore 4 seconds of line. Pulls climb less.'],
    ['Storm needle', 'Build the diver. Stronger slings, richer grazes, harsher strikes.'],
    ['Ferry box', 'Build the tow kite. Trail a rain net and travel 12% slower.'],
    ['Feather tips', 'Glider only. Coasting without steering uses half as much line.'],
    ['Long tow', 'Tow only. Widen the net by 10 units on both sides.'],
    ['Lightning keel', 'Diver only. Pulling through a storm converts a strike to a graze.'],
    ['Thermal wing', 'Glider only. Coasting in the upper quarter uses no line.'],
    ['Shock rudder', 'Diver only. Start a free speed burst and gain 60 m per graze.'],
    ['Heavy basket', 'Tow only. Net catches are worth triple and count toward your chain.'],
    ['Family crest', 'The classic red diamond gains the glider’s draft refund and a small net.']
  ]],
  ['Thunder', 'Play close to lightning', 'bolt', '+10% graze value', [
    ['Copper whisker', 'Extend the safe outer edge of a lightning graze by 7 units.'],
    ['Static comb', 'A graze fills the entire spool.'],
    ['Rubber boots', 'Lightning costs 2 fewer seconds of line.'],
    ['Blue spark', 'Grazes start a 1.5-second slingshot window.'],
    ['Tin roof', 'Convert each blocked strike into 22 drops.'],
    ['Thunder jar', 'A clean graze stores a fresh shield.'],
    ['Magnet storm', 'A graze attracts all visible beads in the next 120 units.'],
    ['Eyelet', 'Thread the narrow inner halo next to a strike to earn 55 extra drops.'],
    ['Ground wire', 'Lightning no longer breaks your chain or slows you down.'],
    ['Storm loom', 'Every third graze adds 5 seconds of line and 3 golden beads to your queue.']
  ]],
  ['Wild sky', 'Make friends up high', 'whale', '+8% creature and patch value', [
    ['Field glasses', 'See a guide arc to cloud creatures and widen their greeting zone.'],
    ['Pocket biscuit', 'A friendly creature restores 2.5 seconds of line.'],
    ['Lost buttons', 'A second patch scrap floats above every other updraft.'],
    ['Shoal song', 'A greeting calls a wave that lifts you 45 m.'],
    ['Mending kit', 'Each patch scrap adds a shield, up to three.'],
    ['Kite nursery', 'Friends leave 2 golden beads in your queue.'],
    ['Tail brush', 'Your trailing ribbons can catch scraps you just missed.'],
    ['Cloud ferry', 'A greeting sweeps up the next 150 units of rain beads.'],
    ['Quilt map', 'Collect 3 scraps in a flight to reveal an extra gold pearl per draft.'],
    ['Kindred winds', 'Each kind of creature ever greeted adds 6% to your payout.']
  ]],
  ['Harbor', 'Bring the rain home', 'ring', '+4% hoop payout', [
    ['Copper band', 'Widen every copper banking hoop by 5 units on each side.'],
    ['Full measure', 'Raise the hoop bonus from +50% to +75%.'],
    ['Fair trade', 'Every 100 m of peak altitude adds 6 more drops.'],
    ['Needle eye', 'Thread the inner 5 units of a hoop for a 100-drop bullseye.'],
    ['Risk dividend', 'Pass a hoop to add +20% to your next banking bonus this flight.'],
    ['Back road', 'Every skipped hoop restores 3 seconds of line.'],
    ['Wishing well', 'At a hoop, each unused shield is worth 45 drops.'],
    ['Town fair', 'A second consecutive hoop finish adds a 30% streak bonus.'],
    ['Bell tower', 'Each bank feeds the roof a full minute of production instantly.'],
    ['Open gates', 'At any hoop, your entire chain is worth an extra 8 drops per bead.']
  ]]
];
export const stitches = work.flatMap(([branch, , icon, , list], b) =>
  list.map(([name, text], j) => ({ id:b*10+j, branch, icon, name, text })));
export const wings = [
  ['Red diamond','Light, responsive and evenly balanced.'],
  ['Sun swallow','Drafts return 4s. Pulls gain 25% less height.'],
  ['Storm needle','Slings gain 45% more height. Grazes pay double. Strikes cost 2s more.'],
  ['Ferry box','Tow a second catcher 42 units behind. Cruise 12% slower.']
];
