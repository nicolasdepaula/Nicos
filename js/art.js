// ============================================================
//  SUPER RANDOM — pixel art: characters, objects, backgrounds
//  Everything is drawn with rectangles at 256x144 and scaled up.
// ============================================================
const W = 256, H = 144, GY = 124;
const px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function bmp(c, rows, x, y, pal) { // rows of chars; pal maps char->color
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
    const k = rows[j][i]; if (pal[k]) px(c, x + i, y + j, 1, 1, pal[k]);
  }
}
const rnd = a => a[Math.floor(Math.random() * a.length)];
function shade(hex, f) {
  let n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const m = v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return '#' + ((1 << 24) + (m(r) << 16) + (m(g) << 8) + m(b)).toString(16).slice(1);
}

// ---------- customization options ----------
const OPT = {
  body: ['average', 'skinny', 'buff', 'round', 'tiny'],
  hair: ['short', 'spiky', 'mohawk', 'afro', 'long', 'bowl', 'ponytail', 'bun', 'quiff', 'bald'],
  hairC: ['#1d1a1a', '#5b3a1e', '#e8c15a', '#c4561f', '#9a9a9a', '#f2f2f2', '#ff6fb5', '#3d7bff', '#37c35b', '#8f4bd6'],
  eye: ['#5a3a1a', '#2f7de1', '#2fa24a', '#7d8a93', '#d99a1e', '#d6262e', '#8b3fd9'],
  skin: ['#ffe0c2', '#f1c27d', '#d9a066', '#b07040', '#7a4a2a', '#4a2c1a', '#8fd16a', '#8ab4ff'],
  shirt: ['#e23b3b', '#2f7de1', '#2fa24a', '#f5c400', '#ff8a1e', '#8f4bd6', '#f2f2f2', '#333333', '#ff6fb5', '#1fb5a8'],
  pants: ['#2a4d8f', '#333333', '#6b4a2a', '#4f6b3a', '#8a8a8a', '#7a1f3a'],
  civMask: ['none', 'bag', 'sock', 'ski', 'groucho', 'undies', 'lucha', 'pumpkin', 'bucket', 'cereal', 'shades', 'fishbowl'],
  cosMask: ['domino', 'cowl', 'helmet', 'bandana', 'lucha', 'none', 'bag', 'sock', 'ski', 'groucho', 'undies', 'pumpkin', 'bucket', 'cereal', 'shades', 'fishbowl'],
  suit: ['spandex', 'armor', 'tracksuit', 'onesie'],
  cape: ['none', 'short', 'long', 'tattered'],
  belt: ['utility', 'champion', 'none'],
  emblem: ['bolt', 'star', 'skull', 'heart', 'chili', 'eye', 'none'],
  extra: ['none', 'spikes', 'monocle', 'goggles', 'goatee', 'antenna'],
  costumeC: ['#e23b3b', '#2f7de1', '#2fa24a', '#f5c400', '#ff8a1e', '#8f4bd6', '#f2f2f2', '#1d1d1d', '#ff6fb5', '#1fb5a8', '#7a1f3a', '#c0c0c0'],
};
const LABEL = {
  bag: 'Paper bag', sock: 'Sock', ski: 'Ski mask', groucho: 'Fake nose', undies: 'Undies on head', lucha: 'Luchador', pumpkin: 'Pumpkin',
  bucket: 'Bucket', cereal: 'Cereal box', shades: 'Shades', fishbowl: 'Fishbowl', domino: 'Domino', cowl: 'Cowl', helmet: 'Helmet', bandana: 'Bandana', none: 'None',
  spikes: 'Shoulder spikes', monocle: 'Evil monocle', goggles: 'Goggles', goatee: 'Evil goatee', antenna: 'Antenna',
};

const BODY = {
  average: { tw: 8, th: 8, lh: 6, aw: 2 }, skinny: { tw: 6, th: 9, lh: 7, aw: 2 }, buff: { tw: 12, th: 8, lh: 6, aw: 3 },
  round: { tw: 12, th: 8, lh: 5, aw: 2, belly: 1 }, tiny: { tw: 7, th: 6, lh: 4, aw: 2 },
};
const EMB = {
  bolt: ['..#', '.##', '##.', '#..'], star: ['.#.', '###', '.#.', '#.#'], skull: ['###', '#.#', '###', '.#.'],
  heart: ['#.#', '###', '.#.'], chili: ['..#', '.##', '##.'], eye: ['###', '#.#', '###'],
};
const FULLMASK = { bag: 1, pumpkin: 1, helmet: 1, cereal: 1, sock: 1, ski: 1, lucha: 1, fishbowl: 0 };

