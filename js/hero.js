// ============================================================
//  SUPER RANDOM — the hero
// ============================================================
// The player's hero is built on the doll bodies of the reference sheet: a small posable 3D doll made of
// ellipsoids and rounded cones, with the six builds (lean, average, stocky; slim, average, curvy) measured
// off the sheet. Every outfit and costume is layered onto it as its own shell: skin-tight, loose or baggy,
// cut off at hems and cuffs. Each view is ray-cast straight into pixels, shaded in four tones with the shared
// palettes and inked like the rest of the art. The traced faces and hair from the hair sheets go on top as drawn.
//
// Views: 'fight'    the boxing stance, three-quarter view facing right (creator, hub)
//        'portrait' head and shoulders (the hero card)
//        'battle'   over-the-shoulder back shot in combat, with the punch frames
//        'back'     the back of the head and shoulders, straight on, for cutscenes
//
// Model space: sprite pixels at scale 1, y up from the soles, x to the doll's left (the viewer's right when it
// faces us), z out of its chest.

// ---------- vectors ----------
const vAdd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vMul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vLen = (a) => Math.hypot(a[0], a[1], a[2]);
const vNorm = (a) => vMul(a, 1 / (vLen(a) || 1));
const vLerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---------- the doll bodies ----------
// Measured off the base-body sheet (outline removed) and scaled to a 118-pixel figure. Heights are from the soles.
// sh: shoulder joint, hip: hip joint (half spacing, height), chest/waist/pelvis: ellipsoids (half sizes),
// arm/leg: radii along the limb, fist: half size of the clenched hand.
const DOLL_BASE = {
  masc: { top: 118, headY: 106.5, neckR: 4.4, neckY: 91, sh: [13, 87.5], delt: 4.6, chest: [0, 81, 10.4, 8.2, 6.6], waist: [0, 68.5, 8.4, 6, 5.5], pelvis: [0, 58, 9.8, 6.6, 6.1],
    breast: 0, hip: [5.3, 52], knee: 30.5, ankle: 9, arm: { up: [4.3, 3.7], fore: [3.7, 3.1], upLen: 19.5, foreLen: 13.5, fist: 4.7 },
    leg: { thigh: [6.3, 4.6], calf: 5, ankle: 3.3 }, foot: { len: 15, r: [3.9, 3] } },
  fem: { top: 115, headY: 104, neckR: 3.7, neckY: 89, sh: [11.4, 86], delt: 3.8, chest: [0, 80, 9, 7.6, 6], waist: [0, 67.5, 7, 6, 4.8], pelvis: [0, 57.5, 10.4, 7, 6],
    breast: 3.6, hip: [5.6, 51.5], knee: 30, ankle: 9, arm: { up: [3.6, 3.1], fore: [3.2, 2.7], upLen: 18.5, foreLen: 13, fist: 4.1 },
    leg: { thigh: [6.2, 4.1], calf: 4.4, ankle: 2.8 }, foot: { len: 14, r: [3.5, 2.7] } },
};
// each build as changes to the average one: w widens shoulders/chest, waist and hips, a thickens arms, l thickens legs
const DOLL_BUILD = {
  masc: { average: {}, lean: { sh: 0.92, chest: 0.88, waist: 0.9, pelvis: 0.94, a: 0.86, l: 0.88, neck: 0.9 },
    stocky: { sh: 1.17, chest: 1.26, chestZ: 1.2, waist: 1.24, waistZ: 1.25, pelvis: 1.14, a: 1.28, l: 1.16, neck: 1.28, delt: 1.25, fist: 1.12 } },
  fem: { average: {}, lean: { sh: 0.95, chest: 0.92, waist: 0.92, pelvis: 0.9, a: 0.9, l: 0.88, breast: 0.8, neck: 0.95 },
    curvy: { sh: 1.03, chest: 1.04, waist: 1.02, pelvis: 1.2, pelvisY: 1.1, a: 1.06, l: 1.17, breast: 1.25, hip: 1.14 } },
};
const BUILD_OF = { skinny: 'lean', slim: 'lean', buff: 'stocky', round: 'stocky' };
function dollOf(L) {
  const fig = L.fig === 'fem' ? 'fem' : 'masc', B0 = DOLL_BASE[fig];
  let b = BUILD_OF[L.body] || L.body || 'average'; if (!DOLL_BUILD[fig][b]) b = 'average';
  const m = DOLL_BUILD[fig][b], f = (k) => m[k] || 1;
  const D = JSON.parse(JSON.stringify(B0));
  D.fig = fig; D.build = b;
  D.sh[0] *= f('sh'); D.delt *= f('delt') * (f('a') > 1 ? 1.05 : 1); D.neckR *= f('neck');
  D.chest[2] *= f('chest'); D.chest[4] *= f('chestZ'); D.waist[2] *= f('waist'); D.waist[4] *= f('waistZ');
  D.pelvis[2] *= f('pelvis'); D.pelvis[3] *= f('pelvisY'); D.breast *= f('breast'); D.hip[0] *= f('hip');
  for (const k of ['up', 'fore']) D.arm[k] = D.arm[k].map(r => r * f('a'));
  D.arm.fist *= f('fist');
  D.leg.thigh = D.leg.thigh.map(r => r * f('l')); D.leg.calf *= f('l'); D.leg.ankle *= Math.sqrt(f('l'));
  D.legLen = [D.hip[1] - D.knee, D.knee - D.ankle];
  return D;
}

