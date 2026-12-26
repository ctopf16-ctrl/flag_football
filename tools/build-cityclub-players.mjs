#!/usr/bin/env node
// Sculpts the grown-up players for City Club and writes cityclub/players.js.
//
//   node tools/build-cityclub-players.mjs
//
// A casual club team: regular tees and tanks, athletic shorts or joggers, low trainers. Colours and faces are in figure.js.
// Units are metres. y is up, z is where the player faces, x is his left.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {H, clamp, sm, smin, smax, ell, cone, mesh, shade, b64, q16, q8, u8} from './sculpt.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---- skeleton at rest: arms out and down, legs straight
const A = 42 * Math.PI / 180, dir = [Math.cos(A), -Math.sin(A), 0], SH = [.186, 1.43, -.008], UA = .305, FA = .278;
const arm = (s, side) => [(SH[0] + dir[0] * s) * side, SH[1] + dir[1] * s, SH[2]];
const J = { hips: [0, .95, 0], spine: [0, 1.06, 0], chest: [0, 1.22, 0], head: [0, 1.53, -.004], uarm: SH, fore: arm(UA, 1), hand: arm(UA + FA, 1), thigh: [.09, .9, 0], shin: [.096, .5, 0], foot: [.1, .1, 0] };
const armS = (x, y) => (Math.abs(x) - SH[0]) * dir[0] + (y - SH[1]) * dir[1]; // distance along the arm from the shoulder
const armD = (x, y, z) => { const a = Math.abs(x) - SH[0], b = y - SH[1], s = a * dir[0] + b * dir[1]; return H(a - dir[0] * s, b - dir[1] * s, z - SH[2]) }; // and how far off it
// heads are modelled a little big, then shrunk toward the collar. figure.js draws the faces with the same two numbers
const HS = .925, HP = 1.57, small = f => (x, y, z) => f(x / HS, HP + (y - HP) / HS, z / HS) * HS;
// a point on the hand: d along the fingers, u toward the thumb side, n out of the palm
const hp = (d, u, n) => { const w = arm(UA + FA, 1); return [w[0] + dir[0] * d + dir[1] * n, w[1] + dir[1] * d - dir[0] * n, w[2] + u] };

