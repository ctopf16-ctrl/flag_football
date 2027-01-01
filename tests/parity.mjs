#!/usr/bin/env node
// Checks that the 3D version (3d/) plays by exactly the same rules as the classic game (index.html).
//
//   node tests/parity.mjs            run everything (about a minute or two)
//   node tests/parity.mjs --quick    a small sample of each part
//
// Both games run in one browser with the same seeded Math.random, a fake clock and the same scripted decisions, and every
// position, ball flight, score, down, clock value and result text has to match. Needs Playwright (local or global install).
// Menus and drawing are replaced by the same small stand-ins on both sides; part 5 then checks the real ones' game effects.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {execFileSync, execSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright') } catch { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')) }
const QUICK = process.argv.includes('--quick');
const t0 = Date.now(); let failed = 0;
const ok = (good, name, detail) => { if (!good) failed++; console.log(`${good ? 'ok  ' : 'FAIL'} ${name}${detail ? '  ' + detail : ''}`) };

// ---------------------------------------------------------------- runs before the page's own scripts
function early() {
  window.__clock = 1000; window.__nativeTimeout = window.setTimeout.bind(window);
  window.requestAnimationFrame = () => 0;           // the page's own loop never runs: the test does the ticking
  performance.now = () => window.__clock;
}

// ---------------------------------------------------------------- the driver, installed the same way in both pages
function install() {
  const HX = window.HX = {};
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  // keep the real menu glue for part 5
  HX.real = {}; ['toCall', 'startPlay', 'snap', 'openSeason', 'renderVBar', 'showMsg', 'banner', 'hideBanner', 'closePick', 'openMaker', 'setSpeed', 'sndLabels', 'mkToast', 'toWorld', 'openStudy', 'syncTop', 'renderPanel', 'mkDraw', 'refreshSync', 'unlockAudio'].forEach(k => HX.real[k] = window[k]);

  let log = [], h1 = 0, h2 = 0, full = null, timers = [], cur = null, digits = 0, dnow = 1.8e12;
  const f64 = new Float64Array(1), u32 = new Uint32Array(f64.buffer);
  const mix = v => { h1 = Math.imul(h1 ^ v, 0x01000193) >>> 0; h2 = (Math.imul(h2 + v | 0, 0x9E3779B1) ^ h2 >>> 13) >>> 0 };
  const num = v => { if (v == null) v = -1e99; if (digits) v = Math.round(v * digits) / digits + 0; f64[0] = v; mix(u32[0]); mix(u32[1]) };
  const str = s => { s = String(s); for (let i = 0; i < s.length; i++) mix(s.charCodeAt(i)); mix(7) };
  const note = (k, ...a) => { const e = k + ' ' + JSON.stringify(a); log.push(e); str(e) };
  HX.log = () => log;

  HX.stub = () => {
    Date.now = () => ++dnow;
    window.setTimeout = (f, ms) => { timers.push([ms || 0, timers.length, f]); return timers.length }; window.clearTimeout = () => {};
    Object.keys(SFX).forEach(k => SFX[k] = () => note('sfx', k));
    ['unlockAudio', 'renderVBar', 'closePick', 'syncTop', 'renderPanel', 'mkDraw', 'refreshSync'].forEach(k => window[k] = () => {});
    window.showMsg = t => note('msg', t); window.mkToast = t => note('toast', t);
    window.banner = (t, s, b, idea) => { note('banner', t, s, b.map(x => x[0]), !!idea); cur = b };
    window.hideBanner = () => { cur = null };
    window.toCall = () => { G.phase = 'call'; if (G.season && !G.practice) seasonSnap('call'); note('call', sitText(), spotText()) };
    window.openSeason = () => { cur = null; endSeasonCtx(); G.phase = 'season'; note('season') };
    window.openStudy = () => note('study'); window.openMaker = () => { G.phase = 'maker'; note('maker') };
    window.startPlay = id => { const p = allPlays().find(q => q.id === id); if (!p) return; nextBullet = false; setupPlay(withVars(p)); G.phase = 'pre' };
    window.snap = () => { if (G.phase !== 'pre') return; G.phase = 'live'; T = 0; SFX.hut(); showMsg('HUT!') };
    window.toWorld = (sx, sy) => [(sy - 24) / 8, sx / 8 - 14];
  };
  const flush = () => { while (timers.length) { const q = timers.sort((a, b) => a[0] - b[0] || a[1] - b[1]); timers = []; q.forEach(t => t[2]()) } };
  const begin = seed => { Math.random = rng(seed * 7919 + 13); log = []; h1 = 0x811c9dc5; h2 = 1; timers = []; cur = null; digits = 0; window.__clock = 1000 + seed % 1000;
    for (const k in KEYS) KEYS[k] = false; PTRS.clear(); kbSteerOn = false; steer = 0; aim = null; nextBullet = false; return rng(seed) };
  const done = extra => ({ h: h1.toString(16) + '-' + h2.toString(16), log, extra, full });

  const actor = o => { num(o.pos[0]); num(o.pos[1]); num(o.vel[0]); num(o.vel[1]); num(o.v); num(o.t); num(o.flip); num(o.face); num(o.seg); num(o.arr); num(o.breakAt); num(o.pursueAt); str(o.state); str(!!o.hasFlag + '' + !!o.flagless + !!o.hasBall + !!o.turned + (o.threat || '')) };
  const look = () => {
    num(T); str(G.phase); str(CARRIER); num(steer); num(juke); num(jukeCD); num(jukeDir); num(stutter); num(burst); num(burstCD); num(FX.length); num(POPS.length);
    IDS.forEach(i => actor(OFF[i])); actor(QBP); DEFS.forEach(actor); if (RUSH) actor(RUSH);
    str(BALL.st + BALL.intended + !!BALL.bullet + BALL.holder); if (BALL.to) { num(BALL.from[0]); num(BALL.from[1]); num(BALL.to[0]); num(BALL.to[1]); num(BALL.t0); num(BALL.T); num(BALL.apex); num(BALL.rxAt) }
    if (aim) { const t = aimTarget(aim); num(t[0]); num(t[1]); str(!!aim.bullet) }
    if (full) full.push([T.toFixed(3), G.phase, CARRIER, BALL.st, h1, IDS.map(i => OFF[i].pos.map(x => x.toFixed(6)) + '').join(' '), 'Q ' + QBP.pos.map(x => x.toFixed(6)), 'D ' + DEFS.map(d => d.pos.map(x => x.toFixed(6)) + '').join(' ')].join(' | '));
  };
  const game = () => { [G.home, G.away, G.q, G.clock, G.los, G.down, G.line, G.ot, G.patPts, G.goalD].forEach(num); str(G.mode + JSON.stringify(G.stats)) };
  const active = () => ['live', 'air', 'run'].includes(G.phase);

  // the scripted quarterback: decides once per snap what to try, then keeps making choices from its own random stream
  function decide(r) { const x = r(), run = P.runners.length;
    const kind = run && x < .35 ? 'hand' : x < .55 ? 'key' : x < .7 ? 'spot' : x < .8 ? 'scramble' : x < .92 ? 'manual' : 'idle';
    return { kind, at: .25 + r() * (kind === 'hand' ? 1 : 3), bullet: r() < .35, who: IDS[Math.floor(r() * 4)], wild: r() } }
  function drive1(r, d) {
    if (G.phase === 'live' && BALL.st === 'qb') {
      if (d.kind === 'manual') { QBP.manual = true; if (r() < .06) ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].forEach(k => KEYS[k] = r() < .4); if (T > d.at + 1.5) { nextBullet = d.bullet; keyThrow(d.who) } return }
      if (T < d.at) return;
      if (d.kind === 'hand') { if (r() < .5) keyHandoff(); if (T > d.at + 2) keyThrow(d.who) }
      else if (d.kind === 'key') { nextBullet = d.bullet; if (d.wild < .5) keyThrowRead(1 + Math.floor(r() * 4)); else keyLetter(DL(d.who)) }
      else if (d.kind === 'spot') { const o = OFF[d.who].pos, k = d.wild < .2 ? 14 : 3; throwBall([o[0] + (r() - .5) * k, o[1] + (r() - .3) * k], d.bullet) }
      else if (d.kind === 'scramble') { tryScramble(null); if (G.phase === 'live') keyThrow(d.who) }
      return }
    if (G.phase === 'run' && r() < .1) { const x = r();
      if (x < .45) { steer = d.wild < .12 ? Math.sign(d.wild - .06) : r() * 2 - 1 } else if (x < .6) ['ArrowUp', 'ArrowDown', 'ArrowLeft'].forEach(k => KEYS[k] = r() < .35);
      else if (x < .75) { if (jukeCD <= 0) doJuke(r() < .5 ? awayDir() : r() < .5 ? 1 : -1) } else if (x < .87) { if (jukeCD <= 0) { brakeArm = true; doStutter() } } else if (burstCD <= 0) doBurst() } }
  function rep(r) { const d = decide(r); let n = 0; snap(); while (active() && n++ < 1500) { drive1(r, d); tick(); look() } for (const k in KEYS) KEYS[k] = false; if (active()) note('STUCK'); flush(); game() }
  const LOS = [5, 1, 20, 34, 50, 58, 65, .5];
  const fresh = (los, diff, flip) => { resetGame(); endSeasonCtx(); G.practice = null; DIFFI = diff; TUNE = DIFF[diff]; FLIPON = !!flip; G.los = los; if (los >= 35) G.line = 70; if (los === 65 || los === 58) { G.mode = 'pat'; G.patPts = los === 65 ? 1 : 2 } };

  // ---- part 0: every table of plays, teams, ratings and coaching text
  HX.data = () => JSON.stringify({ PLAYS, IDEAS, GP, GP2, GP3, DIFF, COV, TEAMS, MYCOL, STUDY, COVTELL, RULES, FORMS, ROUTES, SPEEDS, GEN_NOTES, RUNTIP, SEED, BASECOL, TEAMIDEAS, RATEW, VIDS, c: [H, S, FT, DT, GOAL, QLEN, FW, STEER_PX, BODY, QB_KB], stretch: [-3, 1, 5.9, 6.1, 20].map(STRETCH), all: allPlays().map(p => p.id), book: book().map(p => p.id) });
  HX.plays = () => allPlays().map(p => p.id);

  // ---- part 1: one play against one look
  HX.play = (id, cov, rush, diff, flip, seed, trace) => { full = trace ? [] : null; const r = begin(seed); fresh(LOS[seed % LOS.length], diff, flip); COVK = cov; G.rushOn = rush; setupPlay(withVars(allPlays().find(p => p.id === id)), true); G.phase = 'pre'; look(); rep(r);
    const res = done(IDS.concat('Q').map(i => i === 'Q' ? QBP.hist.length : OFF[i].hist.length).reduce((a, b) => a + b, 0)); if (cur) { const e = Math.floor(r() * cur.length); cur[e][1](); flush(); game(); res.h = done().h } FLIPON = false; return res };
  HX.batch = list => list.map(a => { const x = HX.play(...a); return [x.h, x.log.filter(l => /^banner/.test(l))[0] || '', x.extra, x.log.some(l => /STUCK/.test(l)), x.log.some(l => /HANDOFF|SCRAMBLE|CAUGHT/.test(l)) ? x.log.filter(l => /HANDOFF|SCRAMBLE|CAUGHT/.test(l))[0] : ''] });

  // ---- part 2: whole games and seasons. `boost` nudges the score (the same way in both) so playoffs and overtime come up
  function playOut(r, boost) { let guard = 0; const ids = HX.plays();
    while (guard++ < 700) {
      if (cur) { if (G.phase === 'final') { const b = cur; cur = null; note('end', G.home, G.away, G.ot); return b } const b = cur[Math.floor(r() * cur.length)]; b[1](); flush(); game(); continue }
      if (G.phase !== 'call') { note('LOST', G.phase); return null }
      if (boost && G.mode === 'normal') { if (boost === 'tie' && G.q === 4) G.home = G.away; else if (boost !== 'tie' && r() < (boost === 'romp' ? .5 : .08)) G.home += 7 }
      if (G.season && r() < .02) { openSeason(); playSeasonGame(); flush(); continue }  // leave and resume
      startPlay(ids[Math.floor(r() * ids.length)]); rep(r) }
    note('ENDLESS'); return null }
  HX.quick = (seed, diff) => { full = null; const r = begin(seed); fresh(5, diff); newGame(); playOut(r, seed % 4 === 0 ? 'tie' : 0); return done() };
  HX.season = (seed, boost, years, stopAfter) => { full = null; const r = begin(seed); fresh(5, 1); const k = 'coach ' + seed; let games = 0;
    SEAS.players[k] = { name: 'Coach ' + seed, team: 'WOLVES', col: seed % 8, diff: seed % 3, created: 1, updated: 1, history: [], season: newSeasonObj(1) }; SEAS.cur = k; saveSeas(); const pl = SEAS.players[k];
    for (let y = 0; y < years; y++) { while (nextGameInfo(pl.season) && games++ < 40) { playSeasonGame(); flush();
        if (stopAfter && games > stopAfter) { while (cur) { const b = cur[0]; b[1](); flush() } for (let i = 0; i < 3 && G.phase === 'call'; i++) { startPlay('g_levels'); rep(r); while (cur) { cur[0][1](); flush() } } openSeason(); str(JSON.stringify(pl)); return done(games) }
        const b = playOut(r, boost); if (!b) return done('broken'); b[0][1](); flush(); str(JSON.stringify(pl)) }
      note('year', JSON.stringify(standings(pl.season)), pl.season.champ); if (y + 1 < years) pl.season = newSeasonObj(pl.season.n + 1, pl.season.rt) }
    saveSeas(); return done(pl.history.map(h => h.finish)) };
  HX.resume = seed => { full = null; const r = begin(seed); const pl = curPlayer(); note('pl', JSON.stringify(pl)); playSeasonGame(); flush(); note('at', G.home, G.away, G.q, G.clock, G.los, G.down); const b = playOut(r, 0); if (b) { b[0][1](); flush() } str(JSON.stringify(pl)); return done() };

  // ---- part 3: real pointer and keyboard events
  const ptr = (type, x, y, o) => cv.dispatchEvent(new PointerEvent(type, Object.assign({ pointerId: 1, pointerType: 'touch', button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y, bubbles: true, cancelable: true }, o)));
  const KEYN = { Space: ' ', Enter: 'Enter', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight' };
  const key = (type, c, rep) => document.body.dispatchEvent(new KeyboardEvent(type, { code: c, key: KEYN[c] || c.replace(/^(Key|Digit)/, '').toLowerCase(), repeat: !!rep, bubbles: true, cancelable: true }));
  HX.input = (seed, trace) => { full = trace ? [] : null; const r = begin(seed); digits = 1e6; const ids = HX.plays(), mode = ['touch', 'mouse', 'keys'][seed % 3];
    fresh([20, 5, 40][seed % 3], seed % 2, seed % 5 === 0); COVK = COVIDS[seed % 4]; G.rushOn = r() < .75; setupPlay(withVars(allPlays().find(p => p.id === ids[seed % ids.length])), true); G.phase = 'pre';
    const step = n => { for (let i = 0; i < n && active(); i++) { window.__clock += 1000 / 60; tick(); look() } if (!active()) window.__clock += 16 };
    const M = { pointerType: 'mouse' }, o = mode === 'mouse' ? M : {}, kinds = [];
    if (mode === 'keys') { if (r() < .5) key('keydown', 'KeyB'); key('keydown', r() < .5 ? 'Space' : 'Enter'); key('keyup', 'Space') }
    else { if (mode === 'mouse' && r() < .4) ptr('pointerdown', 300, 200, { pointerType: 'mouse', button: 2, buttons: 2 }); ptr('pointerdown', 400, 300, o); step(2); ptr('pointerup', 400, 300, o) }
    note('snapped', G.phase, nextBullet);
    step(Math.floor(r() * 90));
    if (active() && mode === 'keys') { const k = r(); const seq = k < .3 ? ['KeyH'] : k < .55 ? ['Digit' + (1 + Math.floor(r() * 4))] : k < .8 ? [['KeyX', 'KeyY', 'KeyZ', 'KeyC'][Math.floor(r() * 4)]] : ['ArrowRight'];
      if (r() < .4) { const m = ['ArrowUp', 'KeyS', 'ArrowLeft', 'KeyD'][Math.floor(r() * 4)]; key('keydown', m); step(20); key('keyup', m) } if (r() < .3) key('keydown', 'Space');
      seq.forEach(c => { key('keydown', c); step(5); key('keydown', c, true) }); step(50); key('keyup', seq[0]); kinds.push(seq[0]) }
    else if (active()) { const k = r(), sx = 500 + r() * 100, sy = 270 + r() * 40, mv = (x, y, n) => { for (let i = 1; i <= n && active(); i++) { ptr('pointermove', sx + x * i / n, sy + y * i / n, o); step(1) } };
      ptr('pointerdown', sx, sy, o); step(1);
      if (k < .55) { const dx = -60 - r() * 300, dy = (r() - .5) * 260; mv(dx, dy, 14); if (r() < .4) { if (mode === 'mouse') ptr('pointermove', sx + dx, sy + dy, { pointerType: 'mouse', button: 2, buttons: 3 }); else { ptr('pointerdown', 200, 200, { pointerId: 2 }); step(2); ptr('pointerup', 200, 200, { pointerId: 2 }) } } step(3); ptr('pointerup', sx + dx, sy + dy, o); kinds.push('throw') }
      else if (k < .65) { mv(140, 10, 8); ptr('pointerup', sx + 140, sy + 10, o); kinds.push('push') }
      else if (k < .72) { mv(-30, 0, 4); mv(220, 0, 10); ptr('pointerup', sx + 220, sy, o); kinds.push('back') }
      else { ptr('pointerup', sx, sy, o); kinds.push('stray'); for (let i = 0; i < 6 && active() && G.phase === 'live' && BALL.st === 'qb'; i++) { const w = P.runners.length && r() < .8 ? OFF[P.runners[0]].pos : QBP.pos, x = (w[1] + 14) * 16, y = (w[0] * 8 + 24) * 2; ptr('pointerdown', x, y, o); step(1); ptr('pointerup', x, y, o); step(12) } } }
    for (let i = 0; i < 40 && active(); i++) { // running: steer, flick, tap, keys
      if (G.phase !== 'run') { step(10); continue }
      const k = r();
      if (mode === 'keys') { const c = ['ArrowUp', 'KeyS', 'Space', 'KeyJ', 'ArrowLeft', 'ArrowRight'][Math.floor(k * 6)]; key('keydown', c); step(8); key('keyup', c); step(4); continue }
      const x = 400, y = 260; ptr('pointerdown', x, y, o);
      if (k < .4) { const dy = (r() - .5) * 90; for (let j = 1; j < 10; j++) { ptr('pointermove', x, y + dy * j / 10, o); step(2) } ptr('pointerup', x, y + dy, o) }
      else if (k < .85) { const v = [[0, -70], [0, 70], [-70, 5], [70, 5]][Math.floor(r() * 4)]; for (let j = 1; j < 5; j++) { ptr('pointermove', x + v[0] * j / 4, y + v[1] * j / 4, o); step(1) } step(6); ptr('pointerup', x + v[0], y + v[1], o) }
      else { step(3); ptr('pointerup', x, y, o) } step(5) }
    flush(); game(); FLIPON = false; for (const k in KEYS) KEYS[k] = false; return done(kinds) };

  // ---- part 4: route tweaks, play maker edits, study looks
  HX.tweaks = () => { full = null; const out = [];
    ALLGP.forEach((p, pi) => VIDS.forEach(id => { if (!hasV(p, id)) return; for (let i = 0; i <= p.vars[id].length; i++) for (const flip of [false, true]) {
      const r = begin(pi * 1000 + i * 10 + (flip ? 1 : 0)); fresh(20, 1, flip); COVK = COVIDS[(pi + i) % 4]; G.rushOn = i % 2 === 0; setupPlay(withVars(p), true); G.phase = 'pre'; setVar(id, i); note('v', JSON.stringify(VSEL), JSON.stringify(withVars(p)), vName(p, id), tweaks(p), localStorage.getItem('fb_vsel')); rep(r);
      out.push([p.id + ' ' + id + i + (flip ? ' flipped' : ''), done().h]); setVar(id, 0) } })); FLIPON = false; VSEL = {}; save('fb_vsel', VSEL); return out };
  HX.maker = () => { full = null; const out = [], r = begin(5); fresh(20, 1); G.practice = null;
    const rec = n => { note(n, JSON.stringify(DRAFT), JSON.stringify(draftToPlay(DRAFT)), IDS.map(handoffOK)); out.push([n, done().h]) };
    Object.keys(FORMS).forEach(f => { DRAFT = blankDraft(); applyForm(f); IDS.forEach(id => ROUTES.forEach(q => { MK.sel = id; mkAct('route', q); rec(f + ' ' + id + ' ' + q) })); ['SHORT DROP', 'DEEP DROP', 'ROLL ↑', 'ROLL ↓', 'BOOT ↑', 'BOOT ↓'].forEach(q => { qbPreset(q); rec(f + ' QB ' + q) }) });
    allPlays().forEach(p => { DRAFT = toDraft(p, !!p.mine); MK.sel = null; ['X', 'Z'].forEach(a => { doSwap(a, 'Y', 'spots'); rec(p.id + ' spots'); doSwap(a, 'C', 'routes'); rec(p.id + ' routes') }); mkAct('mirror'); IDS.forEach(k => { MK.sel = k; ['flip', 'stop', 'wait', 'runner'].forEach(a => mkAct(a)) }); rec(p.id + ' edits') });
    for (let i = 0; i < 40; i++) { let a = 5 + r() * 15, d = 0; const raw = [[a, d]]; for (let j = 0; j < 30; j++) raw.push([a += (r() - .5) * 2, d += r()]); DRAFT = blankDraft(); setPath('X', simplifyStroke(raw).slice(1)); rec('stroke ' + i) }
    DRAFT = blankDraft(); MK.sel = 'X'; MK.hist = []; mkAct('route', 'POST'); mkAct('route', 'GO'); mkUndo(); rec('undo'); tryDraft(); snap(); while (active()) { tick(); look() } flush(); rec('try'); cur[0][1](); rec('back'); game(); mkSave(); rec('saved'); note('mine', MINE.length); deleteMine(DRAFT.id); rec('deleted'); out.push(['store', localStorage.getItem('fb_mine') + localStorage.getItem('fb_del')]); return out };
  HX.study = () => { full = null; const out = []; let n = 0; Object.keys(STUDY).forEach(id => COVIDS.forEach(c => [true, false].forEach(rush => { const r = begin(++n); fresh(35, 1); G.home = 14; G.away = 7; note('look', STUDY[id].opt ? 0 : JSON.stringify(stLook(id, c, rush)), JSON.stringify(stPlay(id, c, rush)), JSON.stringify(stDefs(gpOf(id).pos, c, rush)));
      if (!STUDY[id].opt) { studyPractice(id, c, rush); look(); rep(r); cur[n % 3][1](); flush(); if (G.practice) { note('prac', COVK, G.rushOn); endPractice() } game() }
      out.push([id + ' ' + c + ' ' + rush, done().h]) }))); return out };
  HX.histories = () => { MK.hist = []; const r = begin(9); fresh(20, 1); COVK = 'man'; G.rushOn = false; setupPlay(allPlays()[0], true); G.phase = 'pre'; snap(); for (let i = 0; i < 60; i++) tick(); return { actors: IDS.map(i => OFF[i].hist.length).concat(QBP.hist.length), maker: MK.hist.length } };
  HX.store = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k) } return o };
  HX.memory = () => JSON.stringify({ SEAS, VSEL, MINE, IDEA_ST, DELETED, DISP, DIFFI, SPI });

  // ---- part 5: the real menus' effect on the game (each page's own functions, not the stand-ins)
  HX.glue = () => { const R = HX.real, out = {}, run = (n, f) => { try { out[n] = JSON.stringify(f()) } catch (e) { out[n] = 'ERROR ' + e.message } };
    const st = () => { h1 = 0x811c9dc5; h2 = 1; look(); game(); return [h1, h2, G.phase, nextBullet, T] };
    Object.keys(R).forEach(k => { if (R[k]) window[k] = R[k] }); window.unlockAudio = () => {};
    const need = ['toCall', 'startPlay', 'snap', 'openSeason', 'renderVBar', 'banner', 'hideBanner', 'closePick', 'openMaker', 'openStudy', 'mkToast', 'syncTop', 'renderPanel', 'mkDraw'].filter(k => typeof R[k] !== 'function');
    out.missing = need.join(' ');
    begin(77); fresh(20, 1); run('toCall', () => { toCall(); return [G.phase, G.los, G.down] });
    run('startPlay', () => { Math.random = rng(1); nextBullet = true; startPlay('s_dive'); return st() });
    run('setVar', () => { Math.random = rng(2); setVar('Z', 1); return st().concat(VSEL) }); run('snap', () => { snap(); return st() });
    run('drive', () => { Math.random = rng(3); for (let i = 0; i < 40; i++) { if (i === 20) keyHandoff(); tick() } return st() });
    run('finish', () => { Math.random = rng(4); while (active()) tick(); flush(); return [ovOn('#banner'), document.querySelectorAll('#bBtns .btn').length, G.phase] });
    run('next', () => { Math.random = rng(5); document.querySelector('#bBtns .btn').click(); return st().concat(ovOn('#banner')) });
    run('season', () => { begin(78); fresh(5, 1); SEAS.players.g = { name: 'G', team: 'G', col: 0, diff: 1, created: 1, updated: 1, history: [], season: newSeasonObj(1) }; SEAS.cur = 'g'; openSeason(); const a = [G.phase, G.season]; playSeasonGame(); document.querySelector('#bBtns .btn').click(); return a.concat(G.phase, SEAS.players.g.season.game) });
    run('resume', () => { startPlay('g_mesh'); toCall(); G.home = 13; toCall(); openSeason(); return [G.phase, G.season, TUNE === DIFF[DIFFI], SEAS.players.g.season.game] });
    run('speed', () => { setSpeed(2); const a = [SPI, localStorage.getItem('fb_speed')]; setSpeed(0); return a });
    delete VSEL.s_dive; delete SEAS.players.g; SEAS.cur = null; HX.stub(); return out };
  HX.stub();
}