// ---------- poses ----------
// Two-bone reach: from joint a toward target t with bone lengths l1, l2, bending toward the pole direction.
function reach(a, t, l1, l2, pole) {
  const d = vSub(t, a), dl = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, vLen(d))), dir = vNorm(d);
  const x = (l1 * l1 - l2 * l2 + dl * dl) / (2 * dl), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const pp = vNorm(vSub(pole, vMul(dir, vDot(pole, dir))));
  return [vAdd(vAdd(a, vMul(dir, x)), vMul(pp, h)), vAdd(a, vMul(dir, dl))];
}
// A pose: how far the body sinks, where the fists and ankles go (relative to the doll), the elbow and knee poles.
// L = the doll's left (+x), R = its right. The stance is orthodox: left side forward.
const HERO_POSES = {
  rest: { sink: 0, fistL: (D) => [D.sh[0] + 3.5, D.sh[1] - 31, 1], fistR: (D) => [-D.sh[0] - 3.5, D.sh[1] - 31, 1],
    elbow: [[0.4, 0, -1], [-0.4, 0, -1]], ankL: (D) => [D.hip[0] + 4, D.ankle, 0], ankR: (D) => [-D.hip[0] - 4, D.ankle, 0], knee: [[0.2, 0, 1], [-0.2, 0, 1]], toe: [[0.25, 0, 1], [-0.25, 0, 1]] },
  guard: { sink: 6, twist: 0.2, fistL: (D) => [D.sh[0] * 0.55, D.sh[1] + 3, 17], fistR: (D) => [-D.sh[0] * 0.95, D.sh[1] + 1, 8],
    elbow: [[0.7, -1, -0.3], [-0.7, -1, -0.2]], ankL: (D) => [D.hip[0] + 13, D.ankle, 9], ankR: (D) => [-D.hip[0] - 13, D.ankle, -3], knee: [[0.7, 0, 1], [-0.8, 0, 0.7]], toe: [[0.45, 0, 1], [-0.75, 0, 0.7]] },
};
// the punch, seen from behind in battle: wind-up (fist cocked by the ear), strike (thrown at the enemy), recover
HERO_POSES.wind = Object.assign({}, HERO_POSES.guard, { fistR: (D) => [-D.sh[0] - 7, D.sh[1] + 6, -1], elbow: [[0.7, -1, -0.3], [-1, -0.6, -0.6]] });
HERO_POSES.strike = Object.assign({}, HERO_POSES.guard, { twist: -0.15, fistR: (D) => [-D.sh[0] - 11, D.sh[1] + 9, 25], elbow: [[0.7, -1, -0.3], [-1, -0.2, 0]] });
HERO_POSES.recover = Object.assign({}, HERO_POSES.guard, { fistR: (D) => [-D.sh[0] - 4, D.sh[1] + 4, 8], elbow: [[0.7, -1, -0.3], [-1, -0.8, -0.3]] });
HERO_POSES.bguard = Object.assign({}, HERO_POSES.guard, { fistL: (D) => [D.sh[0] * 0.3, D.sh[1] + 1, 14], fistR: (D) => [-D.sh[0] * 0.5, D.sh[1] - 1, 10], elbow: [[0.4, -1, 0], [-0.4, -1, 0]] });
HERO_POSES.hurt = Object.assign({}, HERO_POSES.guard, { sink: 5, twist: 0.3 });

// The skeleton for a doll in a pose: every joint as a model-space point.
function skeleton(D, pose) {
  const P = HERO_POSES[pose] || HERO_POSES.guard, s = P.sink || 0, tw = P.twist || 0;
  // the upper body turns about the spine by tw (left shoulder forward when positive)
  const turn = ([x, y, z]) => [x * Math.cos(tw) - z * Math.sin(tw), y, x * Math.sin(tw) + z * Math.cos(tw)];
  const up = (p) => { const q = turn(p); return [q[0], q[1] - s, q[2]]; };
  const J = { D, pose };
  J.head = up([0, D.headY, 0.6]);
  J.neckA = up([0, D.neckY - 3, -0.6]); J.neckB = up([0, D.headY - 6, 0]);
  J.chest = up(D.chest.slice(0, 2).concat([0])); J.waist = [0, D.waist[1] - s, 0]; J.pelvis = [0, D.pelvis[1] - s, 0];
  J.shL = up([D.sh[0], D.sh[1], 0]); J.shR = up([-D.sh[0], D.sh[1], 0]);
  J.brL = up([D.chest[2] * 0.42, D.chest[1] - 2.5, D.chest[4] * 0.72]); J.brR = up([-D.chest[2] * 0.42, D.chest[1] - 2.5, D.chest[4] * 0.72]);
  const A = D.arm;
  for (const [side, sh, fist, pole] of [['L', J.shL, P.fistL(D), P.elbow[0]], ['R', J.shR, P.fistR(D), P.elbow[1]]]) {
    const f = [fist[0], fist[1] - s, fist[2]];
    const [el, wr] = reach(sh, f, A.upLen, A.foreLen, pole);
    J['el' + side] = el; J['wr' + side] = wr;
    J['fist' + side] = vAdd(wr, vMul(vNorm(vSub(wr, el)), A.fist * 0.55));
  }
  for (const [side, x, ank, pole, toe] of [['L', 1, P.ankL(D), P.knee[0], P.toe[0]], ['R', -1, P.ankR(D), P.knee[1], P.toe[1]]]) {
    const hip = [x * D.hip[0], D.hip[1] - s, 0];
    const [kn, an] = reach(hip, ank, D.legLen[0], D.legLen[1], pole);
    J['hip' + side] = hip; J['kn' + side] = kn; J['an' + side] = an;
    const td = vNorm(toe);
    J['heel' + side] = [an[0] - td[0] * 2.4, D.foot.r[0], an[2] - td[2] * 2.4];
    J['toe' + side] = [an[0] + td[0] * (D.foot.len - 4), D.foot.r[1], an[2] + td[2] * (D.foot.len - 4)];
  }
  return J;
}

// ---------- distance shapes ----------
function sdfEll(c, r) {
  const m = Math.min(r[0], r[1], r[2]);
  return (x, y, z) => {
    const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2];
    const k0 = Math.sqrt(a * a + b * b + d * d), k1 = Math.sqrt(a * a / (r[0] * r[0]) + b * b / (r[1] * r[1]) + d * d / (r[2] * r[2]));
    return k1 > 1e-6 ? k0 * (k0 - 1) / k1 : -m;
  };
}
function sdfCone(a, b, r1, r2) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  if (a2 <= 0.01) { const r = Math.max(r1, r2), c = r1 > r2 ? a : b; return (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r; }
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2], yy = px * bx + py * by + pz * bz, zz = yy - l2;
    const qx = px * l2 - bx * yy, qy = py * l2 - by * yy, qz = pz * l2 - bz * yy;
    const x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2, k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
  };
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// a shape: its distance function, a bounding sphere, an optional cut plane [nx, ny, nz, h] (keeps n·p <= h)
const E = (c, r, clip) => ({ f: sdfEll(c, r), b: [c[0], c[1], c[2], Math.max(r[0], r[1], r[2])], clip });
const C = (a, b, r1, r2, clip) => ({ f: sdfCone(a, b, r1, r2), b: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, vLen(vSub(a, b)) / 2 + Math.max(r1, r2)], clip });
const F = (f, b, clip) => ({ f, b, clip });
// cut planes: keep below/above a height, or one end of a bone at a fraction t along it
const below = (y) => [0, 1, 0, y], above = (y) => [0, -1, 0, -y];
const keepStart = (a, b, t) => { const n = vNorm(vSub(b, a)); return [n[0], n[1], n[2], vDot(n, vLerp(a, b, t))]; };
const keepEnd = (a, b, t) => { const n = vNorm(vSub(a, b)); return [n[0], n[1], n[2], vDot(n, vLerp(a, b, t))]; };

