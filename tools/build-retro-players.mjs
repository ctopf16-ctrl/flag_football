#!/usr/bin/env node
// Sculpts the players for Flag Bowl '94 and writes retro/players.js.
//
//   node tools/build-retro-players.mjs
//
// Same skeleton as the overhead players, but built like the heroes of a 16-bit cartridge: big heads, hands and shoes, thick forearms, wedge chests.
// Units are metres. y is up, z is where the player faces, x is his left.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {H, clamp, sm, smin, smax, ell, cone, mesh, shade, b64, q8, u8} from './sculpt.mjs';

const q16 = a => Int16Array.from(a, v => Math.round(v * 13500)); // tall hair doesn't fit the shared packing; figure.js divides by the same number
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---- skeleton at rest: arms out and down, legs straight
const A = 42 * Math.PI / 180, dir = [Math.cos(A), -Math.sin(A), 0], SH = [.236, 1.415, -.008], UA = .285, FA = .25;
const arm = (s, side) => [(SH[0] + dir[0] * s) * side, SH[1] + dir[1] * s, SH[2]];
const J = { hips: [0, .95, 0], spine: [0, 1.06, 0], chest: [0, 1.22, 0], head: [0, 1.53, -.004], uarm: SH, fore: arm(UA, 1), hand: arm(UA + FA, 1), thigh: [.108, .9, 0], shin: [.112, .5, 0], foot: [.114, .1, 0] };
const armS = (x, y) => (Math.abs(x) - SH[0]) * dir[0] + (y - SH[1]) * dir[1]; // distance along the arm from the shoulder
const armD = (x, y, z) => { const a = Math.abs(x) - SH[0], b = y - SH[1], s = a * dir[0] + b * dir[1]; return H(a - dir[0] * s, b - dir[1] * s, z - SH[2]) }; // and how far off it
// heads are sculpted at a normal size, then blown up HK times so the chin sits on the collar. figure.js undoes this to draw the face
const HK = 1.82, HP = [0, 1.623, -.006], big = p => p.map((v, i) => HP[i] + (v - HP[i]) * HK);
const face = (x, y, z) => {
  const ax = Math.abs(x);
  let d = ell(x, y, z, [0, 1.683, -.008], [.088, .102, .104]);                       // skull
  d = smin(d, ell(x, y, z, [0, 1.612, .026], [.072, .062, .076]), .03);              // a square jaw
  d = smin(d, ell(ax, y, z, [.034, 1.592, .05], [.036, .03, .038]), .025);
  d = smin(d, ell(x, y, z, [0, 1.645, .104], [.017, .02, .02]), .012);               // nose
  d = smin(d, ell(ax, y, z, [.036, 1.702, .083], [.036, .012, .018]), .018);         // brow
  return smin(d, ell(ax, y, z, [.092, 1.652, -.01], [.014, .03, .022]), .008) };     // ears

