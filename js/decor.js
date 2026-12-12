// ============================================================
//  SUPER RANDOM — scene decor: clickable details (mostly traps) and ambient life
// ============================================================
// A decor hotspot: { k, n, x, y, w, h, draw(c,t), traps:[{fx,kind,s,glob,g}], meh:[...] }
// kind: strike (conscience strike), fail (mission over), time (-3s), chaos (scene event, -2s), win (solves goal types g)
const TR = (fx, kind, s, glob, g) => ({ fx: fx.split(' '), kind, s, glob, g: g ? g.split(' ') : [] });
const DC = (k, n, x, y, w, h, draw, traps, meh) => ({ k, n, x, y, w, h, draw, traps, meh: meh || [], decor: 1 });
const MEH = ['Nothing happens. Well, something happens, but it does not help.', 'That did absolutely nothing for the mission.', 'A passerby gives you a confused thumbs up.', 'Interesting choice. Useless, but interesting.'];
const blink = (t, rate = 1, duty = .5) => ((t * rate) % 1) < duty;

// ---- small art helpers ----
function person(c, x, y, skin, shirt, hair) { px(c, x, y, 5, 5, skin); px(c, x, y - 1, 5, 2, hair); px(c, x + 1, y + 2, 1, 1, '#1a1024'); px(c, x + 3, y + 2, 1, 1, '#1a1024'); px(c, x - 1, y + 5, 7, 4, shirt); px(c, x + 5, y + 5, 1, 4, shade(shirt, -0.3)); }
function bird(c, x, y, col = '#2a2a3a', t = 0) { const f = Math.sin(t * 14) > 0; px(c, x, y + (f ? 0 : 1), 2, 1, col); px(c, x + 2, y + 1, 1, 1, col); px(c, x + 3, y + (f ? 0 : 1), 2, 1, col); }
function steam(c, x, y, t, n = 3, col = 'rgba(255,255,255,.5)') { for (let i = 0; i < n; i++) { const k = ((t * 0.6 + i / n) % 1); c.globalAlpha = (1 - k) * 0.6; px(c, x + Math.round(Math.sin(t * 2 + i) * 2), y - k * 16, 3, 2, '#ffffff'); } c.globalAlpha = 1; }