// A layer: shapes blended together (k), pushed out by off (cloth over skin), painted with mat(x, y, z, n)
// which returns a palette key, or [key, mode] (mode 1: a dark seam, 2: a light highlight).
function layer(shapes, mat, o = {}) {
  shapes = shapes.filter(Boolean);
  const k = o.k || 2, off = o.off || 0, cut = o.cut || null, clips = o.clip || [];
  const fs = shapes.map(s => s.clip ? ((f, [nx, ny, nz, h]) => (x, y, z) => Math.max(f(x, y, z), nx * x + ny * y + nz * z - h))(s.f, s.clip) : s.f);
  const n = fs.length;
  const dist = (x, y, z) => {
    let d = fs[0](x, y, z);
    for (let i = 1; i < n; i++) d = smin(d, fs[i](x, y, z), k);
    d -= off;
    for (const [nx, ny, nz, h] of clips) d = Math.max(d, nx * x + ny * y + nz * z - h);
    if (cut) d = Math.max(d, -cut(x, y, z));
    return d;
  };
  // bounding sphere around every shape
  let c = [0, 0, 0], w = 0; for (const s of shapes) { c = vAdd(c, s.b.slice(0, 3)); w++; } c = vMul(c, 1 / w);
  let r = 0; for (const s of shapes) r = Math.max(r, vLen(vSub(s.b.slice(0, 3), c)) + s.b[3]);
  return { dist, mat: typeof mat === 'function' ? mat : () => mat, b: [c[0], c[1], c[2], r + off + k + 0.5], name: o.name || '' };
}

// ---------- the body and its clothes ----------
// Shape lists for each part of the posed doll, inflated by `o` (so clothes can reuse them).
function bodyShapes(J, o = 0) {
  const D = J.D, A = D.arm, Lg = D.leg, S = {};
  const t = (k) => [J[k][0], J[k][1], J[k][2]];
  S.chest = E(J.chest, [D.chest[2] + o, D.chest[3] + o, D.chest[4] + o]);
  S.waist = E(J.waist, [D.waist[2] + o, D.waist[3] + o, D.waist[4] + o]);
  S.pelvis = E(J.pelvis, [D.pelvis[2] + o, D.pelvis[3] + o, D.pelvis[4] + o]);
  S.breasts = D.breast ? [E(J.brL, [D.breast + o, D.breast * 0.9 + o, D.breast * 0.8 + o]), E(J.brR, [D.breast + o, D.breast * 0.9 + o, D.breast * 0.8 + o])] : [];
  S.neck = C(t('neckA'), t('neckB'), D.neckR + o, D.neckR * 0.92 + o);
  S.deltL = E(J.shL, [D.delt + o, D.delt + o, D.delt + o]); S.deltR = E(J.shR, [D.delt + o, D.delt + o, D.delt + o]);
  for (const s of ['L', 'R']) {
    S['up' + s] = C(J['sh' + s], J['el' + s], A.up[0] + o, A.up[1] + o);
    S['fore' + s] = C(J['el' + s], J['wr' + s], A.fore[0] + o, A.fore[1] + o);
    const fd = vNorm(vSub(J['wr' + s], J['el' + s]));
    S['fist' + s] = C(vSub(J['fist' + s], vMul(fd, A.fist * 0.3)), vAdd(J['fist' + s], vMul(fd, A.fist * 0.25)), A.fist * 0.92 + o, A.fist * 0.85 + o);
    S['thigh' + s] = C(J['hip' + s], J['kn' + s], Lg.thigh[0] + o, Lg.thigh[1] + o);
    const calf = vLerp(J['kn' + s], J['an' + s], 0.3);
    S['knee' + s] = C(J['kn' + s], calf, Lg.thigh[1] + o, Lg.calf + o);
    S['shin' + s] = C(calf, J['an' + s], Lg.calf + o, Lg.ankle + o);
    S['foot' + s] = C(J['heel' + s], J['toe' + s], D.foot.r[0] + o, D.foot.r[1] + o, above(0));
    S['calf' + s] = calf;
  }
  return S;
}
const arms = (S, s) => [S['up' + s], S['fore' + s], S['fist' + s]];
const legs = (S, s) => [S['thigh' + s], S['knee' + s], S['shin' + s]];

// patterns painted on the costume, in model space: [x, y, z] the point, n its normal
function suitPattern(cos, D, J) {
  const pat = cos.pat, chY = J.chest[1], wY = J.waist[1];
  return (x, y, z, n) => {
    const torso = y > wY - 8 && y < chY + 9 && Math.abs(x) < D.chest[2] + 3;
    const front = n[2] > 0.15;
    switch (pat) {
      case 'vee': if (torso && front && Math.abs(Math.abs(x) - (y - wY + 2) * 0.62) < 1.6 && y > wY - 2) return 'c2'; break;
      case 'chest': if (torso && y > chY - 3 && y < chY + 7) return 'c2'; break;
      case 'panels': if (torso && Math.abs(x) > D.chest[2] * 0.55) return 'c2'; if (!torso && Math.abs(n[0]) > 0.72) return 'c2'; break;
      case 'sides': if (Math.abs(n[0]) > 0.78 && y < chY + 6) return 'c2'; break;
      case 'chevron': if (torso && front && Math.abs((chY + 7 - y) - Math.abs(x) * 0.8) < 1.5) return 'c2'; break;
      case 'split': if (x < 0) return 'c2'; break;
      case 'bolt': if (torso && front) { const u = y - chY - 1, xx = x + (u > 0 ? -u * 0.5 : -u * 0.9) - (u > 0 ? 2 : -1); if (Math.abs(xx) < 1.3 && Math.abs(u) < 7) return 'c2'; } break;
    }
    return 'c1';
  };
}