// ---- body layers. All are symmetrical, so they're written for x >= 0
const L = {
  skin(x, y, z) {
    const ax = Math.abs(x);
    let d = smin(cone(x, y, z, [0, 1.4, -.02], [0, 1.6, -.006], .092, .082), cone(ax, y, z, [.02, 1.55, -.03], [.1, 1.46, -.034], .05, .055), .035); // neck and traps
    const w = arm(UA + FA, 1), e = arm(UA, 1), at = (s, o, z) => [arm(s, 1)[0] + dir[1] * -o, arm(s, 1)[1] + dir[0] * o, z];
    let f = cone(ax, y, z, arm(.08, 1), e, .072, .055);
    f = smin(f, ell(ax, y, z, at(.16, .008, .02), [.078, .064, .058]), .035);          // biceps
    f = smin(f, cone(ax, y, z, arm(UA + .03, 1), w, .066, .05), .03);                  // cartoon forearm
    f = smin(f, ell(ax, y, z, arm(UA + .095, 1), [.086, .078, .074]), .035);
    f = smin(f, ell(ax, y, z, at(UA + FA + .07, 0, .004), [.07, .066, .052]), .02);    // a big mitt: palm, curled fingers, thumb
    f = smin(f, ell(ax, y, z, at(UA + FA + .135, -.004, .03), [.052, .056, .046]), .025);
    f = smin(f, cone(ax, y, z, at(UA + FA + .03, .01, .03), at(UA + FA + .09, .03, .078), .026, .024), .014);
    let g = cone(ax, y, z, [.112, .68, .004], J.shin, .1, .072);
    g = smin(g, ell(ax, y, z, [.112, .505, .024], [.066, .062, .062]), .025);
    g = smin(g, cone(ax, y, z, J.shin, [.114, .08, -.006], .068, .05), .035);
    g = smin(g, ell(ax, y, z, [.114, .36, -.036], [.074, .115, .078]), .04);           // calf
    return Math.min(d, f, g) },
  jersey(x, y, z) {
    const ax = Math.abs(x);
    let d = ell(x, y, z, [0, 1.31, -.004], [.236, .172, .142]);                        // a wedge: huge chest, small waist
    d = smin(d, ell(ax, y, z, [.1, 1.34, .072], [.112, .088, .078]), .045);
    d = smin(d, ell(ax, y, z, [.12, 1.33, -.075], [.11, .13, .066]), .05);
    d = smin(d, ell(x, y, z, [0, 1.07, .002], [.15, .17, .112]), .1);
    d = smin(d, cone(ax, y, z, [.2, 1.425, -.014], [.04, 1.48, -.022], .078, .07), .06);
    let s = smin(ell(ax, y, z, arm(.02, 1), [.128, .12, .115]), cone(ax, y, z, arm(0, 1), arm(.19, 1), .105, .098), .03);
    s = smax(s, armS(x, y) - .155, .014);
    d = smin(d, s, .04);
    d = smax(d, -cone(x, y, z, [0, 1.525, .03], [0, 1.76, .06], .098, .16), .02);
    d += Math.sin(y * 50 + ax * 22) * .0035 * sm(1.18, 1.03, y);                       // two bold folds at the waist
    return smax(d, .95 - y, .01) },
  shorts(x, y, z) {
    const ax = Math.abs(x);
    let d = ell(x, y, z, [0, .94, 0], [.166, .12, .122]);
    d = smin(d, ell(ax, y, z, [.078, .88, -.06], [.098, .1, .092]), .05);
    d = smin(d, cone(ax, y, z, [.108, .86, .002], [.124, .5, .01], .108, .124), .04);
    return smax(smax(d, .575 - y - z * .06, .016), y - .985, .01) },
  shoe(x, y, z) {
    const ax = Math.abs(x);
    let d = ell(ax, y, z, [.114, .07, -.05], [.064, .078, .082]);
    d = smin(d, cone(ax, y, z, [.114, .068, -.02], [.12, .062, .16], .068, .066), .045);
    d = smin(d, ell(ax, y, z, [.122, .056, .185], [.076, .062, .09]), .035);
    d = smin(d, cone(ax, y, z, [.114, .08, -.012], [.114, .17, -.014], .068, .07), .03); // high-tops
    return smax(d, .002 - y, .01) },
  belt(x, y, z) {
    const k = H(x / .168, z / .124), d2 = (k - 1) * .146, d = Math.max(Math.abs(d2) - .018, Math.abs(y - .985) - .03) - .006;
    const c = Math.max(Math.abs(Math.abs(x) - .182) - .018, Math.abs(y - .975) - .034, Math.abs(z) - .036) - .008;
    return Math.min(d, c) },
};
const NAMES = Object.keys(L);

// ---- which bones move a point: [bone, weight] pairs
const BONES = ['hips', 'spine', 'chest', 'head', 'uarmL', 'foreL', 'handL', 'uarmR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'], B = Object.fromEntries(BONES.map((b, i) => [b, i]));
function weights(layer, x, y, z) {
  const S = x >= 0 ? 'L' : 'R', w = {}, add = (b, v) => { if (v > 0) w[b] = (w[b] || 0) + v }, ax = Math.abs(x), s = armS(x, y);
  const torso = v => { const h = sm(.97, 1.07, y), c = sm(1.08, 1.24, y); add('hips', v * (1 - h)); add('spine', v * h * (1 - c)); add('chest', v * h * c) };
  if (layer === 'skin') {
    if (y > 1.33 && ax < .2 && s < .06 || y > 1.52) { const h = sm(1.48, 1.56, y); add('chest', 1 - h); add('head', h) }
    else if (y > .8) { const f = sm(UA - .05, UA + .05, s), h = sm(UA + FA - .03, UA + FA + .03, s); add('uarm' + S, 1 - f); add('fore' + S, f * (1 - h)); add('hand' + S, f * h) }
    else { const k = sm(.56, .44, y), f = sm(.15, .08, y); add('thigh' + S, 1 - k); add('shin' + S, k * (1 - f)); add('foot' + S, k * f) } }
  else if (layer === 'jersey') { const a = sm(-.1, .1, s) * sm(.12, .25, ax) * sm(.24, .12, armD(x, y, z)); add('uarm' + S, a); torso(1 - a) }
  else if (layer === 'shorts') { const g = sm(.96, .8, y), l = sm(-.045, .045, x); add('hips', 1 - g); add('thighL', g * l); add('thighR', g * (1 - l)) }
  else if (layer === 'shoe') { const f = sm(.2, .13, y); add('foot' + S, f); add('shin' + S, 1 - f) }
  else add('hips', 1);
  const r = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), t = r.reduce((q, e) => q + e[1], 0);
  return r.map(([b, v]) => [B[b], v / t]) }

