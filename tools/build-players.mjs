#!/usr/bin/env node
// Sculpts the players for the overhead version and writes overhead/players.js.
//
// Every body part is described as a smooth solid shape (a distance function), turned into a mesh and attached to the
// skeleton here, so the game only has to load the finished result. Run it again after changing a shape:
//
//   node tools/build-players.mjs
//
// Units are metres. y is up, z is where the player faces, x is his left.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const H = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };

// ---- shapes
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25 };
const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, c, r) => { const px = x - c[0], py = y - c[1], pz = z - c[2]; const k0 = H(px / r[0], py / r[1], pz / r[2]), k1 = H(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2])); return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1 };
const cone = (x, y, z, a, b, r1, r2) => { // a limb: round at both ends, tapering from r1 to r2
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz, t = clamp(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / l2, 0, 1);
  return H(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t) - mix(r1, r2, t) };

// ---- skeleton at rest: arms out and down, legs straight
const A = 42 * Math.PI / 180, dir = [Math.cos(A), -Math.sin(A), 0], SH = [.2, 1.405, -.005], UA = .275, FA = .25;
const arm = (s, side) => [(SH[0] + dir[0] * s) * side, SH[1] + dir[1] * s, SH[2]];
const J = { hips: [0, .95, 0], spine: [0, 1.06, 0], chest: [0, 1.22, 0], head: [0, 1.5, 0], uarm: SH, fore: arm(UA, 1), hand: arm(UA + FA, 1), thigh: [.098, .9, 0], shin: [.104, .5, 0], foot: [.108, .1, 0] };
const armS = (x, y) => (Math.abs(x) - SH[0]) * dir[0] + (y - SH[1]) * dir[1]; // distance along the arm from the shoulder

const armD = (x, y, z) => { const a = Math.abs(x) - SH[0], b = y - SH[1], s = a * dir[0] + b * dir[1]; return H(a - dir[0] * s, b - dir[1] * s, z - SH[2]) }; // and how far off it

// ---- body layers. All are symmetrical, so they're written for x >= 0
const L = {
  skin(x, y, z) {
    const ax = Math.abs(x);
    let d = ell(x, y, z, [0, 1.672, -.004], [.156, .178, .172]);
    d = smin(d, ell(x, y, z, [0, 1.588, .036], [.108, .092, .112]), .07);
    d = smin(d, ell(x, y, z, [0, 1.633, .168], [.02, .026, .026]), .022);
    d = smin(d, ell(ax, y, z, [.156, 1.648, -.004], [.02, .042, .03]), .012);
    d = smin(d, cone(x, y, z, [0, 1.4, -.012], [0, 1.56, 0], .07, .064), .03);
    const e = arm(UA, 1), w = arm(UA + FA, 1);
    let f = cone(ax, y, z, arm(.14, 1), e, .052, .05);
    f = smin(f, cone(ax, y, z, e, w, .052, .037), .03);
    f = smin(f, ell(ax, y, z, arm(UA + .07, 1), [.062, .058, .052]), .04);
    f = smin(f, ell(ax, y, z, arm(UA + FA + .055, 1), [.052, .05, .036]), .03);
    f = smin(f, ell(ax, y, z, [w[0] + dir[0] * .115, w[1] + dir[1] * .115, w[2] + .012], [.05, .046, .032]), .025);
    f = smin(f, cone(ax, y, z, [w[0] + dir[0] * .03, w[1] + dir[1] * .03, .02], [w[0] + dir[0] * .075 + .01, w[1] + dir[1] * .075 + .012, .062], .021, .018), .02);
    let g = cone(ax, y, z, [.1, .66, .002], J.shin, .078, .06);
    g = smin(g, ell(ax, y, z, [.104, .505, .012], [.058, .062, .058]), .03);
    g = smin(g, cone(ax, y, z, J.shin, [.108, .08, -.008], .055, .04), .04);
    g = smin(g, ell(ax, y, z, [.108, .375, -.026], [.052, .105, .056]), .05);
    return Math.min(d, f, g) },
  jersey(x, y, z) {
    const ax = Math.abs(x);
    let d = ell(x, y, z, [0, 1.29, .004], [.186, .175, .122]);
    d = smin(d, ell(ax, y, z, [.075, 1.315, .055], [.085, .075, .065]), .06);
    d = smin(d, ell(x, y, z, [0, 1.08, .002], [.15, .2, .108]), .1);
    d = smin(d, cone(ax, y, z, [.165, 1.405, -.012], [.02, 1.47, -.014], .066, .066), .06);
    let s = smin(ell(ax, y, z, arm(.012, 1), [.092, .09, .088]), cone(ax, y, z, arm(0, 1), arm(.24, 1), .08, .09), .03);
    s = smax(s, armS(x, y) - .205, .02);
    d = smin(d, s, .055);
    d = smax(d, -cone(x, y, z, [0, 1.47, .012], [0, 1.7, .05], .074, .12), .015);
    return smax(d, .962 - y, .01) },
  shorts(x, y, z) {
    const ax = Math.abs(x);
    let d = ell(x, y, z, [0, .94, 0], [.164, .12, .122]);
    d = smin(d, ell(ax, y, z, [.07, .89, -.055], [.09, .095, .085]), .06);
    d = smin(d, cone(ax, y, z, [.092, .86, 0], [.118, .52, .004], .098, .108), .05);
    return smax(smax(d, .575 - y, .02), y - .985, .01) },
  shoe(x, y, z) {
    const ax = Math.abs(x);
    let d = ell(ax, y, z, [.108, .058, -.05], [.052, .062, .062]);
    d = smin(d, cone(ax, y, z, [.108, .056, -.03], [.112, .046, .13], .056, .054), .05);
    d = smin(d, ell(ax, y, z, [.114, .044, .15], [.06, .048, .076]), .04);
    d = smin(d, cone(ax, y, z, [.108, .06, -.012], [.108, .125, -.012], .054, .05), .03);
    return smax(d, .004 - y, .012) },
  belt(x, y, z) {
    const k = H(x / .16, z / .117), d2 = (k - 1) * .14, d = Math.max(Math.abs(d2) - .014, Math.abs(y - .985) - .024) - .006;
    const c = Math.max(Math.abs(Math.abs(x) - .174) - .014, Math.abs(y - .98) - .026, Math.abs(z) - .03) - .008;
    return Math.min(d, c) },
};
const NAMES = Object.keys(L);

