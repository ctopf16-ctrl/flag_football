#!/usr/bin/env node
// Sculpts the grown-up players for the League Night version and writes league/players.js.
//
//   node tools/build-league-players.mjs
//
// Same skeleton as the overhead players, but built like real adults: small heads, wide shoulders, long legs, strong calves.
// Units are metres. y is up, z is where the player faces, x is his left.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {H, clamp, sm, smin, smax, ell, cone, mesh, shade, b64, q16, q8, u8} from './sculpt.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---- skeleton at rest: arms out and down, legs straight
const A = 42 * Math.PI / 180, dir = [Math.cos(A), -Math.sin(A), 0], SH = [.198, 1.425, -.008], UA = .295, FA = .262;
const arm = (s, side) => [(SH[0] + dir[0] * s) * side, SH[1] + dir[1] * s, SH[2]];
const J = { hips: [0, .95, 0], spine: [0, 1.06, 0], chest: [0, 1.22, 0], head: [0, 1.53, -.004], uarm: SH, fore: arm(UA, 1), hand: arm(UA + FA, 1), thigh: [.092, .9, 0], shin: [.098, .5, 0], foot: [.102, .1, 0] };
const armS = (x, y) => (Math.abs(x) - SH[0]) * dir[0] + (y - SH[1]) * dir[1]; // distance along the arm from the shoulder
const armD = (x, y, z) => { const a = Math.abs(x) - SH[0], b = y - SH[1], s = a * dir[0] + b * dir[1]; return H(a - dir[0] * s, b - dir[1] * s, z - SH[2]) }; // and how far off it

// ---- body layers. All are symmetrical, so they're written for x >= 0
const L = {
  skin(x, y, z) {
    const ax = Math.abs(x);
    let d = ell(x, y, z, [0, 1.683, -.008], [.083, .108, .106]);                       // skull
    d = smin(d, ell(x, y, z, [0, 1.612, .03], [.064, .068, .076]), .035);              // jaw
    d = smin(d, ell(x, y, z, [0, 1.572, .062], [.03, .024, .03]), .025);               // chin
    d = smin(d, cone(x, y, z, [0, 1.668, .094], [0, 1.638, .112], .009, .015), .016);  // nose
    d = smin(d, ell(ax, y, z, [.034, 1.695, .086], [.034, .013, .02]), .02);           // brow
    d = smin(d, ell(ax, y, z, [.085, 1.655, -.008], [.011, .03, .02]), .008);          // ears
    d = smin(d, cone(x, y, z, [0, 1.42, -.02], [0, 1.58, -.006], .068, .06), .028);    // neck
    d = smin(d, cone(ax, y, z, [.02, 1.55, -.03], [.07, 1.47, -.034], .036, .04), .035); // traps
    const e = arm(UA, 1), w = arm(UA + FA, 1);
    let f = cone(ax, y, z, arm(.1, 1), e, .057, .046);
    f = smin(f, ell(ax, y, z, [arm(.17, 1)[0], arm(.17, 1)[1] + .006, .02], [.062, .05, .044]), .04); // biceps
    f = smin(f, cone(ax, y, z, e, w, .049, .03), .03);
    f = smin(f, ell(ax, y, z, arm(UA + .075, 1), [.066, .056, .05]), .04);
    f = smin(f, ell(ax, y, z, arm(UA + FA + .05, 1), [.046, .042, .028]), .025);
    f = smin(f, ell(ax, y, z, [w[0] + dir[0] * .108, w[1] + dir[1] * .108, w[2] + .014], [.044, .04, .026]), .022);
    f = smin(f, cone(ax, y, z, [w[0] + dir[0] * .03, w[1] + dir[1] * .03, .02], [w[0] + dir[0] * .072 + .008, w[1] + dir[1] * .072 + .01, .054], .016, .013), .016);
    let g = cone(ax, y, z, [.095, .68, .004], J.shin, .078, .055);
    g = smin(g, ell(ax, y, z, [.092, .6, .026], [.062, .1, .052]), .03);               // quad, above the knee
    g = smin(g, ell(ax, y, z, [.098, .505, .016], [.05, .052, .05]), .025);
    g = smin(g, cone(ax, y, z, J.shin, [.102, .08, -.008], .05, .034), .035);
    g = smin(g, ell(ax, y, z, [.102, .375, -.03], [.052, .1, .056]), .04);             // calf
    return Math.min(d, f, g) },
  jersey(x, y, z) {
    const ax = Math.abs(x);
    let d = ell(x, y, z, [0, 1.305, -.002], [.196, .165, .122]);
    d = smin(d, ell(ax, y, z, [.082, 1.34, .058], [.088, .07, .062]), .05);            // chest
    d = smin(d, ell(ax, y, z, [.1, 1.32, -.07], [.09, .12, .055]), .05);               // back
    d = smin(d, ell(x, y, z, [0, 1.075, .002], [.15, .19, .106]), .1);
    d = smin(d, cone(ax, y, z, [.17, 1.428, -.014], [.03, 1.485, -.022], .066, .06), .06);
    let s = smin(ell(ax, y, z, arm(.016, 1), [.098, .092, .09]), cone(ax, y, z, arm(0, 1), arm(.2, 1), .082, .076), .03);
    s = smax(s, armS(x, y) - .168, .016);
    d = smin(d, s, .05);
    d = smax(d, -cone(x, y, z, [0, 1.503, .008], [0, 1.74, .04], .076, .13), .02);
    // creases where a shirt really pulls: across the waist and out of the armpits
    d += (Math.sin(y * 62 + ax * 26 + z * 14) * .0032 * sm(1.24, 1.05, y)) + Math.sin((ax * .9 - y) * 58) * .0026 * sm(.1, .17, ax) * sm(1.42, 1.3, y);
    return smax(d, .955 - y, .01) },
  shorts(x, y, z) {
    const ax = Math.abs(x);
    let d = ell(x, y, z, [0, .94, 0], [.158, .115, .114]);
    d = smin(d, ell(ax, y, z, [.066, .885, -.058], [.086, .095, .082]), .05);
    d = smin(d, cone(ax, y, z, [.09, .86, .002], [.106, .5, .008], .092, .098), .045);
    d += Math.sin(y * 48 + ax * 34 - z * 20) * .003 * sm(.92, .7, y);
    return smax(smax(d, .545 - y - z * .06, .016), y - .985, .01) },
  shoe(x, y, z) {
    const ax = Math.abs(x);
    let d = ell(ax, y, z, [.102, .055, -.05], [.043, .058, .058]);
    d = smin(d, cone(ax, y, z, [.102, .052, -.03], [.106, .04, .14], .046, .044), .045);
    d = smin(d, ell(ax, y, z, [.108, .038, .16], [.05, .04, .07]), .035);
    d = smin(d, cone(ax, y, z, [.102, .06, -.012], [.102, .135, -.014], .047, .044), .03);
    return smax(d, .004 - y, .01) },
  belt(x, y, z) {
    const k = H(x / .158, z / .114), d2 = (k - 1) * .136, d = Math.max(Math.abs(d2) - .013, Math.abs(y - .985) - .021) - .005;
    const c = Math.max(Math.abs(Math.abs(x) - .17) - .013, Math.abs(y - .98) - .024, Math.abs(z) - .027) - .007;
    return Math.min(d, c) },
};
const NAMES = Object.keys(L);