// Character drawer, feet at (0,0), facing right. L = look, o = {pose,t}
function drawChar(c, L, o = {}) {
  const b = BODY[L.body] || BODY.average, pose = o.pose || 'idle', t = o.t || 0;
  const { tw, th, lh, aw } = b, hw = tw / 2;
  const y0 = -(lh + th), hy = y0 - 9 + (pose === 'sad' ? 1 : 0);
  const cos = L.outfit === 'costume' && L.cos ? L.cos : null;
  const skin = L.skin || '#f1c27d';
  let shirt = L.shirt || '#e23b3b', pants = L.pants || '#2a4d8f', shoes = L.shoes || '#222', hand = skin;
  if (cos) {
    shirt = cos.c1; pants = cos.suit === 'armor' ? cos.c2 : cos.c1; shoes = cos.suit === 'tracksuit' ? '#eeeeee' : cos.c2;
    hand = cos.suit === 'tracksuit' ? skin : cos.c2;
    if (cos.suit === 'onesie') { shoes = cos.c1; hand = cos.c1; }
  }
  let sleeve = shirt;
  if (L.pat === 'labcoat') sleeve = '#f4f4f4';
  if (L.pat === 'bare') { shirt = skin; sleeve = skin; }
  const mask = cos ? cos.mask : (L.mask || 'none');
  const hairC = L.hairC || '#1d1a1a';
  const hideHair = FULLMASK[mask] || mask === 'cowl' || (cos && cos.suit === 'onesie');

  // cape (behind)
  if (cos && cos.cape && cos.cape !== 'none') {
    const len = cos.cape === 'short' ? th : th + lh - 1, sw = Math.sin(t * 3) * 1.5;
    for (let j = 0; j < len; j++) {
      const wv = hw + 1 + Math.floor(j / 3), off = -Math.round(sw * j / len) - 1;
      px(c, -wv + off, y0 + j, wv * 2, 1, j % 4 === 3 ? shade(cos.capeC, -0.15) : cos.capeC);
    }
    if (cos.cape === 'tattered') for (let i = -hw - 3; i < hw + 3; i += 2) px(c, i - 1, y0 + len, 1, 2, cos.capeC);
  }
  // hair behind head
  if (!hideHair) {
    if (L.hair === 'afro') px(c, -7, hy - 4, 14, 12, hairC);
    if (L.hair === 'long') px(c, -6, hy, 12, 13, hairC);
    if (L.hair === 'ponytail') px(c, -8, hy + 2, 3, 8, hairC);
  }
  if (L.hat === 'veil') px(c, -6, hy - 1, 12, 16, '#f4f4f4');
  // legs
  const lw = Math.max(2, Math.floor(hw) - 1);
  px(c, -hw + 1, -lh, lw, lh, pants); px(c, hw - 1 - lw, -lh, lw, lh, pants);
  px(c, -hw, -1, lw + 1, 1, shoes); px(c, hw - 1 - lw, -1, lw + 1, 1, shoes);
  if (cos && cos.suit === 'tracksuit') { px(c, -hw + 1, -lh, 1, lh - 1, cos.c2); px(c, hw - 2, -lh, 1, lh - 1, cos.c2); }
  // torso
  px(c, -hw, y0, tw, th, shirt);
  if (b.belly) px(c, -hw - 1, y0 + 3, tw + 2, th - 3, shirt);
  if (L.pat === 'stripes') for (let j = 1; j < th; j += 2) px(c, -hw - (b.belly && j > 2 ? 1 : 0), y0 + j, tw + (b.belly && j > 2 ? 2 : 0), 1, L.pc || '#111');
  if (L.pat === 'hawaii') for (let j = 0; j < th; j += 2) px(c, -hw + ((j * 3) % 5), y0 + j, 1, 1, L.pc || '#ffe066'), px(c, -hw + ((j * 5 + 3) % tw), y0 + j + 1, 1, 1, L.pc2 || '#ff6fb5');
  if (L.pat === 'labcoat') { px(c, -hw - 1, y0, 3, th + 3, '#f4f4f4'); px(c, hw - 2, y0, 3, th + 3, '#f4f4f4'); }
  if (L.pat === 'suit') { px(c, -1, y0, 2, th - 1, '#f4f4f4'); px(c, 0, y0 + 1, 1, th - 3, L.pc || '#d6262e'); }
  if (L.pat === 'vest') { px(c, -hw, y0 + 3, tw, 1, '#f5f500'); }
  if (L.pat === 'sash') for (let j = 0; j < th; j++) px(c, -hw + Math.round(j * tw / th), y0 + j, 2, 1, L.pc || '#d6262e');
  if (L.pat === 'dress') px(c, -hw - 2, -lh - 1, tw + 4, lh - 1, shirt);
  if (L.pat === 'bare') px(c, -hw, -lh - 2, tw, 3, L.pc || '#d6262e');
  if (cos) {
    if (cos.suit === 'armor') { px(c, -hw, y0 + 2, tw, 1, shade(cos.c1, -0.3)); px(c, -hw, y0 + 5, tw, 1, shade(cos.c1, -0.3)); }
    if (cos.suit === 'tracksuit') px(c, -1, y0, 2, th, '#eeeeee');
    if (cos.suit === 'onesie') px(c, -2, y0 + 3, 4, 4, cos.c2);
    if (cos.briefs) { px(c, -hw, -lh - 2, tw, 3, cos.briefsC); px(c, -1, -lh, 2, 1, cos.briefsC); }
    if (cos.belt === 'utility') { px(c, -hw, -lh - 3, tw, 1, '#6b4a2a'); for (let i = -hw; i < hw; i += 2) px(c, i, -lh - 3, 1, 1, '#f5c400'); }
    if (cos.belt === 'champion') { px(c, -hw - (b.belly ? 1 : 0), -lh - 3, tw + (b.belly ? 2 : 0), 2, '#f5c400'); px(c, -2, -lh - 4, 4, 3, '#ffe066'); }
    if (cos.emblem && EMB[cos.emblem]) bmp(c, EMB[cos.emblem], -1, y0 + 1, { '#': cos.emblem === 'chili' ? '#ff2a2a' : cos.c2 });
    if (cos.extra === 'spikes') { px(c, -hw - 3, y0 - 1, 4, 3, '#8a8a8a'); px(c, hw - 1, y0 - 1, 4, 3, '#8a8a8a'); px(c, -hw - 4, y0 - 3, 1, 2, '#d0d0d0'); px(c, hw + 3, y0 - 3, 1, 2, '#d0d0d0'); }
  }
  // arms
  const ax = -hw - aw - (b.belly ? 1 : 0), bx = hw + (b.belly ? 1 : 0);
  const arm = (x, y, w, h) => px(c, x, y, w, h, sleeve);
  if (pose === 'win') {
    arm(ax, y0 - 6, aw, 7); px(c, ax, y0 - 8, aw, 2, hand);
    arm(bx, y0 - 6, aw, 7); px(c, bx, y0 - 8, aw, 2, hand);
  } else {
    arm(ax, y0 + 1, aw, th - 2); px(c, ax, y0 + th - 1, aw, 2, hand);
    if (pose === 'cast') { arm(bx, y0 + 1, 6, aw); px(c, bx + 6, y0, 2, aw + 1, hand); }
    else { arm(bx, y0 + 1, aw, th - 2); px(c, bx, y0 + th - 1, aw, 2, hand); }
  }
  // held item (right hand)
  const hx = bx, hY = y0 + th;
  if (pose !== 'cast' && pose !== 'win') {
    if (L.held === 'sack') { px(c, hx, hY - 1, 6, 6, '#a0784a'); px(c, hx + 1, hY - 2, 4, 1, '#7a5a34'); px(c, hx + 2, hY + 1, 2, 2, '#f5c400'); }
    if (L.held === 'cane') px(c, hx + 1, hY - 2, 1, lh + 2, '#6b4a2a'), px(c, hx + 1, hY - 2, 3, 1, '#6b4a2a');
    if (L.held === 'camera') px(c, hx - 1, y0 + 2, 4, 3, '#333'), px(c, hx, y0 + 3, 1, 1, '#9ad0ff');
    if (L.held === 'brief') px(c, hx, hY, 5, 4, '#6b4a2a'), px(c, hx + 1, hY - 1, 3, 1, '#3a2a1a');
    if (L.held === 'phone') px(c, hx, y0 + 3, 2, 3, '#222');
    if (L.held === 'mic') px(c, hx + 1, y0 + 1, 1, 4, '#555'), px(c, hx, y0, 3, 2, '#222');
    if (L.held === 'pie') px(c, hx - 1, y0 + 3, 6, 2, '#e8c15a'), px(c, hx - 1, y0 + 2, 6, 1, '#ffffff');
  }
  // head
  px(c, -5, hy, 10, 9, skin);
  px(c, -5, hy + 8, 10, 1, shade(skin, -0.12));
  if (L.chin) px(c, -3, hy + 9, 6, 1, skin);
  if (!L.noEyes) {
    px(c, -3, hy + 3, 2, 2, '#ffffff'); px(c, 1, hy + 3, 2, 2, '#ffffff');
    px(c, -2, hy + 3, 1, 2, L.eye || '#5a3a1a'); px(c, 2, hy + 3, 1, 2, L.eye || '#5a3a1a');
  }
  if (L.bigEyes) { px(c, -4, hy + 2, 3, 4, '#111'); px(c, 1, hy + 2, 3, 4, '#111'); }
  // nose & mouth
  px(c, 3, hy + 5, 2, 1, shade(skin, -0.2));
  if (pose === 'win') px(c, -1, hy + 6, 3, 2, '#6a1a1a');
  else if (pose === 'sad') { px(c, -1, hy + 7, 3, 1, '#4a1a1a'); px(c, -2, hy + 8, 1, 1, '#4a1a1a'); }
  else px(c, -1, hy + 7, 3, 1, '#4a1a1a');
  const face = L.face || [];
  if (face.includes('paint')) { px(c, -5, hy, 10, 9, '#f4f4f4'); px(c, -3, hy + 3, 2, 2, '#111'); px(c, 1, hy + 3, 2, 2, '#111'); px(c, -1, hy + 7, 3, 1, '#d6262e'); }
  if (face.includes('nose')) px(c, 2, hy + 4, 3, 3, '#ff2a2a');
  if (face.includes('mustache')) px(c, -2, hy + 6, 6, 1, hairC);
  if (face.includes('beard')) px(c, -5, hy + 6, 10, 4, hairC), px(c, -1, hy + 7, 3, 1, '#4a1a1a');
  if (face.includes('glasses')) { px(c, -4, hy + 2, 8, 1, '#222'); px(c, -4, hy + 2, 1, 3, '#222'); px(c, 0, hy + 2, 1, 3, '#222'); }
  if (face.includes('patch')) px(c, -4, hy + 2, 4, 3, '#111'), px(c, -5, hy + 1, 10, 1, '#111');
  if (face.includes('monocle')) px(c, 0, hy + 2, 4, 4, '#ffe066'), px(c, 1, hy + 3, 2, 2, '#ffffff'), px(c, 2, hy + 3, 1, 2, L.eye || '#5a3a1a');
  if (face.includes('shades')) px(c, -4, hy + 3, 8, 2, '#111');
  // hair front
  if (!hideHair) {
    const h = L.hair;
    if (h === 'short' || h === 'spiky' || h === 'ponytail' || h === 'bun' || h === 'quiff' || h === 'long' || h === 'afro') {
      px(c, -5, hy - 1, 10, 2, hairC); px(c, -5, hy + 1, 1, 3, hairC);
      if (h === 'long') px(c, -6, hy, 1, 10, hairC);
    }
    if (h === 'afro') px(c, -7, hy - 4, 14, 4, hairC);
    if (h === 'spiky') for (let i = -5; i < 5; i += 2) px(c, i, hy - 3, 1, 2, hairC);
    if (h === 'mohawk') px(c, -1, hy - 4, 3, 5, hairC);
    if (h === 'bowl') px(c, -6, hy - 1, 12, 3, hairC), px(c, -6, hy + 2, 2, 2, hairC);
    if (h === 'bun') px(c, -2, hy - 4, 4, 3, hairC);
    if (h === 'quiff') px(c, 0, hy - 3, 6, 2, hairC);
    if (h === 'bald') px(c, -2, hy, 2, 1, shade(skin, 0.3));
  }
  // costume extras on face
  if (cos) {
    if (cos.extra === 'monocle') px(c, 0, hy + 2, 4, 4, '#ffe066'), px(c, 1, hy + 3, 2, 2, '#ffffff'), px(c, 2, hy + 3, 1, 2, L.eye);
    if (cos.extra === 'goatee') px(c, -1, hy + 8, 3, 3, hairC);
    if (cos.extra === 'goggles') px(c, -5, hy + 1, 10, 1, '#333'), px(c, -4, hy, 3, 2, '#5cf2ff'), px(c, 1, hy, 3, 2, '#5cf2ff');
    if (cos.extra === 'antenna') px(c, 0, hy - 6, 1, 5, '#333'), px(c, -1, hy - 8, 3, 2, cos.c2);
  }
  // masks
  drawMask(c, mask, hy, cos ? cos.maskC : '#d6262e', L);
  if (cos && cos.suit === 'onesie') { px(c, -6, hy - 1, 12, 3, cos.c1); px(c, -6, hy, 2, 8, cos.c1); px(c, 4, hy, 2, 8, cos.c1); px(c, -5, hy - 6, 2, 5, cos.c1); px(c, 3, hy - 6, 2, 5, cos.c1); px(c, -4, hy - 5, 1, 3, cos.c2); px(c, 4, hy - 5, 1, 3, cos.c2); }
  // hats
  const hat = L.hat;
  if (hat === 'cop') px(c, -5, hy - 3, 10, 3, '#1c2f66'), px(c, -5, hy, 12, 1, '#111'), px(c, -1, hy - 2, 2, 1, '#f5c400');
  if (hat === 'chef') px(c, -4, hy - 7, 8, 7, '#ffffff'), px(c, -5, hy - 1, 10, 1, '#ddd');
  if (hat === 'top') px(c, -4, hy - 7, 8, 7, '#1d1d1d'), px(c, -6, hy - 1, 12, 1, '#1d1d1d'), px(c, -4, hy - 2, 8, 1, '#d6262e');
  if (hat === 'cap') px(c, -5, hy - 2, 10, 3, L.hc || '#d6262e'), px(c, 3, hy, 5, 1, L.hc || '#d6262e');
  if (hat === 'beret') px(c, -6, hy - 2, 11, 2, L.hc || '#1d1d1d'), px(c, -1, hy - 3, 1, 1, L.hc || '#1d1d1d');
  if (hat === 'pirate') px(c, -7, hy - 3, 14, 3, '#1d1d1d'), px(c, -3, hy - 5, 6, 2, '#1d1d1d'), px(c, -1, hy - 3, 2, 1, '#f4f4f4');
  if (hat === 'hard') px(c, -6, hy - 3, 12, 3, '#ff8a1e'), px(c, -6, hy, 13, 1, '#d06a10');
  if (hat === 'dome') { c.globalAlpha = 0.5; px(c, -8, hy - 8, 16, 18, '#9ad0ff'); c.globalAlpha = 1; px(c, -8, hy + 9, 16, 1, '#8a8a8a'); px(c, -4, hy - 6, 8, 5, '#ff8ac8'); px(c, -3, hy - 5, 2, 1, '#d65aa0'); px(c, 1, hy - 4, 2, 1, '#d65aa0'); }
  if (hat === 'sun') px(c, -8, hy - 1, 16, 1, '#e8c15a'), px(c, -4, hy - 3, 8, 2, '#e8c15a');
  if (hat === 'ant') px(c, -3, hy - 5, 1, 5, '#37c35b'), px(c, 2, hy - 5, 1, 5, '#37c35b'), px(c, -4, hy - 6, 2, 2, '#ffe066'), px(c, 2, hy - 6, 2, 2, '#ffe066');
  if (hat === 'hood') px(c, -6, hy - 2, 12, 4, L.shirt), px(c, -6, hy, 2, 8, L.shirt), px(c, 4, hy, 2, 8, L.shirt);
  if (hat === 'veil') px(c, -5, hy - 2, 10, 2, '#f4f4f4'), px(c, -1, hy - 3, 2, 1, '#ff6fb5');
}