// ---- which bones move a point: [bone, weight] pairs
const BONES = ['hips', 'spine', 'chest', 'head', 'uarmL', 'foreL', 'handL', 'uarmR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'], B = Object.fromEntries(BONES.map((b, i) => [b, i]));
function weights(layer, x, y, z) {
  const S = x >= 0 ? 'L' : 'R', w = {}, add = (b, v) => { if (v > 0) w[b] = (w[b] || 0) + v }, ax = Math.abs(x), s = armS(x, y);
  const torso = v => { const h = sm(.97, 1.07, y), c = sm(1.08, 1.24, y); add('hips', v * (1 - h)); add('spine', v * h * (1 - c)); add('chest', v * h * c) };
  if (layer === 'skin') {
    if (y > 1.3 && ax < .12 || y > 1.5) { const h = sm(1.44, 1.53, y); add('chest', 1 - h); add('head', h) }
    else if (y > .8) { const f = sm(UA - .05, UA + .05, s), h = sm(UA + FA - .03, UA + FA + .03, s); add('uarm' + S, 1 - f); add('fore' + S, f * (1 - h)); add('hand' + S, f * h) }
    else { const k = sm(.56, .44, y), f = sm(.13, .07, y); add('thigh' + S, 1 - k); add('shin' + S, k * (1 - f)); add('foot' + S, k * f) } }
  else if (layer === 'jersey') { const a = sm(-.07, .075, s) * sm(.12, .2, ax) * sm(.165, .105, armD(x, y, z)); add('uarm' + S, a); torso(1 - a) }
  else if (layer === 'shorts') { const g = sm(.96, .8, y), l = sm(-.05, .05, x); add('hips', 1 - g); add('thighL', g * l); add('thighR', g * (1 - l)) }
  else if (layer === 'shoe') { const f = sm(.15, .1, y); add('foot' + S, f); add('shin' + S, 1 - f) }
  else add('hips', 1);
  const r = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), t = r.reduce((q, e) => q + e[1], 0);
  return r.map(([b, v]) => [B[b], v / t]) }