// ---- which bones move a point: [bone, weight] pairs
const BONES = ['hips', 'spine', 'chest', 'head', 'uarmL', 'foreL', 'handL', 'uarmR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'], B = Object.fromEntries(BONES.map((b, i) => [b, i]));
function weights(layer, x, y, z) {
  const S = x >= 0 ? 'L' : 'R', w = {}, add = (b, v) => { if (v > 0) w[b] = (w[b] || 0) + v }, ax = Math.abs(x), s = armS(x, y);
  const torso = v => { const h = sm(.97, 1.07, y), c = sm(1.08, 1.24, y); add('hips', v * (1 - h)); add('spine', v * h * (1 - c)); add('chest', v * h * c) };
  if (layer === 'skin') {
    if (y > 1.33 && ax < .16 && s < .06 || y > 1.52) { const h = sm(1.48, 1.56, y); add('chest', 1 - h); add('head', h) }
    else if (y > .8) { const f = sm(UA - .05, UA + .05, s), h = sm(UA + FA - .03, UA + FA + .03, s); add('uarm' + S, 1 - f); add('fore' + S, f * (1 - h)); add('hand' + S, f * h) }
    else { const k = sm(.56, .44, y), f = sm(.13, .07, y); add('thigh' + S, 1 - k); add('shin' + S, k * (1 - f)); add('foot' + S, k * f) } }
  else if (layer === 'jersey') { const a = sm(-.1, .1, s) * sm(.09, .21, ax) * sm(.21, .1, armD(x, y, z)); add('uarm' + S, a); torso(1 - a) }
  else if (layer === 'shorts') { const g = sm(.96, .8, y), l = sm(-.045, .045, x); add('hips', 1 - g); add('thighL', g * l); add('thighR', g * (1 - l)) }
  else if (layer === 'shoe') { const f = sm(.15, .1, y); add('foot' + S, f); add('shin' + S, 1 - f) }
  else add('hips', 1);
  const r = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), t = r.reduce((q, e) => q + e[1], 0);
  return r.map(([b, v]) => [B[b], v / t]) }