function drawMask(c, m, hy, mc, L) {
  const eyes = (col) => { px(c, -3, hy + 3, 2, 2, col); px(c, 1, hy + 3, 2, 2, col); };
  const realEyes = () => { px(c, -3, hy + 3, 2, 2, '#fff'); px(c, 1, hy + 3, 2, 2, '#fff'); px(c, -2, hy + 3, 1, 2, L.eye); px(c, 2, hy + 3, 1, 2, L.eye); };
  switch (m) {
    case 'bag': px(c, -6, hy - 3, 12, 13, '#c9a27a'); for (let i = -6; i < 6; i += 2) px(c, i, hy - 4, 1, 1, '#c9a27a'); px(c, -6, hy + 5, 12, 1, '#b08a62'); eyes('#1d1d1d'); px(c, -1, hy + 7, 3, 1, '#1d1d1d'); break;
    case 'sock': px(c, -5, hy - 4, 10, 13, '#eeeeee'); px(c, -5, hy - 4, 10, 1, '#d6262e'); px(c, -5, hy - 2, 10, 1, '#2f7de1'); px(c, -2, hy - 6, 4, 2, '#eeeeee'); eyes('#1d1d1d'); break;
    case 'ski': px(c, -5, hy - 1, 10, 10, '#1d1d1d'); px(c, -1, hy - 3, 2, 2, '#d6262e'); px(c, -4, hy + 3, 8, 2, L.skin); realEyes(); px(c, -1, hy + 6, 3, 2, L.skin); break;
    case 'groucho': px(c, -4, hy + 2, 8, 1, '#1d1d1d'); px(c, -4, hy + 2, 1, 3, '#1d1d1d'); px(c, 0, hy + 2, 1, 3, '#1d1d1d'); px(c, 2, hy + 4, 3, 2, shade(L.skin, -0.25)); px(c, -2, hy + 6, 7, 1, '#1d1d1d'); px(c, -4, hy + 1, 3, 1, '#1d1d1d'); px(c, 0, hy + 1, 3, 1, '#1d1d1d'); break;
    case 'undies': px(c, -6, hy - 3, 12, 5, '#f4f4f4'); px(c, -6, hy - 3, 12, 1, '#2f7de1'); px(c, -5, hy + 2, 4, 1, '#f4f4f4'); px(c, 1, hy + 2, 4, 1, '#f4f4f4'); break;
    case 'lucha': px(c, -5, hy - 1, 10, 9, mc); px(c, -4, hy + 2, 3, 4, '#ffe066'); px(c, 1, hy + 2, 3, 4, '#ffe066'); realEyes(); px(c, -1, hy - 1, 2, 3, '#ffe066'); px(c, -1, hy + 6, 3, 2, L.skin); break;
    case 'pumpkin': px(c, -7, hy - 2, 14, 11, '#ff8a1e'); px(c, -3, hy - 2, 1, 11, '#d06a10'); px(c, 2, hy - 2, 1, 11, '#d06a10'); px(c, -1, hy - 4, 2, 2, '#2fa24a'); px(c, -4, hy + 2, 2, 2, '#1d1d1d'); px(c, 2, hy + 2, 2, 2, '#1d1d1d'); px(c, -3, hy + 6, 6, 1, '#1d1d1d'); break;
    case 'bucket': px(c, -6, hy - 4, 12, 8, '#9aa3ad'); px(c, -6, hy + 2, 12, 1, '#6d7680'); px(c, -3, hy + 3, 6, 1, '#1d1d1d'); px(c, -5, hy - 4, 10, 1, '#c0c8d0'); break;
    case 'cereal': px(c, -6, hy - 4, 12, 14, '#ffd23f'); px(c, -6, hy - 4, 12, 3, '#d6262e'); px(c, -3, hy + 7, 6, 2, '#2f7de1'); eyes('#1d1d1d'); break;
    case 'shades': px(c, -5, hy + 2, 10, 1, '#1d1d1d'); px(c, -4, hy + 3, 3, 2, '#1d1d1d'); px(c, 1, hy + 3, 3, 2, '#1d1d1d'); break;
    case 'fishbowl': c.globalAlpha = 0.4; px(c, -7, hy - 4, 14, 15, '#9ad0ff'); c.globalAlpha = 1; px(c, -7, hy - 4, 14, 1, '#d0ecff'); px(c, 3, hy - 2, 2, 1, '#ff8a1e'); break;
    case 'domino': px(c, -5, hy + 2, 10, 3, mc); px(c, -6, hy + 3, 1, 1, mc); realEyes(); break;
    case 'cowl': px(c, -5, hy - 1, 10, 6, mc); px(c, -5, hy + 5, 1, 3, mc); px(c, 4, hy + 5, 1, 3, mc); px(c, -5, hy - 4, 2, 3, mc); px(c, 3, hy - 4, 2, 3, mc); px(c, -4, hy + 3, 8, 2, '#fff'); px(c, -2, hy + 3, 1, 2, L.eye); px(c, 2, hy + 3, 1, 2, L.eye); break;
    case 'helmet': px(c, -6, hy - 2, 12, 11, mc); px(c, -5, hy + 3, 10, 2, '#1d1d1d'); px(c, -4, hy + 3, 3, 1, '#5cf2ff'); px(c, -6, hy - 2, 12, 1, shade(mc, 0.3)); break;
    case 'bandana': px(c, -5, hy + 5, 10, 4, mc); px(c, -6, hy + 5, 1, 2, mc); break;
  }
}

