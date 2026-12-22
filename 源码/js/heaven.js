// 浑仪与浑象。尺寸用《新仪象法要》卷上、卷中的数（单位：尺）
import * as THREE from 'three';
import {scaleUV, Batch, box, strut, cyl, rod, lathe, ring, tube, sph, T, group, V, PI, TAU, rand} from './kit.js';
import {LAT} from './time.js';
import {STARS} from '../data/stars.js';
import {globeTexture} from './mats.js';
export const TILT = -(90 - LAT) * PI / 180, D2R = PI / 180;
export const ARM = {y: 20.1 + 0.52 + 8.0, z: 0}, GLB = {y: 16.0, z: 4.4};

function gradTex() { // 环面刻度
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#4a3a22';
  for (let i = 0; i < 10; i++) g.fillRect(i * 51.2 + 2, 0, 4, i % 5 ? 26 : 42); g.fillRect(0, 60, 512, 4); g.fillRect(0, 44, 512, 2.5);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 环的平面刻度带：贴在环的上下两面
function gradBand(ri, ro, y, n = 96, flip = false) { const g = new THREE.RingGeometry(ri, ro, n, 1), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)); u.setXY(i, (i % (n + 1)) / n * 36, i <= n ? 0 : 1); } g.rotateX(flip ? PI / 2 : -PI / 2); g.translate(0, y, 0); return g; }