// ---- hair and headwear, one rigid piece each. part 0 takes the hair colour, part 1 the accent colour
const skull = (g, x, y, z) => ell(x, y, z, [0, 1.686, -.01], [.083 + g, .108 + g, .107 + g]);
const above = (x, y, z, h, tilt) => (h + tilt * z) - y; // negative above the hairline
const crop = (g, x, y, z) => smax(skull(g, x, y, z), above(x, y, z, 1.698, .42), .01);
const strap = (g, x, y, z) => { const c = 1.716 + .1 * z; return Math.max(skull(g + .006, x, y, z), Math.abs(y - c) - .019, -skull(g - .014, x, y, z)) - .003 };
const rough = (x, y, z, k, a) => Math.sin(x * k) * Math.sin(y * k + 1) * Math.sin(z * k + 2) * a;
const HEADS = {
  buzz: [[0, (x, y, z) => crop(.0045, x, y, z)]],
  crop: [[0, (x, y, z) => smin(crop(.009, x, y, z), smax(ell(x, y, z, [0, 1.772, .012], [.066, .034, .084]), above(x, y, z, 1.72, .3), .01), .02) + rough(x, y, z, 95, .003)]],
  fade: [[0, (x, y, z) => smin(crop(.004, x, y, z), smax(smax(cone(x, y, z, [0, 1.735, -.012], [0, 1.78, -.012], .083, .08), above(x, y, z, 1.725, .3), .012), y - 1.822, .014), .008) + rough(x, y, z, 120, .003)]],
  band: [[0, (x, y, z) => smin(crop(.013, x, y, z), smax(ell(x, y, z, [0, 1.76, -.006], [.082, .056, .1]), above(x, y, z, 1.72, .3), .012), .025) + rough(x, y, z, 85, .005)], [1, (x, y, z) => strap(.012, x, y, z)]],
  bald: [[1, (x, y, z) => strap(.002, x, y, z)]],
  cap: [[1, (x, y, z) => { let d = smax(ell(x, y, z, [0, 1.702, -.01], [.095, .109, .118]), 1.706 - .06 * z - y, .008); // worn backwards
      const b = Math.max(H(x / .078, (z + .115) / .098) * .085 - .085, Math.abs(y - (1.72 + .22 * (z + .13) - 2.6 * x * x)) - .004, z + .07) - .004; d = smin(d, b, .012); return smin(d, ell(x, y, z, [0, 1.812, -.01], [.011, .007, .011]), .006) }], [0, (x, y, z) => smax(crop(.006, x, y, z), y - 1.712, .008)]],
  beanie: [[1, (x, y, z) => { const c = 1.706 + .1 * z; return smin(smax(ell(x, y, z, [0, 1.71, -.016], [.095, .118, .119]), c - y, .008) + Math.sin(Math.atan2(x, z) * 24) * .0012, Math.max(ell(x, y, z, [0, 1.71, -.012], [.101, .2, .124]), Math.abs(y - c - .008) - .02) - .005, .008) }]],
  locs: [[0, (x, y, z) => { let d = smax(ell(x, y, z, [0, 1.71, -.016], [.1, .102, .118]), above(x, y, z, 1.7, .4), .015), t = Math.atan2(x, -z - .02); d += Math.sin(t * 13) * .005 * Math.min(1, H(x, z + .02) / .06); // tied back, ends loose on his neck
      for (let i = 0; i < 9; i++) { const a = Math.PI * (.52 + .96 * i / 8), sx = Math.sin(a), cz = Math.cos(a), l = i % 2 ? .022 : 0; d = smin(d, cone(x, y, z, [sx * .085, 1.71, cz * .1 - .012], [sx * .098, 1.53 - l, cz * .12 - .022], .021, .014), .009) } return d }], [1, (x, y, z) => { const c = 1.722 + .1 * z; return Math.max(ell(x, y, z, [0, 1.7, -.014], [.107, .2, .126]), Math.abs(y - c) - .015) - .003 }]],
  tail: [[0, (x, y, z) => smin(smin(crop(.012, x, y, z), ell(x, y, z, [0, 1.73, -.13], [.028, .028, .026]), .02), smin(cone(x, y, z, [0, 1.73, -.145], [0, 1.65, -.195], .026, .03), cone(x, y, z, [0, 1.65, -.195], [0, 1.54, -.2], .03, .01), .02), .012)], [1, (x, y, z) => strap(.012, x, y, z)]],
  bun: [[0, (x, y, z) => smin(crop(.01, x, y, z), ell(x, y, z, [0, 1.782, -.082], [.036, .034, .036]), .012)]],
};

