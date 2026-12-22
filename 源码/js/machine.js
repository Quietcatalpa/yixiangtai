// 枢轮、天衡擒纵、天柱、昼夜机轮、木人、水路。1 单位 = 1 尺
import * as THREE from 'three';
import {Batch, box, strut, cyl, rod, lathe, ring, tube, sph, T, group, V, PI, TAU, rand} from './kit.js';
import {flowMaterial, patch} from './mats.js';
import {plain} from './heaven.js';
import {PAV} from './shell.js';
import {STEP, N} from './mech.js';
import {day, night, SHI, NUM} from './time.js';

export const AX = {y: 5.8, z: -2.1};                 // 枢轮轴
const D = PI / 180, RECV = -4 * D;                   // 受水位：轴线以下 4 度
const PIV = 4.62, SC = {r0: 4.47, r1: 5.42, d: 0.4, w: 0.5};   // 受水壶：长 1、深 0.4、阔 0.5
const lerp = (a, b, t) => a + (b - a) * t;

export function buildEscapement(M, root) {
  const g = group(root), o = {g};
  // ---- 天柱四根（台内立柱）与枢梁、天梁 ----
  { const b = new Batch(M); for (const x of [-4.35, 4.35]) for (const z of [0, -3.95]) { b.add('oak', T(box(0.5, 13.0, 0.5, 0.05), x, 6.5, z)); b.add('stone', T(box(0.9, 0.24, 0.9, 0.05), x, 0.08, z)); }
    for (const z of [0, -3.95]) { b.add('oak', T(box(9.3, 0.42, 0.36), 0, 5.36, z)); b.add('oak', T(box(9.3, 0.4, 0.36), 0, 12.75, z)); b.add('iron', T(lathe([[0.16, -0.17], [0.27, -0.17], [0.27, 0.17], [0.16, 0.17]], 14, true, -PI / 2, PI / 2), 0, AX.y, z, PI / 2)); b.add('iron', T(box(0.62, 0.12, 0.38), 0, 5.62, z)); }
    for (const x of [-4.35, 4.35]) { b.add('oak', T(box(0.34, 0.36, 3.6), x, 12.3, -1.98)); b.add('oak', T(box(0.3, 0.34, 3.6), x, 2.9 + (x > 0 ? 0.6 : 0), -1.98)); }
    b.into(g, 'tianzhu4'); }
  // ---- 枢轮 ----
  const w = group(g, 0, AX.y, AX.z); o.wheel = w;
  { const b = new Batch(M); b.vary = 0.22; const zf = 0.36;
    b.add('oak', T(cyl(0.46, 0.46, 1.5, 28, {bevel: 0.05}), 0, 0, 0, PI / 2)); for (const z of [-0.62, 0.62]) b.add('iron', T(ring(0.44, 0.5, 0.12, 32), 0, 0, z, PI / 2));
    b.add('iron', T(cyl(0.11, 0.11, 4.7, 14), 0, 0, 0.18, PI / 2));
    for (const s of [-1, 1]) { for (const [r, wd, th] of [[1.42, 0.26, 0.1], [3.05, 0.24, 0.1], [4.30, 0.26, 0.12]]) for (let k = 0; k < 6; k++) { const a = k * PI / 3 + (s > 0 ? 0.2 : 0.5) + r; b.add('wood', T(ring(r - wd / 2, r + wd / 2, th, 18, 0.018, a + 0.003, a + PI / 3 - 0.003), 0, 0, s * (zf + 0.09), PI / 2)); for (const q of [0.05, PI / 3 - 0.05]) { const aa = a + q; b.add('iron', T(cyl(0.028, 0.028, 0.05, 7), Math.sin(aa) * r, -Math.cos(aa) * r, s * (zf + 0.15), PI / 2)); } }
      for (let i = 0; i < N; i++) { const a = RECV + i * STEP, e = T(box(5.02, 0.1, 0.12, 0.016, 0), 2.94, 0, 0); e.rotateZ(a); e.translate(0, 0, s * zf); b.add('wood', e);
        // 辐端包铁：天锁抵的就是这里
        const t = T(box(0.17, 0.125, 0.15, 0.02, 0), 5.42, 0, 0); t.rotateZ(a); t.translate(0, 0, s * zf); b.add('iron', t); } }
    b.into(w, 'shulun'); }
  // 受水壶：36 只，各自能绕壶轴翻一点
  { const wall = 0.035, L = SC.r1 - SC.r0, cx = (SC.r0 + SC.r1) / 2 - PIV, b = new Batch(M), parts = [T(box(L, wall, SC.w, 0.008), cx, -SC.d / 2, 0), T(box(wall, SC.d, SC.w, 0.008), SC.r0 - PIV, 0, 0), T(box(wall, SC.d, SC.w, 0.008), SC.r1 - PIV, 0, 0), T(box(L, SC.d, wall, 0.008), cx, 0, SC.w / 2), T(box(L, SC.d, wall, 0.008), cx, 0, -SC.w / 2)];
    for (const s of [-1, 1]) parts.push(T(box(L + 0.05, 0.05, 0.045, 0.01), cx, SC.d / 2, s * SC.w / 2)); for (const x of [SC.r0, SC.r1]) parts.push(T(box(0.045, 0.05, SC.w + 0.05, 0.01), x - PIV, SC.d / 2, 0));
    for (const e of parts) b.add('bronze', e, 0.95); b.add('iron', T(cyl(0.03, 0.03, 0.74, 8), 0, 0, 0, PI / 2)); b.add('iron', T(box(0.62, 0.05, 0.06, 0.01), 5.9 - 0.31 - PIV, -0.02, 0.44)); b.add('iron', T(box(0.05, 0.05, 0.2, 0.01), 5.36 - PIV, -0.02, 0.36)); b.add('iron', T(cyl(0.045, 0.045, 0.1, 10), 5.88 - PIV, -0.02, 0.44, PI / 2));
    o.scoops = []; for (const [k, list] of b.map) { const im = new THREE.InstancedMesh(mergeVC(list), M[k], N); im.castShadow = im.receiveShadow = true; im.userData.part = 'shoushuihu'; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; w.add(im); o.scoops.push(im); } }
  // ---- 退水壶：东高西低，中间更低的船形 ----
  { const b = new Batch(M), L = 5.7, hgt = x => { const e = x > 0 ? 3.2 : 2.55; return 1.55 + (e - 1.55) * Math.pow(Math.abs(x) / L, 1.8); };
    for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(-L + 0.9, 0); sh.lineTo(L - 0.9, 0); for (let i = 0; i <= 28; i++) { const x = L - i / 28 * 2 * L; sh.lineTo(x, hgt(x)); } sh.closePath(); const e = new THREE.ExtrudeGeometry(sh, {depth: 0.09, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1}); scaleU(e, 0.5, 0.25); b.add('black', T(e, 0, 0.06, AX.z + s * 0.95 - 0.045)); const rim = []; for (let i = 0; i <= 20; i++) { const x = -L + i / 20 * 2 * L; rim.push([x, hgt(x) + 0.08, AX.z + s * 0.95]); } b.add('bronze', tube(rim, 0.055, 7, 40), 0.7); }
    for (const s of [-1, 1]) { const top = hgt(s * L); b.add('black', strut([s * (L - 0.9), 0.08, AX.z], [s * L, top + 0.06, AX.z], 1.95, 0.09, 0.01, PI / 2)); b.add('bronze', T(cyl(0.055, 0.055, 2.0, 8), s * L, top + 0.08, AX.z, PI / 2), 0.7); } b.add('black', T(box(2 * L - 1.7, 0.1, 1.9), 0, 0.08, AX.z));
    for (const x of [-3.6, 0, 3.6]) b.add('oak', T(box(0.5, 0.16, 2.6), x, -0.02, AX.z)); b.add('bronze', rod([-0.6, 0.3, -3.0], [-0.6, 0.3, -5.7], 0.13, 12), 0.8); b.into(g, 'tuishuihu');
    const wt = new Batch(M); const sh = new THREE.Shape(); sh.moveTo(-L + 0.55, -0.88); sh.lineTo(L - 0.55, -0.88); sh.lineTo(L - 0.55, 0.88); sh.lineTo(-L + 0.55, 0.88); wt.add('water', T(new THREE.ShapeGeometry(sh), 0, 1.02, AX.z, -PI / 2), 1); wt.into(g, 'tuishuihu', {cast: false}); }
  // ---- 天衡一套 ----
  const zb = AX.z + 0.44;                              // 拨牙所在的平面
  o.beam = group(g, 4.72, 12.08, AX.z); { const b = new Batch(M);
    const ps = [[-5.0, 0.1], [-2.5, 0.02], [0, 0], [2.6, -0.06]]; for (let i = 0; i < 3; i++) b.add('iron', strut([ps[i][0], ps[i][1], 0], [ps[i + 1][0], ps[i + 1][1], 0], 0.13, 0.17, 0.03)); b.add('iron', T(cyl(0.11, 0.11, 0.62, 14), 0, 0, 0, PI / 2)); for (const x of [-4.9, -2.2, 1.18, 2.5]) b.add('iron', T(ring(0.07, 0.13, 0.1, 16, 0.01), x, x < -4 ? 0.0 : x > 2 ? -0.13 : -0.06, 0, PI / 2)); b.into(o.beam, 'tianheng');
    // 天权：挂在衡尾的铜权
    o.quan = group(o.beam, 2.5, -0.2, 0); const q = new Batch(M); q.add('iron', rod([0, 0.02, 0], [0, -0.5, 0], 0.02)); q.add('bronze', T(lathe([[0, 0], [0.06, 0], [0.09, -0.05], [0.07, -0.1], [0.2, -0.16], [0.27, -0.34], [0.25, -0.5], [0.15, -0.6], [0, -0.62]], 24), 0, -0.45, 0), 1); q.into(o.quan, 'tianquan'); }
  // 驼峰与横桄：天衡的支点
  { const b = new Batch(M), x = 4.72; b.add('oak', T(box(0.42, 0.3, 3.5), x, 11.42, -1.98)); for (const s of [-1, 1]) { b.add('iron', T(box(0.34, 0.62, 0.07), x, 11.9, AX.z + s * 0.24)); } b.add('iron', T(box(0.7, 0.08, 0.62), x, 11.6, AX.z)); b.into(g, 'tianheng'); }
  // 天关：挂在衡脑，垂到轮顶两辐之间
  o.guan = group(g, -0.2, 12.1, AX.z); { const b = new Batch(M); b.add('iron', rod([0, 0, 0], [0, -0.55, 0], 0.028)); b.add('iron', T(box(0.16, 0.42, 0.95, 0.03), 0, -0.72, 0)); b.add('iron', T(box(0.1, 0.2, 0.9, 0.03), 0, -0.98, 0)); b.into(o.guan, 'tianguan'); }
  // 左天锁
  const Lp = o.Lp = [4.62, 9.45]; o.lockL = group(g, Lp[0], Lp[1], AX.z); { const b = new Batch(M); b.add('oak', T(box(0.3, 0.3, 3.5), Lp[0] + 0.02, Lp[1] - 0.32, -1.98), 1); b.add('iron', T(box(0.3, 0.1, 1.5), Lp[0] + 0.02, Lp[1] - 0.14, AX.z)); for (const s of [-1, 1]) b.add('iron', T(box(0.2, 0.3, 0.07), Lp[0], Lp[1] - 0.04, AX.z + s * 0.62)); b.into(g, 'zuotiansuo');
    const c = new Batch(M); lockArm(c, -1.53, 0.70); c.into(o.lockL, 'zuotiansuo'); }
  o.lockR = group(g, -4.62, Lp[1], AX.z); { const b = new Batch(M); b.add('oak', T(box(0.3, 0.3, 3.5), -4.64, Lp[1] - 0.32, -1.98)); b.add('iron', T(box(0.3, 0.1, 1.5), -4.64, Lp[1] - 0.14, AX.z)); for (const s of [-1, 1]) b.add('iron', T(box(0.2, 0.3, 0.07), -4.62, Lp[1] - 0.04, AX.z + s * 0.62)); b.into(g, 'youtiansuo'); const c = new Batch(M); lockArm(c, 1.53, 0.70); c.into(o.lockR, 'youtiansuo'); }
  // 左天锁与天衡之间的连杆：每帧重摆
  o.link = dyn(g, new THREE.Mesh(vc(cyl(0.028, 0.028, 1, 8)), M.iron), 'zuotiansuo');
  // 天条：铁鹤膝，链节一条
  { const n = 26, im = new THREE.InstancedMesh(new THREE.TorusGeometry(0.075, 0.019, 6, 12).scale(0.62, 1.15, 1), plain(M.iron), n * 2 + 2); im.userData.part = 'tiantiao'; im.castShadow = true; im.frustumCulled = false; g.add(im); o.chain = im; }
  // 枢衡（格叉在西、枢权在东）与关舌，都架在平水壶架的横桄上
  const Fx = 6.86; o.fork = group(g, Fx, AX.y - 0.46, zb); { const b = new Batch(M); b.add('iron', strut([-1.0, 0, 0], [0.86, 0, 0], 0.075, 0.1, 0.015)); for (const s of [-1, 1]) b.add('iron', strut([-0.92, 0, s * 0.02], [-1.09, 0.035, s * 0.075], 0.05, 0.045, 0.01)); b.add('iron', T(cyl(0.05, 0.05, 0.42, 10), 0, 0, 0, PI / 2)); b.add('iron', rod([0.8, 0, 0], [0.8, -0.24, 0], 0.014)); b.add('bronze', T(lathe([[0, 0], [0.04, 0], [0.05, -0.05], [0.13, -0.09], [0.16, -0.22], [0.1, -0.33], [0, -0.34]], 18), 0.8, -0.2, 0), 1); b.into(o.fork, 'gecha'); }
  o.tongue = group(g, 7.1, AX.y - 0.80, zb); { const b = new Batch(M); b.add('iron', strut([-1.3, 0.02, 0], [0.45, 0, 0], 0.085, 0.13, 0.015)); b.add('iron', T(box(0.16, 0.05, 0.2, 0.012), -1.24, 0.07, 0)); b.add('iron', T(cyl(0.055, 0.055, 0.42, 10), 0, 0, 0, PI / 2)); b.into(o.tongue, 'guanshe'); }
  // ---- 壶架、平水壶、天池、渴乌 ----
  { const b = new Batch(M), xs = [6.56, 8.2]; for (const x of xs) for (const z of [-3.2, -1.0]) b.add('oak', T(box(0.24, 6.25, 0.24), x, 3.12, z)); for (const y of [2.0, 6.14]) { for (const z of [-3.2, -1.0]) b.add('oak', T(box(y > 3 ? 2.6 : 2.0, 0.22, 0.2), y > 3 ? 7.02 : 7.38, y, z)); for (const x of xs) b.add('oak', T(box(0.2, 0.2, 2.4), x, y, -2.1)); } b.add('oak', T(box(2.45, 0.12, 2.5), 7.05, 6.28, -2.1));
    for (const x of [Fx, 7.1]) { const y = x === Fx ? AX.y - 0.46 : AX.y - 0.80; b.add('oak', T(box(0.16, 0.18, 2.2), x, y - 0.2, -2.1)); for (const s of [-1, 1]) b.add('iron', T(box(0.12, 0.26, 0.05), x, y - 0.03, zb + s * 0.15)); }
    for (const x of [5.35, 7.9]) for (const z of [-3.62, -5.5]) b.add('oak', T(box(0.26, 7.6, 0.26), x, 3.8, z)); for (const y of [2.6, 7.5]) { for (const z of [-3.62, -5.5]) b.add('oak', T(box(2.8, 0.22, 0.2), 6.62, y, z)); for (const x of [5.35, 7.9]) b.add('oak', T(box(0.2, 0.22, 2.0), x, y, -4.56)); } b.add('oak', T(box(2.85, 0.12, 2.3), 6.62, 7.66, -4.56)); b.into(g, 'hujia');
    const tank = (x, y, z, sx, sy, sz, part, lvl) => { const t = new Batch(M), th = 0.09; for (const s of [-1, 1]) { t.add('black', T(box(sx, sy, th, 0.02), x, y + sy / 2, z + s * (sz - th) / 2)); t.add('black', T(box(th, sy, sz, 0.02), x + s * (sx - th) / 2, y + sy / 2, z)); } t.add('black', T(box(sx, th, sz), x, y + th / 2, z)); for (const [yy, e, hh] of [[y + 0.06, 0.28, 0.14], [y + 0.2, 0.16, 0.1], [y + sy - 0.05, 0.16, 0.1]]) for (const s of [-1, 1]) { t.add('bronze', T(box(sx + e, hh, 0.1), x, yy, z + s * (sz + e - 0.1) / 2), 0.8); t.add('bronze', T(box(0.1, hh, sz + e), x + s * (sx + e - 0.1) / 2, yy, z), 0.8); } t.add('water', T(box(sx - 0.16, 0.02, sz - 0.16, 0), x, y + lvl, z), 1); t.into(g, part); };
    tank(7.05, 6.36, -2.1, 1.75, 1.45, 1.75, 'pingshuihu', 1.12); tank(6.62, 7.74, -4.56, 2.5, 1.65, 1.95, 'tianchi', 1.2);
    // 准水箭
    const c = new Batch(M); c.add('wood', T(box(0.09, 1.15, 0.03), 7.35, 8.0, -1.9)); c.add('gilt', T(lathe([[0, 0], [0.12, 0], [0.12, 0.04], [0, 0.1]], 14), 7.35, 7.5, -1.9)); c.into(g, 'pingshuihu');
    const k = new Batch(M); k.add('bronze', tube([[6.25, 6.95, -2.1], [6.02, 6.75, -2.1], [5.86, 6.2, -2.1], [5.74, 5.97, -2.1], [5.52, 5.92, -2.1]], 0.066, 12, 26), 1); k.add('bronze', T(ring(0.05, 0.095, 0.08, 16, 0.01), 5.53, 5.92, -2.1, 0, 0, PI / 2 - 0.2), 1.1); k.add('bronze', tube([[6.62, 8.05, -3.62], [6.68, 8.12, -3.3], [6.72, 8.02, -2.95], [6.74, 7.92, -2.85]], 0.08, 10, 20), 1); k.into(g, 'kewu'); }
  // 水流
  const fm = o.flow = flowMaterial(); o.streams = {};
  const jet = (name, pts, r, seg = 26, parent = g) => { const m = new THREE.Mesh(tube(pts, r, 9, seg), fm.clone()); m.material.uniforms.uTime = fm.uniforms.uTime; m.userData.part = null; m.userData.nopick = true; parent.add(m); o.streams[name] = m; return m; };
  jet('fill', [[5.51, 5.92, -2.1], [5.36, 5.90, -2.1], [5.18, 5.74, -2.1], [5.10, 5.50, -2.1], [5.08, 5.28, -2.1]], 0.048); jet('ping', [[6.74, 7.93, -2.86], [6.77, 7.72, -2.72], [6.79, 7.5, -2.66]], 0.06); jet('spill', [[0, 0, 0], [0.02, -0.4, 0], [0.03, -1, 0]], 0.14);
  // 壶里的水：断面随倾角实时求
  o.water = []; for (let i = 0; i < 11; i++) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 72), 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(3 * 72), 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(2 * 72), 2)); const m = new THREE.Mesh(geo, plain(M.water)); m.frustumCulled = false; m.userData.part = 'shoushuihu'; m.position.set(0, AX.y, AX.z); g.add(m); o.water.push(m); }
  return o;
}
function lockArm(b, x, y) { const L = Math.hypot(x, y), ux = x / L, uy = y / L; b.add('iron', strut([-ux * 0.28, -uy * 0.28, 0], [x * 0.86, y * 0.86, 0], 0.15, 0.2, 0.03)); for (const z of [-0.36, 0.36]) { b.add('iron', strut([x * 0.8, y * 0.8, 0], [x * 0.92, y * 0.92, z], 0.11, 0.13, 0.02)); b.add('iron', strut([x * 0.9, y * 0.9, z], [x, y, z], 0.12, 0.15, 0.02)); } b.add('iron', T(cyl(0.09, 0.09, 1.36, 12), 0, 0, 0, PI / 2)); }
function vc(g) { const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g; }
function dyn(g, m, part) { m.userData.part = part; m.castShadow = true; g.add(m); return m; }
function scaleU(g, a, b) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * a, u.getX(i) * b); }
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const mergeVC = l => mergeGeometries(l, false);

