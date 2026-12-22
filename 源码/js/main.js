import * as THREE from 'three';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import * as TM from './time.js';
import {Escapement, STEP, N, PHASES} from './mech.js';
import {makeMaterials, craneTexture, patch, U, rng} from './mats.js';
import {buildBase, buildWalls, buildFloor2, buildDeck, buildRoof, buildPavilion, PAV} from './shell.js';
import {buildArmillary, buildGlobe, ARM, D2R} from './heaven.js';
import {buildEscapement, poseEscapement, buildShaft, buildJilun, poseStrikers, dressDay, buildLift, poseLift, AX} from './machine.js';
import {PARTS, LABELS, LABELS_M} from './parts.js';
import {STARS} from '../data/stars.js';
import * as Tour from './tour.js';
import {Sound} from './audio.js';

// three r180 的 GTAOPass 在外部传入深度图时会访问不存在的 normalRenderTarget，这里给个空壳
GTAOPass.prototype.normalRenderTarget = {texture: null, depthTexture: null, dispose() {}, setSize() {}};

const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), st = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t;
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches, TOUCH = matchMedia('(pointer: coarse)').matches;

// ------------------------------------------------------------ 画布
const TONE = {agx: THREE.AgXToneMapping, aces: THREE.ACESFilmicToneMapping, neutral: THREE.NeutralToneMapping}[Q.get('tm') || 'neutral'], EXPO = +(Q.get('ex') || .9);
const canvas = $('c'), renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'});
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.localClippingEnabled = true; renderer.toneMapping = TONE; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.3, 600), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const cut = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 99), {M} = makeMaterials(cut, aniso);
const root = new THREE.Group(); scene.add(root);

// ------------------------------------------------------------ 组装
const unit = {}, mk = k => { const g = new THREE.Group(); root.add(g); unit[k] = g; return g; };
buildBase(M, mk('base')); const crane = craneTexture(aniso), walls = buildWalls(M, root, crane, cut, patch); for (const k of 'SENW') unit[k] = walls[k];
const core = buildEscapement(M, mk('core')), shaft = buildShaft(M, unit.core), lift = buildLift(M, mk('lift'), core.flow);
buildPavilion(M, mk('muge')); const jl = buildJilun(M, mk('jilun')); buildFloor2(M, mk('globe')); const globe = buildGlobe(M, unit.globe, aniso);
buildDeck(M, mk('deck')); const arm = buildArmillary(M, unit.deck); buildRoof(M, mk('roof'));
// 第一、四层的敲打木人属于木阁：拆开时跟着木阁走
for (const s of Object.values(jl.strikers)) { const h = s.q.parent; unit.muge.add(h); h.position.z += PAV.z; }

// 拆解：每组的去向（尺）和先后。先揭顶，再开壁，再起浑仪、浑象，最后木阁、机轮、升水依次退开
const EX = {
  roof: [[0, 19, 0], 0, .30], deck: [[0, 10, 0], .10, .46], S: [[-21, 0, -15], .12, .52], E: [[13, 0, -15], .16, .56], W: [[-8, 0, -21], .16, .56], N: [[4, 0, -21], .16, .56],
  globe: [[0, 4.6, 0], .32, .62], muge: [[-9.5, 0, 10], .46, .82], jilun: [[-1.6, 0, 6.2], .58, .92], lift: [[1.5, 0, -8.5], .60, .94], core: [[0, 0, 0], 0, 1], base: [[0, 0, 0], 0, 1]};
const EXM = {S: [-11, 0, -20], E: [8, 0, -15], W: [0, 0, -24], N: [2, 0, -18], muge: [-5, 0, 10], jilun: [-.6, 0, 6.2], lift: [1.5, 0, -8]};
// 四壁的退路：先沿自己的法线出去，再绕开，不从楼里穿过
const way = p => [Tour.pchip(p.map(v => v[0]), p.map(v => v[1])), Tour.pchip(p.map(v => v[0]), p.map(v => v[2]))];
const PATH = {S: way([[0, 0, 0], [.28, 0, 11], [.62, -24, 11], [1, -21, -15]]), E: way([[0, 0, 0], [.4, 12, 0], [1, 13, -15]]), W: way([[0, 0, 0], [.35, -13, 0], [.72, -13, -21], [1, -8, -21]]), N: way([[0, 0, 0], [1, 4, -21]])};
const PATHM = {S: way([[0, 0, 0], [.22, 0, 11], [.48, -25, 11], [.8, -25, -20], [1, -11, -20]]), E: way([[0, 0, 0], [.4, 8, 0], [1, 8, -15]]), W: way([[0, 0, 0], [.3, -13, 0], [.66, -13, -24], [1, 0, -24]]), N: way([[0, 0, 0], [1, 2, -18]])};
const POLE = new THREE.Vector3(0, Math.cos((90 - TM.LAT) * D2R), -Math.sin((90 - TM.LAT) * D2R));
let narrow = false, ctlH = 60, BASE = [0, 0];
function explode(e, tourOpen) {
  for (const [k, [off, a, b]] of Object.entries(EX)) { const o = narrow && EXM[k] || off, t = st(a, b, e), g = unit[k]; if ('SENW'.includes(k)) { const P = (narrow ? PATHM : PATH)[k], q = cl((e - a) / (b - a)); g.position.set(P[0](q), 0, P[1](q)); } else g.position.set(o[0] * t, o[1] * t, o[2] * t); }
  const r = st(.70, 1, e); arm.sanchen.position.set(0, 6.6 * r, 0); arm.siyou.position.set(0, 12.6 * r, 0);
  unit.muge.position.z += 26 * tourOpen; unit.jilun.position.z += 24 * tourOpen;
}