export function buildArmillary(M, root) {
  const g = group(root), base = group(g), out = {g, base};
  const grad = M.bronze.clone(); grad.map = gradTex(); grad.onBeforeCompile = M.bronze.onBeforeCompile; grad.customProgramCacheKey = () => 'in'; grad.color.set('#c08a48'); grad.metalness = 0.8;
  const cy = ARM.y;
  // 十字水趺：长 10.4、高 0.75、阔 0.84，中凿水槽
  { const b = new Batch(M), y0 = 20.12, L = 5.2; for (const a of [PI / 4, -PI / 4]) { for (const s of [-1, 1]) { const e = T(box(0.3, 0.6, 2 * L - 1), s * 0.27, y0 + 0.32, 0); e.rotateY(a); b.add('bronze', e, 0.8); const f = T(box(0.94, 0.12, 2 * L - 0.9), 0, y0 + 0.07, 0); f.rotateY(a); s > 0 && b.add('bronze', f, 0.75); } const w = T(box(0.24, 0.02, 2 * L - 0.9, 0), 0, y0 + 0.5, 0); w.rotateY(a); b.add('water', w, 1); }
    for (let k = 0; k < 4; k++) { const e1 = T(box(1.2, 0.2, 1.2, 0.05), 0, y0 + 0.1, L - 0.35), e2 = T(box(0.98, 0.42, 0.98, 0.09), 0, y0 + 0.4, L - 0.35), e3 = T(box(1.16, 0.16, 1.16, 0.05), 0, y0 + 0.68, L - 0.35); for (const e of [e1, e2, e3]) { e.rotateY(PI / 4 + k * PI / 2); b.add('bronze', e, 0.82); } } b.into(base, 'shuifu'); }
  // 四龙柱：高 7.7，曲抱之势
  { const b = new Batch(M); b.vary = 0.08;
    for (let k = 0; k < 4; k++) dragon(b, PI / 4 + k * PI / 2, 20.12 + 0.76, cy - 0.1, k); b.into(base, 'longzhu'); }
  // 鳌云：高 4，中空藏天柱
  { const b = new Batch(M), y0 = 20.12 + 0.62; const sh = sph(0.62, 24, 14); sh.scale(1.25, 0.72, 1.05); b.add('bronze', T(sh, 0, y0 + 0.36, 0.55), 0.62);
    for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, r = i === 6 ? 0 : 0.36, h = T(cyl(0.16, 0.2, 0.07, 6), Math.cos(a) * r * 1.2, y0 + 0.36 + (i === 6 ? 0.45 : 0.36), 0.55 + Math.sin(a) * r, i === 6 ? 0 : Math.sin(a) * 0.55, 0, i === 6 ? 0 : -Math.cos(a) * 0.55); b.add('bronze', h, 0.95); }
    b.add('bronze', tube([[0, y0 + 0.3, 1.1], [0, y0 + 0.5, 1.4], [0, y0 + 0.78, 1.55]], 0.16, 10, 10), 0.8); const hd = sph(0.24, 14, 10); hd.scale(0.85, 0.75, 1.25); b.add('bronze', T(hd, 0, y0 + 0.86, 1.68), 0.85); for (const s of [-1, 1]) { b.add('gilt', T(sph(0.045, 8, 6), s * 0.13, y0 + 0.94, 1.8), 1); for (const z of [0.05, 1.0]) { const f = sph(0.2, 10, 8); f.scale(0.9, 0.55, 1.3); b.add('bronze', T(f, s * 0.66, y0 + 0.08, z), 0.7); } }
    for (const s of [-1, 1]) b.add('bronze', T(box(0.1, 3.9, 0.62), s * 0.34, y0 + 2.15, 0.55), 0.7); b.add('bronze', T(box(0.6, 3.9, 0.08), 0, y0 + 2.15, 0.28), 0.6);
    // 云头：成对的卷涡贴着柱身往上爬
    const scroll = (x, y, z, r, dir, t) => { const pts = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 3.6 * PI, q = r * (1 - i / 31); pts.push([x + dir * (Math.cos(a) * q), y + Math.sin(a) * q, z + 0.05 * Math.sin(i * 0.5)]); } b.add('bronze', tube(pts, 0.052, 7, 44), t); };
    for (let i = 0; i < 9; i++) { const y = y0 + 0.75 + i * 0.41; for (const s of [-1, 1]) { scroll(s * (0.47 + 0.05 * (i % 2)), y, 0.62, 0.19 + 0.05 * (i % 3) * 0.5, i % 2 ? s : -s, 0.9); scroll(s * 0.2, y + 0.18, 0.9, 0.16, s, 1); } }
    b.into(base, 'aoyun'); }
  // 天运环处的天柱末端、天毂（前后毂一轴）
  { const p = group(base, 0, 0, 0), b = new Batch(M); b.add('iron', rod([0, 25.2, 0.1], [0, 25.32, 0.98], 0.035)); for (const z of [0.2, 0.82]) b.add('bronze', T(cyl(0.16, 0.16, 0.14, 14), 0, 25.22 + (z - 0.1) * 0.13, z, PI / 2)); b.into(p, 'tiangu'); }
  // 六合仪：天经双环 + 阴纬单环 + 天常单环，固定不动
  const pol = group(base, 0, cy, 0); pol.rotation.x = TILT; out.polar = pol;
  { const b = new Batch(M); b.vary = 0.05; const R = 7.77 / 2; for (const s of [-1, 1]) { b.add('bronze', T(ring(R - 0.5, R, 0.08, 128), s * 0.17, 0, 0, 0, 0, PI / 2)); b.add(grad, T(gradBand(R - 0.36, R - 0.08, 0.043, 128, s < 0).translate(0, s < 0 ? -0.086 : 0, 0), s * 0.17, 0, 0, 0, 0, -PI / 2), 1); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.13; b.add('bronze', T(cyl(0.05, 0.05, 0.36, 8), 0, Math.cos(a) * (R - 0.42), Math.sin(a) * (R - 0.42), 0, 0, PI / 2)); }
    const Rc = 6.77 / 2; b.add('bronze', ring(Rc - 0.09, Rc, 0.05 * 2.4, 120)); for (const s of [-1, 1]) { b.add('bronze', T(cyl(0.17, 0.2, 0.5, 18, {bevel: 0.03}), 0, s * (R - 0.25), 0)); b.add('gilt', T(cyl(0.1, 0.1, 0.72, 14), 0, s * (R - 0.25), 0)); } b.into(pol, 'liuhe'); }
  { const b = new Batch(M), R = 7.77 / 2, h = group(base, 0, cy, 0); b.vary = 0.05; b.add('bronze', ring(R - 0.5, R + 0.02, 0.25, 128, 0.03)); b.add(grad, gradBand(R - 0.36, R - 0.06, 0.128, 128), 1); b.add('water', ring(R - 0.44, R - 0.39, 0.255, 128, 0), 1); b.into(h, 'liuhe'); }
  // 三辰仪：随天运环转
  const sc = group(pol); out.sanchen = sc;
  { const b = new Batch(M), R = 6.48 / 2; b.vary = 0.05; for (const s of [-1, 1]) b.add('gilt', T(ring(R - 0.18, R, 0.07, 120), s * 0.13, 0, 0, 0, 0, PI / 2), 0.86);
    b.add('gilt', T(ring(R - 0.16, R - 0.02, 0.06, 120), 0, 0, 0, PI / 2), 0.8);           // 四象单环
    const Re = 6.3 / 2; b.add('gilt', ring(Re - 0.09, Re, 0.12, 120), 0.95); for (const s of [-1, 1]) b.add('gilt', T(ring(Re - 0.09, Re + 0.02, 0.05, 120), 0, s * 0.085, 0, 0, 0, 0), 1);
    // 天运单环：478 牙，在南极一侧
    const Rt = 4.145 / 2, d = Math.sqrt(3.2 * 3.2 - Rt * Rt); b.add('bronze', T(ring(Rt - 0.19, Rt, 0.07, 120), 0, -d, 0), 1); for (let i = 0; i < 4; i++) { const a = i * PI / 2; b.add('gilt', strut([Math.sin(a) * (Rt - 0.08), -d, Math.cos(a) * (Rt - 0.08)], [Math.sin(a) * (Rt + 0.02), -d + 0.12, Math.cos(a) * (Rt + 0.02)], 0.08, 0.08)); }
    b.into(sc, 'sanchen');
    const tg = box(0.013, 0.07, 0.05, 0), im = new THREE.InstancedMesh(tg, plain(M.bronze), 478), m4 = new THREE.Matrix4(); for (let i = 0; i < 478; i++) { const a = i / 478 * TAU; m4.makeRotationY(a).setPosition(Math.sin(a) * (Rt + 0.02), -d, Math.cos(a) * (Rt + 0.02)); im.setMatrixAt(i, m4); } im.userData.part = 'sanchen'; sc.add(im);
  }
  // 黄道双环单独倾斜
  { const ec = group(sc); ec.rotation.z = 23.44 * D2R; const b = new Batch(M), Re = 6.3 / 2; for (const s of [-1, 1]) b.add('gilt', T(ring(Re - 0.1, Re + 0.01, 0.05, 120), 0, s * 0.07, 0), [1.05, 0.78, 0.55]); b.into(ec, 'sanchen'); }
  // 四游仪与望筒
  const sy = group(pol); out.siyou = sy;
  { const b = new Batch(M), R = 3.0; for (const s of [-1, 1]) { b.add('bronze', T(ring(R - 0.17, R, 0.08, 120), s * 0.13, 0, 0, 0, 0, PI / 2), 1); b.add('bronze', T(box(0.08, 5.66, 0.16), s * 0.13, 0, 0), 0.95); } b.into(sy, 'siyou'); }
  const wt = group(sy); out.tube = wt; { const b = new Batch(M); b.add('gilt', T(tubeSq(5.74, 0.16, 0.05), 0, 0, 0, PI / 2), 1); for (const s of [-1, 1]) b.add('gilt', T(tubeSq(0.12, 0.2, 0.04), 0, 0, s * 2.83, PI / 2), 1); b.add('iron', T(cyl(0.045, 0.045, 0.5, 10), 0, 0, 0, 0, 0, PI / 2)); b.into(wt, 'wangtong'); }
  return out;
}
// Batch 之外单用材质时给几何补顶点色
export function plain(mat) { const m = mat.clone(); m.vertexColors = false; m.onBeforeCompile = mat.onBeforeCompile; m.customProgramCacheKey = () => 'in'; return m; }
function tubeSq(l, w, hole) { const s = new THREE.Shape(); const a = w / 2; s.moveTo(-a, -a); s.lineTo(a, -a); s.lineTo(a, a); s.lineTo(-a, a); s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, hole, 0, TAU, true); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, {depth: l, bevelEnabled: false, curveSegments: 12}); g.translate(0, 0, -l / 2); g.rotateX(PI / 2); return g; }