// ---- body layers. All are symmetrical, so they're written for x >= 0
const L = {
  skin(x, y, z) {
    const ax = Math.abs(x);
    let d = small((x, y, z) => { const ax = Math.abs(x);
      let d = ell(x, y, z, [0, 1.69, -.012], [.083, .108, .106]);                      // skull
      d = smin(d, ell(x, y, z, [0, 1.606, .032], [.058, .07, .07]), .035);             // jaw
      d = smin(d, ell(x, y, z, [0, 1.563, .066], [.031, .024, .028]), .022);           // chin
      d = smin(d, cone(x, y, z, [0, 1.672, .092], [0, 1.632, .118], .009, .017), .012); // nose
      d = smin(d, ell(ax, y, z, [.034, 1.699, .084], [.036, .013, .02]), .016);        // brow
      d = smin(d, ell(ax, y, z, [.052, 1.638, .06], [.022, .018, .022]), .02);         // cheekbones
      return smin(d, ell(ax, y, z, [.086, 1.652, -.01], [.013, .032, .022]), .006) })(x, y, z);
    d = smin(d, cone(x, y, z, [0, 1.42, -.024], [0, 1.585, -.008], .06, .052), .022);  // neck
    d = smin(d, cone(ax, y, z, [.02, 1.55, -.03], [.09, 1.468, -.03], .032, .04), .035); // traps
    d = smin(d, ell(x, y, z, [0, 1.365, .022], [.15, .095, .07]), .05);                      // collarbones, seen in a tank
    const e = arm(UA, 1), w = arm(UA + FA, 1);
    let f = cone(ax, y, z, arm(.0, 1), e, .06, .038);
    f = smin(f, ell(ax, y, z, [arm(.02, 1)[0], arm(.02, 1)[1] + .012, .0], [.072, .064, .066]), .03); // round shoulders
    f = smin(f, ell(ax, y, z, [arm(.16, 1)[0], arm(.16, 1)[1] + .006, .016], [.066, .046, .042]), .035); // biceps
    f = smin(f, cone(ax, y, z, e, w, .041, .024), .025);
    f = smin(f, ell(ax, y, z, arm(UA + .07, 1), [.062, .046, .044]), .035);
    let h = ell(ax, y, z, hp(.05, .004, 0), [.046, .04, .042]);                        // palm
    h = smin(h, cone(ax, y, z, hp(.02, .022, .004), hp(.07, .062, .012), .016, .0125), .014); // thumb
    [[-.03, .148], [-.0095, .166], [.012, .168], [.033, .15]].forEach(([u, l], i) => { h = smin(h, cone(ax, y, z, hp(.075, u * .9, 0), hp(l * .82, u * 1.25, .003), .0135, .012), .005); h = smin(h, cone(ax, y, z, hp(l * .82, u * 1.25, .003), hp(l, u * 1.3, .016), .012, .0105), .004) });
    f = smin(f, h, .018);
    let g = cone(ax, y, z, [.093, .68, .004], J.shin, .068, .046);
    g = smin(g, ell(ax, y, z, [.096, .505, .014], [.045, .05, .046]), .022);
    g = smin(g, cone(ax, y, z, J.shin, [.1, .08, -.008], .043, .028), .03);
    g = smin(g, ell(ax, y, z, [.101, .375, -.028], [.046, .1, .05]), .035);            // calf
    return Math.min(d, f, g) },
  jersey(x, y, z) {
    const ax = Math.abs(x), low = sm(1.1, .84, y);
    let d = ell(x, y, z, [0, 1.31, -.002], [.184, .165, .112]);
    d = smin(d, ell(ax, y, z, [.078, 1.345, .05], [.084, .068, .058]), .05);           // chest
    d = smin(d, ell(ax, y, z, [.098, 1.32, -.064], [.088, .12, .052]), .05);           // back
    // hangs straight from the chest to well below the belt, a bit wider at the hem
    const r = 1 + low * .1, zz = z + .014 * low, q = H(x / (.15 * r), zz / ((.108 + .02 * low) * r)), t = Math.max((q - 1) * .128, y - 1.26, .74 - y);
    d = smin(d, t, .07);
    d = smin(d, cone(ax, y, z, [.165, 1.434, -.014], [.03, 1.487, -.022], .06, .056), .055);
    let s = smin(ell(ax, y, z, arm(.016, 1), [.098, .092, .088]), cone(ax, y, z, arm(0, 1), arm(.22, 1), .078, .07), .03); // short sleeve
    s = smax(s, armS(x, y) - .185, .01);
    d = smin(d, s, .05);
    d = smax(d, -cone(x, y, z, [0, 1.503, .012], [0, 1.74, .04], .076, .13), .016);
    // soft folds
    d += Math.sin(ax * 30 + z * 26 + Math.sin(y * 9) * 1.4) * .0035 * sm(1.08, .92, y) + Math.sin((ax * .9 - y) * 40) * .0024 * sm(.1, .17, ax) * sm(1.42, 1.3, y) + Math.sin(y * 34 + x * 13) * .0024 * sm(1.0, 1.06, y) * sm(1.2, 1.1, y);
    return smax(d, .868 - y - .008 * Math.sin(ax * 18), .01) },
  shorts(x, y, z) {
    const ax = Math.abs(x);
    let d = ell(x, y, z, [0, .93, 0], [.148, .11, .104]);
    d = smin(d, ell(ax, y, z, [.062, .87, -.04], [.078, .095, .07]), .05) + .014 * sm(.8, .87, y);
    d = smin(d, cone(ax, y, z, [.092, .83, .002], [.106, .5, .008], .08, .092), .03);   // athletic cut, just above the knee
    const v = Math.atan2(z - .01, ax - .112);
    d += Math.sin(v * 5 + 1) * .004 * sm(.78, .56, y) + Math.sin(y * 40 + ax * 26 - z * 18) * .002 * sm(.92, .7, y);
    d = smax(d, .004 - ax + .012 * sm(.86, .5, y), .02);
    return smax(smax(d, .545 - y - z * .06, .01), y - .985, .01) },
  shoe(x, y, z) {
    const ax = Math.abs(x);
    let d = ell(ax, y, z, [.1, .064, -.05], [.047, .062, .064]);
    d = smin(d, cone(ax, y, z, [.1, .062, -.03], [.105, .052, .15], .052, .05), .045);
    d = smin(d, ell(ax, y, z, [.107, .05, .175], [.057, .05, .076]), .03);             // toe box
    d = smin(d, cone(ax, y, z, [.1, .08, -.016], [.1, .118, -.026], .056, .05), .03);  // low collar
    d = smin(d, cone(ax, y, z, [.1, .1, .05], [.1, .142, .036], .026, .02), .015);   // tongue
    d = smax(d, -cone(ax, y, z, [.1, .15, -.012], [.1, .26, -.012], .041, .05), .008);
    const sole = Math.max(H((ax - .104) / .062, (z - .05) / .185) * .1 - .1, Math.abs(y - .02) - .012) - .004; // sole
    return smax(Math.min(d, sole), .0 - y, .008) },
  belt(x, y, z) { // only the clips show, on top of the shirt
    const c = Math.max(Math.abs(Math.abs(x) - .176) - .012, Math.abs(y - .975) - .03, Math.abs(z) - .03) - .008;
    return c },
  pants(x, y, z) { // joggers: easy in the thigh, tapered to a ribbed cuff. Only on the ones who wear them, in place of the shorts
    const ax = Math.abs(x);
    let d = ell(x, y, z, [0, .93, 0], [.146, .11, .102]);
    d = smin(d, ell(ax, y, z, [.062, .87, -.04], [.078, .095, .07]), .05) + .014 * sm(.8, .87, y);
    d = smin(d, cone(ax, y, z, [.092, .83, .002], [.098, .5, .004], .084, .07), .03);
    d = smin(d, cone(ax, y, z, [.098, .5, .004], [.1, .17, -.008], .07, .055), .03);
    d = smin(d, ell(ax, y, z, [.101, .375, -.024], [.058, .11, .062]), .04);
    d += Math.sin(y * 46 + ax * 20 - z * 22) * .0028 * (sm(.62, .54, y) * sm(.42, .5, y) + sm(.34, .2, y)) + Math.sin(y * 30 + z * 24) * .002 * sm(.9, .7, y); // creases at the knee and above the cuff
    d = smin(d, Math.max(H(ax - .1, z + .008) - .047, Math.abs(y - .15) - .024), .012);
    d = smax(d, .004 - ax + .01 * sm(.86, .5, y), .02);
    return smax(smax(d, .124 - y, .008), y - .985, .01) },
  hood(x, y, z) { // folded down behind the neck, with two strings in front
    let d = Math.abs(ell(x, y, z, [0, 1.478, -.085], [.128, .066, .088])) - .016;
    d = smax(d, -ell(x, y, z, [0, 1.555, .005], [.082, .075, .1]), .02);
    d = smin(d, ell(x, y, z, [0, 1.455, -.09], [.1, .05, .072]), .02);
    d = smin(d, ell(x, y, z, [0, 1.42, -.125], [.085, .07, .04]), .04);
    const ax = Math.abs(x); return Math.min(d, cone(ax, y, z, [.05, 1.43, .098], [.054, 1.27, .124], .007, .007)) },
};
const NAMES = Object.keys(L), SOLID = ['skin', 'jersey', 'shorts', 'shoe', 'belt'];