// ------------------------------------------------------------ 地面、天光
{ const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), R = rng(9); g.fillStyle = '#b4b0a5'; g.fillRect(0, 0, 1024, 1024); const w = 128, h = 64; g.fillStyle = '#7f7a6d'; g.fillRect(0, 0, 1024, 1024); for (let r = 0; r < 16; r++) for (let i = -1; i < 9; i++) { const v = 158 + R() * 30; g.fillStyle = `rgb(${v},${v - 3},${v - 12})`; g.fillRect(i * w + (r % 2) * 64 + 2, r * h + 2, w - 4, h - 4); } for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${R() < .5 ? '70,66,58' : '225,222,212'},${R() * .10})`; g.fillRect(R() * 1024, R() * 1024, 1 + R() * 5, 1 + R() * 5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10.6, 10.6); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  const m = new THREE.MeshStandardMaterial({map: t, roughness: .95, transparent: true}); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position.xy;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= 1.0-smoothstep(18.0,58.0,length(vG));'); };
  const d = new THREE.Mesh(new THREE.CircleGeometry(68, 72), m); d.rotation.x = -Math.PI / 2; d.position.y = -2.08; d.receiveShadow = true; d.userData.nopick = true; d.renderOrder = -1; root.add(d); }
const SKY = {uTop: {value: new THREE.Color()}, uMid: {value: new THREE.Color()}, uLow: {value: new THREE.Color()}};
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, uniforms: SKY, vertexShader: 'varying vec3 d; void main(){d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'varying vec3 d; uniform vec3 uTop,uMid,uLow; float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} void main(){ float y=normalize(d).y; vec3 c=mix(uMid,uTop,smoothstep(0.0,0.75,y)); c=mix(c,uLow,smoothstep(0.02,-0.35,y)); gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-0.5)*0.006,1.0);}'}));
sky.userData.nopick = true; sky.frustumCulled = false; scene.add(sky);
const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; scene.add(sun, sun.target); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.2;
const lampA = new THREE.PointLight('#ffb765', 0, 26, 1.7), lampB = new THREE.PointLight('#ffb765', 0, 22, 1.7), lampC = new THREE.PointLight('#ffc27a', 0, 22, 1.7); lampA.position.set(0, 6.4, 11.6); lampB.position.set(-2.4, 3.6, .6); lampC.position.set(3.4, 11.4, -.3); unit.muge.add(lampA); unit.core.add(lampB, lampC);
const pm = new THREE.PMREMGenerator(renderer); let envRT = null, lightKey = '';
const mixC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
let dayMode = Q.get('light') || 'auto', night = 0;
function lighting(ms, sunv) {                          // sunv：太阳方向（东、上、南）
  const el = Math.asin(sunv.y) / D2R, real = dayMode === 'auto', nt = real ? st(1, -7, el) || (el < -7 ? 1 : 0) : 0, warm = real ? st(28, 4, el) : .18; night = el < -7 && real ? 1 : nt;
  const key = [Math.round(el), Math.round(Math.atan2(sunv.x, sunv.z) / D2R / 2), dayMode].join(); if (key === lightKey) return; lightKey = key;
  const d = new THREE.Vector3(); if (night > .5) d.set(.62, .74, .52); else if (real) { d.set(sunv.x, Math.max(.30, sunv.y), sunv.z); if (Math.abs(sunv.x) < .32) d.x = d.x < 0 ? -.32 : .32; } else d.set(.62, .74, .72); d.normalize();
  sun.userData.dir = d; const n = night;
  sun.color.copy(mixC(mixC('#fff3e0', '#ffc98d', warm), '#a9c2ea', n)); sun.intensity = lerp(4.0, 1.1, n); for (const [l, v] of [[lampA, 62], [lampB, 34], [lampC, 26]]) l.intensity = v * n + (l === lampA ? 13 * (1 - n) : 0);
  const nb = st(.36, .64, n);   // 底色快速越过中间调，黄昏里字也看得清
  SKY.uTop.value.copy(mixC(mixC('#8fb3b3', '#93a9ac', warm), '#1c2b36', nb)); SKY.uMid.value.copy(mixC(mixC('#cfdcd4', '#e3d6c2', warm), '#3a4c57', nb)); SKY.uLow.value.copy(mixC(mixC('#c9cfc6', '#d3c9b8', warm), '#2b3840', nb));
  { const f = mixC(mixC('#d3dcd5', '#e0d4c1', warm), '#2a3941', nb), css = document.documentElement; css.dataset.tone = n > .5 ? 'night' : 'day'; css.style.setProperty('--field', f.getStyle()); css.style.setProperty('--halo', f.getStyle()); }
  // 环境光：由同一片天生成
  const es = new THREE.Scene(), eg = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), new THREE.ShaderMaterial({side: THREE.BackSide, uniforms: {t: {value: mixC(mixC('#7fa6b8', '#8ba0ac', warm), '#2a3d55', n)}, m: {value: mixC(mixC('#eef2ea', '#f4dcbc', warm), '#4b5f70', n)}, l: {value: mixC('#8d877a', '#2a2e30', n)}, s: {value: d}, k: {value: mixC('#fff1da', '#9db4d8', n)}, p: {value: lerp(9, 2, n)}}, vertexShader: 'varying vec3 d; void main(){d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'varying vec3 d; uniform vec3 t,m,l,s,k; uniform float p; void main(){ vec3 q=normalize(d); vec3 c=mix(m,t,smoothstep(0.0,0.8,q.y)); c=mix(c,l,smoothstep(0.03,-0.12,q.y)); float a=max(dot(q,s),0.0); c+=k*(pow(a,60.0)*p+pow(a,6.0)*0.5); float b=smoothstep(0.55,0.8,sin(q.x*3.0+1.0)*sin(q.z*2.3+0.4))*smoothstep(0.05,0.4,q.y); c+=b*0.55*m; gl_FragColor=vec4(c,1.0);}'})); es.add(eg);
  const rt = pm.fromScene(es, 0.012); scene.environment = rt.texture; scene.environmentIntensity = lerp(1.0, .62, n); envRT && envRT.dispose(); envRT = rt; for (const m of Object.values(core.streams).concat(Object.values(lift.streams))) m.material.uniforms.uLight.value.setScalar(lerp(1, .42, n)); shadowDirty = 3;
}

// ------------------------------------------------------------ 画质与输出
let W = 0, H = 0, dpr = 1, rtA, rtB, gtao, out = new OutputPass(), ao = Q.get('ao') !== '0' && !TOUCH, qScale = 1, shadowDirty = 3; out.renderToScreen = true;
const SH = TOUCH ? 2048 : 4096; sun.shadow.mapSize.set(SH, SH);
function resize() {
  W = innerWidth; H = innerHeight; narrow = W < 900; dpr = Math.min(devicePixelRatio || 1, TOUCH ? 2 : 1.75) * qScale; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); const w = Math.round(W * dpr), h = Math.round(H * dpr);
  rtA && (rtA.depthTexture.dispose(), rtA.dispose(), rtB.dispose()); rtA = new THREE.WebGLRenderTarget(w, h, {samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType)}); rtB = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, depthBuffer: false});
  if (ao) { gtao && gtao.dispose(); gtao = new GTAOPass(scene, camera, w, h, {depthTexture: rtA.depthTexture}); gtao.updateGtaoMaterial({radius: .9, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 12, screenSpaceRadius: false}); gtao.updatePdMaterial({lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12}); gtao.blendIntensity = .78; }
  camera.aspect = W / H; out.setSize(w, h); rig.home(); layoutUI();
}

// ------------------------------------------------------------ 镜头
const rig = {
  cur: {x: 0, y: 14, z: 0, az: 34, el: 11, dist: 80}, goal: {x: 0, y: 14, z: 0, az: 34, el: 11, dist: 80}, touched: false, k: 5,
  fit(h, w, el = 11) { const v = Math.tan(camera.fov * D2R / 2), a = W / H; return Math.max(h / 2 / v, w / 2 / v / a) * 1.08; },
  view(name) { const port = narrow; if (name === 'cut') return {x: 0, y: 13.4, z: 0, az: 66, el: 7, dist: this.fit(47, 27)}; if (name === 'open') return port ? {x: 0, y: 23, z: 0, az: 32, el: 13, dist: this.fit(74, 44)} : {x: -1.5, y: 22, z: 0, az: 30, el: 12, dist: this.fit(68, 80)}; return port ? {x: 0, y: 14.2, z: 0, az: 33, el: 9, dist: this.fit(58, 31)} : {x: -1.6, y: 13.6, z: -1, az: 33, el: 8, dist: this.fit(47, 30)}; },
  go(v, k = 3.2) { Object.assign(this.goal, v); this.k = k; }, home() { if (!this.touched) this.go(S.mode === 'cut' ? this.view('cut') : mixView(this.view('all'), this.view('open'), st(0, .3, S.explodeGoal))); },
  reframe() { if (!this.touched) return this.home(); const v = mixView(this.view('all'), this.view('open'), st(0, .3, S.explodeGoal)); this.go({x: v.x, y: v.y, z: v.z, dist: v.dist}); },   // 只改取景，留住用户转的角度
  tick(dt) { const f = 1 - Math.exp(-dt * this.k), c = this.cur, g = this.goal; for (const k of ['x', 'y', 'z', 'az', 'el']) c[k] += (g[k] - c[k]) * f; c.dist *= Math.pow(g.dist / c.dist, f); },
  set(v) { Object.assign(this.cur, v); Object.assign(this.goal, v); },
  apply() { const c = this.cur, a = c.az * D2R, e = c.el * D2R; camera.position.set(c.x + Math.sin(a) * Math.cos(e) * c.dist, c.y + Math.sin(e) * c.dist, c.z + Math.cos(a) * Math.cos(e) * c.dist); if (camera.position.y < -1.2) camera.position.y = -1.2; camera.lookAt(c.x, c.y, c.z); camera.near = Math.max(.12, c.dist * .02); camera.far = 700; const s = S.shift; if (Math.abs(s[0]) + Math.abs(s[1]) > .5) camera.setViewOffset(W, H, s[0], s[1], W, H); else camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
};
const mixView = (a, b, t) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], t); return o; };

// ------------------------------------------------------------ 状态
const S = {mode: 'all', explode: 0, explodeGoal: 0, cut: 99, cutGoal: 99, part: null, shift: [0, 0], shiftGoal: [0, 0], offset: 0, rate: 1, base: 0, tour: null, paused: false};
const snd = new Sound(), esc = new Escapement();
if (Q.get('t')) { const [h, m, s = 0] = Q.get('t').split(':').map(Number), d = new Date(); d.setHours(h, m, s, 0); S.offset = d.getTime() - Date.now(); }
if (Q.get('d')) { const [y, m, dd] = Q.get('d').split('-').map(Number), d = new Date(Date.now() + S.offset); d.setFullYear(y, m - 1, dd); S.offset = d.getTime() - Date.now(); }
let anchor = {real: performance.now(), sim: Date.now() + S.offset}, hold = null;
const now = () => hold !== null ? hold : anchor.sim + (performance.now() - anchor.real) * S.rate;
function setClock(ms, rate) { anchor = {real: performance.now(), sim: ms}; S.rate = rate; lastMs = ms; paintBtns(); }
const isLive = () => S.rate === 1 && Math.abs(now() - Date.now()) < 1500 && !S.tour;

// 夜里望筒指向最靠近中天的亮星
const BRIGHT = [['天狼', 101.3, -16.7], ['大角', 213.9, 19.2], ['织女', 279.2, 38.8], ['五车二', 79.2, 46], ['参宿七', 78.6, -8.2], ['南河三', 114.8, 5.2], ['参宿四', 88.8, 7.4], ['河鼓二', 297.7, 8.9], ['毕宿五', 69, 16.5], ['角宿一', 201.3, -11.2], ['心宿二', 247.4, -26.4], ['北河三', 116.3, 28], ['北落师门', 344.4, -29.6], ['天津四', 310.4, 45.3], ['轩辕十四', 152.1, 12], ['娄宿三', 31.8, 23.5]];
let aim = '太阳', aimH = 0, aimD = 0; const sunv = new THREE.Vector3();
function heaven(ms) {
  const s = TM.sun(ms), d = new Date(ms), h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 + d.getMilliseconds() / 3.6e6, Hs = (h - 12) * 15 * D2R, lst = Hs + s.ra, ph = TM.LAT * D2R, wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
  sunv.set(-Math.cos(s.dec) * Math.sin(Hs), Math.sin(ph) * Math.sin(s.dec) + Math.cos(ph) * Math.cos(s.dec) * Math.cos(Hs), -Math.cos(ph) * Math.sin(s.dec) + Math.sin(ph) * Math.cos(s.dec) * Math.cos(Hs));
  arm.sanchen.rotation.y = globe.sphere.rotation.y = -lst;
  let H1 = Hs, D1 = s.dec; aim = '太阳'; if (sunv.y < .02) { let b = 9; for (const [n, ra, de] of BRIGHT) { const q = Math.abs(wrap(lst - ra * D2R)); if (q < b) { b = q; aim = n; H1 = wrap(lst - ra * D2R); D1 = de * D2R; } } }
  const f = heaven.init ? .06 : 1; heaven.init = true; aimH += wrap(H1 - aimH) * f; aimD += (D1 - aimD) * f; arm.siyou.rotation.y = -aimH; arm.tube.rotation.x = -aimD;
}

// ------------------------------------------------------------ 每帧
let lastMs = now(), lastPhase = -1, lastTick = -1, tPrev = performance.now(), frames = 0, fpsT = 0, fps = 60, slow = 0, lastPose = {}, flowA = 1, carA = 0, lastShadow = 0;
function pose(ms) {
  const {start} = TM.songDay(ms); dressDay(jl, start); const s = esc.at(ms), flow = 1 - st(0, .02, S.explode < .001 ? 0 : 0);
  poseEscapement(core, s, flow);
  const tick = s.turn; shaft.pin.rotation.z = -tick * STEP; shaft.rot.rotation.y = tick * STEP * 8 / 120 * 1; jl.rot.rotation.y = tick * TM.DOU / 86400 * 2 * Math.PI;
  const lo = TM.lastOf(ms); poseStrikers(jl, lo); heaven(ms);
  carA = (ms / 1000 % 864) * 2 * Math.PI / 21.6 * 1; poseLift(lift, carA, 1); lift.streams.he.visible = S.explode < .60; core.flow.uniforms.uTime.value = performance.now() / 1000 % 1000; return s;
}
const pinned = []; let still = false;
function frame(t) {
  if (!still) requestAnimationFrame(frame); const dt = Math.min(.1, (t - tPrev) / 1000); tPrev = t; let ms = now(), tourO = 0;
  if (S.tour) { const T = S.tour; T.u += T.pause ? 0 : dt; if (T.u >= Tour.END) return endTour(); ms = T.trip + Tour.sim(T.u) * 1000; tourO = Tour.open(T.u); const c = Tour.cam(T.u); const v = rig.view('all'), k = st(0, 5, T.u) * (1 - st(71, Tour.END, T.u)); const w = {}; for (const q in c) w[q] = lerp(v[q], c[q], T.u < 5 || T.u > 71 ? k : 1); if (narrow) w.dist *= T.u > 6 && T.u < 70 ? 1.45 : lerp(1, 1.45, k); rig.set(w); say(T.u); $('bar').style.transform = `scaleX(${T.u / Tour.END})`; }
  // 报时：区间触发，倍速再快也不会漏
  if (!S.tour) { const ev = TM.between(lastMs - 1000, ms - 1000); if (ms > lastMs) for (const e of ev) { window.__fired && window.__fired.push(e); if (S.rate <= 60 && ev.length < 6) { snd.chime(e.kind); announce(e); } } } lastMs = ms;
  S.explode += (S.explodeGoal - S.explode) * (1 - Math.exp(-dt * 5)); if (Math.abs(S.explode - S.explodeGoal) < 5e-4) S.explode = S.explodeGoal; S.cut += (S.cutGoal - S.cut) * (1 - Math.exp(-dt * 4)); for (const i of [0, 1]) S.shift[i] += (S.shiftGoal[i] - S.shift[i]) * (1 - Math.exp(-dt * 6));
  const cx = S.tour ? lerp(12.5, -14, tourO) : S.cut; cut.constant = cx > 13 ? 99 : cx; U.uCut.value = cx < 13 ? 1 : 0; explode(S.explode, S.tour ? st(.15, 1, tourO) : 0);
  document.body.classList.toggle('near', !S.tour && rig.goal.dist < rig.view('all').dist * (narrow ? .5 : .45)); U.uClosed.value = (1 - st(.12, .5, S.explode)) * (1 - st(12, -2, cx > 13 ? 13 : cx) * .85);
  const s = pose(ms); if (S.tour) { if (s.phase.id !== lastPhase) snd.step(s.phase.id); } else if (S.rate <= 2 && s.phase.id !== lastPhase) snd.step(s.phase.id); lastPhase = s.phase.id;
  lighting(ms, sunv); if (!S.tour) rig.tick(dt); rig.apply();
  // 阴影：有东西在动时逐帧更新，静止时隔半秒
  const close = S.tour && tourO > .5, busy = s.p < 2.6 || S.explode !== S.explodeGoal || Math.abs(S.cut - S.cutGoal) > .01 || S.tour || S.rate > 1; if (busy || t - lastShadow > 500 || shadowDirty > 0) { shadowDirty--; lastShadow = t; const d = sun.userData.dir, r = lerp(24, 46, S.explode) * (close ? .42 : 1), cy = close ? 7 : lerp(15, 22, S.explode); sun.target.position.set(close ? 2 : 0, cy, close ? -2 : 0); sun.position.copy(sun.target.position).addScaledVector(d, 90); const c = sun.shadow.camera; if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.near = 20; c.far = 170; c.updateProjectionMatrix(); } renderer.shadowMap.needsUpdate = true; }
  draw(); hud(ms, s); frames++; if (t - fpsT > 1000) { fps = frames * 1000 / (t - fpsT); frames = 0; fpsT = t; window.__fps = fps; if (!Q.has('keep') && document.visibilityState === 'visible') { slow = fps < 40 ? slow + 1 : 0; if (slow >= 3) { slow = 0; if (ao && qScale < 1) { ao = false; } qScale = Math.max(.6, qScale * .82); const tc = rig.touched; rig.touched = true; resize(); rig.touched = tc; } } }
}
function draw() {
  renderer.info.reset(); renderer.setRenderTarget(rtA); renderer.toneMapping = THREE.NoToneMapping; renderer.clear(); renderer.render(scene, camera); let src = rtA; if (ao) { gtao.render(renderer, rtB, rtA, 0, false); src = rtB; } renderer.toneMapping = TONE; renderer.toneMappingExposure = lerp(EXPO, EXPO * 1.15, night); out.render(renderer, null, src); window.__info = {tris: renderer.info.render.triangles, calls: renderer.info.render.calls};
}

// ------------------------------------------------------------ 字幕条、时刻
const pad = n => String(n).padStart(2, '0'); let hudKey = '';
const tell = e => e.kind === 'ye' ? `木人击钲，${ROBES[e.color]}木人举牌报${e.name}` : `${ROBES[e.color]}木人${DO[e.kind]}，报${e.name}`;
const ROBES = {绯: '绯衣', 紫: '紫衣', 绿: '绿衣'}, DO = {chu: '摇铃', ke: '击鼓', zheng: '扣钟', ye: '击钲'};
function hud(ms, s) {
  const d = new Date(ms), r = TM.reading(ms), w = TM.watch(ms), sec = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; if (sec !== hudKey) { hudKey = sec; $('shi').textContent = r.text; $('ke').textContent = r.ke ? r.keText : '初'; const live = isLive(); $('clk').textContent = sec; $('src').textContent = live ? '此刻' : S.tour ? '慢放中' : S.rate > 1 ? `快走 ${S.rate} 倍` : '已拨动'; $('gua').textContent = w && w.geng ? `夜漏 ${w.name}` : w ? `夜漏 ${w.name}` : ''; const nx = TM.upcoming(ms)[0], left = Math.ceil((nx.at - ms) / 1000), L = nx.list; $('nx').textContent = `${left >= 60 ? Math.floor(left / 60) + ' 分 ' : ''}${left % 60} 秒后`; $('nx2').textContent = L.map(tell).join('；'); $('dou').textContent = s.n + 1; if (S.tour) $('tclk').textContent = sec; }
  $('fill').style.transform = `scaleX(${s.i === 6 ? s.fill : 1})`; $('ph').textContent = s.phase.name; labels(); track(s);
}
let annT = 0; function announce(e) { $('ann').textContent = tell(e); $('ann').classList.add('on'); clearTimeout(annT); annT = setTimeout(() => $('ann').classList.remove('on'), 5200); }

// ------------------------------------------------------------ 引线标注
const svg = $('lines'), lab = $('labels'), LB = LABELS.map(id => { const p = PARTS[id], b = document.createElement('button'), ln = document.createElementNS('http://www.w3.org/2000/svg', 'path'), dt = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); b.textContent = p.n; b.className = 'lb'; b.onclick = () => pick(id); dt.setAttribute('r', 2.2); svg.append(ln, dt); lab.append(b); return {id, p, b, ln, dt, w: 0, v: new THREE.Vector3(), side: 0, y: 0}; });
const _v = new THREE.Vector3(), _n = new THREE.Vector3();
function worldAt(p, v) { const g = unit[p.unit]; v.set(...p.at); if (p.unit === 'sanchen' || p.unit === 'siyou') { v.addScaledVector(POLE, p.unit === 'sanchen' ? arm.sanchen.position.y : arm.siyou.position.y).add(unit.deck.position); } else if (g) v.add(g.position); return v; }
function labels() {
  const show = S.tour ? 0 : S.mode === 'cut' ? st(9, 3, S.cut) : st(.75, .97, S.explode), far = st(.62, .8, rig.cur.dist / rig.view(S.mode === 'cut' ? 'cut' : 'open').dist), on = show * far > .02 && !S.part; svg.style.opacity = lab.style.opacity = on ? show * far : 0; lab.style.pointerEvents = on ? 'auto' : 'none'; if (!on) { if (lab.dataset.off !== '1') { lab.dataset.off = '1'; lab.style.visibility = 'hidden'; } return; } if (lab.dataset.off !== '0') { lab.dataset.off = '0'; lab.style.visibility = 'visible'; }
  const bd = bounds(); const mset = narrow ? LABELS_M : null, L = [], R = [], pad0 = narrow ? 10 : 28, top = narrow ? 212 : 64, bot = H - ctlH - (narrow ? 14 : 46);
  for (const l of LB) { const skip = (mset && !mset.includes(l.id)) || (S.mode === 'cut' && ['walls', 'sanchen', 'siyou'].includes(l.id)); if (skip) { l.b.style.display = 'none'; l.ln.style.display = l.dt.style.display = 'none'; continue; } worldAt(l.p, l.v).project(camera); l.x = (l.v.x * .5 + .5) * W; l.yy = (-l.v.y * .5 + .5) * H; if (!l.w) { l.b.style.display = ''; l.w = l.b.offsetWidth; } if (!l.side) l.side = l.x < W * .5 ? -1 : 1; if (l.x < W * .44) l.side = -1; if (l.x > W * .56) l.side = 1; (l.side < 0 ? L : R).push(l); }
  const gap = narrow ? 30 : 34; for (const [A, sd] of [[L, -1], [R, 1]]) { A.sort((a, b) => a.yy - b.yy); const n = A.length; let y = -1e9; for (const l of A) { l.ty = Math.max(l.yy - 10, y + gap, top + (sd < 0 && !narrow ? 150 : 0)); y = l.ty; } let lim = bot; for (let i = n - 1; i >= 0; i--) { if (A[i].ty > lim) A[i].ty = lim; lim = A[i].ty - gap; }
    // 标注列贴着模型外缘，而不是贴着屏幕边
    const edge = sd < 0 ? bd[0] - 26 : bd[1] + 26; for (const l of A) { const bx = sd < 0 ? Math.max(pad0, edge - l.w) : Math.min(W - pad0 - l.w, edge), ex = sd < 0 ? bx + l.w + 6 : bx - 6, ey = l.ty + 10; l.b.style.display = ''; l.b.style.transform = `translate(${bx.toFixed(1)}px,${(l.ty - 12).toFixed(1)}px)`; const kx = sd < 0 ? Math.min(ex + 26, l.x) : Math.max(ex - 26, l.x); l.ln.style.display = l.dt.style.display = ''; l.ln.setAttribute('d', `M${ex.toFixed(1)} ${ey.toFixed(1)}H${kx.toFixed(1)}L${l.x.toFixed(1)} ${l.yy.toFixed(1)}`); l.dt.setAttribute('cx', l.x.toFixed(1)); l.dt.setAttribute('cy', l.yy.toFixed(1)); } }
}
// 模型在屏幕上的左右边界
function bounds() { let a = 1e9, b = -1e9; const add = (x, y, z) => { _n.set(x, y, z).project(camera); const s = (_n.x * .5 + .5) * W; a = Math.min(a, s); b = Math.max(b, s); }; for (const k of 'SENW') { if (S.mode === 'cut' && k === 'E') continue; const p = unit[k].position; for (const s of [-10.8, 10.8]) for (const y of [0, 20]) k === 'S' || k === 'N' ? add(p.x + (S.mode === 'cut' ? Math.min(s, 0) : s), y, p.z + (k === 'S' ? 10.8 : -10.8)) : add(p.x + (k === 'E' ? 10.8 : -10.8), y, p.z + s); } if (S.mode !== 'cut') { for (const z of [-12, 12]) add(12, 0, z); add(unit.muge.position.x - 5, 0, unit.muge.position.z + 4.4); } else add(0, 0, 17); return [a, b]; }
// 旅程里跟随的那只壶
function track(s) { const e = $('trk'); if (!S.tour || S.tour.u < 11 || S.tour.u > 50.5) { e.style.opacity = 0; return; } const j = s.n - S.tour.n0 + s.step, a = (-4 - j * 10) * D2R; _v.set(Math.cos(a) * 5.0, AX.y + Math.sin(a) * 5.0, AX.z + .3).project(camera); const x = (_v.x * .5 + .5) * W, y = (-_v.y * .5 + .5) * H; e.style.opacity = st(11, 12, S.tour.u) * (1 - st(49.5, 50.5, S.tour.u)); e.style.transform = `translate(${x}px,${y}px)`; }

// ------------------------------------------------------------ 点选
const ray = new THREE.Raycaster(), HL = new Map(); ray.params.Points = {};
function hitTest(x, y) { _v.set(x / W * 2 - 1, -(y / H) * 2 + 1, 0); ray.setFromCamera(_v, camera); const hs = ray.intersectObject(root, true); for (const h of hs) { if (h.object.userData.nopick || !h.object.userData.part || !h.object.visible) continue; const m = h.object.material; if (m.clippingPlanes && m.clippingPlanes.length && cut.distanceToPoint(h.point) < 0) continue; return h.object.userData.part; } return null; }
function glow(id) { for (const [m, o] of HL) m.material = o; HL.clear(); if (!id) return; root.traverse(m => { if (m.isMesh && m.userData.part === id && !m.material.isShaderMaterial) { const c = m.material.clone(); c.onBeforeCompile = m.material.onBeforeCompile; c.customProgramCacheKey = m.material.customProgramCacheKey; if (c.emissive) { c.emissive = new THREE.Color('#c8461f'); c.emissiveIntensity = ['hunxiang', 'walls', 'muge', 'deck', 'base', 'roof', 'floor2', 'digui'].includes(id) ? .06 : .2; } HL.set(m, m.material); m.material = c; } }); }
const imgs = window.__PLATES || {};
function pick(id, fly = true) {
  if (S.tour) return; S.part = id; glow(id); const p = id && PARTS[id]; document.body.classList.toggle('sel', !!id); if (!id) { S.shiftGoal = [...BASE]; return; }
  $('pn').textContent = p.n; $('pd').textContent = p.d; $('pq').textContent = p.q; $('pb').textContent = p.b; $('ps').textContent = p.size || ''; $('ps').hidden = !p.size; $('pg').textContent = p.g ? '复原推测：' + p.g : ''; $('pg').hidden = !p.g; if (id === 'wangtong' || id === 'siyou') $('pd').textContent = p.d + ` 现在它指着${aim}。`; $('pi').src = imgs[p.img] || `img/${p.img}.png`; $('pi').alt = `《新仪象法要》里的图：${p.n}`;
  $('panel').scrollTop = 0; S.shiftGoal = narrow ? [0, H * .17] : [170, BASE[1]]; if (fly) { worldAt(p, _v); const near = {roof: 46, walls: 52, base: 60, deck: 40, liuhe: 22, muge: 30, floor2: 44, stairs: 34, tianzhu: 40, hunxiang: 18, digui: 20, longzhu: 17, sanchen: 20, siyou: 20, shulun: 24, tianzhu4: 30, jilunzhou: 30}[id] || 11, inside = S.explode < .3 && S.mode !== 'cut' && !['roof', 'liuhe', 'sanchen', 'siyou', 'wangtong', 'longzhu', 'aoyun', 'shuifu', 'tiangu', 'deck', 'walls', 'base', 'muge', 'sichen', 'hunxiang', 'digui'].includes(id); if (!inside) { rig.touched = true; const az = p.unit === 'core' ? (S.mode === 'cut' && p.at[0] < 2 ? 70 : p.at[0] > 2 ? 20 : 40) : p.unit === 'lift' ? 112 : ['muge', 'jilun'].includes(p.unit) ? 14 : null; const c0 = near > 25 ? .7 : 1; rig.go({x: _v.x * c0, y: _v.y, z: _v.z * c0, dist: near * (narrow ? 1.5 : 1), ...(az === null ? {} : {az, el: 9})}, 3); } }
}

// ------------------------------------------------------------ 旅程
const say = u => { const c = Tour.SAY.find(q => u >= q[0] && u < q[1]); const e = $('cap'); if (!c) { e.classList.remove('on'); return; } if (e.dataset.k !== String(c[0])) { e.dataset.k = c[0]; $('cap1').textContent = c[2]; $('cap2').textContent = c[3]; } e.classList.add('on'); };
let before = null;
function startTour(u = 0) { pick(null); before = {off: now() - Date.now(), rate: S.rate}; S.explodeGoal = 0; S.explode = 0; S.cutGoal = S.cut = 99; S.mode = 'all'; paintBtns(); const ms = now(), {start, sec} = TM.songDay(ms), n = Math.floor(sec / TM.DOU) + 1; S.shift = [0, 0]; S.shiftGoal = [0, narrow ? 50 : 56]; S.tour = {u, trip: start + n * TM.DOU * 1000, n0: n, pause: false}; document.body.classList.add('tour'); lastPhase = -1; $('pause').textContent = '停'; }
function endTour() { S.tour = null; S.shiftGoal = [...BASE]; document.body.classList.remove('tour'); $('cap').classList.remove('on'); setClock(Date.now() + (before ? before.off : 0), before ? before.rate : 1); rig.touched = false; rig.go(rig.view('all')); }

// ------------------------------------------------------------ 控件
function setMode(m) { S.mode = m; rig.touched = false; if (m === 'cut') { S.explodeGoal = 0; S.cut = Math.min(S.cut, 13); S.cutGoal = .02; } else { S.cutGoal = 99; if (S.cut < 90) S.cut = Math.max(S.cut, 0); } $('sl').value = m === 'cut' ? 0 : S.explodeGoal * 1000; pick(null); rig.home(); paintBtns(); }
function paintBtns() { $('bcut').setAttribute('aria-pressed', S.mode === 'cut'); $('bfast').setAttribute('aria-pressed', S.rate > 1); $('bnow').hidden = isLive() || (S.rate === 1 && Math.abs(anchor.sim - anchor.real - (Date.now() - performance.now())) < 1500); $('blight').setAttribute('aria-pressed', dayMode === 'day'); $('sl').style.setProperty('--v', S.explodeGoal * 100 + '%'); }
$('sl').addEventListener('input', e => { const v = e.target.value / 1000; if (S.mode === 'cut') { S.mode = 'all'; S.cutGoal = 99; S.cut = 99; } S.explodeGoal = v; if (S.part) { pick(null); rig.touched = false; } rig.reframe(); paintBtns(); });
$('bcut').onclick = () => setMode(S.mode === 'cut' ? 'all' : 'cut'); $('btour').onclick = () => startTour(); $('bx').onclick = () => pick(null); $('stop').onclick = endTour; $('pause').onclick = () => { S.tour.pause = !S.tour.pause; $('pause').textContent = S.tour.pause ? '续' : '停'; };
$('bsnd').onclick = async () => { const on = await snd.toggle(); $('bsnd').setAttribute('aria-pressed', on); $('bsnd').textContent = on ? '声音 开' : '声音 关'; };
$('bnext').onclick = () => { const nx = TM.upcoming(now() + 6500, 1, e => e.kind !== 'ye')[0]; S.tour && endTour(); setClock(nx.at - 6000, 1); S.explodeGoal = 0; S.cutGoal = 99; if (S.mode === 'cut') { S.mode = 'all'; S.cut = 99; } $('sl').value = 0; pick(null); rig.touched = true; const kx = {chu: 1.9, zheng: -1.9}[nx.list[0].kind] || 0; rig.go({x: kx, y: kx ? 10.1 : 8.9, z: 8, az: kx * 2.6 || 5, el: 4, dist: (kx ? 12.5 : 16.5) * (narrow ? 1.7 : 1)}, 2.4); paintBtns(); };
$('bfast').onclick = () => { setClock(now(), S.rate > 1 ? 1 : 60); }; $('bnow').onclick = () => { setClock(Date.now(), 1); rig.touched = false; rig.home(); paintBtns(); }; $('blight').onclick = () => { dayMode = dayMode === 'day' ? 'auto' : 'day'; paintBtns(); };
$('bhome').onclick = () => { pick(null); rig.touched = false; rig.home(); }; $('babout').onclick = () => $('about').showModal(); $('aclose').onclick = () => $('about').close(); $('about').addEventListener('click', e => { if (e.target === $('about')) $('about').close(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { S.tour ? endTour() : pick(null); } if (e.key === ' ' && S.tour) { e.preventDefault(); $('pause').click(); } });
const ptr = new Map(); let moved = 0, pinch = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; });
canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) { if (!TOUCH && !S.tour && e.timeStamp - (canvas._h || 0) > 90) { canvas._h = e.timeStamp; const h = hitTest(e.clientX, e.clientY); canvas.style.cursor = h ? 'pointer' : 'grab'; const tp = $('tip'); if (h) { tp.textContent = PARTS[h].n; tp.style.transform = `translate(${e.clientX + 14}px,${e.clientY + 16}px)`; tp.style.opacity = 1; } else tp.style.opacity = 0; } return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (S.tour) return; moved += Math.abs(dx) + Math.abs(dy); const g = rig.goal; rig.k = 14; if (ptr.size === 1) { if (moved > 4) { rig.touched = true; if (e.buttons === 2 || e.shiftKey) pan(dx, dy); else { g.az -= dx * .28; g.el = cl(g.el + dy * .22, -6, 86); } } } else if (ptr.size === 2) { p[0] = e.clientX; p[1] = e.clientY; const [a, b] = [...ptr.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) g.dist = cl(g.dist * pinch / q, 2.2, 220); pinch = q; pan(dx * .5, dy * .5); rig.touched = true; } p[0] = e.clientX; p[1] = e.clientY; $('tip').style.opacity = 0; });
function pan(dx, dy) { const g = rig.goal, k = g.dist * Math.tan(camera.fov * D2R / 2) * 2 / H, a = g.az * D2R; g.x -= Math.cos(a) * dx * k; g.z += Math.sin(a) * dx * k; g.y = cl(g.y + dy * k, 0, 60); }
const up = e => { if (ptr.has(e.pointerId) && ptr.size === 1 && moved < 6 && e.type === 'pointerup' && !S.tour) { const h = hitTest(e.clientX, e.clientY); pick(h, !!h); } ptr.delete(e.pointerId); pinch = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('pointerleave', () => $('tip').style.opacity = 0);
canvas.addEventListener('wheel', e => { e.preventDefault(); if (S.tour) return; rig.touched = true; rig.k = 9; rig.goal.dist = cl(rig.goal.dist * Math.exp(e.deltaY * .0011), 2.2, 220); }, {passive: false});
function layoutUI() { document.body.classList.toggle('narrow', narrow); ctlH = $('ctl').offsetHeight; BASE = !narrow && W < 1181 ? [0, 46] : [0, 0]; if (!S.tour && !S.part) S.shiftGoal = [...BASE]; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); for (const l of LB) l.w = 0; }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tPrev = fpsT = performance.now(); frames = 0; slow = 0; lastMs = Math.max(lastMs, now() - 500); } });

// ------------------------------------------------------------ 开场
async function boot() {
  try { await document.fonts.load('40px "Zhuque Fangsong"', '子丑寅卯辰巳午未申酉戌亥初正刻更筹日入出待旦晓'); } catch { /* 字体没到也照常走 */ }
  addEventListener('resize', resize); resize(); rig.set(rig.goal); if (!REDUCE && !Q.has('keep')) { rig.cur.az -= 16; rig.cur.dist *= 1.12; } paintBtns();
  const hv = Q.get('v'); if (hv) { S.explode = S.explodeGoal = +(Q.get('e') || 0); if (hv === 'cut') { S.mode = 'cut'; S.cut = S.cutGoal = .02; } $('sl').value = S.explode * 1000; rig.home(); rig.set(rig.goal); paintBtns(); }
  // 用真正出图时的状态预编译（渲染到离屏、无色调映射），否则第一帧会卡住好几秒
  explode(S.explode, 0); pose(now()); lighting(now(), sunv); rig.apply(); renderer.setRenderTarget(rtA); renderer.toneMapping = THREE.NoToneMapping; await renderer.compileAsync(scene, camera).catch(() => {}); if (ao) { const e = new THREE.Scene(); e.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gtao.gtaoMaterial), new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gtao.pdMaterial)); renderer.setRenderTarget(rtB); await renderer.compileAsync(e, camera).catch(() => {}); }
  requestAnimationFrame(t => { tPrev = fpsT = t; frame(t); requestAnimationFrame(() => document.body.classList.add('ready')); });
}
window.__app = {S, rig, U, TM, Tour, startTour, endTour, setMode, pick, setClock, unit, core, jl, lift, scene, camera, renderer, now, snd, setHold: v => hold = v, night: v => { dayMode = v; }, tourTo(u) { if (!S.tour) startTour(); S.tour.u = u; S.tour.pause = true; }, explode(e) { S.explode = S.explodeGoal = e; $('sl').value = e * 1000; rig.touched = false; rig.home(); rig.set(rig.goal); }, cam(v) { rig.touched = true; rig.set({...rig.cur, ...v}); }};
boot();
