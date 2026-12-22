// 台身：石基、四壁、楼面、台面、板屋、胡梯、木阁
import * as THREE from 'three';
import {Batch, box, strut, cyl, rod, lathe, ring, tube, sph, T, group, V, PI, TAU, rand} from './kit.js';

export const HW = y => 10.75 - 0.05 * y, Y2 = 13.3, Y3 = 20.1, LEAN = 0.05;
const LV = [0.15, 6.85, 13.1, 19.55];                 // 四道横桄

export function buildBase(M, root) {
  const g = group(root), b = new Batch(M), W = 12.8;
  // 砖石台基：条石压边，方砖墁地
  for (const [x, z, sx, sz] of [[0, W - 0.4, 2 * W, 0.8], [0, -W + 0.4, 2 * W, 0.8], [W - 0.4, 0, 0.8, 2 * W - 1.6], [-W + 0.4, 0, 0.8, 2 * W - 1.6]]) {
    const L = Math.max(sx, sz), n = Math.round(L / 3.2); for (let i = 0; i < n; i++) { const d = -L / 2 + (i + 0.5) * L / n, s = L / n - 0.03; b.add('base', T(sx > sz ? box(s, 0.34, sz, 0.03) : box(sx, 0.34, s, 0.03), sx > sz ? d : x, -0.19, sx > sz ? z : d)); }
  }
  const q = 1.6; for (let i = 0; i < 15; i++) for (let k = 0; k < 15; k++) b.add('base', T(box(q - 0.03, 0.1, q - 0.03, 0.02), (i - 7) * q, -0.07, (k - 7) * q), 0.78 + 0.16 * rand());
  for (let s = 0; s < 4; s++) for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) { const w = 24.6 / 13, off = (r % 2) * w * 0.5, x = -12.3 + off + i * w + w / 2; if (x > 12.3) continue; const e = T(box(w - 0.03, 0.36, 0.5, 0.025), x, -0.55 - r * 0.38, 12.35); e.rotateY(s * PI / 2); b.add('base', e, 0.74 + 0.2 * rand()); }
  b.add('base', T(box(25, 0.1, 25, 0.02), 0, -0.41, 0), 0.7); b.add('base', T(box(26.4, 0.16, 26.4, 0.03), 0, -2.0, 0));
  for (let i = 0; i < 5; i++) b.add('base', T(box(7.4, 0.36, 0.95, 0.03), 0, -0.2 - (i + 0) * 0.38 - 0.18, 13.1 + i * 0.85));
  for (const s of [-1, 1]) b.add('base', strut([s * 3.95, -0.05, 12.9], [s * 3.95, -1.95, 17.1], 0.5, 0.5, 0.03));
  b.into(g, 'base'); return g;
}