// ---- which bones move a point: [bone, weight] pairs
const BONES = ['hips', 'spine', 'chest', 'head', 'uarmL', 'foreL', 'handL', 'uarmR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'], B = Object.fromEntries(BONES.map((b, i) => [b, i]));
function weights(layer, x, y, z) {
  const S = x >= 0 ? 'L' : 'R', w = {}, add = (b, v) => { if (v > 0) w[b] = (w[b] || 0) + v }, ax = Math.abs(x), s = armS(x, y);
  const torso = v => { const h = sm(.97, 1.07, y), c = sm(1.08, 1.24, y); add('hips', v * (1 - h)); add('spine', v * h * (1 - c)); add('chest', v * h * c) };
  if (layer === 'skin') {
    if (y > 1.33 && ax < .16 && s < -.03 || y > 1.52) { const h = sm(1.47, 1.55, y); add('chest', 1 - h); add('head', h) }
    else if (y > .8) { const f = sm(UA - .05, UA + .05, s), h = sm(UA + FA - .03, UA + FA + .03, s); add('uarm' + S, 1 - f); add('fore' + S, f * (1 - h)); add('hand' + S, f * h) }
    else { const k = sm(.56, .44, y), f = sm(.13, .07, y); add('thigh' + S, 1 - k); add('shin' + S, k * (1 - f)); add('foot' + S, k * f) } }
  else if (layer === 'jersey') { const a = sm(-.1, .1, s) * sm(.09, .21, ax) * sm(.21, .1, armD(x, y, z)); add('uarm' + S, a); const l = sm(.96, .82, y) * .55 * (1 - a), k = sm(-.07, .07, x); add('thighL', l * k); add('thighR', l * (1 - k)); torso((1 - a) - l) }
  else if (layer === 'shorts') { const g = sm(.96, .8, y), l = sm(-.03, .03, x), k = sm(.56, .42, y) * .5; add('hips', 1 - g); add('thighL', g * l * (1 - k)); add('thighR', g * (1 - l) * (1 - k)); add('shinL', g * l * k); add('shinR', g * (1 - l) * k) }
  else if (layer === 'shoe') { const f = sm(.2, .1, y); add('foot' + S, f); add('shin' + S, 1 - f) }
  else if (layer === 'pants') { const g = sm(.96, .8, y), l = sm(-.03, .03, x), k = sm(.57, .43, y); add('hips', 1 - g); add('thighL', g * l * (1 - k)); add('thighR', g * (1 - l) * (1 - k)); add('shinL', g * l * k); add('shinR', g * (1 - l) * k) }
  else if (layer === 'hood') add('chest', 1);
  else add('hips', 1);
  const r = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), t = r.reduce((q, e) => q + e[1], 0);
  return r.map(([b, v]) => [B[b], v / t]) }