// The scene for a look in a pose: a list of layers.
function heroScene(L, pose) {
  const cos = L.outfit === 'costume' && L.cos ? L.cos : null, D = dollOf(L), J = skeleton(D, pose);
  const S = bodyShapes(J), out = [];
  const wY = J.waist[1], chY = J.chest[1], pY = J.pelvis[1];
  // the doll itself
  out.push(layer([S.chest, S.waist, S.pelvis, ...S.breasts, S.neck, S.deltL, S.deltR], 'skin', { k: 4.5, name: 'torso' }));
  for (const s of ['L', 'R']) {
    out.push(layer(arms(S, s), 'skin', { k: 1.6, name: 'arm' + s }));
    out.push(layer(legs(S, s), 'skin', { k: 1.8, name: 'leg' + s }));
    out.push(layer([S['foot' + s]], 'skin', { k: 1, name: 'foot' + s }));
  }
  const shell = (o) => bodyShapes(J, o);
  const ankleCut = (s, t) => keepStart(J['kn' + s], J['an' + s], t);
  const sleeve = (A, s, t) => Object.assign({}, A['up' + s], { clip: keepStart(J['sh' + s], J['el' + s], t) });
  const foreSleeve = (A, s, t) => Object.assign({}, A['fore' + s], { clip: keepStart(J['el' + s], J['wr' + s], t) });
  const shoes = (col, o = 1.3) => { const A = shell(o); for (const s of ['L', 'R']) out.push(layer([A['foot' + s], Object.assign({}, A['shin' + s], { clip: keepEnd(A['calf' + s], J['an' + s], 0.82) })], (x, y) => (y < 2.2 ? 'sole' : col), { k: 1.5, name: 'shoe' + s })); };
  const belt = (o, col, buckle) => {
    const A = shell(o);
    out.push(layer([A.waist, A.pelvis], (x, y, z, n) => (buckle && Math.abs(x) < 1.8 && n[2] > 0.5 ? 'gold' : col), { k: 4, clip: [below(wY - 3.2), above(wY - 6.2)], name: 'belt' }));
  };
  if (!cos) {
    const top = L.top || 'tee', bot = L.bottom || 'jeans';
    // bottoms first, so tops can hang over the waistband
    if (bot === 'jeans' || bot === 'cargo') {
      const o = bot === 'cargo' ? 1.6 : 0.8, A = shell(o), cargo = bot === 'cargo';
      for (const s of ['L', 'R']) {
        const parts = [Object.assign({}, A['thigh' + s]), Object.assign({}, A['knee' + s]), Object.assign({}, A['shin' + s], { clip: ankleCut(s, 0.9) })];
        const side = s === 'L' ? 1 : -1;
        out.push(layer(parts, (x, y, z, n) => {
          if (cargo && y > J['kn' + s][1] + 3 && y < J['kn' + s][1] + 11 && n[0] * side > 0.35) return Math.abs(y - J['kn' + s][1] - 10.5) < 0.6 || n[0] * side < 0.5 ? ['pants', 1] : 'pants';   // thigh pocket
          return 'pants';
        }, { k: 2.4, name: 'pants' + s }));
      }
      out.push(layer([A.pelvis, shell(0.8).waist], 'pants', { k: 4, clip: [below(wY - 2.5)], name: 'hips' }));
      belt(1.25, 'belt', true);
    } else if (bot === 'shorts') {
      const A = shell(1.1);
      for (const s of ['L', 'R']) out.push(layer([Object.assign({}, A['thigh' + s], { clip: keepStart(J['hip' + s], J['kn' + s], D.fig === 'fem' ? 0.55 : 0.8) })], 'pants', { k: 1, name: 'shorts' + s }));
      out.push(layer([A.pelvis, shell(0.8).waist], 'pants', { k: 4, clip: [below(wY - 2.5)], name: 'hips' }));
      belt(1.5, 'belt', true);
    } else {
      // skirts hang from the waist as a flared cone with folds
      const long = bot === 'longskirt', yT = wY - 2, yB = long ? J.anL[1] + 6 : (J.knL[1] + J.knR[1]) / 2 + 5;
      // wide enough at the hem for the stance: the legs stay inside
      const lk = long ? 'an' : 'kn', spread = Math.max(Math.abs(J[lk + 'L'][0] - J[lk + 'R'][0]) / 2, long ? Math.abs(J.knL[0] - J.knR[0]) / 2 + 3 : 0), zs = Math.abs(J[lk + 'L'][2] - J[lk + 'R'][2]) / 2, zm = (J[lk + 'L'][2] + J[lk + 'R'][2]) / 2;
      const r0 = D.pelvis[2] + 1.2, r1 = Math.max(long ? D.pelvis[2] * 1.75 + 4 : D.pelvis[2] * 1.45 + 2, spread + (long ? 8 : 6.5)), z0 = D.pelvis[4] + 1, z1 = Math.max(r1 * 0.7, zs + 6);
      const f = (x, y, z) => {
        const t = Math.max(0, Math.min(1, (yT - y) / (yT - yB))), e = Math.pow(t, 0.7), rx = r0 + (r1 - r0) * e, rz = z0 + (z1 - z0) * e;
        z -= zm * t;
        const a = Math.atan2(z, x), fold = 1 + 0.06 * t * Math.cos(a * 9);
        const d = (Math.hypot(x / rx, z / rz) - fold) * Math.min(rx, rz);
        return Math.max(d, y - yT, yB - y);
      };
      out.push(layer([F(f, [0, (yT + yB) / 2, 0, (yT - yB) / 2 + r1 + 2])], (x, y, z, n) => {
        const a = Math.atan2(z, x), t = (yT - y) / (yT - yB);
        return Math.cos(a * 9) < -0.75 && t > 0.15 ? ['pants', 1] : 'pants';
      }, { k: 1, name: 'skirt' }));
      belt(1.4, 'pants', false);
    }
    shoes('shoes');
    // tops
    const sleeves = { tee: 0.55, crop: 0.5, tank: 0, vest: 0 }[top];
    const longSl = ['long', 'button', 'hoodie', 'jacket', 'flannel', 'shearling'].includes(top);
    const tO = top === 'hoodie' ? 1.5 : top === 'tank' || top === 'crop' ? 0.55 : 0.7;
    const under = ['jacket', 'flannel', 'shearling', 'vest'].includes(top);
    const shirtKey = under ? 'under' : 'shirt';
    const A = shell(tO);
    const tParts = [A.chest, A.waist, Object.assign({}, A.pelvis, { clip: below(wY - 4) }), ...(D.breast ? shell(tO).breasts : []), Object.assign({}, A.neck, { clip: below(J.neckA[1] + (top === 'tank' ? 1 : 3)) })];
    const tClip = top === 'crop' ? [above(wY + 4)] : [];
    if (top !== 'tank') tParts.push(A.deltL, A.deltR);
    out.push(layer(tParts, (x, y, z, n) => {
      if (top === 'button' && n[2] > 0.3 && Math.abs(x) < 0.7) return [shirtKey, Math.round(y) % 4 === 0 ? 2 : 1];
      if (top === 'hoodie' && n[2] > 0.3 && y < wY + 4 && y > wY - 4 && Math.abs(x) < 6.5) return Math.abs(Math.abs(x) - 6) < 0.7 || Math.abs(y - wY - 3.5) < 0.6 ? [shirtKey, 1] : shirtKey;   // front pocket
      if (top === 'tank' && Math.abs(x) < D.chest[2] * 0.5 && y > chY + 3.5 && n[2] > 0.2) return 'skin';
      return shirtKey;
    }, { k: 4.5, clip: tClip, cut: top === 'tank' ? ((x, y, z) => Math.max(y - (chY + 6.5), Math.abs(x) - D.chest[2] * 0.4)) : null, name: 'shirt' }));
    for (const s of ['L', 'R']) {
      if (longSl && !under) out.push(layer([A['up' + s], foreSleeve(A, s, 0.9)], shirtKey, { k: 1.4, name: 'sleeve' + s }));
      else if (sleeves && !under) out.push(layer([sleeve(A, s, sleeves)], shirtKey, { k: 1, name: 'sleeve' + s }));
      else if (under) out.push(layer([sleeve(shell(0.6), s, 0.45)], 'under', { k: 1, name: 'usleeve' + s }));
    }
    if (top === 'hoodie' || top === 'vest') {   // the hood lies on the shoulders behind the neck
      const n0 = J.neckA, back = n0[2] - D.chest[4] * 0.55 - 1;
      const hd = E([n0[0], n0[1] + 1.5, back - 1.2], [D.neckR + 4.2, 3.6, 2.6]);
      const ring = C([n0[0] - D.neckR - 2.4, n0[1] + 1.2, back + 1.2], [n0[0] + D.neckR + 2.4, n0[1] + 1.2, back + 1.2], 2.2, 2.2);
      out.push(layer([hd, ring], (x, y, z, n) => (n[1] > 0.55 && z > n0[2] - 3 ? ['shirt', 1] : 'shirt'), { k: 3, name: 'hood' }));
    }
    if (under) {   // an open jacket over the undershirt
      const jO = top === 'jacket' || top === 'shearling' ? 1.9 : 1.35, B2 = shell(jO), key = top === 'vest' ? 'shirt' : 'shirt';
      const parts = [B2.chest, B2.waist, Object.assign({}, B2.pelvis, { clip: below(wY - 5) }), B2.deltL, B2.deltR, Object.assign({}, B2.neck, { clip: below(J.neckA[1] + 2.5) })];
      const open = (x, y, z) => Math.max(Math.abs(x) - (top === 'vest' ? 2.6 : 3.4) - Math.max(0, y - chY) * 0.25, -z);
      const plaid = top === 'flannel';
      const mat = (x, y, z, n) => {
        if (plaid && (((x + 40) % 5 < 1.1) || ((y + 40) % 5 < 1.1))) return 'plaid';
        if (top === 'shearling' && y > chY + 4 && n[2] > -0.3) return 'fleece';
        if (Math.abs(Math.abs(x) - (top === 'vest' ? 2.6 : 3.4) - Math.max(0, y - chY) * 0.25) < 0.9 && z > 0) return [key, 2];   // the lit lapel edge
        return key;
      };
      out.push(layer(parts, mat, { k: 4.5, cut: open, name: 'jacket' }));
      if (top !== 'vest') for (const s of ['L', 'R']) out.push(layer([B2['up' + s], foreSleeve(B2, s, 0.88)], (x, y, z, n) => {
        if (top === 'shearling' && vLen(vSub([x, y, z], J['wr' + s])) < 4.2) return 'fleece';
        if (plaid && (((x + 40) % 5 < 1.1) || ((y + 40) % 5 < 1.1))) return 'plaid';
        return key;
      }, { k: 1.4, name: 'jsleeve' + s }));
    }
    if (L.tie === 'plaid') {   // a shirt tied round the waist, its sleeves knotted in front
      const B3 = shell(2.2);
      out.push(layer([B3.waist, B3.pelvis], (x, y) => ((Math.floor((x + 40) / 2) + Math.floor((y + 40) / 2)) % 2 ? 'tie' : 'tieD'), { k: 4, clip: [below(wY - 3), above(wY - 8)], name: 'tie' }));
      const zf = D.pelvis[4] + 2.6;
      out.push(layer([C([-1.5, wY - 5, zf], [-3, wY - 14, zf + 0.5], 1.9, 1.5), C([1.5, wY - 5, zf], [3.5, wY - 13, zf + 0.3], 1.9, 1.5)], 'tie', { k: 1.5, name: 'knot' }));
    }
  } else {
    // ---------- costumes ----------
    const suit = cos.suit || 'spandex', pat = suitPattern(cos, D, J);
    const baggy = suit === 'tracksuit' || suit === 'onesie' ? 1.5 : suit === 'tactical' ? 0.7 : 0.45;
    const A = shell(baggy), gl = cos.gloves || 'none', bo = cos.boots || 'none';
    const stripe = suit === 'tracksuit' ? (x, y, z, n) => (Math.abs(n[0]) > 0.82 ? 'c2' : 'c1') : null;
    const sMat = suit === 'tactical' ? 'tact' : stripe || pat;
    out.push(layer([A.chest, A.waist, A.pelvis, ...(D.breast ? A.breasts : []), A.deltL, A.deltR, Object.assign({}, A.neck, { clip: below(J.neckA[1] + (suit === 'onesie' ? 9 : 5)) })],
      suit === 'tracksuit' ? (x, y, z, n) => (n[2] > 0.3 && Math.abs(x) < 0.6 && y > wY - 2 ? ['c1', 2] : 'c1') : sMat, { k: 4.5, name: 'suit' }));
    for (const s of ['L', 'R']) {
      out.push(layer([A['up' + s], foreSleeve(A, s, gl === 'none' ? 1.02 : 0.95), suit === 'onesie' || gl === 'none' ? A['fist' + s] : null], sMat, { k: 1.4, name: 'suitArm' + s }));
      out.push(layer([A['thigh' + s], A['knee' + s], A['shin' + s], suit === 'onesie' ? A['foot' + s] : null], sMat, { k: 1.8, name: 'suitLeg' + s }));
    }
    if (gl !== 'none') { const G = shell(baggy + 0.6); for (const s of ['L', 'R']) out.push(layer([G['fist' + s], Object.assign({}, G['fore' + s], { clip: keepEnd(J['el' + s], J['wr' + s], gl === 'long' ? 0.25 : 0.68) })], 'c2', { k: 1.5, name: 'glove' + s })); }
    if (bo !== 'none' && suit !== 'onesie') { const Bt = shell(baggy + 0.7); for (const s of ['L', 'R']) out.push(layer([Bt['foot' + s], Object.assign({}, Bt['shin' + s], { clip: keepEnd(Bt['calf' + s], J['an' + s], bo === 'tall' ? -0.25 : 0.5) }), bo === 'tall' ? Object.assign({}, Bt['knee' + s], { clip: keepEnd(J['kn' + s], Bt['calf' + s], 0.35) }) : null], (x, y) => (y < 1.4 ? 'c1' : 'c2'), { k: 1.5, name: 'boot' + s })); }
    else if (suit !== 'onesie') shoes('c2', baggy + 0.4);
    if (suit === 'armor') {   // plates over the suit
      const P2 = shell(1.6);
      out.push(layer([P2.chest, ...(D.breast ? P2.breasts : [])], (x, y, z, n) => (n[1] > 0.55 && n[2] > 0 ? ['c1', 2] : Math.abs(x) < 0.5 && n[2] > 0.3 ? ['c1', 1] : 'c1'), { k: 3, clip: [above(wY + 2)], name: 'plate' }));
      for (const s of ['L', 'R']) {
        out.push(layer([E(vAdd(J['sh' + s], [0, 1.2, 0]), [D.delt * 1.6, D.delt * 1.25, D.delt * 1.45])], 'c2', { k: 1, name: 'pauldron' + s }));
        out.push(layer([Object.assign({}, P2['shin' + s], { clip: keepEnd(P2['calf' + s], J['an' + s], 0.2) }), P2['knee' + s]], 'c2', { k: 2, name: 'greave' + s }));
        out.push(layer([Object.assign({}, P2['fore' + s], { clip: keepEnd(J['el' + s], J['wr' + s], 0.2) })], 'c2', { k: 1, name: 'bracer' + s }));
      }
    }
    if (suit === 'tactical') {   // a vest with pouches
      const V2 = shell(2.3);
      out.push(layer([V2.chest, V2.waist, ...(D.breast ? V2.breasts : [])], (x, y, z, n) => (n[2] > 0.3 && y < chY - 1 && y > wY && Math.abs(Math.abs(x) - 4.5) < 2.2 ? (Math.abs(y - chY + 1.6) < 0.7 ? ['pouch', 1] : 'pouch') : 'c1'), { k: 4, clip: [below(chY + 6.5), above(wY - 3)], name: 'vest' }));
    }
    if (cos.belt && cos.belt !== 'none') belt(baggy + 0.9, 'cbelt', true);
    if (cos.extra === 'pads' || cos.extra === 'spikes') for (const s of ['L', 'R']) {
      out.push(layer([E(vAdd(J['sh' + s], [0, 1.5, 0]), [D.delt * 1.5, D.delt * 1.1, D.delt * 1.4])], 'pad', { k: 1, name: 'pad' + s }));
      if (cos.extra === 'spikes') { const b = vAdd(J['sh' + s], [0, 3, 0]); out.push(layer([C(b, vAdd(b, [(s === 'L' ? 3 : -3), 6, 0]), 1.8, 0.3)], 'spike', { k: 1, name: 'spike' + s })); }
    }
    if (cos.extra === 'scarf') {
      const n0 = J.neckA;
      out.push(layer([C([n0[0] - D.neckR - 1.5, n0[1] + 3, n0[2]], [n0[0] + D.neckR + 1.5, n0[1] + 3, n0[2]], 2.8, 2.8), C([n0[0] - 3, n0[1] + 3, n0[2] - D.neckR], [n0[0] - 6, n0[1] - 10, n0[2] - D.chest[4] - 2.5], 2.4, 1.8)], 'scarf', { k: 2.5, name: 'scarf' }));
    }
    // capes hang from the shoulders, curving round the back
    const cape = cos.cape || 'none';
    if (cape !== 'none' && cape !== 'coat') {
      const yT = J.shL[1] + (cape === 'collar' ? 10 : 2), yB = cape === 'short' ? wY - 2 : cape === 'collar' ? J.shL[1] - 1 : 16;
      const w0 = cape === 'collar' ? D.neckR + 4 : D.sh[0] + 3, w1 = cape === 'collar' ? D.neckR + 6 : D.sh[0] * 1.7 + 4, zB = -D.chest[4] - 2.2;
      const f = (x, y, z) => {
        const t = Math.max(0, Math.min(1, (yT - y) / (yT - yB))), w = w0 + (w1 - w0) * t, u = Math.min(1.4, Math.abs(x) / w);
        const zc = zB - t * 4 + u * u * (cape === 'collar' ? 5 : 6) * (1 - t * 0.5) - (pose === 'strike' ? t * 3 : 0);
        const rag = cape === 'tattered' ? 2.5 * (0.5 + 0.5 * Math.sin(x * 1.7) * Math.sin(x * 0.6 + 1)) : 0;
        return Math.max(Math.abs(z - zc) - 0.9, Math.abs(x) - w, y - yT, yB + rag - y);
      };
      out.push(layer([F(f, [0, (yT + yB) / 2, zB, (yT - yB) / 2 + w1 + 3])], (x, y, z, n) => (n[2] > 0.2 && z > zB + 1 ? ['cape', 1] : 'cape'), { k: 1, name: 'cape' }));
    }
    if (cape === 'coat') {   // a long coat, open at the front
      const K = shell(baggy + 1.3), yB = (J.knL[1] + J.knR[1]) / 2 - 2;
      const r0 = D.pelvis[2] + baggy + 1.6, r1 = D.pelvis[2] * 1.6 + 4, z0 = D.pelvis[4] + baggy + 1.5;
      const skirt = (x, y, z) => { const t = Math.max(0, Math.min(1, (wY - y) / (wY - yB))), rx = r0 + (r1 - r0) * t, rz = z0 + (r1 * 0.75 - z0) * t; return Math.max(Math.abs(Math.hypot(x / rx, z / rz) - 1) * Math.min(rx, rz) - 0.8, y - wY, yB - y); };
      const open = (x, y, z) => Math.max(Math.abs(x) - 2.6 - Math.max(0, wY - y) * 0.35, -z);
      out.push(layer([K.chest, K.waist, K.deltL, K.deltR, F(skirt, [0, (wY + yB) / 2, 0, (wY - yB) / 2 + r1 + 2])], 'cape', { k: 3, cut: open, name: 'coat' }));
      for (const s of ['L', 'R']) out.push(layer([K['up' + s], foreSleeve(K, s, 0.85)], 'cape', { k: 1.4, name: 'coatArm' + s }));
    }
  }
  return { layers: out, J, D };
}