// 一面墙。局部坐标：x 沿墙，y 沿坡向上，朝外为 +z；做完整体后仰
function wall(M, crane, kind) {
  const g = new THREE.Group(), t = group(g, 0, 0, HW(0)), b = new Batch(M), pn = [];
  t.rotation.x = -Math.atan(LEAN); const S = y => HW(y) / HW(0), mids = kind === 'S' || kind === 'N' ? [-3.65, 3.65] : [-3.55, 3.55], H = 20.0;
  const corner = kind === 'S' || kind === 'N';
  if (corner) for (const s of [-1, 1]) b.add('red', strut([s * 10.75, 0, 0], [s * 10.75 * S(H), H, 0], 0.82, 0.82, 0.06));
  for (const m of mids) b.add('red', strut([m, 0, 0], [m * S(H), H, 0], 0.62, 0.66, 0.05));
  LV.forEach((y, i) => { const w = 2 * HW(y) - (corner ? 0.6 : 0.8), d = 0.5; if (kind === 'S' && i === 1) { for (const s of [-1, 1]) b.add('red', T(box(HW(y) - 4.1 * S(y), 0.52, d), s * (HW(y) + 3.6 * S(y)) / 2, y, 0)); } else b.add('red', T(box(w, i ? 0.56 : 0.3, d), 0, y, 0)); });
  // 出头的桄榫
  if (corner) for (const y of LV.slice(1)) for (const s of [-1, 1]) b.add('red', T(box(0.7, 0.3, 0.26), s * (HW(y) + 0.55), y, 0));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    if (kind === 'S' && c === 1) continue;
    const y0 = LV[r] + 0.28, y1 = LV[r + 1] - 0.28, ym = (y0 + y1) / 2, sc = S(ym), sb = S(y0), e = [-10.75 * sb + 0.36, mids[0] * sc + 0.26, mids[1] * sc + 0.26, 0], f1 = [mids[0] * sc - 0.26, mids[1] * sc - 0.26, 10.75 * sb - 0.36], x0 = e[c], x1 = f1[c], w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2;
    // 边框、分扇、分格
    const f = 0.24; for (const s of [-1, 1]) { b.add('red', T(box(f, h, 0.3), cx + s * (w - f) / 2, ym, 0)); b.add('red', T(box(w, f, 0.3), cx, ym + s * (h - f) / 2, 0)); }
    b.add('red', T(box(0.34, h - 2 * f, 0.26), cx, ym, 0)); b.add('red', T(box(w - 2 * f, 0.24, 0.22), cx, ym, 0));
    const pw = (w - 2 * f - 0.34) / 2, ph = (h - 2 * f - 0.24) / 2;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const px = cx + sx * (pw / 2 + 0.17), py = ym + sy * (ph / 2 + 0.12), p = new THREE.PlaneGeometry(pw, ph), u = p.attributes.uv, k = rand() < 0.5 ? 0 : 0.5, v0 = rand() < 0.5 ? 0 : 0.5, fl = rand() < 0.5;
      for (let i = 0; i < 4; i++) u.setXY(i, k + (fl ? 1 - u.getX(i) : u.getX(i)) * 0.5, v0 + u.getY(i) * 0.5);
      pn.push(T(p, px, py, 0.085)); b.add('lacq', T(box(pw, ph, 0.14, 0), px, py, 0));
    }
  }
  if (kind === 'S') { // 中隔的低栏
    const y = LV[2] + 0.28, w = 7.3 * S(y) - 0.62; b.add('red', T(box(w, 0.14, 0.18), 0, y + 1.5, 0)); b.add('red', T(box(w, 0.1, 0.14), 0, y + 0.75, 0)); for (let i = -3; i <= 3; i++) b.add('red', T(box(0.13, 1.5, 0.13), i * w / 6.4, y + 0.75, 0));
    for (const s of [-1, 1]) for (const yy of [3.5, 10]) b.add('red', T(box(0.18, 6.2, 0.3), s * (3.65 * S(yy) - 0.38), yy, 0));
  }
  if (corner) for (const s of [-1, 1]) b.add('base', T(box(1.15, 0.22, 1.15, 0.05), s * 10.75, 0.05, 0));
  for (const m of mids) b.add('base', T(box(0.95, 0.2, 0.95, 0.05), m, 0.04, 0));
  b.into(t, 'walls'); const pb = new Batch(M); for (const p of pn) pb.add(crane, p, 1); pb.into(t, 'walls'); return g;
}

