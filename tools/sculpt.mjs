// The sculpting tools shared by build-players.mjs (overhead/) and build-league-players.mjs (league/):
// smooth solid shapes, turning them into meshes, and packing the result.
export const H = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };

// ---- shapes
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25 };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const ell = (x, y, z, c, r) => { const px = x - c[0], py = y - c[1], pz = z - c[2]; const k0 = H(px / r[0], py / r[1], pz / r[2]), k1 = H(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2])); return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1 };
export const cone = (x, y, z, a, b, r1, r2) => { // a limb: round at both ends, tapering from r1 to r2
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz, t = clamp(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / l2, 0, 1);
  return H(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t) - mix(r1, r2, t) };

// ---- turning a shape into a mesh: one point per grid cell that the surface passes through
export function mesh(f, lo, hi, h) {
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
export const shade = (f, p, n) => { let o = 0; for (const [d, k] of [[.02, 1], [.05, .7], [.1, .45], [.17, .3]]) o += Math.max(0, d - f(p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d)) / d * k; return clamp(1 - o * .42, .25, 1) };

// ---- packing numbers into text
export const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
export const q16 = a => Int16Array.from(a, v => Math.round(v * 16000)), q8 = a => Int8Array.from(a, v => Math.round(clamp(v, -1, 1) * 127)), u8 = a => Uint8Array.from(a, v => Math.round(clamp(v, 0, 1) * 255));