// ---------- NPC looks ----------
const NPC = {
  thief: { body: 'skinny', hair: 'bald', skin: '#f1c27d', mask: 'ski', shirt: '#f4f4f4', pat: 'stripes', pc: '#1d1d1d', pants: '#1d1d1d', held: 'sack', eye: '#5a3a1a' },
  granny: { body: 'round', hair: 'bun', hairC: '#d8d8d8', skin: '#ffe0c2', shirt: '#8f4bd6', pat: 'dress', pants: '#8f4bd6', held: 'cane', face: ['glasses'], eye: '#2f7de1' },
  cop: { body: 'round', hair: 'short', skin: '#d9a066', shirt: '#2b4fa8', pants: '#1c2f66', hat: 'cop', face: ['mustache'], hairC: '#3a2a1a' },
  kid: { body: 'tiny', hair: 'short', hairC: '#5b3a1e', skin: '#ffe0c2', shirt: '#e23b3b', pants: '#2a4d8f', hat: 'cap', hc: '#2f7de1', eye: '#2fa24a' },
  chef: { body: 'round', hair: 'short', skin: '#f1c27d', shirt: '#f4f4f4', pants: '#333', hat: 'chef', face: ['mustache'] },
  biz: { body: 'average', hair: 'quiff', hairC: '#3a2a1a', skin: '#d9a066', shirt: '#333', pat: 'suit', pc: '#d6262e', pants: '#333', held: 'brief' },
  bride: { body: 'skinny', hair: 'long', hairC: '#e8c15a', skin: '#ffe0c2', shirt: '#f8f8f8', pat: 'dress', pants: '#f8f8f8', hat: 'veil', eye: '#2f7de1' },
  clown: { body: 'round', hair: 'afro', hairC: '#ff8a1e', skin: '#ffe0c2', shirt: '#f5c400', pat: 'hawaii', pc: '#d6262e', pc2: '#2f7de1', pants: '#2fa24a', face: ['nose'], shoes: '#d6262e' },
  mayor: { body: 'round', hair: 'short', hairC: '#9a9a9a', skin: '#ffe0c2', shirt: '#1d1d1d', pat: 'sash', pc: '#d6262e', pants: '#1d1d1d', hat: 'top', face: ['mustache'] },
  sci: { body: 'skinny', hair: 'afro', hairC: '#e8e8e8', skin: '#ffe0c2', shirt: '#2fa24a', pat: 'labcoat', pants: '#333', face: ['glasses'] },
  tourist: { body: 'round', hair: 'bald', skin: '#ffb3a0', shirt: '#1fb5a8', pat: 'hawaii', pants: '#e8c15a', held: 'camera', hat: 'sun' },
  guard: { body: 'buff', hair: 'short', skin: '#7a4a2a', shirt: '#6d7680', pants: '#3a3f45', hat: 'cap', hc: '#3a3f45', face: ['shades'] },
  mime: { body: 'skinny', hair: 'bald', skin: '#ffe0c2', shirt: '#f4f4f4', pat: 'stripes', pc: '#1d1d1d', pants: '#1d1d1d', hat: 'beret', face: ['paint'] },
  lifeguard: { body: 'buff', hair: 'quiff', hairC: '#e8c15a', skin: '#d9a066', pat: 'bare', pc: '#d6262e', pants: '#d9a066', face: ['shades'] },
  critic: { body: 'skinny', hair: 'short', hairC: '#1d1d1d', skin: '#ffe0c2', shirt: '#1d1d1d', pants: '#1d1d1d', hat: 'beret', hc: '#7a1f3a', face: ['monocle'] },
  pirate: { body: 'average', hair: 'long', hairC: '#1d1d1d', skin: '#d9a066', shirt: '#f4f4f4', pat: 'stripes', pc: '#d6262e', pants: '#333', hat: 'pirate', face: ['patch', 'beard'] },
  teen: { body: 'skinny', hair: 'spiky', hairC: '#37c35b', skin: '#f1c27d', shirt: '#555', pants: '#2a4d8f', held: 'phone', hat: 'hood' },
  worker: { body: 'buff', hair: 'short', skin: '#b07040', shirt: '#ff8a1e', pat: 'vest', pants: '#2a4d8f', hat: 'hard', face: ['beard'], hairC: '#3a2a1a' },
  alien: { body: 'skinny', hair: 'bald', skin: '#8fd16a', shirt: '#c0c0c0', pants: '#c0c0c0', hat: 'ant', noEyes: true, bigEyes: true },
  singer: { body: 'round', hair: 'long', hairC: '#c4561f', skin: '#ffe0c2', shirt: '#d6262e', pat: 'dress', pants: '#d6262e', held: 'mic' },
  capw: { body: 'buff', hair: 'quiff', hairC: '#e8c15a', skin: '#ffe0c2', eye: '#2f7de1', chin: true, outfit: 'costume', cos: { suit: 'spandex', c1: '#2f7de1', c2: '#d6262e', cape: 'long', capeC: '#d6262e', briefs: true, briefsC: '#d6262e', belt: 'champion', emblem: 'star', mask: 'none', maskC: '#2f7de1', extra: 'none' } },
  kidw: { body: 'tiny', hair: 'bowl', hairC: '#e8c15a', skin: '#ffe0c2', eye: '#2f7de1', outfit: 'costume', cos: { suit: 'spandex', c1: '#f5c400', c2: '#2f7de1', cape: 'short', capeC: '#2f7de1', briefs: true, briefsC: '#2f7de1', belt: 'utility', emblem: 'heart', mask: 'domino', maskC: '#2f7de1', extra: 'none' } },
  drc: { body: 'skinny', hair: 'bald', skin: '#c9b8ff', eye: '#d6262e', hat: 'dome', outfit: 'costume', cos: { suit: 'armor', c1: '#5b2a8f', c2: '#1d1d1d', cape: 'tattered', capeC: '#1d1d1d', briefs: false, belt: 'utility', emblem: 'skull', mask: 'none', maskC: '#5b2a8f', extra: 'spikes' } },
};