export function buildWalls(M, root, craneTex, plane, patch) {
  const crane = patch(new THREE.MeshStandardMaterial({map: craneTex, vertexColors: true, roughness: 0.55, roughnessMap: M.lacq.roughnessMap, side: THREE.DoubleSide, clippingPlanes: [plane], clipShadows: true}), {shell: true});
  const out = {}; for (const [k, a] of [['S', 0], ['E', PI / 2], ['N', PI], ['W', -PI / 2]]) { const u = group(root), w = wall(M, crane, k); w.rotation.y = a; u.add(w); out[k] = u; }
  // 胡梯：台内西侧，由南向北上
  const st = new Batch(M), a = [-7.7, 0.1, 7.6], c = [-7.7, Y2 + 0.1, -6.6], n = 20;
  for (const s of [-1, 1]) { st.add('frame', strut([a[0] + s * 1.1, a[1], a[2]], [c[0] + s * 1.1, c[1], c[2]], 0.14, 0.55)); for (let i = 0; i <= 5; i++) { const k = i / 5, p = [a[0] + s * 1.1, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k]; st.add('frame', T(box(0.16, 1.9, 0.16), p[0], p[1] + 1, p[2])); st.add('frame', T(lathe([[0, -0.12], [0.1, -0.05], [0.11, 0.05], [0, 0.2]], 10), p[0], p[1] + 2.05, p[2])); } st.add('frame', strut([a[0] + s * 1.1, a[1] + 1.75, a[2]], [c[0] + s * 1.1, c[1] + 1.75, c[2]], 0.13, 0.13)); }
  for (let i = 1; i < n; i++) { const k = i / n; st.add('frame', T(box(2.1, 0.09, 0.62), a[0], a[1] + (c[1] - a[1]) * k + 0.1, a[2] + (c[2] - a[2]) * k)); }
  st.into(out.W, 'stairs'); return out;
}

function planks(b, mat, w, d, y, th, n, hole = null) {
  for (let i = 0; i < n; i++) { const pw = w / n, x = -w / 2 + (i + 0.5) * pw; const seg = [[-d / 2, d / 2]]; const cut = [];
    for (const [a, c] of seg) { if (hole) for (const h of hole) if (Math.abs(x - h[0]) < h[2] + pw * 0.4) cut.push([h[1] - h[3], h[1] + h[3]]); let s = a; for (const [p, q] of cut.sort((m, k) => m[0] - k[0])) { if (p > s) b.add(mat, T(box(pw - 0.03, th, p - s, 0.02, 2), x, y, (s + p) / 2)); s = Math.max(s, q); } if (c > s) b.add(mat, T(box(pw - 0.03, th, c - s, 0.02, 2), x, y, (s + c) / 2)); } }
}
export function buildFloor2(M, root) {
  const g = group(root), b = new Batch(M), w = 2 * HW(Y2) - 0.7;
  planks(b, 'deck', w, w, Y2 - 0.08, 0.16, 26, [[0, 0.55, 0.5, 0.45], [0, 4.4, 0.8, 0.9], [-7.7, -4.2, 1.3, 2.9]]);
  for (const z of [-8, -5.6, -3.75, 0, 7.9]) b.add('frame', T(box(w - 0.2, 0.42, 0.3), 0, Y2 - 0.4, z)); b.into(g, 'floor2'); return g;
}
export function buildDeck(M, root) {
  const g = group(root), b = new Batch(M), W = 2 * HW(Y3) + 1.1;
  planks(b, 'deck', W, W, Y3 - 0.1, 0.2, 28, [[0, 0.55, 0.3, 0.3], [7.4, 2, 1.2, 2.6]]);
  for (let i = 0; i < 9; i++) b.add('frame', T(box(W - 1.6, 0.36, 0.26), 0, Y3 - 0.39, -8.6 + i * 2.15));
  for (let s = 0; s < 4; s++) { const add = (m, e, t) => { e.rotateY(s * PI / 2); b.add(m, e, t); }, R0 = W / 2 - 0.35;
    add('red', T(box(W, 0.36, 0.16), 0, Y3 - 0.12, W / 2 + 0.06)); 
    for (let i = 0; i < 6; i++) { const x = -R0 + i * 2 * R0 / 6; add('red', T(box(0.3, 2.35, 0.3), x, Y3 + 1.15, R0)); add('red', T(lathe([[0, 0], [0.13, 0], [0.09, 0.08], [0.17, 0.2], [0.15, 0.36], [0, 0.56]], 12), x, Y3 + 2.3, R0)); }
    for (const [y, h] of [[2.02, 0.17], [1.5, 0.1], [0.62, 0.12], [0.12, 0.14]]) add('red', T(box(2 * R0, h, 0.13), 0, Y3 + y, R0));
    for (let i = 0; i < 6; i++) { const x = -R0 + (i + 0.5) * 2 * R0 / 6; add('board', T(box(2 * R0 / 6 - 0.34, 0.7, 0.05), x, Y3 + 1.06, R0)); for (const d of [-1, 0, 1]) add('red', T(box(0.09, 0.42, 0.09), x + d * R0 / 11, Y3 + 1.76, R0)); }
  }
  // 台面上到台顶的梯口
  for (const s of [-1, 1]) b.add('frame', strut([7.4 + s * 0.95, Y2 + 0.1, -5.2], [7.4 + s * 0.95, Y3 + 0.05, 3.4], 0.12, 0.42)); for (let i = 1; i < 11; i++) b.add('frame', T(box(1.8, 0.08, 0.5), 7.4, Y2 + 0.1 + i * 6.8 / 11, -5.2 + i * 8.6 / 11));
  b.into(g, 'deck'); return g;
}