// ---- build
const all = (x, y, z) => Math.min(...NAMES.map(k => L[k](x, y, z)));
const out = { pos: [], nor: [], ao: [], layer: [], si: [], sw: [], idx: [] };
NAMES.forEach((k, li) => {
  const parts = { skin: [[[-.13, 1.36, -.16], [.13, 1.82, .16], .0155], [[-.8, .8, -.12], [.8, 1.36, .12], .0215], [[-.2, 0, -.12], [.2, .8, .12], .0215]], jersey: [[[-.46, .92, -.18], [.46, 1.56, .18], .0215]], shorts: [[[-.27, .5, -.18], [.27, 1.04, .16], .026]], shoe: [[[-.2, -.03, -.15], [.2, .2, .26], .02]], belt: [[[-.23, .93, -.16], [.23, 1.04, .16], .019]] }[k];
  let np = 0, nt = 0;
  parts.forEach(([lo, hi, h], pi) => {
    // the head gets a finer mesh than the limbs. The parts overlap under the shirt and shorts, so no seam shows
    const f = k !== 'skin' ? L[k] : pi === 0 ? (x, y, z) => smax(L.skin(x, y, z), Math.max(1.4 - y, Math.abs(x) - .085 - Math.max(0, y - 1.55) * 3), .01) : pi === 1 ? (x, y, z) => smax(L.skin(x, y, z), -armS(x, y) + .128, .01) : L.skin;
    if (k === 'skin' && pi === 1) hi = [.8, 1.46, .12];
    const m = mesh(f, lo, hi, h), base = out.pos.length / 3;
    for (let i = 0; i < m.pos.length; i += 3) { const p = m.pos.slice(i, i + 3), n = m.nor.slice(i, i + 3); out.pos.push(...p); out.nor.push(...n); out.ao.push(shade(all, p, n)); out.layer.push(li);
      const w = weights(k, ...p); for (let q = 0; q < 4; q++) { out.si.push(w[q] ? w[q][0] : 0); out.sw.push(w[q] ? w[q][1] : 0) } }
    m.idx.forEach(i => out.idx.push(i + base)); np += m.pos.length / 3; nt += m.idx.length / 3 });
  console.log(k.padEnd(8), np, 'points,', nt, 'triangles') });
const heads = {};
for (const k in HEADS) { const o = { pos: [], nor: [], ao: [], part: [], idx: [] }, f = (x, y, z) => Math.min(...HEADS[k].map(h => h[1](x, y, z)), L.skin(x, y, z), L.jersey(x, y, z));
  for (const [part, g] of HEADS[k]) { const m = mesh(g, [-.15, 1.48, -.26], [.15, 1.86, .16], .0145), base = o.pos.length / 3;
    for (let i = 0; i < m.pos.length; i += 3) { const p = m.pos.slice(i, i + 3), n = m.nor.slice(i, i + 3); o.pos.push(...p); o.nor.push(...n); o.ao.push(shade(f, p, n)); o.part.push(part) } m.idx.forEach(i => o.idx.push(i + base)) }
  heads[k] = { pos: b64(q16(o.pos)), nor: b64(q8(o.nor)), ao: b64(u8(o.ao)), part: b64(Uint8Array.from(o.part)), idx: b64(Uint16Array.from(o.idx)) }; console.log(('head ' + k).padEnd(12), o.pos.length / 3, 'points') }
const data = { bones: BONES, joints: J, armAngle: A, sh: SH, body: { pos: b64(q16(out.pos)), nor: b64(q8(out.nor)), ao: b64(u8(out.ao)), layer: b64(Uint8Array.from(out.layer)), si: b64(Uint8Array.from(out.si)), sw: b64(u8(out.sw)), idx: b64(Uint16Array.from(out.idx)) }, heads };
const file = path.join(root, 'league', 'players.js');
fs.writeFileSync(file, `// GENERATED by tools/build-league-players.mjs. Don't edit: change the shapes there and run it again.\nwindow.PLAYERS=${JSON.stringify(data)};\n`);
console.log(`Wrote league/players.js: ${out.pos.length / 3} points, ${out.idx.length / 3} triangles, ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