// 摆两点之间的杆
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _u = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1);
export function between(mesh, a, b) { _a.set(...a); _b.set(...b); const l = _a.distanceTo(_b); mesh.position.copy(_a).add(_b).multiplyScalar(0.5); mesh.quaternion.setFromUnitVectors(_u, _b.sub(_a).normalize()); mesh.scale.set(1, l, 1); }

// 壶内断面（壶坐标：r 向外、t 向上），给定倾角和水量求水面，写进动态几何
const RECT = [[SC.r0 - PIV + 0.03, SC.d / 2], [SC.r0 - PIV + 0.03, -SC.d / 2 + 0.03], [SC.r1 - PIV - 0.03, -SC.d / 2 + 0.03], [SC.r1 - PIV - 0.03, SC.d / 2]], AREA = (SC.r1 - SC.r0 - 0.06) * (SC.d - 0.03);
function clipArea(P, y) { const o = []; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], ia = a[1] <= y, ib = b[1] <= y; if (ia) o.push(a); if (ia !== ib) { const k = (y - a[1]) / (b[1] - a[1]); o.push([a[0] + (b[0] - a[0]) * k, y]); } } let s = 0; for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; s += a[0] * b[1] - b[0] * a[1]; } return [Math.abs(s) / 2, o]; }
export function scoopPoly(ang, tilt, amount) {        // ang：壶所在的极角；返回 [剩余水量, 多边形]
  const ca = Math.cos(ang), sa = Math.sin(ang), th = ang - tilt, c = Math.cos(th), s = Math.sin(th), P = RECT.map(([r, t]) => [PIV * ca + r * c - t * s, PIV * sa + r * s + t * c]);
  const lip = Math.min(P[0][1], P[3][1]), cap = clipArea(P, lip)[0], want = Math.min(amount * AREA, cap); if (want < 1e-4) return [0, null];
  let lo = Math.min(...P.map(p => p[1])), hi = lip; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; clipArea(P, m)[0] < want ? lo = m : hi = m; } return [want / AREA, clipArea(P, hi)[1], P];
}
export function writeWater(mesh, poly) {
  if (!poly || poly.length < 3) { mesh.visible = false; return; } mesh.visible = true; const p = mesh.geometry.attributes.position, n = mesh.geometry.attributes.normal, z = SC.w / 2 - 0.03; let i = 0; const put = (x, y, zz, nx, ny, nz) => { p.setXYZ(i, x, y, zz); n.setXYZ(i, nx, ny, nz); i++; };
  let ar = 0; for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length]; ar += a[0] * b[1] - b[0] * a[1]; } if (ar < 0) poly = poly.slice().reverse();
  for (let k = 1; k < poly.length - 1; k++) { const [a, b, c] = [poly[0], poly[k], poly[k + 1]]; for (const q of [a, b, c]) put(q[0], q[1], z, 0, 0, 1); for (const q of [a, c, b]) put(q[0], q[1], -z, 0, 0, -1); }
  for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l; for (const q of [[a, -z], [b, -z], [b, z], [a, -z], [b, z], [a, z]]) put(q[0][0], q[0][1], q[1], nx, ny, 0); }
  mesh.geometry.setDrawRange(0, i); p.needsUpdate = n.needsUpdate = true;
}