// ---- turning a shape into a mesh: one point per grid cell that the surface passes through
function mesh(f, lo, hi, h) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 2), id = (i, j, k) => i + n[0] * (j + n[1] * k), V = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) V[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const at = new Int32Array(V.length).fill(-1), pos = [], idx = [], grad = (x, y, z) => { const e = .002, g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = H(...g) || 1; return g.map(v => v / l) };
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, p = [0, 0, 0]; const v = q => V[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))];
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const q = a | b, va = v(a), vb = v(q); if (va < 0 !== vb < 0) { const t = va / (va - vb); c++; for (let m = 0; m < 3; m++) { const ba = a >> m & 1, bb = q >> m & 1; p[m] += ba + (bb - ba) * t } } }
    if (!c) continue;
    let q = [lo[0] + (i + p[0] / c) * h, lo[1] + (j + p[1] / c) * h, lo[2] + (k + p[2] / c) * h];
    for (let r = 0; r < 3; r++) { const g = grad(...q), d = clamp(f(...q), -h * .4, h * .4); q = q.map((v, m) => v - g[m] * d) }
    at[id(i, j, k)] = pos.length / 3; pos.push(...q) }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const v = V[id(i, j, k)] < 0;
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(([dx, dy, dz], ax) => { if (v === V[id(i + dx, j + dy, k + dz)] < 0) return;
      const u = [[0, 1, 0], [0, 0, 1], [1, 0, 0]][ax], w = [[0, 0, 1], [1, 0, 0], [0, 1, 0]][ax], c = (a, b) => at[id(i - u[0] * a - w[0] * b, j - u[1] * a - w[1] * b, k - u[2] * a - w[2] * b)], q = [c(0, 0), c(1, 0), c(1, 1), c(0, 1)];
      if (v) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]) }) }
  const nor = []; for (let i = 0; i < pos.length; i += 3) nor.push(...grad(pos[i], pos[i + 1], pos[i + 2]));
  return { pos, nor, idx } }
// how closed-in a point is, so creases and undersides stay a little darker
const shade = (f, p, n) => { let o = 0; for (const [d, k] of [[.02, 1], [.05, .7], [.1, .45], [.17, .3]]) o += Math.max(0, d - f(p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d)) / d * k; return clamp(1 - o * .42, .25, 1) };

// ---- headwear and hair, one rigid piece each. part 0 takes the hair colour, part 1 the accent colour
const skull = (g, x, y, z) => ell(x, y, z, [0, 1.676, -.008], [.156 + g, .178 + g, .172 + g]);
const above = (x, y, z, h, tilt) => (h + tilt * z) - y; // negative above the hairline
const crop = (g, x, y, z) => smax(skull(g, x, y, z), above(x, y, z, 1.7, .62), .02);
const band = (x, y, z) => { const c = 1.722 + .2 * z; return Math.max(skull(.022, x, y, z), Math.abs(y - c) - .026, -skull(-.02, x, y, z)) - .004 };
const bump = (x, y, z, k, a) => Math.sin(x * k) * Math.sin(y * k + 1) * Math.sin(z * k + 2) * a;
const HEADS = {
  crop: [[0, (x, y, z) => crop(.014, x, y, z)]],
  band: [[0, (x, y, z) => smin(crop(.018, x, y, z), smax(ell(x, y, z, [0, 1.83, .01], [.12, .06, .14]), above(x, y, z, 1.74, .5), .02), .04) + bump(x, y, z, 62, .008)], [1, band]],
  afro: [[0, (x, y, z) => smax(ell(x, y, z, [0, 1.745, -.03], [.225, .205, .215]), above(x, y, z, 1.685, .75), .05) + bump(x, y, z, 55, .012)], [1, (x, y, z) => { const c = 1.735 + .26 * z; return Math.max(ell(x, y, z, [0, 1.74, -.03], [.222, .3, .215]), Math.abs(y - c) - .024, .02 - z * .6 - .06) - .005 }]],
  cap: [[1, (x, y, z) => { let d = smax(ell(x, y, z, [0, 1.7, -.008], [.182, .186, .197]), 1.7 - .04 * z - y, .012); // worn backwards
      const b = Math.max(H(x / .128, (z + .19) / .165) * .14 - .14, Math.abs(y - (1.735 + .18 * (z + .2) - 1.6 * x * x)) - .008, z + .1) - .008; d = smin(d, b, .02); return smin(d, ell(x, y, z, [0, 1.888, -.008], [.018, .012, .018]), .01) }], [0, (x, y, z) => smax(crop(.008, x, y, z), y - 1.71, .01)]],
  beanie: [[1, (x, y, z) => { const c = 1.715 + .12 * z; return smin(smax(ell(x, y, z, [0, 1.71, -.014], [.178, .196, .192]), c - y, .01) + Math.sin(Math.atan2(x, z) * 26) * .0022, Math.max(ell(x, y, z, [0, 1.7, -.012], [.192, .3, .206]), Math.abs(y - c - .01) - .032) - .008, .012) }]],
  locs: [[0, (x, y, z) => { let d = smax(ell(x, y, z, [0, 1.735, -.03], [.185, .165, .195]), above(x, y, z, 1.69, .62), .03), t = Math.atan2(x, -z - .03); d += Math.sin(t * 15) * .009 * Math.min(1, H(x, z + .03) / .1); // twisted locks, tied back under a band
      for (let i = 0; i < 13; i++) { const a = Math.PI * (.3 + 1.4 * i / 12), sx = Math.sin(a), cz = Math.cos(a), l = i % 2 ? .025 : 0; d = smin(d, cone(x, y, z, [sx * .15, 1.74, cz * .16 - .015], [sx * .205, 1.53 - l, cz * .215 - .02], .037, .027), .014) } return d }], [1, (x, y, z) => { const c = 1.745 + .14 * z; return Math.max(ell(x, y, z, [0, 1.7, -.02], [.198, .3, .212]), Math.abs(y - c) - .02) - .004 }]],
  tail: [[0, (x, y, z) => smin(smin(crop(.018, x, y, z), ell(x, y, z, [0, 1.77, -.2], [.045, .045, .045]), .03), smin(cone(x, y, z, [0, 1.77, -.22], [0, 1.66, -.33], .045, .05), cone(x, y, z, [0, 1.66, -.33], [0, 1.5, -.36], .05, .02), .03), .02)], [1, (x, y, z) => ell(x, y, z, [0, 1.772, -.212], [.05, .05, .022])]],
  high: [[0, (x, y, z) => smax(smax(cone(x, y, z, [0, 1.74, -.01], [0, 1.86, -.012], .16, .15), above(x, y, z, 1.7, .62), .02), y - 1.915 - .1 * z, .03) + bump(x, y, z, 70, .005)]],
};