// 脱摘板屋：四柱，两坡木板顶，可以整个揭掉
export function buildRoof(M, root) {
  const g = group(root), b = new Batch(M), X = 6.0, Z = 4.9, E = Y3 + 10.2, ridge = 33.6, over = 1.5, Lx = X + 1.6;
  const zE = Z + over, slope = (ridge - 30.4) / zE, yz = z => ridge - Math.abs(z) * slope;
  for (const x of [-X, X]) for (const z of [-Z, Z]) { b.add('red', T(box(0.52, yz(Z) - Y3 - 0.35, 0.52, 0.05), x, Y3 + (yz(Z) - Y3 - 0.35) / 2, z)); b.add('red', T(box(0.8, 0.16, 0.8), x, Y3 + 0.09, z)); }
  for (const z of [-Z, Z]) { b.add('red', T(box(2 * Lx - 0.4, 0.44, 0.36), 0, yz(Z) - 0.42, z)); b.add('red', T(box(2 * X, 0.26, 0.22), 0, yz(Z) - 1.35, z)); for (const x of [-3, 0, 3]) b.add('red', T(box(0.18, 0.62, 0.18), x, yz(Z) - 0.9, z)); }
  for (const x of [-X, X]) { b.add('red', T(box(0.36, 0.44, 2 * Z + 0.9), x, yz(Z) - 0.5, 0)); b.add('red', T(box(0.3, ridge - yz(Z) + 0.1, 0.3), x, (ridge + yz(Z)) / 2 - 0.35, 0)); for (const s of [-1, 1]) b.add('red', strut([x, yz(Z) - 0.25, s * Z], [x, ridge - 0.3, 0], 0.24, 0.3)); }
  for (const z of [0, Z * 0.5, -Z * 0.5]) b.add('red', T(box(2 * Lx - 0.5, 0.26, 0.26), 0, yz(z) - 0.26, z));
  const n = 22; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const w = 2 * Lx / n, x = -Lx + (i + 0.5) * w, j = (rand() - 0.5) * 0.12; b.add('board', strut([x, ridge - 0.02, 0], [x, yz(zE) - 0.02, s * (zE + j)], w - 0.04, 0.11, 0.02)); if (i) b.add('board', strut([x - w / 2, ridge + 0.09, s * 0.02], [x - w / 2, yz(zE) + 0.09, s * (zE + 0.02)], 0.15, 0.1, 0.02)); }
  b.add('red', T(box(2 * Lx + 0.2, 0.3, 0.42), 0, ridge + 0.13, 0)); for (const x of [-Lx, Lx]) for (const s of [-1, 1]) b.add('red', strut([x, ridge - 0.05, 0], [x, yz(zE) - 0.1, s * (zE + 0.05)], 0.12, 0.52));
  for (const x of [-Lx, Lx]) b.add('red', T(box(0.1, 1.0, 0.34), x, ridge - 0.55, 0)); b.into(g, 'roof'); return g;
}