// ---- hair and headwear, one rigid piece each. part 0 takes the hair colour, part 1 the accent colour
const skull = (g, x, y, z) => ell(x, y, z, [0, 1.686, -.01], [.083 + g, .108 + g, .107 + g]);
const above = (x, y, z, h, tilt) => (h + tilt * z) - y; // negative above the hairline
const crop = (g, x, y, z) => smax(skull(g, x, y, z), above(x, y, z, 1.698, .42), .01);
const strap = (g, x, y, z) => { const c = 1.716 + .1 * z; return Math.max(skull(g + .006, x, y, z), Math.abs(y - c) - .019, -skull(g - .014, x, y, z)) - .003 };
const rough = (x, y, z, k, a) => Math.sin(x * k) * Math.sin(y * k + 1) * Math.sin(z * k + 2) * a;
const PI = Math.PI, strapAt = (g, y0, w) => (x, y, z) => { const c = y0 + .1 * z; return Math.max(skull(g + .007, x, y, z), Math.abs(y - c) - w, -skull(g - .014, x, y, z)) - .003 };
const puff = (r, y0, c0) => (x, y, z) => smax(ell(x, y, z, [0, y0, -.022], r), above(x, y, z, c0, .5), .018) + (Math.sin(x * 62) * Math.sin(y * 62 + 1) * Math.sin(z * 62 + 2)) * .007;
const fit = (x, y, z) => { let d = smax(ell(x, y, z, [0, 1.705, -.01], [.096, .118, .12]), 1.716 - y, .006); return smin(d, ell(x, y, z, [0, 1.822, -.01], [.013, .008, .013]), .005) };
const brim = (x, y, z, dz) => Math.max(H(x / .082, (z - dz * .115) / .105) * .09 - .09, Math.abs(y - (1.728 - 1.6 * x * x)) - .005, .06 - z * dz) - .005;
const plait = (d, x, y, z, a, b, r) => { const t = clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1]) + (z - a[2]) * (b[2] - a[2])) / H(b[0] - a[0], b[1] - a[1], b[2] - a[2]) ** 2, 0, 1); return smin(d, cone(x, y, z, a, b, r, r * .62) - Math.abs(Math.sin(t * 13)) * .004, .006) };
const rows = (x, y, z) => crop(.0085, x, y, z) + (Math.abs(Math.sin(x * 92)) - .6) * -.0055;
const can = (x, y, z) => { const ax = Math.abs(x); return Math.max(H(y - 1.655, z + .01) - .043, Math.abs(ax - .104) - .02) - .006 };
const HEADS = {
  buzz: [[0, (x, y, z) => crop(.005, x, y, z)]],
  crop: [[0, (x, y, z) => smin(crop(.01, x, y, z), smax(ell(x, y, z, [0, 1.782, .012], [.072, .042, .09]), above(x, y, z, 1.72, .3), .01), .02) + rough(x, y, z, 95, .003)]],
  fade: [[0, (x, y, z) => smin(crop(.004, x, y, z), smax(ell(x, y, z, [0, 1.785, .004], [.08, .05, .098]), above(x, y, z, 1.735, .3), .01), .01) + rough(x, y, z, 80, .004)]], // short sides, curls on top
  long: [[0, (x, y, z) => { let d = crop(.013, x, y, z); d = smin(d, smax(ell(x, y, z, [0, 1.6, -.075], [.1, .165, .062]), y - 1.76, .02), .03); return d + Math.sin(Math.atan2(x, -z) * 18) * .0022 }]], // loose, to the shoulders
  band: [[0, puff([.112, .1, .124], 1.765, 1.7)], [1, strapAt(.018, 1.712, .021)]],
  bald: [[2, (x, y, z) => { const ax = Math.abs(x); return Math.max(Math.abs(H(x, z + .02) - .108) - .008 - (z > .05 ? .004 : 0), Math.abs(y - 1.676) - (z > .04 ? .021 - .012 * sm(.012, .0, ax) : .006), -z - .02) - .002 }]], // sunglasses, nothing else
  cap: [[1, (x, y, z) => Math.min(fit(x, y, z), brim(x, y, z, -1))], [0, (x, y, z) => smax(crop(.006, x, y, z), y - 1.72, .008)]],
  fitted: [[1, fit], [3, (x, y, z) => brim(x, y, z, 1)], [0, (x, y, z) => smax(crop(.006, x, y, z), y - 1.72, .008)]],
  beanie: [[1, (x, y, z) => { const c = 1.71 + .1 * z; return smin(smax(ell(x, y, z, [0, 1.722, -.03], [.099, .13, .126]), c - y, .008) + Math.sin(Math.atan2(x, z) * 16) * .002, Math.max(ell(x, y, z, [0, 1.712, -.012], [.105, .2, .128]), Math.abs(y - c - .008) - .024) - .005, .006) }]],
  locs: [[0, (x, y, z) => { let d = smax(ell(x, y, z, [0, 1.715, -.016], [.1, .11, .118]), above(x, y, z, 1.7, .4), .015), t = Math.atan2(x, -z - .02); d += Math.sin(t * 13) * .006 * Math.min(1, H(x, z + .02) / .06);
      for (let i = 0; i < 11; i++) { const a = PI * (.42 + 1.16 * i / 10), sx = Math.sin(a), cz = Math.cos(a), l = i % 2 ? .035 : 0; d = plait(d, x, y, z, [sx * .086, 1.72, cz * .1 - .012], [sx * .122, 1.5 - l, cz * .14 - .026], .019) } return d }], [1, strapAt(.022, 1.73, .017)]],
  braids: [[0, (x, y, z) => { let d = rows(x, y, z); for (const i of [-2, -1, 0, 1, 2]) d = plait(d, x, y, z, [i * .032, 1.665, -.108 + Math.abs(i) * .012], [i * .042, 1.49 - (i & 1) * .02, -.15 + Math.abs(i) * .008], .0165); return d }], [3, (x, y, z) => { let d = 1; for (const i of [-2, -1, 0, 1, 2]) d = Math.min(d, ell(x, y, z, [i * .042, 1.5 - (i & 1) * .02, -.149 + Math.abs(i) * .008], [.016, .013, .016])); return d }]],
  afro: [[0, puff([.13, .118, .134], 1.75, 1.7)]],
  puffs: [[0, (x, y, z) => Math.min(rows(x, y, z), ell(Math.abs(x), y, z, [.078, 1.8, -.03], [.062, .06, .062]) + rough(x, y, z, 62, .006))], [1, (x, y, z) => ell(Math.abs(x), y, z, [.052, 1.762, -.024], [.03, .026, .03])]],
  phones: [[0, (x, y, z) => crop(.008, x, y, z)], [1, can], [3, (x, y, z) => Math.max(Math.abs(H(x, y - 1.69) - .118) - .008, Math.abs(z + .012) - .015, 1.68 - y) - .003]],
  tail: [[0, (x, y, z) => { let d = smin(crop(.012, x, y, z), ell(x, y, z, [0, 1.782, -.1], [.032, .032, .03]), .02); return plait(plait(d, x, y, z, [0, 1.785, -.12], [0, 1.69, -.2], .034), x, y, z, [0, 1.69, -.2], [0, 1.46, -.215], .032) }], [1, strapAt(.012, 1.716, .016)]],
  bun: [[0, (x, y, z) => smin(crop(.01, x, y, z), ell(x, y, z, [0, 1.83, -.062], [.046, .044, .046]), .01)]],
};
for (const k in HEADS) HEADS[k].forEach(h => { h[1] = small(h[1]) });