// 每帧摆放擒纵机构。s 来自 mech.js
export const TILTMAX = 13 * D;
export function poseEscapement(o, s, flowOn) {
  const phi = -(s.turn % N) * STEP; o.wheel.rotation.z = phi;
  // 受水位上的壶编号（轮坐标里）：壶 i 的极角 = RECV + i*STEP + phi
  const tilts = o.tilts || (o.tilts = new Float32Array(N)), n = s.n % N; let k = 0; const spillPts = o.spillPts || (o.spillPts = [0, 0, 0]); let best = 0;
  for (let i = 0; i < N; i++) {
    // j：这只壶离开受水位几格（0 = 正在受水或正在翻）
    const j = ((n - i) % N + N) % N; let tl = 0, amt = 0;
    if (j === 0) { tl = s.tilt * TILTMAX * (s.i < 6 ? 1 : 0); amt = s.i < 6 ? 0.84 : 0; }
    // 本斗的壶在 p<放行 时是满壶；放行后下一只壶 (j=-1) 开始受水
    if (s.i === 6) { if (j === 0) { tl = TILTMAX; amt = 0.84; } }
    if (j === N - 1) amt = 0.84 * s.fill, tl = 0;
    if (j > 0 && j < 12) { tl = TILTMAX; amt = 0.84; }
    if (j >= 12 && j < 16) tl = TILTMAX * (1 - (j - 12 + s.step) / 4);
    tilts[i] = tl; const ang = RECV + i * STEP + phi, a0 = RECV + i * STEP;
    _q.setFromAxisAngle(_z, a0 - tl); _m.compose(_a.set(PIV * Math.cos(a0), PIV * Math.sin(a0), 0), _q, _s.set(1, 1, 1)); for (const im of o.scoops) im.setMatrixAt(i, _m);
    if (amt > 0 && k < o.water.length) { const [left, poly] = scoopPoly(ang, tl, amt); writeWater(o.water[k++], left > 0.01 ? poly : null); if (amt > 0.5 && left < amt - 0.03 && left > 0.02 && poly) { const w = 1 - left; if (left > best) { best = left; const e = PIV + 0.8; spillPts[0] = e * Math.cos(ang - 0.02); spillPts[1] = e * Math.sin(ang); spillPts[2] = w; } } }
  }
  for (; k < o.water.length; k++) o.water[k].visible = false; for (const im of o.scoops) im.instanceMatrix.needsUpdate = true;
  // 天衡：西头抬起 = 绕 z 负转
  const th = -0.135 * s.beam; o.beam.rotation.z = th; const c = Math.cos(th), sn = Math.sin(th), B = (x, y) => [4.72 + x * c - y * sn, 12.08 + x * sn + y * c];
  const h = B(-4.9, 0); o.guan.position.set(h[0], h[1] - 0.05, AX.z); o.quan.rotation.z = -th;
  // 左天锁：抬起时尖端让出辐端
  const lk = -0.235 * s.lockL; o.lockL.rotation.z = lk; o.lockR.rotation.z = 0.22 * s.lockR;
  const lc = Math.cos(lk), ls = Math.sin(lk), at = [-1.02, 0.52]; const A = [o.Lp[0] + at[0] * lc - at[1] * ls, o.Lp[1] + at[0] * ls + at[1] * lc], C = B(-2.2, -0.12); between(o.link, [A[0], A[1], AX.z], [C[0], C[1], AX.z]);
  o.fork.rotation.z = 0.10 * s.fork; o.tongue.rotation.z = 0.135 * s.tongue;
  // 天条：从天衡垂到关舌
  const t0 = B(1.18, -0.12), tg = 0.135 * s.tongue, t1 = [7.1 - 1.24 * Math.cos(tg), AX.y - 0.80 - 1.24 * Math.sin(tg) + 0.09], im = o.chain, cnt = im.count, z0 = AX.z, z1 = AX.z + 0.44;
  for (let i = 0; i < cnt; i++) { const f = i / (cnt - 1); _a.set(lerp(t0[0], t1[0], f), lerp(t0[1], t1[1], f), lerp(z0, z1, f)); _q.setFromAxisAngle(_u, i % 2 ? PI / 2 : 0); _m.compose(_a, _q, _s.set(1, 1, 1)); im.setMatrixAt(i, _m); } im.instanceMatrix.needsUpdate = true;
  const f = o.streams.fill; f.material.uniforms.uA.value = flowOn * (s.i === 3 ? 0.9 : 1); f.scale.y = 1; f.visible = flowOn > 0.01; o.streams.ping.visible = flowOn > 0.01;
  // 泄水：只在倾出时有
  const sp = o.streams.spill, live = best > 0 && (s.i === 3 || s.i >= 4) ? Math.exp(-Math.max(0, s.p - 1.6) / 3.2) : 0; sp.visible = live > 0.02 && flowOn > 0.01; if (sp.visible) { sp.position.set(spillPts[0], AX.y + spillPts[1], AX.z); sp.scale.set(0.4 + 0.8 * live, Math.max(0.05, AX.y + spillPts[1] - 1.05), 0.5 + 1.3 * live); sp.material.uniforms.uA.value = flowOn * Math.min(1, live * 1.5); }
}
const _z = new THREE.Vector3(0, 0, 1);