// ---- hair and headwear, one rigid piece each. part 0 takes the hair colour, part 1 the accent colour, part 2 is black glass
const skull = (g, x, y, z) => ell(x, y, z, [0, 1.686, -.01], [.088 + g, .103 + g, .106 + g]);
const above = (x, y, z, h, tilt) => (h + tilt * z) - y; // negative above the hairline
const crop = (g, x, y, z) => smax(skull(g, x, y, z), above(x, y, z, 1.705, .42), .01);
const strap = (g, x, y, z) => { const c = 1.732 + .1 * z; return Math.max(skull(g + .008, x, y, z), Math.abs(y - c) - .025, -skull(g - .016, x, y, z)) - .003 };
const lens = (x, y, z) => Math.max(ell(x, y, z, [0, 1.68, -.004], [.098, .2, .116]), Math.abs(y - 1.679 + Math.abs(x) * .06) - .019 + Math.max(0, .012 - Math.abs(x)) * .7, .03 - z) - .003;
const cap = (x, y, z, f) => { z *= f; let d = smax(ell(x, y, z, [0, 1.705, -.01 * f], [.1, .115, .122]), 1.71 - .06 * z - y, .008); // f = 1 worn backwards, -1 forwards
  const b = Math.max(H(x / .085, (z + .115) / .125) * .1 - .1, Math.abs(y - (1.722 + .2 * (z + .13) - 2.2 * x * x)) - .007, z + .06) - .004; return smin(d, b, .012) };