// ---------- casting the scene into pixels ----------
// cam: yaw (the doll's front turns toward the viewer's right as yaw grows), pitch (camera above, looking down),
// s pixels per unit, W x H grid, [ox, oy] where the model origin lands.
function castScene(scene, cam) {
  const { layers } = scene, { W, H, s } = cam;
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch || 0), sp = Math.sin(cam.pitch || 0);
  const toView = ([x, y, z]) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy; return [x1, y * cp - z1 * sp, y * sp + z1 * cp]; };
  const toModel = (X, Y, Z) => { const y1 = Y * cp + Z * sp, z1 = -Y * sp + Z * cp; return [X * cy - z1 * sy, y1, X * sy + z1 * cy]; };
  const dir = toModel(0, 0, -1);
  const bnd = layers.map(l => { const c = toView(l.b); return [c[0], c[1], c[2], l.b[3]]; });
  const N = W * H, gid = new Int16Array(N).fill(-1), Z = new Float32Array(N), NX = new Float32Array(N), NY = new Float32Array(N), NZ = new Float32Array(N);
  const key = new Array(N), mode = new Int8Array(N);
  const act = [];
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const X = (px + 0.5 - cam.ox) / s, Y = (cam.oy - py - 0.5) / s;
    act.length = 0; let z0 = -1e9, z1 = 1e9;
    for (let i = 0; i < layers.length; i++) { const b = bnd[i], dx = X - b[0], dy = Y - b[1]; if (dx * dx + dy * dy < b[3] * b[3]) { act.push(i); z0 = Math.max(z0, b[2] + b[3]); z1 = Math.min(z1, b[2] - b[3]); } }
    if (!act.length) continue;
    const o = toModel(X, Y, z0), len = z0 - z1;
    let t = 0, hit = -1;
    for (let step = 0; step < 90 && t <= len; step++) {
      const x = o[0] + dir[0] * t, y = o[1] + dir[1] * t, z = o[2] + dir[2] * t;
      let d = 1e9, g = -1;
      for (const i of act) { const di = layers[i].dist(x, y, z); if (di < d) { d = di; g = i; } }
      if (d < 0.04) { hit = g; break; }
      t += Math.max(d * 0.8, 0.04);
    }
    if (hit < 0) continue;
    const j = py * W + px, x = o[0] + dir[0] * t, y = o[1] + dir[1] * t, z = o[2] + dir[2] * t, Lr = layers[hit], e = 0.3;
    const a = Lr.dist(x + e, y - e, z - e), b = Lr.dist(x - e, y - e, z + e), c = Lr.dist(x - e, y + e, z - e), d2 = Lr.dist(x + e, y + e, z + e);
    const n = vNorm([a - b - c + d2, -a - b + c + d2, -a + b - c + d2]);
    const nv = toView(n);
    gid[j] = hit; Z[j] = z0 - t; NX[j] = nv[0]; NY[j] = nv[1]; NZ[j] = nv[2];
    const m = Lr.mat(x, y, z, n);
    if (Array.isArray(m)) { key[j] = m[0]; mode[j] = m[1]; } else key[j] = m;
  }
  return { gid, Z, NX, NY, NZ, key, mode, toView };
}