// ---- build
const all = (x, y, z) => Math.min(...SOLID.map(k => L[k](x, y, z)));
const inPants = (x, y, z) => Math.min(...['jersey', 'pants', 'shoe', 'belt'].map(k => L[k](x, y, z)));
const out = { pos: [], nor: [], ao: [], layer: [], si: [], sw: [], idx: [] };
NAMES.forEach((k, li) => {
  const parts = { skin: [[[-.13, 1.36, -.16], [.13, 1.8, .16], .0145], [[-.72, .95, -.12], [.72, 1.53, .12], .021], [[-.2, 0, -.12], [.2, .8, .12], .0215], [[-.82, .82, -.09], [.82, 1.08, .1], .0118]], jersey: [[[-.5, .78, -.2], [.5, 1.56, .2], .0215]], shorts: [[[-.29, .36, -.2], [.29, 1.04, .2], .025]], shoe: [[[-.2, -.03, -.16], [.2, .27, .29], .0185]], belt: [[[-.23, .92, -.07], [.23, 1.04, .07], .016]], pants: [[[-.2, .1, -.15], [.2, 1.04, .15], .021]], hood: [[[-.17, 1.25, -.2], [.17, 1.57, .15], .02]] }[k];
  let np = 0, nt = 0;
  parts.forEach(([lo, hi, h], pi) => {
    // the head gets a finer mesh than the limbs. The parts overlap under the shirt and shorts, so no seam shows
    // Arms run up inside the shirt so a tank shows whole shoulders; hands are finest of all
    const HC = UA + FA - .012, f = k !== 'skin' ? L[k] : pi === 0 ? (x, y, z) => smax(L.skin(x, y, z), Math.max(1.4 - y, Math.abs(x) - .085 - Math.max(0, y - 1.55) * 3), .01) : pi === 1 ? (x, y, z) => Math.max(smax(L.skin(x, y, z), -armS(x, y) - .12, .01), armS(x, y) - HC - .012) : pi === 3 ? (x, y, z) => Math.max(L.skin(x, y, z), HC - armS(x, y)) : L.skin;
    const m = mesh(f, lo, hi, h), base = out.pos.length / 3;
    for (let i = 0; i < m.pos.length; i += 3) { const p = m.pos.slice(i, i + 3), n = m.nor.slice(i, i + 3); out.pos.push(...p); out.nor.push(...n); out.ao.push(shade(k === 'pants' ? inPants : all, p, n)); out.layer.push(li);
      const w = weights(k, ...p); for (let q = 0; q < 4; q++) { out.si.push(w[q] ? w[q][0] : 0); out.sw.push(w[q] ? w[q][1] : 0) } }
    m.idx.forEach(i => out.idx.push(i + base)); np += m.pos.length / 3; nt += m.idx.length / 3 });
  console.log(k.padEnd(8), np, 'points,', nt, 'triangles') });