const HEADS = {
  buzz: [[0, (x, y, z) => crop(.007, x, y, z)]],
  crop: [[0, (x, y, z) => smin(crop(.014, x, y, z), smax(ell(x, y, z, [0, 1.785, .02], [.076, .04, .096]), above(x, y, z, 1.72, .3), .01), .02)]],
  fade: [[0, (x, y, z) => smin(crop(.005, x, y, z), smax(smax(cone(x, y, z, [0, 1.735, -.012], [0, 1.8, -.012], .088, .088), above(x, y, z, 1.73, .3), .012), y - 1.85, .014), .008)]],
  flattop: [[0, (x, y, z) => smin(crop(.005, x, y, z), smax(smax(cone(x, y, z, [0, 1.735, -.012], [0, 1.88, -.012], .09, .108), above(x, y, z, 1.735, .25), .01), y - 1.888 - z * .12, .006), .006)]],
  mohawk: [[0, (x, y, z) => { const t = Math.atan2(y - 1.69, z + .01), r = .128 + .052 * Math.sin(Math.max(0, t) * 1.05 + .25); return Math.max(H(y - 1.69, z + .01) - r + Math.sin(t * 13) * .008, Math.abs(x) - .026 + Math.max(0, H(y - 1.69, z + .01) - .11) * .16, 1.735 - .5 * Math.min(0, z) * -1 - y - Math.max(0, -z) * .9) * .8 }]],
  spikes: [[0, (x, y, z) => { let d = crop(.016, x, y, z); for (const [a, e, l] of [[0, 1.3, .1], [.9, .9, .1], [-.9, .9, .1], [2.2, .75, .12], [-2.2, .75, .12], [3.14, .45, .13], [3.14, 1.1, .12], [.3, .55, .07], [-.45, .6, .07]]) { const c = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], b = [0, 1.7, -.01]; d = smin(d, cone(x, y, z, b.map((v, i) => v + c[i] * .07), b.map((v, i) => v + c[i] * (.1 + l * .8)), .05, .006), .015) } return d }]],
  afro: [[0, (x, y, z) => smax(ell(x, y, z, [0, 1.752, -.03], [.148, .132, .142]), -ell(x, y, z, [0, 1.63, .11], [.1, .115, .09]), .02)], [1, (x, y, z) => { const c = 1.738 + .1 * z; return Math.max(ell(x, y, z, [0, 1.71, -.012], [.12, .2, .128]), Math.abs(y - c) - .02, .0 - z) - .003 }]],
  band: [[0, (x, y, z) => smin(crop(.02, x, y, z), smax(ell(x, y, z, [0, 1.775, -.006], [.09, .066, .106]), above(x, y, z, 1.72, .3), .012), .025)], [1, (x, y, z) => strap(.02, x, y, z)]],
  tails: [[0, (x, y, z) => { let d = smin(crop(.018, x, y, z), smax(ell(x, y, z, [0, 1.79, .012], [.08, .05, .096]), above(x, y, z, 1.72, .3), .012), .025); return smin(d, ell(x, y, z, [0, 1.64, -.095], [.07, .07, .036]), .02) }],
    [1, (x, y, z) => { const ax = Math.abs(x); let d = strap(.018, x, y, z); d = smin(d, ell(x, y, z, [0, 1.722, -.138], [.024, .022, .018]), .006); return smin(d, Math.max(cone(ax, y, z, [.012, 1.715, -.14], [.05, 1.585, -.21], .022, .03), Math.abs(z + .14 + (1.715 - y) * .55) - .012), .006) }]],
  bald: [[1, (x, y, z) => strap(.003, x, y, z)]],
  shades: [[0, (x, y, z) => crop(.012, x, y, z)], [2, lens]],
  coolbald: [[2, lens], [1, (x, y, z) => Math.max(skull(.01, x, y, z), Math.abs(y - 1.75 - .1 * z) - .014, -skull(-.012, x, y, z)) - .003]],
  visor: [[0, (x, y, z) => smax(ell(x, y, z, [0, 1.765, -.02], [.094, .082, .11]) + Math.sin(x * 70) * Math.sin(z * 62) * .007, above(x, y, z, 1.72, .2), .01)], [1, (x, y, z) => { const b = Math.max(H(x / .092, (z - .115) / .12) * .1 - .1, Math.abs(y - (1.742 - .16 * (z - .1) - 2 * x * x)) - .007, .06 - z) - .004; return smin(strap(.014, x, y, z), b, .012) }]],
  cap: [[1, (x, y, z) => cap(x, y, z, 1)], [0, (x, y, z) => smax(skull(.008, x, y, z), Math.max(y - 1.712, z - .03), .008)]],
  bill: [[1, (x, y, z) => cap(x, y, z, -1)], [0, (x, y, z) => smax(skull(.008, x, y, z), Math.max(y - 1.712, z - .03), .008)]],
  beanie: [[1, (x, y, z) => { const c = 1.716 + .1 * z; return smin(smin(smax(ell(x, y, z, [0, 1.72, -.016], [.102, .13, .124]), c - y, .008), ell(x, y, z, [0, 1.868, -.02], [.036, .032, .036]), .008), Math.max(ell(x, y, z, [0, 1.71, -.012], [.108, .2, .13]), Math.abs(y - c - .008) - .024) - .005, .008) }]],
  locs: [[0, (x, y, z) => { let d = smax(ell(x, y, z, [0, 1.722, -.016], [.108, .108, .124]), above(x, y, z, 1.71, .4), .015), t = Math.atan2(x, -z - .02); d += Math.sin(t * 9) * .008 * Math.min(1, H(x, z + .02) / .06);
      for (let i = 0; i < 7; i++) { const a = Math.PI * (.5 + i / 6), sx = Math.sin(a), cz = Math.cos(a), l = i % 2 ? .02 : 0; d = smin(d, cone(x, y, z, [sx * .092, 1.71, cz * .1 - .012], [sx * .122, 1.55 - l, cz * .14 - .022], .03, .022), .008) } return d }], [1, (x, y, z) => { const c = 1.736 + .1 * z; return Math.max(ell(x, y, z, [0, 1.71, -.014], [.116, .2, .133]), Math.abs(y - c) - .02) - .003 }]],
  tail: [[0, (x, y, z) => smin(smin(crop(.018, x, y, z), ell(x, y, z, [0, 1.745, -.135], [.034, .034, .03]), .02), smin(cone(x, y, z, [0, 1.75, -.15], [0, 1.66, -.225], .036, .044), cone(x, y, z, [0, 1.66, -.225], [0, 1.53, -.215], .044, .01), .02), .012)], [1, (x, y, z) => strap(.018, x, y, z)]],
  bun: [[0, (x, y, z) => smin(crop(.016, x, y, z), ell(x, y, z, [0, 1.815, -.07], [.05, .046, .048]), .01)], [1, (x, y, z) => strap(.016, x, y, z)]],
};