// four tones from the light (upper left, in front), then ink where a nearer shape overlaps a farther one
const HERO_LIGHT = vNorm([-0.72, 0.62, 0.42]);
function shadeCast(R, cam, pal) {
  const { W, H } = cam, N = W * H, img = new ImageData(W, H), d = img.data, T = new Int8Array(N);
  const { gid, Z, NX, NY, NZ, key, mode } = R;
  for (let j = 0; j < N; j++) {
    if (gid[j] < 0) continue;
    const l = NX[j] * HERO_LIGHT[0] + NY[j] * HERO_LIGHT[1] + NZ[j] * HERO_LIGHT[2];
    let t = l > 0.72 ? 4 : l > 0.2 ? 3 : l > -0.25 ? 2 : 1;
    if (mode[j] === 1) t = Math.max(1, Math.min(t, 2) - 1);
    if (mode[j] === 2) t = 4;
    T[j] = t;
  }
  const gap = 2.4;
  for (let j = 0; j < N; j++) {
    if (gid[j] < 0) continue;
    const x = j % W, y = (j / W) | 0;
    let ink = false, seam = false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const q = yy * W + xx; if (gid[q] < 0) continue;
      if (Z[q] > Z[j] + gap) ink = true;
      else if (gid[q] !== gid[j] && Z[q] > Z[j] + 0.25 && key[q] !== key[j]) seam = true;
    }
    if (ink) T[j] = 0; else if (seam) T[j] = Math.min(T[j], 1);
    const c = T[j] === 0 ? INK : ramp(pal[key[j]] || '#ff00ff')[T[j]];
    d[j * 4] = c[0]; d[j * 4 + 1] = c[1]; d[j * 4 + 2] = c[2]; d[j * 4 + 3] = 255;
  }
  return img;
}

