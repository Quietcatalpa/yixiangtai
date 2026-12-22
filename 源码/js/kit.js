// 造零件的工具：几何体按材质合并，木纹顺着长边走
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rng} from './mats.js';
const R = rng(2024), V = (x, y, z) => new THREE.Vector3(x, y, z);
export const PI = Math.PI, TAU = 2 * PI;

function finish(pos, nor, uv, idx) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (idx) g.setIndex(idx); return g;
}
// 倒角方材。纹理沿最长边，一单位 1/4
export function box(x, y, z, c = null, grain = null) {
  const h = [x / 2, y / 2, z / 2]; c = c === null ? Math.min(0.045, Math.min(x, y, z) * 0.14) : c;
  const L = grain !== null ? grain : x >= y && x >= z ? 0 : y >= z ? 1 : 2, pos = [], nor = [], uv = [], idx = [], ou = R() * 8, ov = R() * 8;
  const put = (pts, n) => {
    const i = pos.length / 3; n = V(...n).normalize();
    const ax = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], m = ax.indexOf(Math.max(...ax)); let a = [0, 1, 2].filter(k => k !== m), vA = a.includes(L) ? L : a[0], uA = a.find(k => k !== vA);
    for (const p of pts) { pos.push(...p); nor.push(n.x, n.y, n.z); uv.push(p[uA] / 2 + ou + m * 0.37, p[vA] / 4 + ov); }
    const e1 = V(...pts[1]).sub(V(...pts[0])), e2 = V(...pts[2]).sub(V(...pts[0])), f = e1.cross(e2).dot(n) > 0;
    for (let k = 1; k < pts.length - 1; k++) f ? idx.push(i, i + k, i + k + 1) : idx.push(i, i + k + 1, i + k);
  };
  const S = [-1, 1];
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, d = (a + 2) % 3; for (const s of S) {
    put([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const o = []; o[a] = s * h[a]; o[b] = p * (h[b] - c); o[d] = q * (h[d] - c); return o; }), [0, 1, 2].map(k => k === a ? s : 0));
    if (c > 0) for (const t of S) put([[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([p, q]) => { const o = []; o[d] = p * (h[d] - c); o[a] = s * (q ? h[a] - c : h[a]); o[b] = t * (q ? h[b] : h[b] - c); return o; }), [0, 1, 2].map(k => k === a ? s : k === b ? t : 0));
  } }
  if (c > 0) for (const a of S) for (const b of S) for (const d of S) put([[a * h[0], b * (h[1] - c), d * (h[2] - c)], [a * (h[0] - c), b * h[1], d * (h[2] - c)], [a * (h[0] - c), b * (h[1] - c), d * h[2]]], [a, b, d]);
  return finish(pos, nor, uv, idx);
}
// 两点之间的方材 / 圆杆
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
export function strut(a, b, w, d, c = null, roll = 0) {
  const A = V(...a), B = V(...b), l = A.distanceTo(B), g = box(w, l, d, c, 1); const y = B.clone().sub(A).normalize();
  let x = Math.abs(y.y) > 0.999 ? V(1, 0, 0) : V(0, 1, 0).cross(y).normalize(); const z = x.clone().cross(y).normalize(); x = y.clone().cross(z);
  _m.makeBasis(x, y, z); if (roll) g.rotateY(roll); g.applyMatrix4(_m); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g;
}
export function cyl(r1, r2, h, n = 20, {open = false, bevel = 0} = {}) {
  let g; if (bevel) { const b = bevel; g = lathe([[0, -h / 2], [r2 - b, -h / 2], [r2, -h / 2 + b], [r1, h / 2 - b], [r1 - b, h / 2], [0, h / 2]], n, true); return g; }
  g = new THREE.CylinderGeometry(r1, r2, h, n, 1, open); scaleUV(g, Math.max(1, Math.round((r1 + r2) * 1.6)), h / 4); return g;
}
export function rod(a, b, r, n = 10, r2 = null) {
  const A = V(...a), B = V(...b), l = A.distanceTo(B), g = cyl(r2 ?? r, r, l, n); _q.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); g.applyQuaternion(_q); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g;
}
export function scaleUV(g, a, b) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); return g; }
// 车削体；sharp 时每段独立法线，棱角清楚
export function lathe(pts, n = 24, sharp = false, t0 = 0, t1 = TAU) {
  const pos = [], nor = [], uv = [], idx = []; let len = 0;
  const seg = pts.length - 1, N = []; for (let i = 0; i < seg; i++) { const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dy) || 1; N.push([dy / l, -dx / l, l]); }
  for (let i = 0; i < seg; i++) {
    const b = pos.length / 3; const n0 = sharp || i === 0 ? N[i] : [(N[i][0] + N[i - 1][0]), (N[i][1] + N[i - 1][1])], n1 = sharp || i === seg - 1 ? N[i] : [(N[i][0] + N[i + 1][0]), (N[i][1] + N[i + 1][1])];
    for (const [p, nn, v] of [[pts[i], n0, len], [pts[i + 1], n1, len + N[i][2]]]) { const l = Math.hypot(nn[0], nn[1]) || 1; for (let k = 0; k <= n; k++) { const a = t0 + (t1 - t0) * k / n, s = Math.sin(a), c = Math.cos(a); pos.push(p[0] * s, p[1], p[0] * c); nor.push(nn[0] / l * s, nn[1] / l, nn[0] / l * c); uv.push(k / n * Math.max(1, Math.round(p[0] * 3)), v / 4); } }
    for (let k = 0; k < n; k++) { const q = b + k, w = q + n + 1; idx.push(q, q + 1, w, w, q + 1, w + 1); }
    len += N[i][2];
  }
  return finish(pos, nor, uv, idx);
}
// 矩形断面的环，轴为 y。ri/ro 内外半径，h 厚
export function ring(ri, ro, h, n = 64, c = 0.02, t0 = 0, t1 = TAU) {
  const y = h / 2; c = Math.min(c, h * 0.3, (ro - ri) * 0.3);
  return lathe([[ri + c, -y], [ro - c, -y], [ro, -y + c], [ro, y - c], [ro - c, y], [ri + c, y], [ri, y - c], [ri, -y + c], [ri + c, -y]], n, true, t0, t1);
}
export function tube(pts, r, n = 8, seg = null, closed = false) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed, 'centripetal'), g = new THREE.TubeGeometry(cv, seg || pts.length * 6, r, n, closed); scaleUV(g, 1, 1); return g;
}
export const sph = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
export const T = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };

// 批：同一可动组里的零件按材质合并成少量网格
export class Batch {
  constructor(mats) { this.mats = mats; this.map = new Map(); this.vary = 0.16; }
  add(mat, g, tint = null) {
    if (g.index === null) { const n = g.attributes.position.count, a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; g.setIndex(new THREE.BufferAttribute(a, 1)); }
    const n = g.attributes.position.count, k = tint ?? 1 - this.vary * R(), w = 1 + (R() - 0.5) * 0.05, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = Array.isArray(k) ? k[0] : k * w; col[i * 3 + 1] = Array.isArray(k) ? k[1] : k; col[i * 3 + 2] = Array.isArray(k) ? k[2] : k / w; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a);
    if (!this.map.has(mat)) this.map.set(mat, []); this.map.get(mat).push(g); return this;
  }
  into(group, part = null, {cast = true, receive = true} = {}) {
    for (const [k, list] of this.map) {
      const g = mergeGeometries(list, false); if (!g) throw new Error('合并失败 ' + k); const m = new THREE.Mesh(g, typeof k === 'string' ? this.mats[k] : k); m.castShadow = cast; m.receiveShadow = receive; m.userData.part = part; m.name = (part || '') + ':' + (typeof k === 'string' ? k : 'x'); group.add(m);
    }
    this.map.clear(); return group;
  }
}
export const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent && parent.add(g); return g; };
export const rand = () => R();
export {V};