// ---- build
const all = (x, y, z) => Math.min(...NAMES.map(k => L[k](x, y, z)));
const out = { pos: [], nor: [], ao: [], layer: [], si: [], sw: [], idx: [] };
NAMES.forEach((k, li) => {
  const parts = { skin: [[[-.13, 1.5, -.16], [.13, 1.82, .16], .0125], [[-.9, .75, -.13], [.9, 1.46, .13], .025], [[-.24, 0, -.14], [.24, .8, .13], .025], [[-.2, 1.38, -.13], [.2, 1.66, .13], .024]], jersey: [[[-.52, .9, -.2], [.52, 1.58, .2], .025]], shorts: [[[-.3, .5, -.2], [.3, 1.04, .18], .028]], shoe: [[[-.24, -.03, -.18], [.24, .26, .32], .024]], belt: [[[-.25, .92, -.18], [.25, 1.05, .18], .022]] }[k];
  let np = 0, nt = 0;
  parts.forEach(([lo, hi, h], pi) => {
    const head = k === 'skin' && pi === 0;
    const f = k !== 'skin' ? L[k] : head ? face : pi === 1 ? (x, y, z) => smax(L.skin(x, y, z), -armS(x, y) + .11, .01) : pi === 3 ? (x, y, z) => smax(L.skin(x, y, z), armS(x, y) - .02, .01) : L.skin;
    const m = mesh(f, lo, hi, h), base = out.pos.length / 3;
    for (let i = 0; i < m.pos.length; i += 3) { const p0 = m.pos.slice(i, i + 3), p = head ? big(p0) : p0, n = m.nor.slice(i, i + 3); out.pos.push(...p); out.nor.push(...n); out.ao.push(shade(head ? f : all, p0, n)); out.layer.push(li);
      const w = weights(k, ...p); for (let q = 0; q < 4; q++) { out.si.push(w[q] ? w[q][0] : 0); out.sw.push(w[q] ? w[q][1] : 0) } }
    m.idx.forEach(i => out.idx.push(i + base)); np += m.pos.length / 3; nt += m.idx.length / 3 });
  console.log(k.padEnd(8), np, 'points,', nt, 'triangles') });
const heads = {};
for (const k in HEADS) { const o = { pos: [], nor: [], ao: [], part: [], idx: [] }, f = (x, y, z) => Math.min(...HEADS[k].map(h => h[1](x, y, z)), face(x, y, z));
  for (const [part, g] of HEADS[k]) { const m = mesh(g, [-.17, 1.48, -.28], [.17, 1.95, .25], .0155), base = o.pos.length / 3;
    for (let i = 0; i < m.pos.length; i += 3) { const p = m.pos.slice(i, i + 3), n = m.nor.slice(i, i + 3); o.pos.push(...big(p)); o.nor.push(...n); o.ao.push(shade(f, p, n)); o.part.push(part) } m.idx.forEach(i => o.idx.push(i + base)) }
  heads[k] = { pos: b64(q16(o.pos)), nor: b64(q8(o.nor)), ao: b64(u8(o.ao)), part: b64(Uint8Array.from(o.part)), idx: b64(Uint16Array.from(o.idx)) }; console.log(('head ' + k).padEnd(12), o.pos.length / 3, 'points') }
const data = { bones: BONES, joints: J, armAngle: A, sh: SH, headK: HK, headP: HP, body: { pos: b64(q16(out.pos)), nor: b64(q8(out.nor)), ao: b64(u8(out.ao)), layer: b64(Uint8Array.from(out.layer)), si: b64(Uint8Array.from(out.si)), sw: b64(u8(out.sw)), idx: b64(Uint16Array.from(out.idx)) }, heads };
const file = path.join(root, 'retro', 'players.js');
fs.writeFileSync(file, `// GENERATED by tools/build-retro-players.mjs. Don't edit: change the shapes there and run it again.\nwindow.PLAYERS=${JSON.stringify(data)};\n`);
console.log(`Wrote retro/players.js: ${out.pos.length / 3} points, ${out.idx.length / 3} triangles, ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