// ---------- views ----------
const HERO_VIEWS = {
  // the head layer comes from the traced sheets: k is its template, s scales the doll to that head
  fight: { W: 96, H: 140, yaw: 0.52, pitch: 0.06, head: 'fight', s: { masc: 1.05, fem: 1.08 }, at: 'feet', ground: 134, cx: 46 },
  portrait: { W: 44, H: 40, yaw: 0.42, pitch: 0, lift: 3, head: 'portrait', s: { masc: 1.03, fem: 1.1 }, at: 'head', hx: 24.5, hy: 17 },
  battle: { W: 62, H: 54, yaw: Math.PI - 0.45, pitch: 0.16, head: 'battle', s: { masc: 0.85, fem: 0.9 }, at: 'head', hx: 21, hy: 22.5 },
  back: { W: 44, H: 54, yaw: Math.PI, pitch: 0.08, head: 'back', s: { masc: 0.85, fem: 0.9 }, at: 'head', hx: 22, hy: 22.5 },
};
const HERO_FIST = {};
function heroImage(L, view, pose, frame) {
  const V = HERO_VIEWS[view], cos = L.outfit === 'costume' && L.cos ? L.cos : null;
  const fig = L.fig === 'fem' ? 'fem' : 'masc', s = V.s[fig];
  if (view !== 'battle') pose = view === 'fight' ? 'guard' : 'rest';
  const scene = heroScene(L, pose);
  const cam = { W: V.W, H: V.H, s, yaw: V.yaw, pitch: V.pitch };
  // place the model so its head (or feet) land where the head layer expects them
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const tv = ([x, y, z]) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy; return [x1, y * cp - z1 * sp, y * sp + z1 * cp]; };
  const hv = tv(scene.J.head);
  if (V.at === 'feet') { cam.ox = V.cx; cam.oy = V.ground; }
  else { cam.ox = V.hx - hv[0] * s; cam.oy = V.hy + hv[1] * s - (V.lift || 0); }
  const R = castScene(scene, cam);
  const pal = palette(L, cos);
  const img = shadeCast(R, cam, pal);
  // the head and hair, drawn over everything the doll does not hold in front of the face
  const hd = headLayer(L, V.head, frame), hx = cam.ox + hv[0] * s, hy = cam.oy - hv[1] * s + (V.lift || 0);
  const dx = Math.round(hx - hd.cx), dy = Math.round(hy - hd.cy), zFace = hv[2] + 6.5;
  const d = img.data, hdd = hd.img.data;
  for (let y = 0; y < hd.img.height; y++) for (let x = 0; x < hd.img.width; x++) {
    const i = (y * hd.img.width + x) * 4; if (!hdd[i + 3]) continue;
    const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= V.W || Y >= V.H) continue;
    const j = Y * V.W + X;
    if (!hd.own[y * hd.img.width + x] && R.gid[j] >= 0 && view !== 'fight' && view !== 'portrait' && Y > hy) continue;
    if (R.gid[j] >= 0 && R.Z[j] > zFace && /^(arm|sleeve|jsleeve|usleeve|glove|suitArm|bracer|coatArm)/.test(scene.layers[R.gid[j]].name)) continue;
    d[j * 4] = hdd[i]; d[j * 4 + 1] = hdd[i + 1]; d[j * 4 + 2] = hdd[i + 2]; d[j * 4 + 3] = 255;
  }
  // chest emblem on a costume, seen from the front
  if (cos && view === 'fight' && cos.emblem && cos.emblem !== 'none' && cos.suit !== 'tactical') {
    const g = EMB[cos.emblem], c = tv([scene.J.chest[0], scene.J.chest[1] + 1, scene.D.chest[4] + 1]);
    const ex = Math.round(cam.ox + c[0] * s - g[0].length / 2), ey = Math.round(cam.oy - c[1] * s - g.length / 2);
    const Rm = ramp(cos.emblem === 'chili' ? '#ff3a2a' : pal.c2);
    g.forEach((row, r2) => [...row].forEach((ch, c2) => {
      if (ch !== '#') return; const j = (ey + r2) * V.W + ex + c2; if (j < 0 || j >= V.W * V.H || R.gid[j] < 0 || R.NZ[j] < 0.2) return;
      const col = Rm[c2 === row.length - 1 ? 2 : 3]; d[j * 4] = col[0]; d[j * 4 + 1] = col[1]; d[j * 4 + 2] = col[2];
    }));
  }
  // the outline around everything
  const filled = (j) => d[j * 4 + 3] && !(d[j * 4] === INK[0] && d[j * 4 + 1] === INK[1] && d[j * 4 + 2] === INK[2]);
  const add = [];
  for (let y = 0; y < V.H; y++) for (let x = 0; x < V.W; x++) {
    const j = y * V.W + x; if (d[j * 4 + 3]) continue;
    if ((x > 0 && filled(j - 1)) || (x < V.W - 1 && filled(j + 1)) || (y > 0 && filled(j - V.W)) || (y < V.H - 1 && filled(j + V.W))) add.push(j);
  }
  for (const j of add) { d[j * 4] = INK[0]; d[j * 4 + 1] = INK[1]; d[j * 4 + 2] = INK[2]; d[j * 4 + 3] = 255; }
  // where the punching fist is, for the speed lines in battle
  if (view === 'battle') { const f = tv(scene.J.fistR); HERO_FIST[pose] = [cam.ox + f[0] * s, cam.oy - f[1] * s]; }
  const anchor = V.at === 'feet' ? [V.cx, V.ground] : view === 'portrait' ? [0, 0] : [V.hx, V.H];
  return { img, anchor };
}
const HERO_VIEW_OF = { qr: 'fight', q: 'fight', fight: 'fight', portrait: 'portrait', qb: 'battle', battle: 'battle', back: 'back' };
function heroSprite(L, o = {}) {
  const view = HERO_VIEW_OF[o.view] || 'fight', sc = Math.max(1, Math.round(o.scale || 1));
  const pose = view === 'battle' ? (HERO_POSES[o.pose] && o.pose !== 'guard' ? o.pose : 'bguard') : 'guard', fr = view === 'battle' ? (o.frame || 0) : 0;
  const key = JSON.stringify(['hero', L, view, sc, pose, fr]);
  let s = SPRITE_CACHE.get(key); if (s) return s;
  if (SPRITE_CACHE.size > 400) SPRITE_CACHE.clear();
  const { img, anchor } = heroImage(L, view, pose, fr);
  const base = document.createElement('canvas'); base.width = img.width; base.height = img.height; base.getContext('2d').putImageData(img, 0, 0);
  const cv = document.createElement('canvas'); cv.width = img.width * sc; cv.height = img.height * sc;
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(base, 0, 0, cv.width, cv.height);
  s = { cv, w: cv.width, h: cv.height, ax: anchor[0] * sc, ay: anchor[1] * sc };
  SPRITE_CACHE.set(key, s);
  return s;
}