const heads = {};
for (const k in HEADS) { const o = { pos: [], nor: [], ao: [], part: [], idx: [] }, f = (x, y, z) => Math.min(...HEADS[k].map(h => h[1](x, y, z)), L.skin(x, y, z), L.jersey(x, y, z));
  for (const [part, g] of HEADS[k]) { const m = mesh(g, [-.2, 1.4, -.27], [.2, 1.92, .23], .0145), base = o.pos.length / 3;
    for (let i = 0; i < m.pos.length; i += 3) { const p = m.pos.slice(i, i + 3), n = m.nor.slice(i, i + 3); o.pos.push(...p); o.nor.push(...n); o.ao.push(shade(f, p, n)); o.part.push(part) } m.idx.forEach(i => o.idx.push(i + base)) }
  heads[k] = { pos: b64(q16(o.pos)), nor: b64(q8(o.nor)), ao: b64(u8(o.ao)), part: b64(Uint8Array.from(o.part)), idx: b64(Uint16Array.from(o.idx)) }; console.log(('head ' + k).padEnd(12), o.pos.length / 3, 'points') }
const data = { bones: BONES, headS: HS, headP: HP, joints: J, armAngle: A, sh: SH, body: { pos: b64(q16(out.pos)), nor: b64(q8(out.nor)), ao: b64(u8(out.ao)), layer: b64(Uint8Array.from(out.layer)), si: b64(Uint8Array.from(out.si)), sw: b64(u8(out.sw)), idx: b64(Uint16Array.from(out.idx)) }, heads };
const file = path.join(root, 'cityclub', 'players.js');
fs.writeFileSync(file, `// GENERATED by tools/build-cityclub-players.mjs. Don't edit: change the shapes there and run it again.\nwindow.PLAYERS=${JSON.stringify(data)};\n`);
console.log(`Wrote cityclub/players.js: ${out.pos.length / 3} points, ${out.idx.length / 3} triangles, ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