// ---------------------------------------------------------------- run
try { console.log('     ' + execFileSync(process.execPath, [path.join(root, 'tools/sync-3d.mjs'), '--check']).toString().trim()); ok(true, 'engine.js is up to date with index.html') }
catch (e) { ok(false, 'engine.js is up to date with index.html', String(e.stdout || e.message).trim()) }

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((q, s) => { let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(root)) { s.writeHead(403); return s.end() } if (f.endsWith(path.sep)) f += 'index.html';
  fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(e ? '' : d) }) });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await pw.chromium.launch();
// no graphics needed here: the 3D scene is swapped for an empty one
const SCENE = `window.SCENE=new Proxy({},{get:(t,k)=>k==='pickGround'?()=>[12,0]:()=>{}});`;
const errs = { classic: [], '3d': [] };
async function open(name, url, storage) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } }); // 480x270 classic units, exactly
  await ctx.route(u => u.origin !== base, r => r.abort());
  await ctx.route('**/3d/scene.js', r => r.fulfill({ contentType: 'text/javascript', body: SCENE })); await ctx.route('**/3d/vendor/*', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await ctx.addInitScript(early); if (storage) await ctx.addInitScript(s => { if (!localStorage.length) for (const k in s) localStorage.setItem(k, s[k]) }, storage);
  const p = await ctx.newPage(); p.on('pageerror', e => errs[name].push(e.message)); await p.goto(base + url, { waitUntil: 'load' }); await p.evaluate(install); return p }