// 沿长度收细一根管子（管子每圈 rs+1 个点）
function taper(g, rs, k0, k1) { const p = g.attributes.position, n = rs + 1, m = p.count / n, c = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i < m; i++) { c.set(0, 0, 0); for (let k = 0; k < rs; k++) c.add(q.fromBufferAttribute(p, i * n + k)); c.multiplyScalar(1 / rs); const s = k0 + (k1 - k0) * i / (m - 1); for (let k = 0; k < n; k++) { q.fromBufferAttribute(p, i * n + k).sub(c).multiplyScalar(s).add(c); p.setXYZ(i * n + k, q.x, q.y, q.z); } } return g; }
// 一条盘柱的龙：身体沿螺旋爬升，头在上托住阴纬环
function dragon(b, az, y0, y1, seed) {
  const ox = Math.sin(az), oz = Math.cos(az), tx = oz, tz = -ox, H = y1 - y0, rb = 4.85, rt = 3.66;
  const axis = t => { const r = rb + (rt - rb) * t + 0.55 * Math.sin(t * PI) * (1 - 0.2 * t); return [ox * r, y0 + H * t, oz * r]; };  // 向外鼓出再抱回
  const pillar = []; for (let i = 0; i <= 12; i++) pillar.push(axis(i / 12)); b.add('bronze', tube(pillar, 0.125, 12, 30), 0.62); { const f = axis(0); b.add('bronze', T(lathe([[0, 0], [0.42, 0], [0.42, 0.1], [0.25, 0.26], [0.2, 0.42]], 20), f[0], f[1], f[2]), 0.75); }
  const hand = seed % 2 ? 1 : -1, turns = 2.35, body = [], n = 74, rad = t => 0.30 * Math.pow(Math.sin(PI * Math.min(1, 0.10 + t * 0.92)), 0.45) * (t < 0.2 ? 0.35 + 3.2 * t : 1);
  const C = t => { const a = axis(Math.min(1, 0.05 + 0.87 * t)), th = hand * turns * TAU * t + 0.6, w = 0.37 - 0.05 * t, c = Math.cos(th) * w, s = Math.sin(th) * w; return V(a[0] + ox * c + tx * s, a[1] + 0.07 * Math.sin(th * 2), a[2] + oz * c + tz * s); };
  for (let i = 0; i <= n; i++) body.push(C(i / n));
  // 头部转向外侧，昂起
  const top = axis(0.93), hx = V(top[0] + ox * 0.62, top[1] + 0.0, top[2] + oz * 0.62); body.push(V(top[0] + ox * 0.46 + tx * 0.08 * hand, top[1] - 0.12, top[2] + oz * 0.46 + tz * 0.08 * hand), hx);
  const cv = new THREE.CatmullRomCurve3(body, false, 'centripetal'), seg = 210, rs = 14, fr = cv.computeFrenetFrames(seg, false), pos = [], uv = [], idx = [], nm = [];
  const pt = V(0, 0, 0), up = V(0, 0, 0);
  for (let i = 0; i <= seg; i++) { const t = i / seg; cv.getPointAt(t, pt); const r = rad(t); for (let k = 0; k <= rs; k++) { const a = k / rs * TAU, sc = 1, nx = fr.normals[i], bx = fr.binormals[i]; const dx = nx.x * Math.cos(a) + bx.x * Math.sin(a), dy = nx.y * Math.cos(a) + bx.y * Math.sin(a), dz = nx.z * Math.cos(a) + bx.z * Math.sin(a); pos.push(pt.x + dx * r * sc, pt.y + dy * r * sc, pt.z + dz * r * sc); uv.push(k / rs * 2, t * 17); } }
  for (let i = 0; i < seg; i++) for (let k = 0; k < rs; k++) { const q = i * (rs + 1) + k, w = q + rs + 1; idx.push(q, w, q + 1, w, w + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); b.add('scale', g, 0.95);
  // 脊鳍：朝离柱的一侧
  const tn = V(0, 0, 0); for (let i = 8; i < seg - 4; i += 3) { const t = i / seg; cv.getPointAt(t, pt); cv.getTangentAt(t, tn); const a = axis(Math.min(1, Math.max(0, (pt.y - y0) / H))); up.set(pt.x - a[0], 0, pt.z - a[2]); up.addScaledVector(tn, -up.dot(tn)).normalize(); const r = rad(t), h = (0.12 + 0.36 * r) * (i % 2 ? 1 : 0.72), e = new THREE.ConeGeometry(0.075, h, 5); e.scale(0.32, 1, 1.25); e.translate(0, h / 2, 0); e.rotateX(-0.75); const z = tn.clone(), x = up.clone().cross(z).normalize(), mm = new THREE.Matrix4().makeBasis(x, up.clone(), z).setPosition(pt.x + up.x * r * 0.86, pt.y + up.y * r * 0.86, pt.z + up.z * r * 0.86); e.applyMatrix4(mm); b.add('gilt', e, 0.8); }
  // 头
  const F = V(ox, 0.18, oz).normalize(), S = V(tx, 0, tz), Uo = V(0, 1, 0), at = (f, u, s) => [hx.x + F.x * f + Uo.x * u + S.x * s, hx.y + F.y * f + Uo.y * u, hx.z + F.z * f + S.z * s], m = new THREE.Matrix4().makeBasis(Uo.clone().addScaledVector(F, -0.18).normalize().cross(F).normalize(), Uo.clone().addScaledVector(F, -0.18).normalize(), F.clone()).setPosition(hx.x, hx.y, hx.z), H1 = (e, t, mt = 'bronze') => { e.applyMatrix4(m); b.add(mt, e, t); };
  { const sk = sph(0.31, 18, 12); sk.scale(0.92, 0.82, 1.05); H1(T(sk, 0, 0.06, 0.05), 1); H1(T(box(0.36, 0.2, 0.52, 0.07), 0, 0.10, 0.46, 0.06), 1); H1(T(box(0.30, 0.1, 0.46, 0.04), 0, -0.13, 0.38, 0.32), 0.85); const no = sph(0.13, 12, 8); no.scale(1.35, 0.75, 0.9); H1(T(no, 0, 0.21, 0.70), 1.05);
    for (const s of [-1, 1]) { H1(T(sph(0.07, 10, 8), s * 0.2, 0.22, 0.27), 1.1, 'gilt'); H1(T(box(0.17, 0.06, 0.24, 0.02), s * 0.2, 0.31, 0.22, 0.2, 0, -s * 0.3), 0.9); H1(tube([[s * 0.13, 0.28, -0.02], [s * 0.2, 0.5, -0.22], [s * 0.27, 0.6, -0.5], [s * 0.24, 0.78, -0.68]], 0.042, 7, 14), 0.95, 'gilt'); H1(tube([[s * 0.18, 0.47, -0.2], [s * 0.34, 0.6, -0.26]], 0.028, 6, 5), 0.95, 'gilt');
      H1(tube([[s * 0.17, 0.16, 0.7], [s * 0.42, 0.12, 0.86], [s * 0.6, 0.3, 0.7], [s * 0.72, 0.22, 0.45]], 0.018, 5, 18), 1, 'gilt'); for (let k = 0; k < 4; k++) H1(tube([[s * 0.24, 0.02 - k * 0.07, -0.05], [s * (0.42 + k * 0.02), 0.0 - k * 0.12, -0.24], [s * (0.44 + k * 0.03), 0.1 - k * 0.15, -0.48]], 0.034, 6, 9), 0.8); for (let k = 0; k < 3; k++) H1(T(new THREE.ConeGeometry(0.022, 0.09, 6), s * 0.12, -0.02, 0.42 + k * 0.1, PI), 1.1, 'gilt'); }
    H1(tube([[0, -0.2, 0.45], [0, -0.42, 0.4], [0.03, -0.55, 0.52]], 0.035, 6, 8), 0.85); }
  // 四肢：前爪托环，后爪蹬柱
  const limb = (t, side, reach, upw) => { const p = C(t), a = axis(0.05 + 0.87 * t), o = V(p.x - a[0], 0, p.z - a[2]).normalize(), s = V(-o.z * side, 0, o.x * side), q1 = p.clone().addScaledVector(o, 0.22).addScaledVector(s, 0.32).add(V(0, upw * 0.12, 0)), q2 = q1.clone().addScaledVector(o, 0.14).addScaledVector(s, reach * 0.36).add(V(0, upw * 0.36, 0)), q3 = q2.clone().addScaledVector(s, 0.1).add(V(0, upw * 0.2, 0)); b.add('scale', scaleUV(taper(tube([p, q1, q2, q3].map(v => [v.x, v.y, v.z]), 0.12, 10, 16), 10, 1.15, 0.62), 1, 3), 0.95); b.add('bronze', T(sph(0.1, 10, 8), q3.x, q3.y, q3.z), 0.9); for (let k = -1.5; k <= 1.5; k++) { const e = q3.clone().addScaledVector(s, 0.17 + 0.03 * Math.abs(k)).addScaledVector(o, k * 0.085).add(V(0, upw * 0.10, 0)), f = e.clone().addScaledVector(s, 0.05).add(V(0, -0.13, 0)); b.add('gilt', tube([q3, e, f].map(v => [v.x, v.y, v.z]), 0.032, 6, 7), 0.9); } };
  limb(0.80, 1, 0.9, 1); limb(0.74, -1, 0.8, 0.8); limb(0.40, 1, 0.8, -0.9); limb(0.34, -1, 0.9, -0.6);
}

export function buildGlobe(M, root, aniso) {
  const g = group(root), out = {g}, cy = GLB.y, cz = GLB.z;
  // 木地柜：面板开圆口，浑象半露半藏
  { const b = new Batch(M), W = 6.3, y0 = 13.34, y1 = cy - 0.02, h = y1 - y0; const sh = new THREE.Shape(); const a = W / 2 + 0.12; sh.moveTo(-a, -a); sh.lineTo(a, -a); sh.lineTo(a, a); sh.lineTo(-a, a); sh.closePath(); const hole = new THREE.Path(); hole.absarc(0, 0, 2.74, 0, TAU, true); sh.holes.push(hole); const top = new THREE.ExtrudeGeometry(sh, {depth: 0.13, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 72}); const u = top.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 2, u.getY(i) / 4); b.add('redin', T(top, 0, y1 - 0.16, cz, -PI / 2), 0.95);
    for (let s = 0; s < 4; s++) { const add = (m, e, t) => { e.rotateY(s * PI / 2); e.translate(0, 0, cz); b.add(m, e, t); }, z = W / 2; add('redin', T(box(0.34, h - 0.15, 0.34), z - 0.1, y0 + h / 2 - 0.08, z - 0.1)); for (const [y, t] of [[y0 + 0.17, 0.32], [y0 + h * 0.56, 0.2], [y1 - 0.3, 0.26]]) add('redin', T(box(W - 0.3, t, 0.22), 0, y, z - 0.05)); for (const x of [-1.05, 1.05]) add('redin', T(box(0.2, h * 0.4, 0.2), x, y0 + h * 0.74, z - 0.05)); add('redin', T(box(0.2, h * 0.5, 0.2), 0, y0 + h * 0.3, z - 0.05)); for (const x of [-2.05, 0, 2.05]) add('dark', T(box(1.86, h * 0.36, 0.06), x, y0 + h * 0.75, z - 0.12)); for (const x of [-1.52, 1.52]) add('dark', T(box(2.85, h * 0.42, 0.06), x, y0 + h * 0.31, z - 0.12)); for (const x of [-2.05, 0, 2.05]) add('gilt', T(ring(0.07, 0.1, 0.03, 16, 0.005), x, y0 + h * 0.75, z - 0.07, PI / 2)); }
    b.into(g, 'digui'); }
  { const b = new Batch(M), R = 5.47 / 2; b.vary = 0.05; b.add('bronze', T(ring(R - 0.31, R, 0.15, 96), 0, cy + 0.05, cz)); for (const s of [-1, 1]) b.add('bronze', T(ring(R - 0.31, R - 0.02, 0.07, 96), s * 0.13, cy, cz, 0, 0, PI / 2)); b.into(g, 'hunxiang'); }
  const pol = group(g, 0, cy, cz); pol.rotation.x = TILT; const sp = group(pol); out.sphere = sp;
  { const r = 2.2828, gm = new THREE.SphereGeometry(r, 96, 64); // 贴图经线与 sanchen 一致：赤经 α 在 (sinα, cosα)；从外面看所以东西相反
    const mat = new THREE.MeshPhysicalMaterial({map: globeTexture(aniso), roughness: 0.6, metalness: 0.0, clearcoat: 0.22, clearcoatRoughness: 0.4}); mat.onBeforeCompile = M.black.onBeforeCompile; mat.customProgramCacheKey = () => 'in'; const m = new THREE.Mesh(gm, mat); m.rotation.y = PI / 2; m.castShadow = m.receiveShadow = true; m.userData.part = 'hunxiang'; sp.add(m);
    // SphereGeometry: x=-cos(2πu) sinθ, z=sin(2πu) sinθ，u=α/2π。转 90° 后 (x',z')=(z,-x)=(sinα, cosα) ✓
    const im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 1), plain(M.gilt), STARS.length / 3), m4 = new THREE.Matrix4(), n = STARS.length / 3; im.material.emissive.set('#5a4420'); for (let i = 0; i < n; i++) { const a = STARS[i * 3] * D2R, d = STARS[i * 3 + 1] * D2R, v = STARS[i * 3 + 2], s = 0.010 + 0.0072 * Math.max(0, 5.4 - v); m4.makeScale(s, s, s).setPosition(r * Math.cos(d) * Math.sin(a), r * Math.sin(d), r * Math.cos(d) * Math.cos(a)); im.setMatrixAt(i, m4); } im.userData.part = 'hunxiang'; sp.add(im);
    const b = new Batch(M); b.add('bronze', ring(r, r + 0.09, 0.09, 120, 0.01)); for (const s of [-1, 1]) b.add('gilt', T(cyl(0.07, 0.07, 0.6, 12), 0, s * (r + 0.25), 0)); b.into(sp, 'hunxiang'); const tg = box(0.013, 0.08, 0.05, 0), ti = new THREE.InstancedMesh(tg, plain(M.bronze), 478); for (let i = 0; i < 478; i++) { const a = i / 478 * TAU; m4.makeRotationY(a).setPosition(Math.sin(a) * (r + 0.11), 0, Math.cos(a) * (r + 0.11)); ti.setMatrixAt(i, m4); } ti.userData.part = 'hunxiang'; sp.add(ti); }
  // 天轮到赤道牙之间的过轮（推测）
  { const b = new Batch(M); b.add('iron', rod([0, 13.95, 2.55], [0, 14.35, 2.85], 0.04)); b.add('bronze', T(cyl(0.2, 0.2, 0.12, 14), 0, 14.02, 2.62, 0.65)); b.add('bronze', T(cyl(0.2, 0.2, 0.12, 14), 0, 14.3, 2.84, 0.65)); b.into(g, 'hunxiang'); }
  return out;
}