// 五层木阁：十边塔的一半，轴在 (0, 4.4)
export const PAV = {z: 4.4, R: 4.42, H: 2.5, y0: 0.42, floor: i => 0.42 + (5 - i) * 2.5 + 0.34};   // i: 1（顶）..5（底）
export function buildPavilion(M, root) {
  const g = group(root, 0, 0, PAV.z), b = new Batch(M.pav), A = PI / 5, ap = PAV.R * Math.cos(A / 2), side = 2 * PAV.R * Math.sin(A / 2);
  const face = (k, e) => { e.rotateY(k * A); return e; };
  // 台座
  for (let k = -2; k <= 2; k++) { b.add('dark', face(k, T(box(side + 0.24, 0.42, 0.5), 0, 0.2, ap - 0.05))); b.add('redin', face(k, T(box(side + 0.42, 0.1, 0.62), 0, 0.42, ap - 0.02))); for (const x of [-0.9, 0, 0.9]) b.add('gilt', face(k, T(box(0.5, 0.16, 0.03), x, 0.2, ap + 0.21))); }
  for (let i = 1; i <= 5; i++) {
    const y = PAV.floor(i), h = 1.32, gates = i === 1 ? [-1, 0, 1] : [0];
    for (let k = -2; k <= 2; k++) {
      const F = (m, x, yy, z, sx, sy, sz, t = null, c = null) => b.add(m, face(k, T(box(sx, sy, sz, c), x, yy, z)), t);
      // 楼板边、平坐栏杆
      F('redin', 0, y - 0.09, ap + 0.02, side + 0.3, 0.13, 0.66); F('plaster', 0, y - 0.22, ap - 0.06, side + 0.05, 0.16, 0.3); for (let j = 0; j < 7; j++) F('dark', -side / 2 + (j + 0.5) * side / 7, y - 0.22, ap + 0.1, 0.12, 0.13, 0.2);
      F('redin', 0, y + 0.36, ap + 0.29, side + 0.26, 0.055, 0.055); F('redin', 0, y + 0.22, ap + 0.29, side + 0.24, 0.035, 0.035); for (let j = 0; j <= 8; j++) F('redin', -side / 2 + j * side / 8, y + 0.17, ap + 0.29, 0.04, 0.36, 0.04);
      const gate = gates.includes(k), gw = i === 1 ? 1.0 : 0.92;
      // 墙：门洞两旁是直棂窗
      const px = gate ? [[-(side + gw) / 4, (side - gw) / 2], [(side + gw) / 4, (side - gw) / 2]] : [[-side / 4, side / 2], [side / 4, side / 2]];
      for (const [cx, w] of px) { F('plaster', cx, y + 0.22, ap - 0.06, w - 0.05, 0.44, 0.07); F('redin', cx, y + 0.46, ap - 0.04, w, 0.06, 0.13); F('redin', cx, y + h - 0.02, ap - 0.04, w, 0.09, 0.13); F('dark', cx, y + 0.85, ap - 0.14, w - 0.06, 0.78, 0.03, 0.6); const n = Math.max(3, Math.round(w / 0.115)); for (let j = 0; j < n; j++) F('tile', cx - w / 2 + (j + 0.5) * w / n, y + 0.87, ap - 0.05, 0.045, 0.74, 0.045, [0.75, 1.05, 0.95], 0.008); }
      if (gate) { for (const s of [-1, 1]) F('redin', s * gw / 2, y + 0.64, ap - 0.02, 0.1, 1.32, 0.17); F('redin', 0, y + 1.27, ap - 0.02, gw + 0.1, 0.12, 0.18); for (const s of [-1, 1]) F('gilt', s * (gw / 2 - 0.11), y + 1.15, ap, 0.13, 0.12, 0.05); 
        // 门槛与两扇敞开的门
        F('redin', 0, y + 0.03, ap - 0.02, gw, 0.07, 0.17); for (const s of [-1, 1]) { const d = T(box(0.42, 1.12, 0.04), s * 0.21, 0.62, 0); d.rotateY(-s * 0.3); d.translate(s * (gw / 2 + 0.05), y, ap + 0.045); b.add('redin', face(k, d)); }
      } else F('redin', 0, y + 0.66, ap - 0.02, 0.1, 1.32, 0.15);
      // 檐：斗、椽、瓦
      const ey = y + h + 0.06, out = i === 1 ? 0.98 : 0.86, up = i === 1 ? 0.62 : 0.46, r0 = ap - 0.05, r1 = ap + out, w0 = 2 * r0 * Math.tan(A / 2), w1 = 2 * r1 * Math.tan(A / 2);
      F('redin', 0, ey, ap, side + 0.12, 0.13, 0.2); for (let j = 0; j < 5; j++) { const x = -side / 2 + (j + 0.5) * side / 5; F('tile', x, ey + 0.12, ap + 0.08, 0.17, 0.1, 0.2, [0.8, 1.1, 1.05]); F('tile', x, ey + 0.21, ap + 0.18, 0.3, 0.08, 0.1, [0.95, 1.2, 1.15]); }
      const top = ey + up, lift = u => 0.17 * Math.pow(Math.abs(u), 3), P = (u, v, dy = 0) => { const r = r0 + (r1 - r0) * v, w = w0 + (w1 - w0) * v; return [u * w / 2, top - up * (v * 1.1 - 0.12 * Math.sin(v * PI)) + lift(u) * v * v + dy, r + 0.05 * Math.abs(u) * v]; };
      const m = 13, mk = (dy, rev) => { const pos = [], uv = [], idx = []; for (let a = 0; a <= 12; a++) for (let c = 0; c <= 5; c++) { pos.push(...P(a / 6 - 1, c / 5, dy)); uv.push(a / 6, c / 5); } for (let a = 0; a < 12; a++) for (let c = 0; c < 5; c++) { const q = a * 6 + c, w = q + 6; rev ? idx.push(q, w, q + 1, w, w + 1, q + 1) : idx.push(q, q + 1, w, w, q + 1, w + 1); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); e.setIndex(idx); e.computeVertexNormals(); return e; };
      b.add('tile', face(k, mk(0.03, false)), 0.72); b.add('redin', face(k, mk(-0.05, true)), 0.75);
      for (let j = 0; j < m; j++) { const u = (j + 0.5) / m * 2 - 1, pts = [0, 0.35, 0.7, 1.01].map(v => P(u, v, 0.045)); b.add('tile', face(k, tube(pts, 0.052, 6, 6)), 0.85 + 0.25 * rand()); const e = P(u, 1.02, 0.045); b.add('tile', face(k, T(cyl(0.062, 0.062, 0.03, 8), e[0], e[1], e[2], PI / 2)), 0.95); }
      { const pts = []; for (let a = 0; a <= 8; a++) pts.push(P(a / 4 - 1, 1, -0.03)); b.add('redin', face(k, tube(pts, 0.035, 6, 16))); }
      // 戗脊和檐角铜铃
      if (k < 2) { const e = P(1, 0, 0.07), f = P(1, 0.5, 0.07), q = P(1, 1.08, 0.16); b.add('tile', face(k, tube([e, f, q], 0.075, 8, 8)), 0.8); b.add('gilt', face(k, T(lathe([[0, 0.12], [0.03, 0.11], [0.05, 0.04], [0.085, -0.02], [0.08, -0.03], [0, -0.03]], 10), q[0], q[1] - 0.24, q[2] - 0.02))); b.add('iron', face(k, rod([q[0], q[1], q[2] - 0.02], [q[0], q[1] - 0.14, q[2] - 0.02], 0.008, 5))); }
    }
    for (let k = -2.5; k <= 2.5; k++) { const e = T(cyl(0.085, 0.095, 1.36, 10), 0, y + 0.66, PAV.R - 0.03); e.rotateY(k * A); b.add('redin', e); }
    // 阁内隔板（黑，挡住后面的机件，只在门洞处开口）
  }
  // 顶脊
  for (let k = -2; k <= 2; k++) { const ey = PAV.floor(1) + 1.38 + 0.62; b.add('tile', face(k, T(box(side * 0.97, 0.2, 0.2), 0, ey + 0.08, ap - 0.12)), 0.8); }
  b.into(g, 'muge'); return g;
}