const DECOR = {
  street: [
    DC('trafficlight', 'the traffic light', 3, 70, 12, 52, (c, t) => {
      px(c, 8, 80, 2, 42, '#3a3a44'); px(c, 9, 80, 1, 42, '#5a5a66'); ol(c, 4, 70, 10, 18, '#2c2c34');
      const ph = Math.floor(t / 3) % 3; ['#ff4040', '#ffc020', '#40e060'].forEach((col, i) => { px(c, 6, 72 + i * 5, 6, 4, i === ph ? col : shade(col, -0.7)); if (i === ph) px(c, 7, 72 + i * 5, 2, 1, '#ffffff'); });
    }, [TR('break push burn lift shock grow', 'fail', 'The traffic light goes down. Rush hour becomes a 40-car honking festival. Nobody remembers why you were here. Mission failed.', 'quake'),
      TR('stop freeze', 'time', 'Every light freezes on red. The whole street stops. Including you, for some reason.'),
      TR('light weird mind', 'chaos', 'The traffic light starts doing a disco routine. Drivers love it. The job does not get done.', 'disco')]),
    DC('balcony', 'an apartment balcony', 64, 56, 18, 16, (c, t) => {
      ol(c, 64, 56, 18, 12, '#ffe9a0', '#6a4a30'); px(c, 66, 58, 14, 8, '#ffd27a');
      const lean = Math.sin(t * 0.7) > 0.3; if (lean) person(c, 70, 59, '#f0c8a0', '#9a5ad8', '#dcdcdc');
      px(c, 63, 66, 20, 2, '#3a3a44'); for (let i = 64; i < 82; i += 3) px(c, i, 68, 1, 4, '#3a3a44'); px(c, 63, 72, 20, 1, '#3a3a44'); px(c, 66, 63, 4, 3, '#c0603a'); px(c, 66, 61, 1, 2, '#3fa83a'); px(c, 68, 60, 1, 3, '#3fa83a');
    }, [TR('break burn shock push scare loud gross', 'strike', 'You blast an apartment balcony. Mrs. Pemberton was watering her geraniums. She saw everything.'),
      TR('water', 'time', 'You soak Mrs. Pemberton. She throws a shoe at you. It hurts more than it should.')], ['Mrs. Pemberton waves. Lovely. Completely irrelevant.']),
    DC('wire', 'the power line', 140, 34, 80, 10, (c, t) => {
      for (let x = 0; x < W; x++) px(c, x, 38 + Math.round(Math.sin(x / W * Math.PI) * 4), 1, 1, '#2a2a34');
      for (let i = 0; i < 5; i++) { const x = 150 + i * 13; bird(c, x, 36 + Math.round(Math.sin(x / W * Math.PI) * 4) - 1, '#3a3a48', i + (blink(t, .3, .1) ? t : 0)); }
    }, [TR('shock', 'fail', 'You overload the power line. The whole district blacks out, including the hospital. Mission over, with prejudice.', 'dark'),
      TR('break burn', 'strike', 'The power line snaps and whips around like an angry noodle. A hot dog stand is destroyed.'),
      TR('scare loud summon', 'chaos', 'The birds on the wire panic and bomb everybody from above.', 'pigeons')]),
    DC('tvshop', 'the TV store window', 186, 100, 20, 8, (c, t) => { const on = blink(t, 2, .85); px(c, 187, 101, 18, 6, on ? '#3a8ad8' : '#9ad0ff'); if (on) { px(c, 189, 102, 5, 4, '#e0e0e0'); px(c, 196, 103, 7, 1, '#ffffff'); px(c, 196, 105, 5, 1, '#ffffff'); } },
      [TR('break push burn lift', 'strike', 'You smash the TV store window. The owner cries. On every screen at once.'),
        TR('shock see mind', 'chaos', 'Every TV in the store now shows your face, live. It is not your good side.', 'confetti')]),
  ],
  night: [
    DC('window', 'a lit window', 54, 58, 12, 12, (c, t) => {
      ol(c, 54, 58, 12, 12, '#ffd860', '#3a2a20'); px(c, 55, 59, 10, 10, '#ffcf50');
      const k = Math.sin(t * 1.3); px(c, 57 + Math.round(k * 2), 61, 3, 3, '#3a2a20'); px(c, 56 + Math.round(k * 2), 64, 5, 5, '#3a2a20'); px(c, 61 - Math.round(k), 62, 3, 3, '#3a2a20'); px(c, 60 - Math.round(k), 65, 5, 4, '#3a2a20');
    }, [TR('break burn shock push lift', 'strike', 'You blast a window. Inside, a couple was mid-argument. Now they agree on one thing: you.'),
      TR('loud scare', 'time', '"KEEP IT DOWN!" A slipper hits you in the face. Then the other slipper.')], ['The couple in the window keeps arguing. About you, now.']),
    DC('neon', 'the neon sign', 140, 80, 34, 10, (c, t) => {
      const on = !(blink(t, 0.7, 0.08)); ol(c, 140, 80, 34, 10, '#1a1024', '#3a2a4a');
      c.globalAlpha = on ? 1 : 0.3; bmp(c, ['###.###.###.#..#', '#.#.#.#.#...##.#', '#.#.###.##..#.##', '#.#.#...#...#..#', '###.#...###.#..#'], 142, 82, { '#': '#ff4fd8' }); c.globalAlpha = 1;
      if (on) { c.globalAlpha = 0.18; px(c, 136, 76, 42, 18, '#ff4fd8'); c.globalAlpha = 1; }
    }, [TR('shock break burn', 'chaos', 'The neon sign explodes in a shower of sparks. The whole street goes dark.', 'dark'),
      TR('water', 'strike', 'You short-circuit the neon sign of a family-owned noodle bar. The family was inside.')], ['The neon sign buzzes. It says OPEN. It has said OPEN since 1987.']),
    DC('dumpster', 'the dumpster', 0, 100, 24, 22, (c, t) => {
      ol(c, 0, 104, 24, 18, '#2f6a3a', '#123018'); px(c, 1, 105, 22, 2, '#3f8a4a'); px(c, 0, 101, 24, 4, '#24502c'); px(c, 3, 121, 3, 2, '#1a1a1a'); px(c, 18, 121, 3, 2, '#1a1a1a');
      if (blink(t, 0.25, 0.3)) { px(c, 8, 100, 2, 2, '#ffe066'); px(c, 12, 100, 2, 2, '#ffe066'); }
    }, [TR('burn', 'fail', 'You start a dumpster fire. It spreads to the whole alley. The fire department is now busy with you. Mission failed.', 'heat'),
      TR('lift push break grow', 'time', 'The dumpster tips over. You are now covered in yesterday\'s lasagna.'),
      TR('summon gross', 'chaos', 'Something lives in the dumpster. It comes out. It has friends.', 'stampede2')]),
    DC('fireescape', 'the fire escape', 226, 46, 18, 50, (c) => { for (let y = 48; y < 96; y += 12) { px(c, 226, y, 18, 2, '#3a3a48'); for (let x = 227; x < 244; x += 3) px(c, x, y - 5, 1, 5, '#3a3a48'); } px(c, 242, 46, 2, 50, '#2a2a38'); for (let y = 50; y < 96; y += 3) px(c, 240, y, 4, 1, '#2a2a38'); },
      [TR('lift push break grow', 'strike', 'The fire escape comes crashing down onto a parked car. The car belonged to a nun.')]),
  ],
  park: [
    DC('kite', 'a kite', 56, 14, 12, 16, (c, t) => {
      const dx = Math.round(Math.sin(t * 1.2) * 3), dy = Math.round(Math.cos(t * 1.7) * 2);
      for (let i = 0; i < 40; i++) px(c, 62 + dx - i * 0.6, 28 + dy + i * 1.6, 1, 1, '#ffffff');
      ol(c, 58 + dx, 14 + dy, 9, 12, '#ff4d5e'); px(c, 62 + dx, 15 + dy, 1, 10, '#ffd23f'); px(c, 59 + dx, 19 + dy, 7, 1, '#ffd23f');
    }, [TR('burn break shock', 'strike', 'The kite plummets in flames. Somewhere below, a child\'s dream dies.'),
      TR('push fly lift', 'time', 'The kite string wraps around you like a mummy. It takes ages to get out.')]),
    DC('picnic', 'a picnic blanket', 96, 94, 30, 6, (c, t) => {
      for (let x = 0; x < 30; x += 3) for (let y = 0; y < 6; y += 3) px(c, 96 + x, 94 + y, 3, 3, ((x + y) / 3) % 2 ? '#ff4d5e' : '#ffffff');
      px(c, 100, 92, 4, 3, '#c08040'); px(c, 108, 92, 3, 2, '#ffd23f'); px(c, 116, 91, 3, 3, '#7a4a2a'); person(c, 120, 85, '#a0704a', '#3a86ff', '#2a1a0a');
    }, [TR('burn break gross water sticky push', 'strike', 'You ruin a family picnic. The dad was about to propose. To the mom. Again. They have been married for 12 years.')], ['The picnic family offers you a sandwich. Nice, but this is not the time.']),
    DC('slide', 'the playground slide', 6, 62, 24, 24, (c, t) => {
      px(c, 8, 64, 2, 22, '#c03030'); px(c, 20, 64, 2, 22, '#c03030'); for (let y = 66; y < 84; y += 4) px(c, 8, y, 14, 1, '#c03030');
      for (let i = 0; i < 16; i++) px(c, 22 + i * 0.4, 64 + i, 4, 2, '#ffd23f'); ol(c, 7, 62, 16, 3, '#3a86ff');
      if (blink(t, 0.2, 0.3)) person(c, 13, 54, '#f0c8a0', '#7dff7a', '#ffd23f');
    }, [TR('break burn shock lift grow', 'fail', 'You wreck the playground. The parents form an angry mob. A very organized one, with clipboards. Mission over.'),
      TR('sticky freeze', 'strike', 'A kid is now stuck on the slide. Their mom is writing down your description.')]),
    DC('squirrel', 'a squirrel in the tree', 122, 48, 14, 14, (c, t) => { const y = 54 + Math.round(Math.sin(t * 3) * 1.5); px(c, 126, y, 4, 3, '#a8643a'); px(c, 129, y - 2, 3, 3, '#a8643a'); px(c, 131, y - 1, 1, 1, '#1a1024'); px(c, 123, y - 3, 3, 5, '#c07a4a'); },
      [TR('burn shock break scare freeze', 'strike', 'You attacked a squirrel. In a public park. In front of a birdwatching club.'),
        TR('mind summon food', 'chaos', 'The squirrel calls in its army. They want your nuts. You do not have nuts. They do not believe you.', 'stampede2')]),
  ],
  bank: [
    DC('camera', 'the security camera', 6, 12, 16, 10, (c, t) => { const a = Math.round(Math.sin(t * 0.8) * 2); ol(c, 8 + a, 14, 12, 7, '#e8e8f0', '#5a5a66'); px(c, 18 + a, 16, 3, 3, '#2a2a34'); px(c, 6, 12, 4, 3, '#5a5a66'); if (blink(t, 1, .5)) px(c, 10 + a, 16, 1, 1, '#ff3030'); },
      [TR('break burn shock sneak water', 'strike', 'You disable the security camera. Security now thinks YOU are the robber. They are not entirely wrong.'),
        TR('see mind', 'time', 'You stare into the camera. Security stares back. A long, awkward moment.')]),
    DC('clock', 'the wall clock', 180, 22, 16, 16, (c, t) => { ol(c, 180, 22, 16, 16, '#fff8e8', '#8a6a3a'); px(c, 187, 25, 2, 6, '#1a1024'); const a = t * 0.5; line(c, 188, 30, 188 + Math.cos(a) * 5, 30 + Math.sin(a) * 5, '#c03030'); },
      [TR('stop freeze', 'time', 'You stop the bank clock. It is now 3pm forever. Nobody can leave for lunch. Including you.'),
        TR('break burn shock', 'strike', 'The antique bank clock shatters. It was a gift from the founder. His great-grandson is here. He is crying.')]),
    DC('teller', 'the teller window', 36, 66, 66, 18, (c, t) => { if (blink(t, 0.15, 0.7)) person(c, 64, 72, '#e0a070', '#3a5a8a', '#6a3a1a'); },
      [TR('break burn shock scare loud gross', 'fail', 'The teller panics and hits the lockdown button. Everyone is locked in for six hours, including you. Mission failed.', 'alarm')], ['The teller asks if you would like to open a savings account. You would not.']),
    DC('ropes', 'the velvet queue ropes', 130, 102, 34, 20, (c) => { for (const x of [132, 162]) { px(c, x, 106, 2, 16, '#d0a040'); px(c, x - 1, 104, 4, 3, '#ffd23f'); px(c, x - 2, 121, 6, 2, '#a08030'); } for (let i = 0; i < 28; i++) px(c, 134 + i, 108 + Math.round(Math.sin(i / 28 * Math.PI) * 4), 1, 2, '#a82a3a'); },
      [TR('push break lift fast grow', 'time', 'You knock over the velvet ropes. The queue collapses into anarchy. You get dragged into a line for 40 minutes.')]),
  ],
  kitchen: [
    DC('pots', 'the hanging pots', 156, 6, 46, 16, (c, t) => { px(c, 156, 6, 46, 1, '#5a5a66'); for (let i = 0; i < 4; i++) { const x = 160 + i * 11, sw = Math.round(Math.sin(t * 2 + i) * 1); px(c, x + 3 + sw, 7, 1, 4, '#5a5a66'); ol(c, x + sw, 11, 8, 7, i % 2 ? '#c87040' : '#b8b8c8'); px(c, x + 1 + sw, 12, 2, 1, '#ffffff'); } },
      [TR('push loud shock break lift', 'time', 'The pots crash down in a 90-second drum solo. Everyone stops to listen. Including you.')]),
    DC('knives', 'the knife block', 118, 82, 10, 12, (c) => { ol(c, 118, 86, 10, 8, '#8a5a2a'); for (let i = 0; i < 4; i++) px(c, 119 + i * 2, 82 + (i % 2), 1, 4, '#d8d8e0'); },
      [TR('lift push fly break shock grow', 'strike', 'You send the knives flying. One pins the sous-chef\'s hat to the wall. He is fine. He quits on the spot.')]),
    DC('extinguisher', 'the fire extinguisher', 222, 56, 8, 18, (c) => { ol(c, 222, 60, 8, 14, '#e02a2a'); px(c, 223, 61, 2, 12, '#ff6a6a'); px(c, 224, 56, 4, 4, '#2a2a34'); px(c, 222, 57, 2, 2, '#2a2a34'); },
      [TR('push lift break water freeze shock', 'win', 'The fire extinguisher bursts and foams the whole kitchen. Not elegant, but it works!', 'snow', 'extinguish'),
        TR('burn', 'fail', 'You set the fire extinguisher on fire. It explodes. The health inspector arrives and closes everything. Mission failed.', 'boom')]),
    DC('cabinets', 'the cabinets', 40, 8, 112, 30, null,
      [TR('break push lift loud shock', 'time', 'The cabinets burst open. An avalanche of plastic containers with no matching lids.'),
        TR('burn', 'strike', 'The cabinets catch fire. That was the restaurant\'s secret spice collection.')]),
  ],
  rooftop: [
    DC('laundry', 'the clothesline', 40, 68, 70, 18, (c, t) => {
      for (let x = 40; x < 110; x++) px(c, x, 70 + Math.round(Math.sin((x - 40) / 70 * Math.PI) * 3), 1, 1, '#d8d8e0');
      [['#ffffff', 46], ['#ff6fb5', 60], ['#3a86ff', 74], ['#ffd23f', 90]].forEach(([col, x], i) => { const sw = Math.round(Math.sin(t * 3 + i) * 1); ol(c, x + sw, 72, 9 + (i % 2) * 3, 10 + (i % 3) * 2, col); });
    }, [TR('burn', 'strike', 'Someone\'s laundry is now ash. Including a wedding dress. The wedding is tomorrow.'),
      TR('push fly lift grow', 'time', 'A pair of enormous underpants wraps around your face. You fight them for a while.')]),
    DC('coop', 'the pigeon coop', 118, 88, 22, 18, (c, t) => { ol(c, 118, 92, 22, 14, '#b08050', '#5a3a1a'); px(c, 116, 89, 26, 4, '#8a4a2a'); for (let i = 0; i < 3; i++) px(c, 121 + i * 6, 96, 4, 4, '#2a1a0a'); if (blink(t, 0.5, 0.5)) bird(c, 123, 96, '#9a9aaa', t); },
      [TR('break scare loud burn shock push', 'chaos', '300 pigeons escape. They have scores to settle with everyone.', 'pigeons'),
        TR('summon mind', 'chaos', 'The pigeons see you as their leader now. They will not stop following you.', 'pigeons')]),
    DC('skylight', 'the skylight', 150, 116, 30, 5, (c, t) => { ol(c, 150, 116, 30, 5, '#9ad0ff', '#5a5a66'); px(c, 152, 117, 6, 1, '#ffffff'); },
      [TR('break push grow lift', 'fail', 'You smash the skylight and fall through it into a yoga class. You stay for the whole session. Namaste. Mission failed.')]),
    DC('dish', 'the satellite dish', 30, 76, 18, 20, (c, t) => { ol(c, 32, 78, 12, 12, '#e8e8f0', '#6a6a7a'); px(c, 37, 83, 2, 2, '#6a6a7a'); px(c, 38, 90, 2, 8, '#6a6a7a'); px(c, 34, 97, 8, 2, '#6a6a7a'); },
      [TR('shock break burn', 'strike', 'You fry the satellite dish. 400 people just lost the season finale. They know where you live.'),
        TR('mind see weird', 'chaos', 'The satellite dish picks up an alien radio station. It plays smooth jazz at full volume.', 'disco')]),
  ],
  market: [
    DC('register', 'the cash register', 34, 92, 22, 14, (c, t) => { ol(c, 34, 96, 22, 10, '#5a5a66'); ol(c, 38, 92, 14, 6, '#2a2a34'); px(c, 40, 94, 10, 2, blink(t, .5, .5) ? '#40e060' : '#208040'); px(c, 36, 98, 18, 1, '#8a8a96'); },
      [TR('break burn shock', 'strike', 'The cash register explodes in a blizzard of receipts. The cashier was on her last shift before retirement.'),
        TR('luck summon', 'chaos', 'The register spits out 10,000 coupons. A coupon riot begins.', 'confetti')]),
    DC('cans', 'the tin can pyramid', 140, 98, 18, 24, (c) => { for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) ol(c, 149 - r * 2.5 + i * 5 - 2, 100 + r * 5, 5, 5, ['#e02a2a', '#3a86ff', '#ffd23f', '#40c060'][(r + i) % 4]); },
      [TR('push break lift loud fast grow', 'time', 'The tin can pyramid collapses. The clerk spent four days building it. You stay to help rebuild it. It takes a while.')]),
    DC('lobster', 'the lobster tank', 26, 44, 34, 22, (c, t) => { ol(c, 26, 44, 34, 22, '#5ab0d8', '#2a5a6a'); px(c, 28, 46, 30, 2, '#9ad8f0'); const x = 34 + Math.round(Math.sin(t * 0.8) * 6); px(c, x, 58, 8, 4, '#d83a2a'); px(c, x - 2, 57, 2, 2, '#d83a2a'); px(c, x + 8, 57, 2, 2, '#d83a2a'); for (let i = 0; i < 3; i++) px(c, 50, 60 - ((t * 10 + i * 5) % 14), 1, 1, '#ffffff'); },
      [TR('break push lift', 'chaos', 'The lobster tank shatters. Eight lobsters walk out with great dignity. They are pinching ankles.', 'flood'),
        TR('burn', 'strike', 'You cook the lobsters. In the tank. Vegetarians in aisle 3 scream.')], ['The lobsters look at you. One of them gives you a tiny salute.']),
    DC('signs', 'the aisle signs', 54, 6, 160, 10, null, [TR('break push burn', 'time', 'An aisle sign falls on your head. It says "PAIN RELIEF: AISLE 4".')]),
  ],
  beach: [
    DC('castle', 'a sandcastle', 104, 96, 18, 14, (c) => { ol(c, 106, 102, 14, 8, '#e8c878', '#a88840'); ol(c, 109, 97, 8, 6, '#e8c878', '#a88840'); px(c, 112, 93, 1, 4, '#5a3a1a'); px(c, 113, 93, 3, 2, '#ff4d5e'); px(c, 111, 106, 4, 4, '#a88840'); },
      [TR('break push water burn lift grow fast', 'strike', 'You destroy a child\'s sandcastle. A tiny architect\'s dream crumbles. The child stares at you. For a long time.')], ['The sandcastle stands strong. A child guards it fiercely.']),
    DC('boat', 'a sailboat', 140, 66, 18, 14, (c, t) => { const x = 140 + Math.round(Math.sin(t * 0.3) * 10), y = 74 + Math.round(Math.sin(t * 2) * 1); ol(c, x, y, 16, 4, '#ffffff', '#3a3a48'); px(c, x + 7, y - 10, 1, 10, '#5a3a1a'); px(c, x + 8, y - 9, 6, 8, '#ff4d5e'); px(c, x + 2, y - 7, 5, 6, '#ffffff'); },
      [TR('burn break freeze shock', 'strike', 'The sailboat sinks. The sailors wave from a floating cooler. They are fine. They are furious.'),
        TR('push grow water', 'chaos', 'The sailboat surfs a giant wave right up onto the beach.', 'wave')]),
    DC('tower', 'the lifeguard tower', 184, 62, 26, 34, (c, t) => { px(c, 186, 74, 2, 22, '#c0a070'); px(c, 206, 74, 2, 22, '#c0a070'); px(c, 186, 84, 22, 2, '#c0a070'); ol(c, 184, 70, 26, 6, '#ffffff', '#a82a3a'); for (let i = 0; i < 26; i += 6) px(c, 184 + i, 70, 3, 6, '#e23b3b'); if (blink(t, 0.3, 0.6)) person(c, 194, 62, '#c08050', '#ff4d5e', '#ffd23f'); },
      [TR('break push burn lift shock', 'strike', 'The lifeguard tower topples. The lifeguard, still holding his whistle, files a complaint mid-air.')]),
    DC('umbrella', 'a beach umbrella', 66, 84, 22, 26, (c, t) => { px(c, 76, 88, 1, 22, '#8a8a96'); for (let i = 0; i < 22; i += 4) px(c, 66 + i, 84 + Math.abs(11 - i) / 4, 4, 4, (i / 4) % 2 ? '#3a86ff' : '#ffffff'); },
      [TR('push fly lift grow', 'time', 'The beach umbrella takes off like a helicopter, with you hanging from it.'),
        TR('burn break', 'strike', 'You destroy a beach umbrella. A sunburnt tourist screams at you in four languages.')]),
  ],
  lab: [
    DC('monitors', 'the main computer', 148, 26, 90, 26, null,
      [TR('shock break water burn gross', 'fail', 'The main computer fries. Twenty years of research: gone. Including the cure for hiccups. Mission failed.', 'dark'),
        TR('mind see', 'chaos', 'You read the computer\'s mind. It has seen things. It reboots in shame.', 'alarm')]),
    DC('hamster', 'the lab hamster', 150, 82, 22, 16, (c, t) => { ol(c, 150, 84, 22, 14, '#d8f0ff', '#6a8a9a'); const a = t * 8; for (let i = 0; i < 6; i++) px(c, 161 + Math.cos(a + i) * 5, 91 + Math.sin(a + i) * 5, 1, 1, '#8a8a96'); px(c, 159, 92, 4, 3, '#e0a060'); },
      [TR('shock grow mind weird transform', 'chaos', 'The lab hamster absorbs your power and becomes self-aware. It leaves to start a podcast.', 'stampede2'),
        TR('burn break freeze', 'strike', 'You hurt the lab hamster. Its name was Professor Nibbles. Everyone loved him.')]),
    DC('lever', 'the DO NOT TOUCH lever', 196, 58, 14, 18, (c, t) => { ol(c, 196, 64, 14, 12, '#ffd23f', '#1a1024'); for (let i = 0; i < 14; i += 4) px(c, 196 + i, 74, 2, 2, '#1a1024'); px(c, 202, 58, 2, 8, '#5a5a66'); px(c, 201, 56, 4, 3, '#e02a2a'); },
      [TR('lift push break fast shock grow summon fly', 'fail', 'You pulled the DO NOT TOUCH lever. The lab self-destruct countdown begins. Everyone evacuates, including the problem. Mission failed.', 'alarm')], ['The lever says DO NOT TOUCH. You respect that. Barely.']),
    DC('shower', 'the emergency shower', 2, 70, 12, 50, (c, t) => { px(c, 6, 70, 2, 50, '#5a5a66'); ol(c, 2, 70, 10, 4, '#3fa83a'); px(c, 9, 92, 4, 2, '#e02a2a'); },
      [TR('water push lift break shock', 'time', 'You trigger the emergency shower. You are now extremely clean, and extremely late.')]),
  ],
  museum: [
    DC('painting', 'the masterpiece', 16, 18, 30, 22, (c) => { },
      [TR('burn break gross water sticky shock', 'fail', 'You damaged a priceless masterpiece. The bill arrives before the dust settles. Mission failed. You are now in debt for 400 years.'),
        TR('weird transform plant', 'strike', 'The masterpiece now has a mustache. Art critics are weeping. One of them is fainting.')], ['You study the painting. It studies you back. Neither of you is impressed.']),
    DC('vase', 'the ancient vase', 196, 54, 14, 22, (c) => { ol(c, 194, 70, 18, 6, '#e8dcc0', '#8a6a4a'); ol(c, 198, 56, 10, 14, '#4a7ad8', '#1a2a6a'); px(c, 199, 60, 8, 2, '#ffffff'); px(c, 200, 54, 6, 3, '#4a7ad8'); },
      [TR('break push lift shock loud grow fast', 'strike', 'The ancient vase shatters. The curator screams. First in English, then in ancient Greek.')]),
    DC('sensor', 'the motion sensor', 234, 28, 10, 8, (c, t) => { ol(c, 234, 28, 10, 8, '#e8e8f0', '#5a5a66'); px(c, 238, 31, 2, 2, blink(t, 1.5, .2) ? '#ff3030' : '#5a1010'); },
      [TR('sneak fast fly lift push break', 'time', 'The motion sensor beeps. A guard makes you sign the guestbook. Twice. In cursive.')]),
    DC('bench', 'the museum bench', 100, 104, 40, 10, (c, t) => { ol(c, 100, 104, 40, 5, '#8a5a2a'); px(c, 104, 109, 3, 13, '#5a3a1a'); px(c, 133, 109, 3, 13, '#5a3a1a'); if (blink(t, 0.1, 0.5)) { person(c, 112, 92, '#e0b090', '#7a7a8a', '#dcdcdc'); px(c, 110, 101, 10, 4, '#7a7a8a'); } },
      [TR('burn break shock scare push', 'strike', 'An elderly art lover was napping on that bench. Was.')]),
  ],
  party: [
    DC('dj', 'the DJ booth', 196, 58, 50, 26, (c, t) => {
      ol(c, 196, 68, 50, 16, '#2a2a34'); px(c, 198, 70, 46, 2, '#5a5a66'); for (const x of [204, 226]) { ol(c, x, 66, 12, 4, '#3a3a48'); px(c, x + 5, 67, 2, 2, '#e0e0e0'); }
      person(c, 218, 56 + (blink(t, 2, .5) ? 1 : 0), '#c08050', '#ff4fd8', '#1a1024'); px(c, 216, 56, 9, 2, '#1a1024');
    }, [TR('break burn shock water', 'fail', 'You destroy the DJ booth. The music stops. The party dies. Everyone blames you, because it was you. Mission failed.', 'dark'),
      TR('loud weird light', 'chaos', 'The DJ drops the hardest beat in history. The floor bounces. Nobody can think straight.', 'disco')]),
    DC('punch', 'the punch bowl', 4, 80, 24, 12, (c, t) => { ol(c, 2, 88, 28, 4, '#ffffff', '#8a8a96'); px(c, 4, 92, 2, 30, '#8a8a96'); px(c, 26, 92, 2, 30, '#8a8a96'); ol(c, 8, 82, 16, 7, '#ff6fb5', '#8a2a5a'); px(c, 10, 83, 12, 2, '#ffaad8'); },
      [TR('gross sticky food burn weird', 'strike', 'You spike the punch with your power. Grandma has a very interesting night. So does the priest.'),
        TR('freeze', 'chaos', 'The punch bowl becomes a slushie volcano.', 'snow')], ['You pour yourself some punch. Refreshing. Unproductive.']),
    DC('photobooth', 'the photo booth', 84, 56, 24, 30, (c, t) => { ol(c, 84, 56, 24, 30, '#ffd23f', '#8a6a1a'); px(c, 88, 60, 16, 20, '#2a1a4a'); for (let i = 0; i < 16; i += 4) px(c, 88 + i, 60, 2, 20, '#ff4d5e'); if (blink(t, .35, .08)) { c.globalAlpha = .7; px(c, 84, 56, 24, 30, '#ffffff'); c.globalAlpha = 1; } },
      [TR('break burn shock', 'strike', 'You wreck the photo booth. Inside, a couple was mid-kiss. They are now mid-yelling.'),
        TR('light see', 'time', 'The photo booth blinds you with 400 flashes. You see spots for a while.')]),
    DC('streamers', 'the streamers', 0, 0, 256, 16, null, [TR('burn', 'fail', 'The streamers catch fire. The fire spreads across the ceiling like a fuse. Everybody evacuates. Mission failed.', 'heat'), TR('sticky plant', 'time', 'You get tangled in the streamers. You look festive, but stuck.')]),
  ],
  zoo: [
    DC('giraffe', 'the giraffe', 196, 24, 20, 46, (c, t) => {
      const b = Math.round(Math.sin(t * 0.9) * 2); for (let y = 34; y < 70; y += 2) px(c, 204 + (y > 50 ? 0 : 0), y, 5, 2, (y / 2) % 3 ? '#f0c040' : '#a86a20');
      ol(c, 200 + b, 26, 12, 8, '#f0c040', '#6a4a10'); px(c, 209 + b, 28, 1, 1, '#1a1024'); px(c, 202 + b, 23, 1, 3, '#6a4a10'); px(c, 206 + b, 23, 1, 3, '#6a4a10'); px(c, 211 + b, 31, 2, 1, '#e07a7a');
    }, [TR('burn shock break scare freeze gross', 'fail', 'You attacked a giraffe. In front of a school trip. You are banned from the zoo for life. Mission failed.'),
      TR('grow', 'chaos', 'The giraffe is now taller than the clouds. It is very confused. So is air traffic control.', 'quake')], ['The giraffe licks your face. Gross. Unhelpful.']),
    DC('mapsign', 'the zoo map', 106, 60, 20, 22, (c) => { px(c, 115, 72, 2, 18, '#5a3a1a'); ol(c, 106, 60, 20, 14, '#7ac25a', '#2a5a2a'); px(c, 109, 63, 6, 3, '#3a86ff'); px(c, 117, 64, 5, 5, '#c08040'); px(c, 110, 68, 10, 1, '#ffffff'); },
      [TR('weird mind transform', 'time', 'You rewrite the zoo map. Now everyone is lost, including you. Especially you.'),
        TR('break burn', 'strike', 'You destroy the zoo map. A family of six walks into the reptile house by mistake.')]),
    DC('monkey', 'the monkey', 136, 40, 16, 16, (c, t) => { const s = Math.round(Math.sin(t * 2) * 4); px(c, 140 + s, 40, 1, 6, '#6a4a2a'); px(c, 138 + s, 46, 6, 5, '#8a5a3a'); px(c, 139 + s, 47, 4, 3, '#e0b090'); px(c, 139 + s, 48, 1, 1, '#1a1024'); px(c, 142 + s, 48, 1, 1, '#1a1024'); },
      [TR('burn shock break freeze scare', 'strike', 'You attack a monkey. It throws something back at you. You know what it is.'),
        TR('mind summon food luck', 'chaos', 'The monkey gathers its friends. They steal everybody\'s sunglasses.', 'stampede2')]),
  ],
  office: [
    DC('cooler', 'the water cooler', 22, 92, 10, 30, (c, t) => { ol(c, 22, 104, 10, 18, '#e8e8f0', '#6a6a7a'); ol(c, 23, 92, 8, 12, '#9ad8ff', '#3a7aaa'); px(c, 25, 98 - ((t * 4) % 6), 1, 1, '#ffffff'); },
      [TR('break push lift water', 'time', 'The water cooler floods the floor. Office gossip floods in with it. You get stuck in a conversation about Kevin.')]),
    DC('printer', 'the printer', 136, 62, 20, 12, (c, t) => { ol(c, 136, 64, 20, 10, '#d8d8e0', '#5a5a66'); px(c, 140, 62, 12, 3, '#ffffff'); px(c, 152, 67, 2, 2, blink(t, 1, .5) ? '#ff3030' : '#5a1010'); },
      [TR('shock break mind see', 'chaos', 'The printer jams forever, then starts printing everybody\'s browser history.', 'confetti'),
        TR('burn', 'strike', 'The printer catches fire. Honestly, everybody hated it. But still. Property damage.')], ['The printer says PC LOAD LETTER. Nobody knows what that means.']),
    DC('ceo', 'the CEO\'s office', 224, 18, 30, 40, (c, t) => { ol(c, 224, 18, 30, 40, '#8a6a4a', '#3a2a1a'); px(c, 230, 24, 18, 12, '#9ad0ff'); px(c, 232, 26, 4, 8, '#ffffff'); if (blink(t, 0.2, 0.5)) { c.globalAlpha = .7; bmp(c, ['zz.', '..z'], 240, 28, { z: '#1a1024' }); c.globalAlpha = 1; } px(c, 248, 40, 2, 2, '#ffd23f'); },
      [TR('loud scare break shock burn push', 'fail', 'You wake up the CEO from his nap. Everyone is fired, including the problem you were solving, and you. Mission failed.')], ['The CEO is napping. Better not.']),
    DC('ficus', 'the office plant', 50, 92, 12, 30, (c, t) => { ol(c, 52, 112, 8, 10, '#c0603a'); for (let i = 0; i < 6; i++) px(c, 50 + (i % 3) * 4, 94 + i * 3, 5, 3, i % 2 ? '#3fa83a' : '#2a8a2a'); },
      [TR('plant grow', 'chaos', 'The office ficus takes over the entire floor. HR sends a memo. The memo is eaten by the ficus.', 'vines'),
        TR('burn freeze', 'strike', 'You killed Linda\'s ficus. Linda has had that ficus for 11 years.')]),
  ],
  sewer: [
    DC('valve', 'the gas valve', 8, 36, 16, 16, (c, t) => { px(c, 0, 42, 30, 4, '#6a6a5a'); ol(c, 10, 36, 12, 12, '#e02a2a', '#5a0a0a'); px(c, 15, 38, 2, 8, '#ff6a6a'); px(c, 12, 41, 8, 2, '#ff6a6a'); steam(c, 26, 42, t, 2); },
      [TR('burn shock', 'fail', 'The sewer gas ignites. FWOOOM. You survive, but without eyebrows, and the whole tunnel is sealed off. Mission failed.', 'boom'),
        TR('break push lift', 'chaos', 'The valve bursts and a cloud of mystery gas fills the tunnel.', 'gas')]),
    DC('rathole', 'a rat hole', 58, 104, 12, 8, (c, t) => { px(c, 58, 104, 12, 8, '#1a1a14'); px(c, 59, 103, 10, 1, '#1a1a14'); if (blink(t, .4, .5)) { px(c, 61, 107, 1, 1, '#ff3030'); px(c, 65, 107, 1, 1, '#ff3030'); } },
      [TR('summon scare loud food mind', 'chaos', 'A parade of rats storms out. They are wearing tiny hats. They will not leave.', 'stampede2'),
        TR('water burn freeze', 'strike', 'You flooded a rat family\'s home. The rats were tenants. They had a lease.')]),
    DC('graffiti', 'the graffiti', 150, 54, 44, 22, (c, t) => { bmp(c, ['..#####..', '.#.....#.', '#..#.#..#', '#.......#', '#.#...#.#', '#..###..#', '.#.....#.', '..#####..'], 152, 56, { '#': '#ff4fd8' }); for (let i = 0; i < 4; i++) px(c, 155 + i * 2, 64 + i, 1, 4 + i, '#ff4fd8'); bmp(c, ['#...#.###.#....#....', '#...#.#...#....#....', '#.#.#.##..#....#....', '##.##.#...#....#....', '#...#.###.###..###..'], 166, 60, { '#': '#5cf2ff' }); px(c, 186, 60, 2, 3, '#ffe066'); px(c, 186, 64, 2, 1, '#ffe066'); },
      [TR('weird mind light', 'time', 'You read the graffiti. It is a riddle. You cannot stop thinking about it.'),
        TR('water heal', 'time', 'You clean the graffiti. Underneath it there is more graffiti. It says "nice try".')]),
    DC('eyes', 'something in the dark', 210, 60, 30, 14, (c, t) => { if (blink(t, .23, .6)) { px(c, 216, 66, 3, 2, '#ffe066'); px(c, 224, 66, 3, 2, '#ffe066'); } if (blink(t, .17, .4)) { px(c, 230, 62, 2, 2, '#7dff7a'); px(c, 235, 62, 2, 2, '#7dff7a'); } },
      [TR('light see', 'chaos', 'You shine a light into the dark. Eleven pairs of eyes blink back. Then they all come out.', 'stampede2'),
        TR('scare loud burn shock break', 'time', 'Whatever lives in the dark throws a boot at you. Then a second boot.')]),
  ],
};