// ---------- objects (things & animals). Each draw is feet-centered at (0,0) ----------
const DRAW = {
  cat(c, t, o) {
    const col = o.v === 'lion' ? '#e0a030' : '#ff9a3c', d = shade(col, -0.25);
    if (o.v === 'lion') px(c, 1, -12, 9, 9, '#8a4a1a');
    px(c, -7, -6, 10, 5, col); px(c, -7, -1, 2, 1, d); px(c, 1, -1, 2, 1, d); px(c, -6, -2, 1, 2, col); px(c, 1, -2, 1, 2, col);
    px(c, 2, -10, 7, 6, col); px(c, 2, -12, 2, 2, col); px(c, 7, -12, 2, 2, col); px(c, 4, -8, 1, 1, '#111'); px(c, 7, -8, 1, 1, '#111'); px(c, 5, -6, 2, 1, '#ff6fb5');
    const tl = Math.round(Math.sin(t * 5)); px(c, -9, -9 + tl, 2, 5, col);
    for (let i = -6; i < 2; i += 3) px(c, i, -6, 1, 4, d);
  },
  dog(c, t, o) {
    const col = o.v === 'raccoon' ? '#8a8a8a' : '#c4925a', d = shade(col, -0.3);
    px(c, -8, -8, 12, 6, col); px(c, -7, -2, 2, 2, d); px(c, 1, -2, 2, 2, d); px(c, 3, -12, 7, 7, col); px(c, 8, -9, 3, 3, col); px(c, 10, -9, 1, 1, '#111');
    px(c, 3, -12, 2, 5, d); px(c, 6, -10, 1, 1, '#111');
    if (o.v === 'raccoon') { px(c, 4, -10, 5, 2, '#1d1d1d'); px(c, 6, -10, 1, 1, '#fff'); for (let i = 0; i < 3; i++) px(c, -12 + i * 1, -9 + i, 2, 1, i % 2 ? '#1d1d1d' : '#8a8a8a'); }
    else px(c, -10, -9 + Math.round(Math.sin(t * 12)), 2, 3, col);
  },
  bird(c, t, o) {
    const col = o.v === 'goose' || o.v === 'gull' ? '#f4f4f4' : '#8a8f9a', big = o.v === 'goose' ? 2 : 1;
    const f = Math.round(Math.sin(t * 8));
    px(c, -3 * big, -5 * big, 6 * big, 4 * big, col); px(c, 2 * big, -8 * big + f, 3 * big, 4 * big, col);
    if (o.v === 'goose') px(c, 2 * big, -11 * big, 2 * big, 4 * big, col);
    px(c, 5 * big, (o.v === 'goose' ? -10 : -7) * big, 2 * big, 1 * big, '#ff8a1e'); px(c, 3 * big, (o.v === 'goose' ? -10 : -7) * big, 1, 1, '#111');
    px(c, -1 * big, -1 * big, 1, 1 * big, '#ff8a1e'); px(c, 1 * big, -1 * big, 1, 1 * big, '#ff8a1e');
    if (o.v === 'pigeon') px(c, 2, -6 + f, 3, 1, '#4fbf8a');
  },
  pigeons(c, t, o) { for (let i = 0; i < 3; i++) { c.save(); c.translate(-8 + i * 8, Math.round(Math.sin(t * 6 + i) * 1)); DRAW.bird(c, t + i, { v: 'pigeon' }); c.restore(); } },
  croc(c, t) { const g = '#3f8f3a'; px(c, -12, -5, 22, 5, g); px(c, 8, -5, 8, 3, g); px(c, 8, -3, 8, 1, '#ffffff'); px(c, 9, -7, 2, 2, g); px(c, 10, -7, 1, 1, '#ff0'); px(c, -16, -3, 5, 2, g); for (let i = -10; i < 8; i += 3) px(c, i, -6, 1, 1, '#2a6a26'); px(c, -9, 0, 2, 0, g); },
  cow(c, t) { px(c, -9, -12, 16, 8, '#f4f4f4'); px(c, -6, -11, 4, 3, '#1d1d1d'); px(c, 1, -9, 3, 4, '#1d1d1d'); px(c, -8, -4, 2, 4, '#f4f4f4'); px(c, 4, -4, 2, 4, '#f4f4f4'); px(c, 6, -15, 6, 7, '#f4f4f4'); px(c, 7, -10, 6, 3, '#ffb3c8'); px(c, 8, -13, 1, 1, '#111'); px(c, 6, -17, 1, 2, '#e8e0c0'); px(c, 11, -17, 1, 2, '#e8e0c0'); px(c, -11, -12 + Math.round(Math.sin(t * 4)), 2, 6, '#f4f4f4'); },
  monster(c, t) { const w = Math.sin(t * 3); px(c, -13, -22, 26, 22, '#5fbf3a'); px(c, -11, -25, 22, 4, '#5fbf3a'); px(c, -8, -18, 5, 5, '#fff'); px(c, 3, -18, 5, 5, '#fff'); px(c, -6, -16, 2, 2, '#111'); px(c, 5, -16, 2, 2, '#111'); px(c, -7, -9, 14, 4, '#1d1d1d'); for (let i = -6; i < 7; i += 3) px(c, i, -9, 1, 2, '#fff'); px(c, -16, -14 + w, 3, 8, '#5fbf3a'); px(c, 13, -14 - w, 3, 8, '#5fbf3a'); },
  ghost(c, t) { const f = Math.round(Math.sin(t * 3) * 2) - 6; px(c, -6, -16 + f, 12, 14, '#f4f4f4'); px(c, -5, -18 + f, 10, 2, '#f4f4f4'); for (let i = -6; i < 6; i += 3) px(c, i, -2 + f, 2, 2, '#f4f4f4'); px(c, -3, -13 + f, 2, 3, '#111'); px(c, 1, -13 + f, 2, 3, '#111'); px(c, -1, -8 + f, 2, 2, '#111'); },
  robot(c, t) { px(c, -5, -14, 10, 10, '#9aa3ad'); px(c, -4, -4, 2, 4, '#6d7680'); px(c, 2, -4, 2, 4, '#6d7680'); px(c, -4, -22, 8, 7, '#c0c8d0'); px(c, -3, -20, 2, 2, Math.sin(t * 6) > 0 ? '#ff2a2a' : '#5cf2ff'); px(c, 1, -20, 2, 2, '#ff2a2a'); px(c, 0, -26, 1, 4, '#333'); px(c, -1, -27, 3, 2, '#f5c400'); px(c, -3, -11, 6, 2, '#333'); px(c, -8, -13, 3, 6, '#6d7680'); px(c, 5, -13, 3, 6, '#6d7680'); },
  tree(c) { px(c, -3, -24, 6, 24, '#6b4a2a'); px(c, -15, -52, 30, 24, '#2f8f3a'); px(c, -12, -58, 24, 8, '#3aa548'); px(c, -18, -44, 36, 12, '#2f8f3a'); px(c, -8, -50, 6, 4, '#45b552'); px(c, 4, -40, 6, 4, '#45b552'); },
  car(c) { px(c, -17, -10, 34, 7, '#d6262e'); px(c, -10, -16, 18, 6, '#d6262e'); px(c, -8, -15, 7, 4, '#9ad0ff'); px(c, 1, -15, 6, 4, '#9ad0ff'); px(c, -13, -4, 6, 4, '#1d1d1d'); px(c, 7, -4, 6, 4, '#1d1d1d'); px(c, -11, -3, 2, 2, '#9a9a9a'); px(c, 9, -3, 2, 2, '#9a9a9a'); px(c, 15, -9, 2, 2, '#ffe066'); },
  hydrant(c) { px(c, -3, -9, 6, 9, '#d6262e'); px(c, -4, -9, 8, 2, '#b01e24'); px(c, -2, -11, 4, 2, '#d6262e'); px(c, -5, -6, 2, 2, '#b01e24'); px(c, 3, -6, 2, 2, '#b01e24'); },
  trash(c) { px(c, -4, -11, 8, 11, '#6d7680'); px(c, -5, -12, 10, 2, '#9aa3ad'); px(c, -1, -13, 2, 1, '#9aa3ad'); for (let i = -3; i < 4; i += 2) px(c, i, -9, 1, 8, '#59616a'); px(c, 3, -14, 2, 2, '#a0d050'); },
  banana(c) { px(c, -3, -2, 6, 1, '#ffe066'); px(c, -4, -3, 2, 1, '#ffe066'); px(c, 2, -3, 2, 1, '#ffe066'); px(c, -1, -1, 2, 1, '#c9a020'); },
  lamp(c, t) { px(c, -1, -40, 2, 40, '#3a3f45'); px(c, -3, -1, 6, 1, '#3a3f45'); px(c, -1, -42, 8, 2, '#3a3f45'); px(c, 4, -40, 4, 2, '#ffe9a0'); },
  bench(c) { px(c, -9, -7, 18, 2, '#8a5a2a'); px(c, -9, -12, 18, 2, '#8a5a2a'); px(c, -8, -5, 1, 5, '#3a3f45'); px(c, 7, -5, 1, 5, '#3a3f45'); },
  atm(c, t) { px(c, -6, -22, 12, 22, '#4a5a6a'); px(c, -4, -19, 8, 5, Math.sin(t * 2) > 0 ? '#5cf2ff' : '#3ab0d0'); px(c, -4, -12, 8, 3, '#c0c8d0'); px(c, -3, -7, 6, 1, '#1d1d1d'); px(c, -5, -24, 10, 2, '#2fa24a'); },
  vault(c, t) { px(c, -14, -28, 28, 28, '#6d7680'); px(c, -11, -25, 22, 22, '#9aa3ad'); px(c, -7, -21, 14, 14, '#c0c8d0'); const a = t; px(c, Math.round(Math.cos(a) * 4) - 1, -15 + Math.round(Math.sin(a) * 4), 2, 2, '#333'); px(c, -1, -15, 2, 2, '#333'); px(c, 10, -16, 3, 4, '#f5c400'); },
  cake(c) { px(c, -7, -6, 14, 6, '#ffb3c8'); px(c, -5, -11, 10, 5, '#fff0f5'); px(c, -3, -15, 6, 4, '#ffb3c8'); px(c, -7, -6, 14, 1, '#ffffff'); px(c, 0, -18, 1, 3, '#ffe066'); px(c, 0, -19, 1, 1, '#ff8a1e'); px(c, -1, -16, 1, 1, '#d6262e'); },
  balloons(c, t) { const cs = ['#d6262e', '#2f7de1', '#f5c400', '#2fa24a']; for (let i = 0; i < 4; i++) { const bx = -6 + i * 4, by = -24 + (i % 2) * 4 + Math.round(Math.sin(t * 2 + i)); px(c, bx - 2, by - 4, 5, 6, cs[i]); px(c, bx, by + 2, 1, 22 - (i % 2) * 4 - (by + 24) + 0, '#eee'); } },
  piano(c) { px(c, -14, -16, 28, 10, '#1d1d1d'); px(c, -14, -8, 28, 3, '#f4f4f4'); for (let i = -13; i < 14; i += 3) px(c, i, -8, 1, 2, '#1d1d1d'); px(c, -12, -5, 2, 5, '#1d1d1d'); px(c, 10, -5, 2, 5, '#1d1d1d'); },
  crate(c) { px(c, -7, -12, 14, 12, '#b0803a'); px(c, -7, -12, 14, 1, '#8a5a2a'); px(c, -7, -1, 14, 1, '#8a5a2a'); px(c, -7, -12, 1, 12, '#8a5a2a'); px(c, 6, -12, 1, 12, '#8a5a2a'); for (let i = 0; i < 10; i++) px(c, -6 + i, -11 + i, 2, 1, '#8a5a2a'); },
  ladder(c) { px(c, -4, -34, 1, 34, '#b0803a'); px(c, 3, -34, 1, 34, '#b0803a'); for (let y = -32; y < 0; y += 5) px(c, -4, y, 8, 1, '#b0803a'); },
  fountain(c, t) { px(c, -10, -6, 20, 6, '#9aa3ad'); px(c, -9, -6, 18, 2, '#3fa7ff'); px(c, -1, -14, 2, 8, '#9aa3ad'); const w = Math.round(t * 8) % 3; px(c, -3, -17 - w, 6, 2, '#9ad0ff'); px(c, -4, -14, 1, 6, '#9ad0ff'); px(c, 3, -14, 1, 6, '#9ad0ff'); },
  speaker(c, t) { const p = Math.sin(t * 10) > 0 ? 1 : 0; px(c, -5, -18, 10, 18, '#2a2a2a'); px(c, -3 - p, -15 - p, 6 + 2 * p, 6 + 2 * p, '#555'); px(c, -1, -13, 2, 2, '#111'); px(c, -2, -6, 4, 4, '#555'); },
  computer(c, t) { px(c, -9, -6, 18, 6, '#8a5a2a'); px(c, -7, -18, 14, 11, '#c0c8d0'); px(c, -6, -17, 12, 8, '#1d3a5a'); px(c, -5, -16 + (Math.floor(t * 3) % 6), 8, 1, '#5cf2ff'); px(c, -1, -7, 2, 1, '#9aa3ad'); },
  statue(c) { px(c, -7, -8, 14, 8, '#b0b0a8'); px(c, -4, -30, 8, 22, '#c8c8c0'); px(c, -3, -36, 6, 6, '#c8c8c0'); px(c, 4, -36, 2, 12, '#c8c8c0'); px(c, 3, -39, 4, 4, '#ffe066'); px(c, -2, -34, 1, 1, '#888'); px(c, 1, -34, 1, 1, '#888'); },
  gem(c, t) { px(c, -5, -14, 10, 14, '#7a1f3a'); px(c, -6, -15, 12, 2, '#5a1028'); const s = Math.sin(t * 4) > 0.7; px(c, -3, -20, 6, 4, '#5cf2ff'); px(c, -2, -17, 4, 2, '#3ab0d0'); px(c, -1, -15, 2, 1, '#3ab0d0'); if (s) px(c, 2, -22, 1, 3, '#fff'), px(c, 1, -21, 3, 1, '#fff'); },
  painting(c) { px(c, -11, -18, 22, 18, '#c9a020'); px(c, -9, -16, 18, 14, '#3a7a5a'); px(c, -4, -14, 8, 10, '#6a8f3a'); px(c, -3, -12, 2, 1, '#111'); px(c, 1, -12, 2, 1, '#111'); px(c, -2, -8, 4, 1, '#3a2a1a'); },
  crown(c, t) { px(c, -5, -14, 10, 14, '#7a1f3a'); px(c, -6, -15, 12, 2, '#5a1028'); px(c, -5, -19, 10, 4, '#f5c400'); px(c, -5, -21, 2, 2, '#f5c400'); px(c, -1, -22, 2, 3, '#f5c400'); px(c, 3, -21, 2, 2, '#f5c400'); px(c, -1, -18, 2, 2, '#d6262e'); },
  trophy(c) { px(c, -5, -6, 10, 6, '#6b4a2a'); px(c, -1, -10, 2, 4, '#f5c400'); px(c, -5, -18, 10, 8, '#f5c400'); px(c, -7, -17, 2, 4, '#f5c400'); px(c, 5, -17, 2, 4, '#f5c400'); px(c, -3, -17, 2, 5, '#ffe9a0'); },
  money(c) { px(c, -5, -9, 10, 9, '#c9a27a'); px(c, -3, -11, 6, 2, '#a0784a'); px(c, -1, -7, 2, 5, '#2fa24a'); px(c, -2, -6, 4, 1, '#2fa24a'); px(c, -2, -4, 4, 1, '#2fa24a'); },
  fire(c, t, o) {
    const s = o.big ? 1.6 : 1;
    if (o.big) { px(c, -16, -26, 32, 26, '#8a5a3a'); px(c, -18, -30, 36, 5, '#6a3a2a'); px(c, -6, -10, 6, 10, '#3a2a1a'); px(c, 4, -20, 6, 5, '#ffe9a0'); }
    for (let i = 0; i < 7; i++) { const fx = -12 + i * 4, fh = (8 + Math.round(Math.sin(t * 9 + i * 2) * 3) + (i % 3) * 3) * s; px(c, fx * s * 0.9, -fh - (o.big ? 12 : 0), 4, fh, i % 2 ? '#ff7a1a' : '#ffb21a'); px(c, fx * s * 0.9 + 1, -fh / 2 - (o.big ? 12 : 0), 2, fh / 2, '#ffe066'); }
  },
  bomb(c, t, o) { px(c, -6, -12, 12, 12, '#1d1d1d'); px(c, -4, -10, 2, 2, '#555'); px(c, 3, -15, 2, 3, '#8a5a2a'); if (!o.defused && Math.sin(t * 20) > 0) px(c, 4, -17, 2, 2, '#ffe066'); px(c, -4, -5, 8, 3, '#1d1d1d'); px(c, -3, -5, 6, 2, o.defused ? '#2fa24a' : '#d6262e'); },
  stroller(c, t) { px(c, -7, -12, 14, 7, '#2f7de1'); px(c, -7, -16, 6, 5, '#2f7de1'); px(c, -5, -5, 3, 3, '#1d1d1d'); px(c, 3, -5, 3, 3, '#1d1d1d'); px(c, 7, -14, 1, 8, '#555'); px(c, 1, -15, 5, 4, '#ffe0c2'); px(c, 3, -14, 1, 1, '#111'); px(c, 4, -12, 1, 1, '#ff6fb5'); },
  kite(c, t) { const w = Math.round(Math.sin(t * 2) * 2); px(c, -4 + w, -14, 8, 2, '#d6262e'); px(c, -3 + w, -16, 6, 2, '#d6262e'); px(c, -2 + w, -12, 4, 2, '#f5c400'); px(c, -1 + w, -18, 2, 2, '#d6262e'); px(c, -1 + w, -10, 2, 2, '#f5c400'); for (let i = 0; i < 4; i++) px(c, w + i % 2, -8 + i * 2, 1, 1, '#eee'); },
  icecream(c) { px(c, -15, -20, 30, 15, '#f4f4f4'); px(c, -15, -8, 30, 3, '#ff6fb5'); px(c, -11, -17, 10, 6, '#9ad0ff'); px(c, 5, -26, 6, 6, '#ffb3c8'); px(c, 6, -21, 4, 3, '#e8c15a'); px(c, -12, -5, 6, 5, '#1d1d1d'); px(c, 6, -5, 6, 5, '#1d1d1d'); },
  pie(c) { px(c, -5, -3, 10, 3, '#e8c15a'); px(c, -5, -4, 10, 1, '#ffffff'); px(c, -6, -1, 12, 1, '#c0c8d0'); px(c, -2, -4, 1, 1, '#d6262e'); px(c, 2, -4, 1, 1, '#d6262e'); },
  cart(c) { px(c, -7, -11, 13, 1, '#c0c8d0'); px(c, -6, -10, 11, 6, '#9aa3ad'); for (let i = -5; i < 5; i += 2) px(c, i, -9, 1, 4, '#c0c8d0'); px(c, 6, -14, 1, 5, '#c0c8d0'); px(c, -5, -2, 2, 2, '#1d1d1d'); px(c, 3, -2, 2, 2, '#1d1d1d'); px(c, -3, -11, 4, 3, '#f4f4f4'); },
  manhole(c) { px(c, -7, -2, 14, 2, '#3a3a3a'); px(c, -5, -3, 10, 1, '#4a4a4a'); px(c, -4, -2, 8, 1, '#2a2a2a'); },
  hive(c, t) { px(c, -1, -34, 2, 6, '#6b4a2a'); px(c, -5, -28, 10, 3, '#e8b030'); px(c, -6, -25, 12, 4, '#d09820'); px(c, -5, -21, 10, 3, '#e8b030'); px(c, -1, -24, 2, 2, '#3a2a1a'); for (let i = 0; i < 3; i++) px(c, Math.round(Math.sin(t * 7 + i * 2) * 9), -26 + Math.round(Math.cos(t * 5 + i) * 6), 1, 1, '#1d1d1d'); },
  scroll(c) { px(c, -4, -10, 8, 10, '#ffe9c0'); px(c, -5, -11, 10, 2, '#d0b080'); px(c, -5, -1, 10, 2, '#d0b080'); for (let y = -8; y < -2; y += 2) px(c, -3, y, 6, 1, '#8a7a60'); },
  slime(c, t) { const w = Math.round(Math.sin(t * 3)); px(c, -13 - w, -3, 26 + 2 * w, 3, '#7fe030'); px(c, -9, -6, 18, 3, '#7fe030'); px(c, -4, -8, 8, 2, '#a0f050'); px(c, -4, -6, 2, 1, '#111'); px(c, 2, -6, 2, 1, '#111'); },
  trampoline(c) { px(c, -11, -6, 22, 2, '#1d1d1d'); px(c, -12, -7, 24, 1, '#2f7de1'); px(c, -10, -4, 1, 4, '#9aa3ad'); px(c, 9, -4, 1, 4, '#9aa3ad'); },
  chicken(c, t) { px(c, -4, -7, 8, 6, '#ffffff'); px(c, 2, -11, 4, 5, '#ffffff'); px(c, 3, -12, 2, 1, '#e02020'); px(c, 6, -9, 2, 1, '#ffb21a'); px(c, 4, -10, 1, 1, '#111'); px(c, -2, -1, 1, 1, '#ffb21a'); px(c, 1, -1, 1, 1, '#ffb21a'); px(c, -6, -8 + Math.round(Math.sin(t * 9)), 2, 3, '#ffffff'); },
};