// ---------------------------------------------------------------- 天柱（传动轴）
export function buildShaft(M, root) {
  const g = group(root, 0, 0, 0.55), o = {g}, rot = o.rot = group(g), b = new Batch(M);
  b.add('oak', T(cyl(0.13, 0.13, 19.0, 16), 0, 15.6, 0)); for (const y of [6.6, 9.5, 12.2, 15, 18, 21, 24]) b.add('iron', T(ring(0.12, 0.155, 0.1, 18, 0.01), 0, y, 0));
  gear(b, 'oak', 1.22, 0.14, 120, 6.22, 'iron', 8); gear(b, 'bronze', 0.5, 0.42, 90, 12.6, 'bronze', 0); gear(b, 'bronze', 0.2, 0.12, 36, 25.05, 'bronze', 0); b.add('iron', T(cyl(0.05, 0.02, 0.35, 10), 0, 5.92, 0)); b.into(rot, 'tianzhu');
  const c = new Batch(M); c.add('oak', T(box(0.6, 0.24, 1.3), 0, 5.62, 0.02)); c.add('iron', T(cyl(0.16, 0.16, 0.1, 16), 0, 5.77, 0)); c.into(g, 'tianzhu');
  // 地毂：枢轮轴南端的小齿
  o.pin = group(g, 0, AX.y, -1.05); { const p = new Batch(M); p.add('iron', T(cyl(0.1, 0.1, 0.9, 12), 0, 0, -0.1, PI / 2)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; p.add('iron', T(cyl(0.032, 0.032, 0.3, 8), Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0, PI / 2)); } for (const z of [-0.17, 0.17]) p.add('iron', T(cyl(0.33, 0.33, 0.05, 20), 0, 0, z, PI / 2)); p.into(o.pin, 'digu'); }
  return o;
}
function gear(b, mat, r, h, teeth, y, tm, spokes) {
  if (spokes) { b.add(mat, T(ring(r - 0.2, r, h, 48), 0, y, 0)); for (let i = 0; i < spokes; i++) { const e = T(box(r - 0.1, 0.09, 0.1), (r - 0.1) / 2, y, 0); e.rotateY(i / spokes * TAU); b.add(mat, e); } } else b.add(mat, T(cyl(r, r, h, 40, {bevel: 0.02}), 0, y, 0));
  const tw = TAU * r / teeth * 0.5; for (let i = 0; i < teeth; i++) { const e = T(box(0.06, spokes ? 0.16 : h * 0.9, tw, 0.004), r + 0.02, y - (spokes ? 0.09 : 0), 0); e.rotateY(i / teeth * TAU); b.add(tm, e); }
}