// ---------- ambient life (not clickable) ----------
const AMB = {
  street(c, t) { for (let i = 0; i < 3; i++) { const x = ((t * 12 + i * 70) % (W + 40)) - 20; bird(c, x, 20 + i * 6 + Math.round(Math.sin(t + i) * 2), '#2a3a5a', t + i); } const cx = ((t * 60) % 900) - 120; if (cx > -40 && cx < W + 40) { ol(c, cx, 128, 30, 8, '#3a86ff'); px(c, cx + 6, 125, 16, 4, '#3a86ff'); px(c, cx + 8, 126, 5, 2, '#bfe6ff'); px(c, cx + 15, 126, 5, 2, '#bfe6ff'); px(c, cx + 4, 135, 5, 4, '#1a1a1a'); px(c, cx + 21, 135, 5, 4, '#1a1a1a'); } },
  night(c, t) { const k = (t * 0.4) % 6; if (k < 1) { for (let i = 0; i < 8; i++) px(c, 40 + k * 120 - i * 2, 10 + k * 30 - i, 1, 1, i ? '#9a9acc' : '#ffffff'); } for (let i = 0; i < 2; i++) { const x = ((t * 18 + i * 120) % (W + 30)) - 15, y = 30 + Math.sin(t * 2 + i) * 6; px(c, x, y, 3, 2, '#0a0a14'); px(c, x - 2, y - (Math.sin(t * 16) > 0 ? 1 : -1), 2, 1, '#0a0a14'); px(c, x + 3, y - (Math.sin(t * 16) > 0 ? 1 : -1), 2, 1, '#0a0a14'); } },
  park(c, t) { for (let i = 0; i < 4; i++) { const x = (i * 67 + Math.sin(t * 0.7 + i) * 20 + t * 4) % W, y = 96 + Math.sin(t * 1.3 + i * 2) * 8; px(c, x, y, 1, 1, '#1a1024'); const f = Math.sin(t * 18 + i) > 0; px(c, x - 1, y - (f ? 1 : 0), 1, 1, ['#ffe066', '#ff6fb5', '#ffffff', '#9ad0ff'][i]); px(c, x + 1, y - (f ? 1 : 0), 1, 1, ['#ffe066', '#ff6fb5', '#ffffff', '#9ad0ff'][i]); } for (let i = 0; i < 2; i++) bird(c, ((t * 10 + i * 130) % (W + 20)) - 10, 18 + i * 9, '#3a4a6a', t + i); },
  bank(c, t) { for (let i = 0; i < 10; i++) { c.globalAlpha = 0.35 + 0.3 * Math.sin(t + i); px(c, (hash(i) * W + Math.sin(t * 0.3 + i) * 6) | 0, (20 + hash(i + 3) * 80 + Math.sin(t * 0.2 + i) * 4) | 0, 1, 1, '#fff4c0'); } c.globalAlpha = 1; },
  kitchen(c, t) { steam(c, 18, 92, t, 3); steam(c, 186, 80, t + 1, 2); const x = 130 + Math.sin(t * 3) * 30, y = 50 + Math.sin(t * 5.3) * 12; px(c, x, y, 1, 1, '#1a1024'); if (Math.sin(t * 40) > 0) px(c, x - 1, y - 1, 3, 1, 'rgba(255,255,255,.7)'); },
  rooftop(c, t) { const hx = ((t * 20) % (W + 80)) - 40; if (hx < W + 20) { ol(c, hx, 22, 16, 7, '#3a3a48'); px(c, hx + 10, 23, 4, 3, '#9ad0ff'); px(c, hx - 8, 24, 10, 2, '#3a3a48'); px(c, hx - 4 + (Math.sin(t * 40) > 0 ? 0 : 8), 20, 12, 1, '#5a5a66'); if (blink(t, 2, .3)) px(c, hx - 8, 24, 1, 1, '#ff3030'); } for (let i = 0; i < 2; i++) bird(c, ((t * 14 + i * 100) % (W + 20)) - 10, 40 + i * 8, '#2a1a3a', t + i); },
  market(c, t) { if (blink(t, 0.33, 0.05)) { c.globalAlpha = 0.15; px(c, 0, 0, W, 50, '#000000'); c.globalAlpha = 1; } const x = ((t * 16) % (W + 60)) - 30; person(c, x, 86, '#e0b090', '#7a5ad8', '#3a2a1a'); px(c, x - 1, 95, 7, 5, '#3a3a48'); },
  beach(c, t) { for (let i = 0; i < 18; i++) px(c, ((i * 17 + t * 6) % W) | 0, 92 + Math.round(Math.sin(t * 2 + i) * 1), 6, 1, '#ffffff'); for (let i = 0; i < 2; i++) bird(c, ((t * 16 + i * 120) % (W + 20)) - 10, 30 + i * 10, '#ffffff', t + i); const cx = 40 + Math.sin(t * 0.5) * 30; px(c, cx, 112, 5, 3, '#e24a2a'); px(c, cx - 1, 110, 1, 2, '#e24a2a'); px(c, cx + 5, 110, 1, 2, '#e24a2a'); },
  lab(c, t) { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) px(c, 30 + i * 30 + j * 2, 70 - ((t * 12 + j * 9 + i * 5) % 40), 1, 1, '#ffffff'); for (let i = 0; i < 6; i++) px(c, 150 + i * 6, 58, 2, 2, blink(t + i * 0.3, 1.2, .5) ? ['#ff3030', '#40e060', '#ffd23f'][i % 3] : '#1a2a2a'); },
  museum(c, t) { for (let i = 0; i < 8; i++) { c.globalAlpha = 0.4; px(c, (hash(i) * W + Math.sin(t * 0.2 + i) * 8) | 0, (20 + ((t * 2 + hash(i + 5) * 90) % 90)) | 0, 1, 1, '#ffe8c0'); } c.globalAlpha = 1; },
  party(c, t) { for (let i = 0; i < 3; i++) { c.globalAlpha = 0.12; const a = t * 0.8 + i * 2.1; c.fillStyle = ['#ff4fd8', '#5cf2ff', '#ffe066'][i]; c.beginPath(); c.moveTo(128, 18); c.lineTo(128 + Math.cos(a) * 200 - 20, 144); c.lineTo(128 + Math.cos(a) * 200 + 20, 144); c.fill(); } c.globalAlpha = 1; for (let i = 0; i < 14; i++) px(c, (i * 19 + Math.sin(t + i) * 4) % W, (t * 20 + i * 11) % 120, 2, 1, ['#ff4fd8', '#5cf2ff', '#ffe066', '#7dff7a'][i % 4]); },
  zoo(c, t) { for (let i = 0; i < 3; i++) bird(c, ((t * 9 + i * 90) % (W + 20)) - 10, 14 + i * 7, '#2a3a5a', t + i); for (let i = 0; i < 3; i++) { const x = (i * 80 + t * 5) % W, y = 100 + Math.sin(t * 1.5 + i) * 6; px(c, x, y, 1, 1, '#ffe066'); } },
  office(c, t) { for (let i = 0; i < 4; i++) px(c, 20 + i * 64 + 18, 74, 6, 4, blink(t + i, .5, .7) ? '#7ad8ff' : '#3a6a8a'); const k = (t * 0.25) % 3; if (k < 1) { const x = 60 + k * 140, y = 40 + Math.sin(k * 9) * 10; px(c, x, y, 4, 3, '#ffffff'); px(c, x, y + 3, 4, 1, '#c8c8d0'); } },
  sewer(c, t) { for (let i = 0; i < 4; i++) { const k = ((t * 0.7 + i * 0.27) % 1); px(c, 30 + i * 60, 14 + k * (GY - 14), 1, 2, '#9ad870'); } for (let i = 0; i < 3; i++) { const x = 100 + Math.sin(t * 4 + i) * 40, y = 90 + Math.sin(t * 6.1 + i * 2) * 10; px(c, x, y, 1, 1, '#1a1a14'); } },
};
function drawAmbient(c, bg, t) { const f = AMB[bg]; if (f) f(c, t); }