let [A, B] = await Promise.all([open('classic', '/index.html#classic'), open('3d', '/3d/index.html')]);
const both = (fn, arg) => Promise.all([A.evaluate(fn, arg), B.evaluate(fn, arg)]);
const firstDiff = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) return `at ${i}:\n       classic ${String(a[i]).slice(0, 400)}\n       3d      ${String(b[i]).slice(0, 400)}`; return '' };

{ const [a, b] = await both(() => HX.data()); ok(a === b, 'plays, teams, ratings, study notes and constants', `${(a.length / 1024).toFixed(0)} KB compared`) }

const ids = await A.evaluate(() => HX.plays()), seen = {};
const count = s => { const rules = { sack: /SACKED/, 'pass clock': /CLOCK!/, interception: /INTERCEPTED/, touchdown: /TOUCHDOWN/, 'extra point good': /GOOD!/, safety: /SAFETY/, 'flag pulled': /FLAG PULLED/, 'out of bounds': /OUT OF BOUNDS"/, 'diving catch': /DIVING CATCH/, dropped: /Dropped/, 'knocked away': /Knocked away/, contested: /Contested/, 'broken up': /Broken up/, 'thrown out of bounds': /Thrown out/, 'out the back': /Out the back/, 'nobody there': /No one there/, 'dive missed': /laid out/, 'too hot': /Too hot/, handoff: /HANDOFF/, 'QB scramble': /SCRAMBLE/, catch: /CAUGHT/ }; for (const k in rules) if (rules[k].test(s)) seen[k] = (seen[k] || 0) + 1; else seen[k] = seen[k] || 0 };
{ const list = []; let n = 0; for (let rep = 0; rep < (QUICK ? 1 : 2); rep++) for (const id of ids) for (const cov of ['man', 'c2', 'c3', 'c4']) for (const rush of [true, false]) for (let d = 0; d < 3; d++) for (const flip of [false, true]) { n++; if (!QUICK || n % 6 === 0) list.push([id, cov, rush, d, flip, n * 31 + rep]) }
  let bad = 0, hist = 0, stuck = 0, shown = '';
  for (let i = 0; i < list.length; i += 250) { const part = list.slice(i, i + 250), [a, b] = await both(l => HX.batch(l), part);
    for (let j = 0; j < a.length; j++) { count(a[j][1] + a[j][4]); hist += a[j][2] + b[j][2]; if (a[j][3]) stuck++;
      if (a[j][0] !== b[j][0]) { bad++; if (!shown) { const [x, y] = await both(q => { const z = HX.play(...q, true); return { full: z.full, log: z.log } }, part[j]); shown = `first: ${JSON.stringify(part[j])} ` + (firstDiff(x.full, y.full) || firstDiff(x.log, y.log)) } } } }
  ok(!bad && !stuck, `${ids.length} plays x 4 coverages x rush/no rush x 3 difficulties x flip`, `${list.length} snaps, ${bad} different${stuck ? ', ' + stuck + ' never ended' : ''} ${shown}`);
  const none = Object.keys(seen).filter(k => !seen[k]); ok(QUICK || !none.length, 'every kind of result came up', none.length ? 'missing: ' + none.join(', ') : Object.entries(seen).map(([k, v]) => k + ' ' + v).join(', '));
  ok(hist === 0, 'defenders have no "old look" history in either version (classic quirk kept)') }
{ const [a, b] = await both(() => HX.histories()); ok(a.actors.every(x => !x) && b.actors.every(x => !x) && a.maker > 0 && b.maker === 0, 'the quirk only fills the play maker’s undo list in classic', `after one second: classic ${a.maker} junk entries, 3d ${b.maker}`) }

{ let bad = 0, shown = '', n = QUICK ? 4 : 16, ends = 0; for (let i = 0; i < n; i++) { const [a, b] = await both(s => { const x = HX.quick(s, s % 3); return { h: x.h, log: x.log } }, 100 + i); if (a.log.some(l => /^end/.test(l))) ends++; if (a.h !== b.h) { bad++; shown = shown || firstDiff(a.log, b.log) } } ok(!bad && ends === n, 'quick games, kickoff to final', `${n} games, ${bad} different ${shown}`) }
{ let bad = 0, shown = '', fin = [], ot = 0; const runs = QUICK ? [[1, 'win', 1]] : [[1, 0, 1], [2, 'win', 2], [3, 'tie', 1], [4, 'win', 2], [5, 'romp', 1]];
  for (const [s, boost, y] of runs) { const [a, b] = await both(q => { const x = HX.season(...q); return { h: x.h, log: x.log, extra: x.extra } }, [s, boost, y]); fin.push(...[].concat(a.extra)); ot += a.log.filter(l => /^end .*,[1-9]\d*\]$/.test(l)).length; if (a.h !== b.h) { bad++; shown = shown || firstDiff(a.log, b.log) } if (a.extra === 'broken') { bad++; shown = shown || a.log.slice(-3).join(' ') } }
  ok(!bad, 'whole seasons with playoffs, resuming and off-season', `${fin.length} seasons (${[...new Set(fin)].join(', ').toLowerCase()}), ${ot} overtime games, ${bad} different ${shown}`); if (!QUICK) ok(ot > 0 && fin.includes('CHAMPIONS') && fin.length > new Set(fin).size, 'overtime, playoffs and a championship all came up') }

{ let bad = 0, shown = '', n = QUICK ? 60 : 900; const kinds = {}, msgs = {}; for (let i = 0; i < n; i += 100) { const [a, b] = await both(([i, m]) => Array.from({ length: m }, (_, j) => { const x = HX.input(i + j); return { h: x.h, k: x.extra, log: x.log } }), [i, Math.min(100, n - i)]);
    for (let j = 0; j < a.length; j++) { a[j].k.forEach(k => kinds[k] = (kinds[k] || 0) + 1); a[j].log.forEach(l => { const m = l.match(/^(?:sfx|msg) \["([^"]*)/); if (m) msgs[m[1]] = (msgs[m[1]] || 0) + 1 }); if (a[j].h !== b[j].h) { bad++; if (!shown) { const [x, y] = await both(s => { const z = HX.input(s, true); return { f: z.full, log: z.log } }, i + j); shown = `first: seed ${i + j} ` + (firstDiff(x.log, y.log) || firstDiff(x.f, y.f)) } } } }
  ok(!bad, 'touch, mouse and keyboard input', `${n} snaps, ${bad} different ${shown}`);
  const want = ['thr', 'squeak', 'stutter', 'burst', 'hand', 'QB SCRAMBLE!', 'BULLET PASS', 'NO RUSH – QB CAN’T RUN'], none = want.filter(k => !msgs[k]); ok(QUICK || !none.length, 'input covered throws, jukes, stutters, bursts, handoffs, scrambles, bullets', none.length ? 'missing: ' + none.join(', ') : want.map(k => k.toLowerCase() + ' ' + msgs[k]).join(', ')) }