// ---- build
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const q16 = a => Int16Array.from(a, v => Math.round(v * 16000)), q8 = a => Int8Array.from(a, v => Math.round(clamp(v, -1, 1) * 127)), u8 = a => Uint8Array.from(a, v => Math.round(clamp(v, 0, 1) * 255));
const all = (x, y, z) => Math.min(...NAMES.map(k => L[k](x, y, z)));
const out = { pos: [], nor: [], ao: [], layer: [], si: [], sw: [], idx: [] };
NAMES.forEach((k, li) => {
  const box = { skin: [[-.8, 0, -.24], [.8, 1.9, .24]], jersey: [[-.46, .92, -.18], [.46, 1.56, .18]], shorts: [[-.27, .53, -.18], [.27, 1.04, .16]], shoe: [[-.2, -.03, -.15], [.2, .2, .26]], belt: [[-.23, .93, -.16], [.23, 1.04, .16]] }[k];
  const m = mesh(L[k], box[0], box[1], { shoe: .021, belt: .019, skin: .022 }[k] || .027), base = out.pos.length / 3;
  for (let i = 0; i < m.pos.length; i += 3) { const p = m.pos.slice(i, i + 3), n = m.nor.slice(i, i + 3); out.pos.push(...p); out.nor.push(...n); out.ao.push(shade(all, p, n)); out.layer.push(li);
    const w = weights(k, ...p); for (let q = 0; q < 4; q++) { out.si.push(w[q] ? w[q][0] : 0); out.sw.push(w[q] ? w[q][1] : 0) } }
  m.idx.forEach(i => out.idx.push(i + base)); console.log(k.padEnd(8), m.pos.length / 3, 'points,', m.idx.length / 3, 'triangles') });
const heads = {};
for (const k in HEADS) { const o = { pos: [], nor: [], ao: [], part: [], idx: [] }, f = (x, y, z) => Math.min(...HEADS[k].map(h => h[1](x, y, z)), L.skin(x, y, z), L.jersey(x, y, z));
  for (const [part, g] of HEADS[k]) { const m = mesh(g, [-.27, 1.42, -.42], [.27, 2.02, .27], k === 'cap' ? .0165 : k === 'locs' ? .021 : .025), base = o.pos.length / 3;
    for (let i = 0; i < m.pos.length; i += 3) { const p = m.pos.slice(i, i + 3), n = m.nor.slice(i, i + 3); o.pos.push(...p); o.nor.push(...n); o.ao.push(shade(f, p, n)); o.part.push(part) } m.idx.forEach(i => o.idx.push(i + base)) }
  heads[k] = { pos: b64(q16(o.pos)), nor: b64(q8(o.nor)), ao: b64(u8(o.ao)), part: b64(Uint8Array.from(o.part)), idx: b64(Uint16Array.from(o.idx)) }; console.log(('head ' + k).padEnd(12), o.pos.length / 3, 'points') }
const data = { bones: BONES, joints: J, armAngle: A, body: { pos: b64(q16(out.pos)), nor: b64(q8(out.nor)), ao: b64(u8(out.ao)), layer: b64(Uint8Array.from(out.layer)), si: b64(Uint8Array.from(out.si)), sw: b64(u8(out.sw)), idx: b64(Uint16Array.from(out.idx)) }, heads };
const file = path.join(root, 'overhead', 'players.js');
fs.writeFileSync(file, `// GENERATED by tools/build-players.mjs. Don't edit: change the shapes there and run it again.\nwindow.PLAYERS=${JSON.stringify(data)};\n`);
console.log(`Wrote overhead/players.js: ${out.pos.length / 3} points, ${out.idx.length / 3} triangles, ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