// ---------- scene lighting: colour grade + vignette ----------
const GRADE = {
  street: ['rgba(255,220,160,.06)', 0.22], night: ['rgba(40,40,140,.16)', 0.5], park: ['rgba(255,240,170,.06)', 0.18], bank: ['rgba(255,210,140,.08)', 0.3],
  kitchen: ['rgba(255,230,180,.06)', 0.25], rooftop: ['rgba(255,120,80,.10)', 0.35], market: ['rgba(200,255,220,.05)', 0.22], beach: ['rgba(255,230,150,.08)', 0.16],
  lab: ['rgba(80,255,200,.07)', 0.38], museum: ['rgba(255,180,120,.08)', 0.38], party: ['rgba(255,80,200,.09)', 0.4], zoo: ['rgba(255,240,170,.06)', 0.18],
  office: ['rgba(200,230,255,.06)', 0.25], sewer: ['rgba(60,120,40,.14)', 0.6],
};
let VIGN = null;
function drawGrade(c, bg) {
  const g = GRADE[bg] || ['rgba(0,0,0,0)', 0.25];
  if (!VIGN && typeof document !== 'undefined') {
    VIGN = document.createElement('canvas'); VIGN.width = W; VIGN.height = H; const v = VIGN.getContext('2d');
    const r = v.createRadialGradient(W / 2, H * 0.5, H * 0.55, W / 2, H * 0.5, W * 0.66); r.addColorStop(0, 'rgba(14,6,34,0)'); r.addColorStop(0.6, 'rgba(14,6,34,0.35)'); r.addColorStop(1, 'rgba(14,6,34,1)');
    v.fillStyle = r; v.fillRect(0, 0, W, H);
  }
  c.fillStyle = g[0]; c.fillRect(0, 0, W, H);
  if (VIGN) { c.globalAlpha = g[1]; c.drawImage(VIGN, 0, 0); c.globalAlpha = 1; }
}