// object library: name, size, kind, look/draw, tricks (prop solutions)
// trick: fx = effects that trigger it, g = goal types it solves, s = text
const LIB = {
  thief: { n: 'thief', npc: 1 }, granny: { n: 'Granny Edna', npc: 1, tr: [{ fx: 'heal grow mind fast luck', g: 'stop catch', s: 'Granny Edna, re-energized, whacks it with her cane. Hard.' }] },
  cop: { n: 'Officer Doughnut', npc: 1, tr: [{ fx: 'mind food distract sad stop', g: 'escape steal trick ruin annoy', s: 'Officer Doughnut wanders off to find a snack. Coast is clear!' }, { fx: 'mind fast heal luck', g: 'stop catch', s: 'Officer Doughnut springs into action! Kind of! It works!' }] },
  kid: { n: 'kid', npc: 1 }, chef: { n: 'chef', npc: 1, tr: [{ fx: 'mind food', g: 'calm cheer catch', s: 'The chef whips up something irresistible. Problem solved.' }] },
  biz: { n: 'businessman', npc: 1 }, bride: { n: 'bride', npc: 1 }, clown: { n: 'clown', npc: 1, tr: [{ fx: 'mind heal luck weird', g: 'cheer calm', s: 'The clown does a bit. It is actually funny for once.' }] },
  mayor: { n: 'Mayor Puddingham', npc: 1 }, sci: { n: 'scientist', npc: 1, tr: [{ fx: 'mind heal see', g: 'fix defuse clean', s: 'The scientist suddenly knows exactly what to do. Science!' }] },
  tourist: { n: 'tourist', npc: 1 }, guard: { n: 'security guard', npc: 1, tr: [{ fx: 'stop mind sad distract food', g: 'steal escape trick scare', s: 'The guard nods off. Security: compromised.' }] },
  mime: { n: 'mime', npc: 1 }, lifeguard: { n: 'lifeguard Chad', npc: 1, tr: [{ fx: 'mind heal fast luck shock', g: 'rescue', s: 'Lifeguard Chad finally wakes up and does his job.' }] },
  critic: { n: 'food critic', npc: 1 }, pirate: { n: 'pirate', npc: 1 }, teen: { n: 'teenager', npc: 1 }, worker: { n: 'sewer worker', npc: 1 },
  alien: { n: 'alien', npc: 1 }, singer: { n: 'opera singer', npc: 1 }, capw: { n: 'Captain Wholesome', npc: 1, sc: 1.4 }, kidw: { n: 'Kid Wholesome', npc: 1 }, drc: { n: 'Doctor Calamity', npc: 1, sc: 1.4 },
  cat: { n: 'cat', w: 18, h: 13 }, lion: { n: 'lion', w: 18, h: 14, v: 'lion', d: 'cat' },
  dog: { n: 'dog', w: 20, h: 12, tr: [{ fx: 'mind food summon fast', g: 'stop catch find', s: 'The dog takes over. Good dog. Best dog.' }, { fx: 'mind scare', g: 'scare escape annoy', s: 'The dog goes feral. Chaos ensues. Perfect.' }] },
  raccoon: { n: 'raccoon', w: 22, h: 12, v: 'raccoon', d: 'dog' },
  bird: { n: 'pigeon', w: 10, h: 9, v: 'pigeon' }, goose: { n: 'goose', w: 16, h: 22, v: 'goose', d: 'bird' }, gull: { n: 'seagull', w: 10, h: 9, v: 'gull', d: 'bird' },
  pigeons: { n: 'pigeons', w: 24, h: 10, tr: [{ fx: 'summon mind food scare loud', g: 'stop catch annoy ruin escape scare', s: 'The pigeons attack in formation. Beautiful. Terrible.' }] },
  croc: { n: 'crocodile', w: 32, h: 8 }, cow: { n: 'cow', w: 24, h: 18 }, monster: { n: 'slime monster', w: 32, h: 26 }, ghost: { n: 'ghost', w: 14, h: 26 }, robot: { n: 'robot', w: 16, h: 28 },
  tree: { n: 'tree', w: 34, h: 58, z: -1, tr: [{ fx: 'plant grow push lift break', g: 'stop catch escape rescue', s: 'The tree helps out. Trees are underrated.' }] },
  car: { n: 'car', w: 34, h: 16, tr: [{ fx: 'lift push break', g: 'stop catch', s: 'The car rolls into the perfect spot. A wall of car. Nobody gets past.' }, { fx: 'fast heal shock luck', g: 'escape deliver steal', s: 'The car roars to life. Vroom!' }] },
  hydrant: { n: 'fire hydrant', w: 10, h: 11, tr: [{ fx: 'break lift push shock luck', g: 'extinguish clean stop ruin annoy escape scare', s: 'The hydrant erupts like a geyser!' }] },
  trash: { n: 'trash can', w: 10, h: 14, tr: [{ fx: 'push lift break', g: 'stop catch', s: 'The trash can lands right on top of the target. Captured!' }, { fx: 'summon gross break', g: 'ruin annoy scare', s: 'Garbage everywhere. Glorious, stinky garbage.' }] },
  banana: { n: 'banana peel', w: 8, h: 4, tr: [{ fx: 'push lift fast grow luck summon', g: 'stop catch escape ruin annoy', s: 'The banana peel slides into position. Physics does the rest.' }] },
  lamp: { n: 'lamp post', w: 10, h: 42, tr: [{ fx: 'break push lift', g: 'stop catch escape', s: 'The lamp post topples like a mighty tree. TIMBER!' }, { fx: 'shock light', g: 'scare ruin', s: 'The lamp explodes in sparks. Very dramatic.' }] },
  bench: { n: 'bench', w: 18, h: 12 },
  atm: { n: 'ATM', w: 12, h: 24, tr: [{ fx: 'shock break luck see mind', g: 'steal trick', s: 'The ATM spits out money like a slot machine.' }] },
  vault: { n: 'vault', w: 28, h: 28, tr: [{ fx: 'break lift sneak see luck burn shock', g: 'steal', s: 'The vault door swings open. Ka-ching!' }] },
  cake: { n: 'cake', w: 14, h: 19, tr: [{ fx: 'food lift push grow', g: 'calm cheer distract', s: 'Cake! The universal peace treaty.' }, { fx: 'push lift break', g: 'ruin annoy stop', s: 'SPLAT. Cake everywhere.' }] },
  balloons: { n: 'balloons', w: 16, h: 30, tr: [{ fx: 'fly lift grow summon', g: 'rescue escape deliver steal', s: 'The balloons lift everything gracefully into the sky. Magical.' }, { fx: 'weird mind', g: 'cheer calm', s: 'Balloon animals! Everybody loves balloon animals!' }] },
  piano: { n: 'piano', w: 28, h: 16, tr: [{ fx: 'lift push break', g: 'stop catch ruin', s: 'A piano falls from... somewhere. Classic.' }, { fx: 'loud mind heal weird', g: 'calm cheer', s: 'The piano plays itself. A soothing tune fills the air.' }] },
  crate: { n: 'crate', w: 14, h: 12, tr: [{ fx: 'lift push break', g: 'stop catch', s: 'The crate lands on top of the target. Boxed in!' }, { fx: 'sneak transform', g: 'escape steal', s: 'You hide in the crate. Nobody suspects a crate.' }] },
  ladder: { n: 'ladder', w: 10, h: 34, tr: [{ fx: 'lift push grow luck', g: 'rescue escape steal', s: 'The ladder lands in exactly the right spot. Climb!' }] },
  fountain: { n: 'fountain', w: 20, h: 18, tr: [{ fx: 'break lift push freeze', g: 'extinguish clean ruin annoy', s: 'The fountain overflows in a tidal wave!' }] },
  speaker: { n: 'speaker', w: 10, h: 18, tr: [{ fx: 'mind heal shock luck', g: 'calm cheer', s: 'The speaker plays smooth jazz. Everyone relaxes.' }, { fx: 'loud shock break', g: 'scare ruin annoy', s: 'The speaker blasts at maximum volume. Windows shatter.' }] },
  computer: { n: 'computer', w: 18, h: 18, tr: [{ fx: 'shock see mind', g: 'steal trick find fix', s: 'You hack the mainframe. That is how hacking works.' }] },
  statue: { n: 'statue', w: 14, h: 40 }, gem: { n: 'diamond', w: 12, h: 22 }, painting: { n: 'painting', w: 22, h: 18, y: -24 }, crown: { n: 'crown', w: 12, h: 22 },
  trophy: { n: 'trophy', w: 14, h: 18 }, money: { n: 'money bag', w: 10, h: 11 }, fire: { n: 'fire', w: 26, h: 20 }, bomb: { n: 'bomb', w: 14, h: 17 }, stroller: { n: 'stroller', w: 16, h: 16 },
  kite: { n: 'kite', w: 10, h: 18 }, icecream: { n: 'ice cream truck', w: 30, h: 26, tr: [{ fx: 'food freeze lift', g: 'calm cheer catch', s: 'Free ice cream for everyone! Instant peace.' }] },
  pie: { n: 'pie', w: 12, h: 5, tr: [{ fx: 'push lift fast', g: 'stop ruin annoy', s: 'Pie. To the face. Comedy gold.' }] },
  cart: { n: 'shopping cart', w: 14, h: 14, tr: [{ fx: 'push fast lift', g: 'stop catch escape', s: 'The shopping cart hurtles across the floor like a missile.' }] },
  manhole: { n: 'manhole', w: 14, h: 4, tr: [{ fx: 'lift push break', g: 'stop catch escape', s: 'The manhole cover flips open at exactly the right moment.' }] },
  hive: { n: 'beehive', w: 12, h: 36, tr: [{ fx: 'push break lift summon', g: 'stop scare ruin escape annoy', s: 'Bees. So many bees. Everyone runs.' }] },
  scroll: { n: 'secret recipe', w: 10, h: 12 }, slime: { n: 'slime', w: 28, h: 9 },
  trampoline: { n: 'trampoline', w: 24, h: 8, tr: [{ fx: 'push grow lift', g: 'rescue escape deliver', s: 'BOING! Perfect trajectory.' }] },
};
for (const k in LIB) { const L = LIB[k]; if (L.npc) { L.w = 16; L.h = 30; } if (L.tr) L.tr.forEach(t => { t.fx = t.fx.split(' '); t.g = t.g.split(' '); }); }