// ---------------------------------------------------------------- 昼夜机轮与木人
function jackGeo(H) {
  const s = H, robe = [], body = lathe([[0, 0.0], [0.155, 0], [0.165, 0.02], [0.142, 0.2], [0.122, 0.42], [0.112, 0.55], [0.128, 0.66], [0.118, 0.75], [0.055, 0.815], [0, 0.82]].map(p => [p[0] * s, p[1] * s]), 16); body.scale(1, 1, 0.78); robe.push(body);
  for (const q of [-1, 1]) { const e = tube([[q * 0.105, 0.74, 0], [q * 0.158, 0.63, 0.045], [q * 0.085, 0.56, 0.135], [q * 0.03, 0.57, 0.165]].map(p => p.map(v => v * s)), 0.046 * s, 8, 10); robe.push(e); const c = T(new THREE.ConeGeometry(0.075 * s, 0.24 * s, 9), 0, 0, 0); c.scale(0.55, 1, 1); robe.push(T(c, q * 0.085 * s, 0.49 * s, 0.115 * s)); }
  const skin = [T(sph(0.062 * s, 12, 10).scale(0.92, 1.18, 1), 0, 0.885 * s, 0.006 * s), T(cyl(0.032 * s, 0.036 * s, 0.07 * s, 8), 0, 0.82 * s, 0), T(sph(0.03 * s, 8, 6), 0, 0.575 * s, 0.172 * s)];
  const hat = [T(cyl(0.066 * s, 0.069 * s, 0.05 * s, 14), 0, 0.945 * s, 0), T(box(0.105 * s, 0.075 * s, 0.075 * s, 0.018 * s), 0, 0.985 * s, -0.022 * s), T(box(0.42 * s, 0.013 * s, 0.03 * s, 0.003 * s), 0, 0.95 * s, -0.06 * s), T(lathe([[0.114 * s, 0], [0.122 * s, 0.012 * s], [0.114 * s, 0.03 * s]], 16).scale(1, 1, 0.8), 0, 0.545 * s, 0), T(box(0.012 * s, 0.006 * s, 0.006 * s, 0), -0.022 * s, 0.9 * s, 0.063 * s), T(box(0.012 * s, 0.006 * s, 0.006 * s, 0), 0.022 * s, 0.9 * s, 0.063 * s)];
  for (const l of [robe, skin, hat]) for (const e of l) { vc(e); for (const a of Object.keys(e.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) e.deleteAttribute(a); }
  return {robe: mergeVC(robe), skin: mergeVC(skin), hat: mergeVC(hat)};
}
export const ROBE = {绯: '#a8322a', 紫: '#5c3a63', 绿: '#4f7a4f'};
// 牌面文字图集
function plaqueAtlas(words) {
  const cw = 64, ch = 128, cols = 16, rows = Math.ceil(words.length / cols), c = document.createElement('canvas'); c.width = cols * cw; c.height = rows * ch; const g = c.getContext('2d'); g.fillStyle = '#efe4c8'; g.fillRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle';
  words.forEach((w, i) => { const x = i % cols * cw, y = Math.floor(i / cols) * ch; g.strokeStyle = '#7d3b26'; g.lineWidth = 4; g.strokeRect(x + 4, y + 4, cw - 8, ch - 8); g.fillStyle = '#1f1a16'; const n = w.length, f = Math.min(46, 104 / n); g.font = `${f}px "Zhuque Fangsong", "Songti SC", SimSun, serif`; for (let k = 0; k < n; k++) g.fillText(w[k], x + cw / 2, y + ch / 2 + (k - (n - 1) / 2) * f * 1.04); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return {t, cols, rows, uv: i => [(i % cols) / cols, 1 - (Math.floor(i / cols) + 1) / rows, 1 / cols, 1 / rows]};
}
function jackRing(M, parent, H, r, part, max) {
  const G = jackGeo(H), o = {n: max, ims: [], H, r}; const mk = (geo, mat) => { const im = new THREE.InstancedMesh(geo, mat, max); im.castShadow = true; im.receiveShadow = true; im.userData.part = part; im.frustumCulled = false; parent.add(im); o.ims.push(im); return im; };
  o.robe = mk(G.robe, M.cloth); mk(G.skin, M.skin); mk(G.hat, M.hat); const pg = new THREE.PlaneGeometry(0.15 * H * 1.15, 0.3 * H * 1.15); pg.setAttribute('cell', new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)); o.cell = pg.attributes.cell;
  const pm = new THREE.MeshStandardMaterial({roughness: 0.8, side: THREE.DoubleSide}); pm.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cell;').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = cell.xy + uv*cell.zw;\n#endif'); }; o.pm = pm; mk(pg, pm).castShadow = false; return o;
}
function setRing(o, list, atlas, y) { // list: {a 角度(秒/86400), color, w 字的序号}
  o.pm.map = atlas.t; o.pm.needsUpdate = true; const c = new THREE.Color(); list.forEach((e, i) => { const a = -e.t / 86400 * TAU; _q.setFromAxisAngle(_u, a); for (let k = 0; k < 3; k++) { _m.compose(_a.set(Math.sin(a) * o.r, y, Math.cos(a) * o.r), _q, _s.set(1, 1, 1)); o.ims[k].setMatrixAt(i, _m); } const R1 = o.r + 0.19 * o.H; _m.compose(_a.set(Math.sin(a) * R1, y + 0.66 * o.H, Math.cos(a) * R1), _q, _s); o.ims[3].setMatrixAt(i, _m); o.robe.setColorAt(i, c.set(ROBE[e.color])); o.cell.setXYZW(i, ...atlas.uv(e.w)); });
  for (const im of o.ims) { im.count = list.length; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); } o.robe.instanceColor.needsUpdate = true; o.cell.needsUpdate = true;
}