for (const [fn, name] of [['tweaks', 'every route tweak, both ways'], ['maker', 'play maker presets, swaps, edits, save, try'], ['study', 'study looks and practice reps']]) { const [a, b] = await both(f => HX[f](), fn); const bad = a.map((x, i) => b[i] && x[1] === b[i][1] && x[0] === b[i][0] ? null : x[0]).filter(Boolean); ok(!bad.length && a.length === b.length, name, `${a.length} checked, ${bad.length} different ${bad.slice(0, 3).join('; ')}`) }

{ const [a, b] = await both(() => HX.store()); const ks = [...new Set(Object.keys(a).concat(Object.keys(b)))], bad = ks.filter(k => a[k] !== b[k]); ok(!bad.length, 'both saved exactly the same data', ks.join(' ') + (bad.length ? '  DIFFERENT: ' + bad.join(' ') : '')) }
// stop a season in the middle of a game, move the save to the other version, and finish the game in both
for (const [from, to, url, src] of [['classic', '3d', '/3d/index.html', A], ['3d', 'classic', '/index.html#classic', B]]) {
  await src.evaluate(() => { HX.season(21, 'win', 1, 3); VSEL.g_levels = { X: 2, Q: 1 }; save('fb_vsel', VSEL); setIdea('i_smash', 'acc') });
  const st = await src.evaluate(() => HX.store()), other = await open(to, url, st), same = await open(from, from === 'classic' ? '/index.html#classic' : '/3d/index.html', st);
  const [m1, m2] = await Promise.all([same, other].map(p => p.evaluate(() => HX.memory()))), [r1, r2] = await Promise.all([same, other].map(p => p.evaluate(() => { const x = HX.resume(8); return { h: x.h, log: x.log } })));
  ok(m1 === m2 && r1.h === r2.h && r1.log.some(l => /^end/.test(l)), `a season saved mid-game in ${from} carries on in ${to}`, firstDiff(r1.log, r2.log)); await same.context().close(); await other.context().close() }

{ const [a, b] = await both(() => HX.glue()); ok(!b.missing, '3D menus provide every function the engine needs', b.missing ? 'missing: ' + b.missing : ''); delete a.missing; delete b.missing; const bad = Object.keys(a).filter(k => a[k] !== b[k] || /^ERROR/.test(a[k])); ok(!bad.length, 'the real menus set up plays, snaps, seasons and saves the same way', bad.map(k => `\n       ${k}: classic ${String(a[k]).slice(0, 220)}\n       ${' '.repeat(k.length)}  3d      ${String(b[k]).slice(0, 220)}`).join('')) }
for (const n in errs) ok(!errs[n].length, `no script errors in ${n}`, [...new Set(errs[n])].slice(0, 4).join(' | '));
await browser.close(); server.close();
console.log(`\n${failed ? failed + ' CHECK(S) FAILED' : 'All checks passed: the 3D version plays by the same rules'} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
process.exit(failed ? 1 : 0);