// ---------- backgrounds ----------
function dith(c, x, y, w, h, a, b) { px(c, x, y, w, h, a); for (let j = 0; j < h; j++) for (let i = (j % 2); i < w; i += 2) px(c, x + i, y + j, 1, 1, b); }
function sky(c, top, bot, h = GY) { const n = 6; for (let i = 0; i < n; i++) px(c, 0, i * h / n, W, h / n + 1, i < n / 2 ? top : bot); dith(c, 0, Math.floor(h / 2) - 1, W, 2, top, bot); }
function clouds(c, t) { for (let i = 0; i < 3; i++) { const x = ((i * 97 + t * 4) % (W + 40)) - 30, y = 10 + i * 9; px(c, x, y, 22, 5, '#ffffff'); px(c, x + 5, y - 3, 12, 3, '#ffffff'); } }
function city(c, col, win) { const hs = [40, 62, 34, 74, 50, 66, 38, 58, 44, 70]; for (let i = 0; i < hs.length; i++) { const x = i * 26, h = hs[i]; px(c, x, GY - 16 - h, 24, h, col); for (let wy = GY - 12 - h; wy < GY - 20; wy += 6) for (let wx = x + 3; wx < x + 21; wx += 5) px(c, wx, wy, 2, 3, ((wx * 7 + wy) % 5 === 0) ? shade(win, -0.4) : win); } }
const BG = {
  street(c, t) { sky(c, '#7fc8ff', '#a8dcff'); clouds(c, t); city(c, '#c9a27a', '#ffe9a0'); px(c, 0, GY - 16, W, 16, '#b0b0b0'); for (let x = 0; x < W; x += 16) px(c, x, GY - 16, 1, 16, '#9a9a9a'); px(c, 0, GY, W, H - GY, '#3a3a3a'); for (let x = 4; x < W; x += 24) px(c, x, GY + 9, 12, 2, '#f5c400'); px(c, 0, GY - 1, W, 1, '#7a7a7a'); },
  night(c, t) { sky(c, '#141432', '#2a2a5a'); px(c, 200, 12, 14, 14, '#f4f0c8'); px(c, 204, 14, 3, 3, '#d8d0a0'); for (let i = 0; i < 20; i++) px(c, (i * 53) % W, (i * 31) % 50, 1, 1, '#ffffff'); city(c, '#2a2a44', '#ffe066'); px(c, 0, GY - 16, W, 16, '#4a3a3a'); for (let y = GY - 16; y < GY; y += 4) for (let x = (y % 8 ? 0 : 6); x < W; x += 12) px(c, x, y, 1, 4, '#3a2a2a'); px(c, 0, GY, W, H - GY, '#26262e'); },
  park(c, t) { sky(c, '#8fd4ff', '#c8ecff'); clouds(c, t); px(c, 0, 70, W, 20, '#6fbf4a'); for (let x = 0; x < W; x += 40) px(c, x, 64 + (x % 3) * 3, 40, 10, '#5fae3c'); px(c, 0, 88, W, GY - 88, '#7fd05a'); dith(c, 0, GY - 8, W, 8, '#7fd05a', '#6fbf4a'); px(c, 0, GY, W, H - GY, '#d8c08a'); dith(c, 0, GY, W, 2, '#d8c08a', '#c0a870'); },
  bank(c) { px(c, 0, 0, W, GY, '#e8dcc0'); for (let x = 12; x < W; x += 48) { px(c, x, 8, 12, GY - 8, '#f4ecd8'); px(c, x - 2, 6, 16, 4, '#d8ccb0'); px(c, x + 3, 10, 1, GY - 14, '#d8ccb0'); } px(c, 0, 0, W, 8, '#c8b890'); px(c, 0, GY - 20, W, 2, '#a89870'); px(c, 0, GY, W, H - GY, '#3a3a3a'); for (let x = 0; x < W; x += 16) for (let y = GY; y < H; y += 8) if ((x / 16 + (y - GY) / 8) % 2 === 0) px(c, x, y, 16, 8, '#f4f4f4'); },
  kitchen(c) { for (let x = 0; x < W; x += 8) for (let y = 0; y < GY - 30; y += 8) px(c, x, y, 8, 8, (x + y) % 16 ? '#e8f4ff' : '#c8e4ff'); px(c, 0, GY - 30, W, 30, '#8a5a2a'); px(c, 0, GY - 30, W, 3, '#c0c8d0'); for (let x = 10; x < W; x += 36) px(c, x, GY - 24, 28, 20, '#6b4a2a'), px(c, x + 12, GY - 16, 4, 2, '#c0c8d0'); px(c, 30, 20, 40, 20, '#9aa3ad'); px(c, 160, 16, 50, 26, '#9ad0ff'); px(c, 184, 16, 2, 26, '#f4f4f4'); px(c, 0, GY, W, H - GY, '#d6262e'); for (let x = 0; x < W; x += 12) for (let y = GY; y < H; y += 6) if ((x / 12 + (y - GY) / 6) % 2) px(c, x, y, 12, 6, '#f4f4f4'); },
  rooftop(c, t) { sky(c, '#ff8a5a', '#ffc870'); px(c, 180, 40, 30, 30, '#ffe066'); city(c, '#6a3a5a', '#ffd080'); px(c, 0, GY - 6, W, 6, '#8a8a8a'); px(c, 0, GY, W, H - GY, '#5a5a62'); px(c, 200, GY - 22, 30, 16, '#9aa3ad'); px(c, 204, GY - 18, 22, 1, '#6d7680'); px(c, 204, GY - 14, 22, 1, '#6d7680'); },
  market(c) { px(c, 0, 0, W, GY, '#f4f0e0'); px(c, 0, 0, W, 10, '#2fa24a'); const cs = ['#d6262e', '#f5c400', '#2f7de1', '#ff8a1e', '#2fa24a', '#ff6fb5']; for (let s = 0; s < 3; s++) { const y = 22 + s * 26; px(c, 0, y + 18, W, 3, '#9aa3ad'); for (let x = 2; x < W; x += 6) px(c, x, y + 8 + (x % 4), 5, 10 - (x % 4), cs[(x / 6 + s) % 6 | 0]); } px(c, 0, GY, W, H - GY, '#c8c8c0'); for (let x = 0; x < W; x += 20) px(c, x, GY, 1, H - GY, '#b0b0a8'); },
  beach(c, t) { sky(c, '#5cc8ff', '#a8e4ff', 70); px(c, 30, 14, 16, 16, '#fff07a'); clouds(c, t); px(c, 0, 70, W, 26, '#2f8fd0'); for (let x = 0; x < W; x += 10) px(c, (x + t * 6) % W, 74 + (x % 3) * 6, 6, 1, '#9ad0ff'); px(c, 0, 94, W, 4, '#f4f4f4'); px(c, 0, 98, W, H - 98, '#f0d890'); dith(c, 0, 98, W, 3, '#f0d890', '#9ad0ff'); px(c, 220, 50, 3, 50, '#8a5a2a'); px(c, 208, 46, 28, 5, '#2fa24a'); },
  lab(c, t) { px(c, 0, 0, W, GY, '#1d4a4a'); for (let x = 0; x < W; x += 32) px(c, x, 0, 1, GY, '#164040'); for (let i = 0; i < 4; i++) { const x = 20 + i * 60; px(c, x, 30, 12, 40, '#9ad0ff'); px(c, x + 1, 40, 10, 30, i % 2 ? '#7fe030' : '#ff6fd8'); px(c, x + 3 + Math.round(Math.sin(t * 3 + i) * 2), 50 - ((t * 10 + i * 7) % 18), 2, 2, '#ffffff'); px(c, x - 2, 70, 16, 3, '#6d7680'); } px(c, 0, GY, W, H - GY, '#4a5a5a'); for (let x = 0; x < W; x += 16) px(c, x, GY, 1, H - GY, '#3a4a4a'); },
  museum(c) { px(c, 0, 0, W, GY, '#8a2a3a'); px(c, 0, 0, W, 6, '#5a1a28'); for (let x = 0; x < W; x += 64) px(c, x, 6, 6, GY - 6, '#d8ccb0'); px(c, 0, GY - 10, W, 10, '#6a1a2a'); px(c, 0, GY, W, H - GY, '#8a5a2a'); for (let x = 0; x < W; x += 8) px(c, x, GY, 1, H - GY, '#7a4a20'); },
  party(c, t) { px(c, 0, 0, W, GY, '#ff9ac8'); for (let x = 0; x < W; x += 20) px(c, x, 0, 10, GY, '#ffaad4'); const cs = ['#d6262e', '#f5c400', '#2f7de1', '#2fa24a']; for (let x = 0; x < W; x += 10) px(c, x, 10 + Math.round(Math.sin(x / 20) * 3), 6, 5, cs[(x / 10) % 4]); px(c, 124, 18, 10, 10, '#c0c8d0'); px(c, 128, 0, 1, 18, '#888'); if (Math.sin(t * 6) > 0) px(c, 126, 20, 2, 2, '#ffffff'); px(c, 0, GY, W, H - GY, '#7a3a5a'); for (let x = 0; x < W; x += 16) px(c, x, GY, 8, H - GY, '#8a4a6a'); },
  zoo(c, t) { sky(c, '#8fd4ff', '#c8ecff'); clouds(c, t); px(c, 0, 60, W, GY - 60, '#6fbf4a'); for (let i = 0; i < 5; i++) { const x = i * 56 + 10; px(c, x + 8, 50, 4, 30, '#6b4a2a'); px(c, x, 36, 20, 18, '#2f8f3a'); } for (let x = 0; x < W; x += 6) px(c, x, 70, 1, 30, '#555'); px(c, 0, 70, W, 2, '#555'); px(c, 0, 98, W, 2, '#555'); px(c, 0, GY, W, H - GY, '#d8c08a'); },
  office(c) { px(c, 0, 0, W, GY, '#d8dce0'); for (let x = 20; x < W; x += 70) { px(c, x, 14, 40, 30, '#9ad0ff'); px(c, x + 19, 14, 2, 30, '#f4f4f4'); } for (let x = 0; x < W; x += 64) px(c, x, 70, 60, 30, '#8a9aa8'); px(c, 0, GY, W, H - GY, '#5a6a7a'); dith(c, 0, GY, W, H - GY, '#5a6a7a', '#52606e'); },
  sewer(c, t) { px(c, 0, 0, W, GY, '#2a3a2a'); for (let y = 0; y < GY; y += 8) for (let x = (y % 16 ? 0 : 8); x < W; x += 16) px(c, x, y, 15, 7, '#334433'); px(c, 0, 60, W, 2, '#1d2a1d'); px(c, 0, GY, W, H - GY, '#4a6a2a'); for (let x = 0; x < W; x += 9) px(c, (x + t * 10) % W, GY + 6 + (x % 4) * 3, 4, 1, '#6a8a3a'); px(c, 100, 20, 30, 24, '#111a11'); },
};
const BG_NAMES = Object.keys(BG);