export function buildJilun(M, root) {
  const g = group(root, 0, 0, PAV.z), o = {g}, rot = o.rot = group(g), F = PAV.floor;
  { const b = new Batch(M); b.vary = 0.18; b.add('oak', T(cyl(0.2, 0.2, 13.3, 18), 0, 7.1, 0)); b.add('iron', T(cyl(0.12, 0.03, 0.45, 12), 0, 0.42, 0)); b.add('iron', T(cyl(0.1, 0.1, 0.6, 12), 0, 13.9, 0));
    const wheel = (r, y, h = 0.16, sp = 16, mat = 'wood') => { b.add('oak', T(cyl(0.42, 0.42, 0.34, 20, {bevel: 0.04}), 0, y, 0)); for (let k = 0; k < 8; k++) b.add(mat, T(ring(r - 0.32, r, h, 12, 0.02, k * PI / 4 + 0.004, (k + 1) * PI / 4 - 0.004), 0, y, 0)); for (let i = 0; i < sp; i++) { const e = T(box(r - 0.5, 0.11, 0.13), (r - 0.5) / 2 + 0.3, y, 0); e.rotateY(i / sp * TAU); b.add(mat, e); } };
    b.into(rot, 'jilunzhou');
    const W = (id, r, y, h, sp, f) => { const gg = group(rot); wheel(r, y, h, sp); f && f(b); b.into(gg, id); return gg; }; o.wheels = {};
    o.wheels.tianlun = W('tianlun', 1.9, 13.92, 0.12, 12); o.wheels.boya = W('boyalun', 3.35, 12.6, 0.16, 16);
    o.wheels.zhonggu = W('zhonggulun', 3.0, F(1) - 0.02, 0.14, 16, b => { // 拨牙：刻 96、时初 12、时正 12，按真实角度安
      for (let i = 0; i < 12; i++) { const peg = (t, r, mat, h) => { const a = -t / 86400 * TAU; b.add(mat, T(box(0.05, h, 0.09, 0.01), 0, 0, r).rotateY(a).translate(0, F(1) + 0.05 + h / 2, 0), 1); }; peg(i * 7200, 2.95, 'gilt', 0.26); peg(i * 7200 + 3600, 2.95, 'gilt', 0.26); for (let k = 1; k <= 8; k++) peg(i * 7200 + k * 864, 2.80, 'iron', 0.16); } });
    o.wheels.chuzheng = W('chuzhenglun', 3.65, F(2) - 0.02, 0.14, 16); o.wheels.baoke = W('baokelun', 3.6, F(3) - 0.02, 0.14, 16); o.wheels.jinzheng = W('jinzhenglun', 3.0, F(4) - 0.02, 0.14, 16); o.wheels.yelou = W('yeloulun', 3.96, F(5) - 0.02, 0.14, 16);
    for (const [r, y, n, id] of [[1.9, 13.92, 600, 'tianlun'], [3.35, 12.6, 600, 'boyalun']]) { const im = new THREE.InstancedMesh(box(0.05, 0.12, TAU * r / n * 0.5, 0), plain(M.iron), n), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = i / n * TAU; m.makeRotationY(a).setPosition(Math.cos(a) * (r + 0.02), y, -Math.sin(a) * (r + 0.02)); im.setMatrixAt(i, m); } im.userData.part = id; (id === 'tianlun' ? o.wheels.tianlun : o.wheels.boya).add(im); }
    // 立箭：把上下轮连成一笼
    const c = new Batch(M); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.add('wood', T(cyl(0.035, 0.035, 2.3, 7), Math.sin(a) * 2.5, F(3) + 1.2, Math.cos(a) * 2.5)); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, e = a + 0.9; c.add('wood', rod([Math.sin(a) * 2.5, F(5) + 0.1, Math.cos(a) * 2.5], [Math.sin(e) * 2.5, F(4) - 0.12, Math.cos(e) * 2.5], 0.035, 7)); } c.into(rot, 'jilunzhou'); }
  { const b = new Batch(M); b.add('oak', T(box(7.4, 0.3, 0.5), 0, 0.1, 0)); b.add('iron', T(cyl(0.22, 0.26, 0.2, 16), 0, 0.3, 0)); for (const s of [-1, 1]) b.add('oak', T(box(0.5, 0.6, 0.9), s * 3.6, 0.28, 0)); b.add('oak', T(box(8.4, 0.24, 0.3), 0, 13.22, 0.36)); b.add('oak', T(box(8.4, 0.24, 0.3), 0, 13.22, -0.36)); b.into(g, 'tianshu'); }
  o.r2 = jackRing(M, rot, 0.98, 3.42, 'sichen', 24); o.r3 = jackRing(M, rot, 0.66, 3.46, 'sichen', 96); o.r5 = jackRing(M, rot, 0.70, 3.72, 'sichen', 48);
  // 第一、四层：固定在阁里的打击木人
  o.strikers = {}; const mk = (key, lvl, k, color, build) => { const p = group(g); p.rotation.y = k * PI / 5; const q = group(p, 0, F(lvl) + 0.08, 3.62); const s = striker(M, q, color, build); o.strikers[key] = s; return s; };
  mk('zheng', 1, -1, '紫', 'bell'); mk('ke', 1, 0, '绿', 'drum'); mk('chu', 1, 1, '绯', 'ling'); mk('ye', 4, 0, '绿', 'zheng'); return o;
}
// 能动的木人：上身绕腰转，手臂绕肩摆
function striker(M, q, color, tool) {
  const H = 1.08, G = jackGeo(H), o = {q}, low = group(q), up = o.up = group(q), cm = plain(M.cloth); cm.color.set(ROBE[color]); const add = (p, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.userData.part = 'sichen'; p.add(m); return m; };
  const s = H, body = lathe([[0, 0], [0.155, 0], [0.165, 0.02], [0.142, 0.2], [0.122, 0.42], [0.112, 0.55]].map(p => [p[0] * s, p[1] * s]), 18); body.scale(1, 1, 0.78); add(low, vc(body), cm);
  const chest = lathe([[0.112, 0.55], [0.128, 0.66], [0.118, 0.75], [0.055, 0.815], [0, 0.82]].map(p => [p[0] * s, p[1] * s]), 18); chest.scale(1, 1, 0.78); add(up, vc(chest), cm); const sk = mergeVC([T(sph(0.062 * s, 16, 12).scale(0.92, 1.18, 1), 0, 0.885 * s, 0.006 * s), T(cyl(0.032 * s, 0.036 * s, 0.07 * s, 8), 0, 0.82 * s, 0), T(box(0.014 * s, 0.022 * s, 0.014 * s, 0.003), 0, 0.882 * s, 0.068 * s)].map(e => vc(clean(e)))); add(up, sk, M.skin); add(up, G.hat, M.hat);
  const arm = side => { const a = group(up, side * 0.112 * s, 0.725 * s, 0), e = [tube([[0, 0, 0], [side * 0.03, -0.11, 0.03], [side * 0.0, -0.17, 0.12]].map(p => p.map(v => v * s)), 0.046 * s, 9, 10), T(new THREE.ConeGeometry(0.08 * s, 0.22 * s, 10).scale(0.55, 1, 1), 0, -0.22 * s, 0.09 * s)]; add(a, mergeVC(e.map(x => vc(clean(x)))), cm); add(a, vc(sph(0.03 * s, 9, 7).translate(0, -0.17 * s, 0.15 * s)), M.skin); return a; };
  o.L = arm(1); o.R = arm(-1); const b = new Batch(M);
  if (tool === 'drum') { const d = o.inst = group(q, 0, 0.36, 0.36); const e = new Batch(M); e.add('redin', T(lathe([[0.16, -0.15], [0.2, -0.05], [0.2, 0.05], [0.16, 0.15]], 26), 0, 0, 0, PI / 2 * 0 + 0.5)); for (const y of [-0.15, 0.15]) e.add('plaster', T(cyl(0.165, 0.165, 0.02, 26).translate(0, y, 0), 0, 0, 0, 0.5)); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; e.add('gilt', T(sph(0.012, 6, 5).translate(Math.cos(a) * 0.17, 0.135, Math.sin(a) * 0.17), 0, 0, 0, 0.5)); } for (const a of [0.8, 2.3, 3.9, 5.5]) e.add('redin', rod([Math.cos(a) * 0.14, -0.05, Math.sin(a) * 0.12], [Math.cos(a) * 0.17, -0.34, Math.sin(a) * 0.15], 0.014, 6)); e.into(d, 'sichen'); b.add('wood', rod([0, -0.18, 0.15], [0.03, -0.22, 0.38], 0.011, 6)).add('wood', T(sph(0.026, 8, 6), 0.03, -0.22, 0.39)); b.into(o.R, 'sichen'); }
  if (tool === 'bell' || tool === 'zheng') { const d = o.inst = group(q, -0.34, 0.98, 0.16), e = new Batch(M); if (tool === 'bell') e.add('gilt', T(lathe([[0, 0], [0.05, 0], [0.09, -0.04], [0.105, -0.16], [0.125, -0.3], [0.145, -0.34], [0.125, -0.34], [0.1, -0.2], [0, -0.05]], 26), 0, -0.08, 0), 1); else e.add('gilt', T(lathe([[0, 0.02], [0.13, 0.02], [0.17, 0.0], [0.18, -0.035], [0.165, -0.035], [0.15, -0.012], [0, 0.0]], 28), 0, -0.32, 0.0, PI / 2 + 0.2, 0, 0), 1.1); e.add('iron', rod([-0.03, 0.02, 0], [tool === 'bell' ? 0 : -0.1, tool === 'bell' ? -0.08 : -0.18, 0], 0.008, 5)); if (tool !== 'bell') e.add('iron', rod([0.03, 0.02, 0], [0.1, -0.18, 0], 0.008, 5)); e.into(d, 'sichen'); const f = new Batch(M); for (const x of [-0.56, -0.12]) f.add('redin', T(box(0.035, 1.06, 0.035), x, 0.5, 0.1)); f.add('redin', T(box(0.56, 0.045, 0.05), -0.34, 1.02, 0.14)); f.into(q, 'sichen'); b.add('wood', rod([0, -0.18, 0.12], [-0.02, -0.16, 0.36], 0.011, 6)).add('wood', T(cyl(0.024, 0.024, 0.07, 9), -0.02, -0.16, 0.37, 0, 0, PI / 2)); b.into(o.R, 'sichen'); }
  if (tool === 'ling') { const d = o.inst = group(o.R, 0, -0.18, 0.18), e = new Batch(M); e.add('wood', T(cyl(0.013, 0.013, 0.12, 7), 0, 0.03, 0)); e.add('gilt', T(lathe([[0, 0], [0.025, 0], [0.045, -0.03], [0.055, -0.1], [0.07, -0.125], [0.058, -0.125], [0, -0.03]], 20), 0, -0.02, 0), 1.15); e.add('iron', T(sph(0.014, 6, 5), 0, -0.13, 0)); e.into(d, 'sichen'); }
  o.tool = tool; return o;
}
function clean(e) { for (const a of Object.keys(e.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) e.deleteAttribute(a); return e; }
const env = (x, a, h, r) => x < 0 ? 0 : x < a ? x / a : x < a + h ? 1 : Math.max(0, 1 - (x - a - h) / r);
// ago：该木人上次动作距今几秒（按模拟时间）；动作比报时时刻晚 1 秒，正好是枢轮走格的那一下
export function poseStrikers(o, last) {
  for (const [k, s] of Object.entries(o.strikers)) { const t = last[k] ? last[k].ago - 1.0 : 99, on = t > -0.8 && t < 6; let sw = 0, up = 0;
    if (s.tool === 'ling') { const e = env(t + 0.4, 0.4, 2.6, 0.6); s.R.rotation.set(-1.15 * e, 0, -0.35 * e + 0.5 * e * Math.sin(t * 17)); s.inst.rotation.z = 0.7 * e * Math.sin(t * 17 + 0.9); s.up.rotation.y = 0; s.up.rotation.z = 0.05 * e * Math.sin(t * 17); }
    else if (s.tool === 'drum') { up = on ? strike(t) : 0; s.R.rotation.set(-0.35 - 0.95 * up, 0, 0); s.up.rotation.x = -0.04 * up; }
    else { up = on ? strike(t) : 0; s.up.rotation.y = -0.30 + 0.85 * up; s.R.rotation.set(-0.75, 0, -0.2); sw = on && t > 0 ? Math.exp(-t * 0.7) * Math.sin(t * 5) * 0.16 : 0; s.inst.rotation.z = -sw; s.inst.rotation.x = sw * 0.4; }
  }
}
// 抬手 0.8 秒，t=0 击中，再放松
const strike = t => t < -0.8 ? 0 : t < -0.16 ? smooth((t + 0.8) / 0.64) : t < 0 ? 1 - Math.pow((t + 0.16) / 0.16, 2) : t < 0.35 ? 0.28 * Math.sin(t / 0.35 * PI) : 0, smooth = x => x * x * (3 - 2 * x);
// 每个宋日换一次木人牌：夜漏随节气伸缩
export function dressDay(o, start) {
  if (o.day === start) return; o.day = start; const words = [], idx = w => { let i = words.indexOf(w); if (i < 0) { words.push(w); i = words.length - 1; } return i; }; const ev = day(start), l2 = [], l3 = [], l5 = [];
  for (const e of ev) { if (e.kind === 'chu' || e.kind === 'zheng') l2.push({t: e.t, color: e.color, w: idx(e.name)}); if (e.kind === 'ke') l3.push({t: e.t, color: '绿', w: idx(NUM[e.k] + '刻')}); }
  for (const e of night(start)) l5.push({t: e.t, color: e.color, w: idx(e.name)}); const at = plaqueAtlas(words), F = PAV.floor; if (o.atlas) o.atlas.t.dispose(); o.atlas = at; setRing(o.r2, l2, at, F(2) + 0.06); setRing(o.r3, l3, at, F(3) + 0.06); setRing(o.r5, l5, at, F(5) + 0.06);
}

// ---------------------------------------------------------------- 升水：河车、上下轮、上下壶、天河
export const LIFT = {up: [1.2, 7.8, -5.2], lo: [-1.2, 3.3, -6.35]};
export function buildLift(M, root, flow) {
  const g = group(root), o = {g}, [ux, uy, uz] = LIFT.up, [lx, ly, lz] = LIFT.lo;
  const boat = (x, y, z, L, w, he, hm, part) => { const b = new Batch(M), hg = q => hm + (he - hm) * Math.pow(Math.abs(q) / (L / 2), 1.9); for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(-L / 2 + 0.6, 0); sh.lineTo(L / 2 - 0.6, 0); for (let i = 0; i <= 24; i++) { const q = L / 2 - i / 24 * L; sh.lineTo(q, hg(q)); } sh.closePath(); const e = new THREE.ExtrudeGeometry(sh, {depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1}); scaleU(e, 0.5, 0.25); b.add('black', T(e, x, y, z + s * (w - 0.07) / 2 - 0.035)); const rim = []; for (let i = 0; i <= 18; i++) { const q = -L / 2 + i / 18 * L; rim.push([x + q, y + hg(q) + 0.02, z + s * (w - 0.07) / 2]); } b.add('bronze', tube(rim, 0.045, 7, 36), 0.7); } for (const s of [-1, 1]) b.add('black', strut([x + s * (L / 2 - 0.6), y, z], [x + s * L / 2, y + he, z], w - 0.04, 0.07, 0.01, PI / 2)); b.add('black', T(box(L - 1.2, 0.08, w - 0.05), x, y + 0.03, z)); b.into(g, part); const wt = new Batch(M); wt.add('water', T(box(L - 0.75, 0.02, w - 0.14, 0), x, y + hm * 0.66, z), 1); wt.into(g, part, {cast: false}); };
  boat(ux, 4.32, uz, 7.4, 0.95, 2.3, 1.5, 'shengshuishang'); boat(lx, 0.02, lz, 7.2, 1.6, 2.1, 1.5, 'shengshuixia');
  const wheel = (parent, n, dir) => { const b = new Batch(M); b.vary = 0.2; const R = 2.8; b.add('oak', T(cyl(0.3, 0.3, 0.8, 20, {bevel: 0.04}), 0, 0, 0, PI / 2)); for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) b.add('wood', T(ring(R - 0.34, R - 0.04, 0.09, 12, 0.015, k * PI / 3 + 0.004, (k + 1) * PI / 3 - 0.004), 0, 0, s * 0.2, PI / 2)); for (let i = 0; i < 16; i++) { const e = T(box(R - 0.42, 0.09, 0.08, 0.012, 0), (R - 0.42) / 2 + 0.22, 0, s * 0.2); e.rotateZ(i / 16 * TAU + 0.1); b.add('wood', e); } }
    for (let i = 0; i < n; i++) { const a = i / n * TAU, W = 0.44, L = 0.72, dp = 0.3, sk = dir * 0.55; for (const [x, y, sx, sy, sz, z] of [[0, -dp / 2, L, 0.03, W, 0], [-L / 2, 0, 0.03, dp, W, 0], [0, 0, L, dp, 0.03, W / 2], [0, 0, L, dp, 0.03, -W / 2]]) { const e = T(box(sx, sy, sz, 0.006), x, y, z); e.rotateZ(-PI / 2 * 0 + (dir > 0 ? 0 : PI) * 0); if (dir > 0) e.scale(1, 1, 1); e.rotateZ(sk); if (dir < 0) { e.scale(1, -1, 1); flip(e); } e.translate(R + 0.12, 0, 0); e.rotateZ(a); b.add('wood', e, 0.85 + 0.15 * rand()); } } return b; };
  o.up = group(g, ux, uy, 0); { const p = group(o.up, 0, 0, uz); wheel(p, 16, -1).into(p, 'shengshuilun'); const b = new Batch(M); b.add('iron', T(cyl(0.09, 0.09, 4.3, 12), 0, 0, -6.6, PI / 2)); b.into(o.up, 'heche');
    // 河车：径 4.8，外出十六拨牙，北面安手把八
    const h = group(o.up, 0, 0, lz), c = new Batch(M); c.vary = 0.18; c.add('oak', T(cyl(0.3, 0.3, 0.5, 18, {bevel: 0.03}), 0, 0, 0, PI / 2)); for (let k = 0; k < 6; k++) c.add('wood', T(ring(1.98, 2.4, 0.16, 12, 0.02, k * PI / 3 + 0.004, (k + 1) * PI / 3 - 0.004), 0, 0, 0, PI / 2)); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, e = T(box(1.9, 0.11, 0.1, 0.015, 0), 1.15, 0, 0); e.rotateZ(a); c.add('wood', e); const t = T(box(0.42, 0.13, 0.13, 0.02, 0), 2.56, 0, 0); t.rotateZ(a + PI / 16); c.add('oak', t); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.add('dark', T(cyl(0.055, 0.055, 0.95, 10, {bevel: 0.012}), Math.cos(a) * 2.1, Math.sin(a) * 2.1, -0.52, PI / 2)); } c.into(h, 'heche'); }
  o.lo = group(g, lx, ly, 0); { const p = group(o.lo, 0, 0, lz + 0.42); const b = wheel(p, 8, 1); for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; b.add('oak', T(cyl(0.07, 0.07, 0.55, 10), Math.cos(a) * 2.6, Math.sin(a) * 2.6, -0.5, PI / 2)); } b.into(p, 'shengshuilun'); const c = new Batch(M); c.add('iron', T(cyl(0.09, 0.09, 2.6, 12), 0, 0, lz + 0.1, PI / 2)); c.into(o.lo, 'shengshuilun'); }
  // 架：立柱、横桄、汲水人站的木阁
  { const b = new Batch(M); for (const x of [-3.65, 3.65]) for (const z of [-7.55, -9.8]) b.add('oak', T(box(0.34, z < -8 ? 9.0 : 7.1, 0.34), x, z < -8 ? 4.5 : 3.55, z)); for (const z of [-7.55, -9.8]) { b.add('oak', T(box(7.7, 0.3, 0.26), 0, 6.82, z)); b.add('oak', T(box(7.7, 0.24, 0.22), 0, 3.4, z)); } for (const x of [-3.65, 3.65]) b.add('oak', T(box(0.24, 0.28, 2.5), x, 6.82, -8.68)); for (let i = 0; i < 9; i++) b.add('frame', T(box(0.84, 0.12, 2.6, 0.015, 2), -3.5 + i * 0.875, 7.04, -8.68)); b.add('oak', T(box(7.5, 0.13, 0.13), 0, 8.95, -9.8)); b.add('oak', T(box(7.5, 0.1, 0.1), 0, 8.1, -9.8));
    for (const s of [-1, 1]) b.add('oak', strut([-5.4 + s * 0.02, 0, -8.68 + s * 0.55], [-3.8 + s * 0.02, 7.6, -8.68 + s * 0.55], 0.12, 0.12)); for (let i = 1; i < 10; i++) b.add('oak', T(box(0.09, 0.08, 1.15), -5.4 + i * 0.16, i * 0.76, -8.68));
    for (const [x, y, z] of [[ux, uy, -4.45], [ux, uy, -7.35], [lx, ly, -5.35], [lx, ly, -7.45]]) { for (const s of [-1, 1]) b.add('oak', strut([x + s * 0.85, 0, z], [x + s * 0.2, y - 0.1, z], 0.22, 0.2)); b.add('oak', T(box(0.7, 0.24, 0.24), x, y - 0.22, z)); b.add('iron', T(lathe([[0.1, -0.13], [0.17, -0.13], [0.17, 0.13], [0.1, 0.13]], 12, true, -PI / 2, PI / 2), x, y, z, PI / 2)); }
    for (const x of [-2.0, 4.2]) for (const z of [-4.75, -5.65]) b.add('oak', T(box(0.2, 4.3, 0.2), x, 2.15, z)); for (const x of [-2.0, 4.2]) b.add('oak', T(box(0.22, 0.2, 1.1), x, 4.22, uz)); b.into(g, 'muge2'); }
  // 天河：长 3.8、阔 0.7、高 0.6
  { const b = new Batch(M), x0 = 1.5, L = 3.8, y = 9.75, z = -4.5; for (const s of [-1, 1]) b.add('black', T(box(L, 0.6, 0.06), x0 + L / 2, y + 0.3, z + s * 0.32)); b.add('black', T(box(L, 0.06, 0.7), x0 + L / 2, y + 0.02, z)); b.add('black', T(box(0.06, 0.6, 0.7), x0, y + 0.3, z)); b.add('black', T(box(0.06, 0.34, 0.7), x0 + L, y + 0.17, z)); b.add('bronze', T(box(0.55, 0.05, 0.3), x0 + L + 0.2, y + 0.34, z, 0, 0, -0.15), 0.9); for (const s of [-1, 1]) { b.add('bronze', T(box(L + 0.05, 0.05, 0.09), x0 + L / 2, y + 0.61, z + s * 0.32), 0.8); b.add('bronze', T(box(0.55, 0.14, 0.03), x0 + L + 0.2, y + 0.4, z + s * 0.15, 0, 0, -0.15), 0.9); } b.add('water', T(box(L - 0.1, 0.02, 0.58, 0), x0 + L / 2, y + 0.36, z), 1); for (const x of [2.0, 4.8]) b.add('oak', T(box(0.16, 9.7, 0.16), x, 4.85, -3.98)).add('oak', T(box(0.16, 0.16, 1.3), x, 9.66, -4.4)); b.into(g, 'tianhe'); }
  const jet = (pts, r, nm) => { const m = new THREE.Mesh(tube(pts, r, 9, 24), flow.clone()); m.material.uniforms.uTime = flow.uniforms.uTime; m.userData.nopick = true; g.add(m); (o.streams ||= {})[nm] = m; };
  jet([[5.7, 10.06, -4.5], [5.95, 9.92, -4.5], [6.1, 9.4, -4.5], [6.14, 8.98, -4.5]], 0.09, 'he'); jet([[2.35, 10.98, -5.15], [2.6, 10.85, -4.85], [2.75, 10.4, -4.6], [2.78, 10.12, -4.5]], 0.09, 'top'); jet([[-2.1, 6.2, -5.9], [-2.2, 6.15, -5.6], [-2.25, 5.8, -5.3], [-2.25, 5.35, -5.2]], 0.09, 'mid');
  // 摇河车的人（比例参照）
  o.man = operator(M, g, [ux + 0.0, 7.1, -8.55]); return o;
}
function flip(e) { const i = e.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } }
// 汲水人：短褐、裹头，身高约五尺三寸
function operator(M, parent, pos) {
  const g = group(parent, ...pos), o = {g}, mat = c => { const m = plain(M.cloth); m.color.set(c); return m; }, tunic = mat('#6f7f86'), pants = mat('#cbbfa4'), wrap = mat('#3b3a3c'), add = (p, e, m) => { const h = new THREE.Mesh(vc(clean(e)), m); h.castShadow = h.receiveShadow = true; h.userData.part = 'heche'; p.add(h); return h; };
  for (const s of [-1, 1]) { add(g, tube([[s * 0.27, 0.12, s * 0.2], [s * 0.25, 1.2, s * 0.17 + 0.05], [s * 0.18, 2.2, 0]], 0.165, 12, 14), pants); add(g, box(0.24, 0.17, 0.6, 0.07).translate(s * 0.27, 0.085, s * 0.2 + 0.12), wrap); add(g, cyl(0.185, 0.14, 0.75, 12).translate(s * 0.262, 0.52, s * 0.19 + 0.02), pants); }
  const up = o.up = group(g, 0, 2.2, 0); add(up, lathe([[0, 0], [0.53, -0.62], [0.56, -0.6], [0.45, 0.1], [0.4, 0.35], [0.47, 1.0], [0.46, 1.36], [0.33, 1.58], [0.14, 1.70], [0, 1.71]], 22).scale(1, 1, 0.68), tunic); add(up, lathe([[0.42, 0.18], [0.44, 0.22], [0.44, 0.34], [0.41, 0.38]], 22).scale(1, 1, 0.7), wrap); add(up, cyl(0.12, 0.145, 0.22, 12).translate(0, 1.76, 0.03), M.skin); add(up, sph(0.255, 20, 16).scale(0.86, 1.14, 0.95).translate(0, 2.05, 0.07), M.skin); add(up, mergeVC([box(0.055, 0.1, 0.07, 0.02).translate(0, 2.03, 0.31), sph(0.05, 8, 6).scale(0.5, 1, 0.8).translate(-0.225, 2.05, 0.05), sph(0.05, 8, 6).scale(0.5, 1, 0.8).translate(0.225, 2.05, 0.05)].map(x => vc(clean(x)))), M.skin); add(up, new THREE.SphereGeometry(0.29, 20, 10, 0, TAU, 0, 1.45).scale(0.92, 1.05, 1).translate(0, 2.13, 0.04), wrap); for (const s of [-1, 1]) add(up, box(0.075, 0.018, 0.02, 0.004).translate(s * 0.085, 2.10, 0.30), wrap); add(up, sph(0.11, 10, 8).translate(0, 2.40, -0.13), wrap);
  o.arms = [-1, 1].map(s => { const u = new THREE.Mesh(vc(clean(cyl(0.13, 0.17, 1, 12))), tunic), f = new THREE.Mesh(vc(clean(cyl(0.085, 0.115, 1, 12))), M.skin), h = new THREE.Mesh(vc(clean(sph(0.115, 10, 8))), M.skin); for (const m of [u, f, h]) { m.castShadow = true; m.userData.part = 'heche'; g.add(m); } return {s, u, f, h}; }); return o;
}
export function poseLift(o, a, flowOn) {   // a：河车转角（弧度，顺时针为正）
  o.up.rotation.z = -a; o.lo.rotation.z = a; const f = flowOn > 0.01; for (const [k, m] of Object.entries(o.streams)) { m.visible = f; m.material.uniforms.uA.value = flowOn * (k === 'he' ? 1 : 0.55 + 0.45 * Math.max(0, Math.sin(a * (k === 'mid' ? 8 : 16)))); }
  // 两手轮换扶着手把：取离身前最近的两根
  const m = o.man, [ux, uy] = LIFT.up, base = m.g.position, list = []; for (let i = 0; i < 8; i++) { const q = i / 8 * TAU - a, x = ux + Math.cos(q) * 2.1 - base.x, y = uy + Math.sin(q) * 2.1 - base.y; list.push([x, y, Math.hypot(x, y - 3.1)]); }
  // 人站在轴前偏西，握住上半圈由西向东推的手把
  const ph = ((a / (TAU / 8)) % 1 + 1) % 1; m.arms.forEach((r, i) => { const u = (ph + i * 0.5) % 1, hold = u, ang = (118 - hold * 50) * D, tx = ux + Math.cos(ang) * 2.1 - base.x, ty = uy + Math.sin(ang) * 2.1 - base.y; const hx = tx * 0.55 + r.s * 0.14, hy = Math.min(4.35, ty), hz = 1.18 - 0.1 * Math.sin(u * PI), sh = [r.s * 0.44, 3.72, 0.02], el = [(sh[0] + hx) / 2 + r.s * 0.28, (sh[1] + hy) / 2 - 0.28, (sh[2] + hz) / 2]; between(r.u, sh, el); between(r.f, el, [hx, hy, hz]); r.h.position.set(hx, hy, hz); }); m.up.rotation.z = 0.05 * Math.sin(ph * TAU); m.up.rotation.x = 0.06 + 0.03 * Math.sin(ph * TAU);
}
