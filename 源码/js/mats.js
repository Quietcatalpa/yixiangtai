// 材质：全部贴图在载入时用噪声算出来，不引外部图片
import * as THREE from 'three';

export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// 可无缝平铺的值噪声
function noise(seed) {
  const r = rng(seed), P = new Float32Array(65536); for (let i = 0; i < 65536; i++) P[i] = r();
  return (x, y, px, py) => {
    let xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const m = (a, n) => ((a % n) + n) % n, x0 = m(xi, px), x1 = m(xi + 1, px), y0 = m(yi, py) * 257, y1 = m(yi + 1, py) * 257;
    const a = P[(x0 + y0) & 65535], b = P[(x1 + y0) & 65535], c = P[(x0 + y1) & 65535], d = P[(x1 + y1) & 65535];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}
const fbm = (n, x, y, px, py, o) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * n(x, y, px, py); t += a; a *= 0.5; x *= 2; y *= 2; px *= 2; py *= 2; } return s / t; };

// 由函数生成 {map, normalMap, roughnessMap}。f(u,v) 返回 [明度, 高度, 粗糙度]，可再给色偏
function texset(size, f, bump, {aniso = 8} = {}) {
  const S = size, col = new Uint8Array(S * S * 4), rgh = new Uint8Array(S * S * 4), nor = new Uint8Array(S * S * 4), h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const r = f(x / S, y / S), i = y * S + x, k = i * 4; h[i] = r[1];
    const c = r[0]; if (Array.isArray(c)) { col[k] = c[0] * 255; col[k + 1] = c[1] * 255; col[k + 2] = c[2] * 255; } else col[k] = col[k + 1] = col[k + 2] = Math.max(0, Math.min(255, c * 255));
    col[k + 3] = 255; rgh[k + 1] = Math.max(0, Math.min(255, r[2] * 255)); rgh[k + 2] = 255; rgh[k + 3] = 255;
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S]) * bump, dy = (h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x]) * bump, l = 1 / Math.hypot(dx, dy, 1), k = (y * S + x) * 4;
    nor[k] = (-dx * l * 0.5 + 0.5) * 255; nor[k + 1] = (-dy * l * 0.5 + 0.5) * 255; nor[k + 2] = (l * 0.5 + 0.5) * 255; nor[k + 3] = 255;
  }
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return {map: mk(col, true), normalMap: mk(nor), roughnessMap: mk(rgh)};
}

// 所有材质共用的着色补丁：
// 1) 室内环境光压暗（台身合拢时，里面不该被天光照得一样亮）
// 2) 剖面：被切开的壳，背面涂成平的剖面色，像工程图的剖切面
export const U = {
  uClosed: {value: 1}, uBox: {value: new THREE.Vector4(0, 10, 0, 0)}, uCut: {value: 0}, uCutCol: {value: new THREE.Color('#b8452f').convertSRGBToLinear()},
  uHot: {value: 0}, uTime: {value: 0}, uFade: {value: 1},
};
export function patch(m, {shell = false} = {}) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, {uClosed: U.uClosed, uCut: U.uCut, uCutCol: U.uCutCol});
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wpp = vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nwpp = instanceMatrix*wpp;\n#endif\nvWP = (modelMatrix*wpp).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uClosed,uCut; uniform vec3 uCutCol;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        {
          // 台身内部的一个收分方盒，越往里天光越弱；南面当心间是敞开的
          float hw = 10.3 - 0.05*vWP.y;
          vec3 q = vec3(hw-abs(vWP.x), min(vWP.y+1.0, 19.6-vWP.y), hw-abs(vWP.z));
          float d = min(min(q.x,q.y),q.z);
          float open = exp(-max(hw-vWP.z,0.0)*0.16)*smoothstep(5.5,2.0,abs(vWP.x));
          float occ = smoothstep(-0.05,1.6,d)*(1.0-0.55*open)*uClosed;
          float k = mix(1.0, 0.27, occ);
          reflectedLight.indirectDiffuse *= k; reflectedLight.indirectSpecular *= mix(1.0,k,0.8);
        }`);
    if (shell) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif(uCut>0.5 && !gl_FrontFacing) gl_FragColor = vec4(uCutCol,1.0);');
  };
  m.customProgramCacheKey = () => shell ? 'shell' : 'in';
  return m;
}

export function makeMaterials(plane, aniso) {
  const n1 = noise(11), n2 = noise(23), T = {};
  // 木：沿 v 方向的长纤维，带年轮波纹和细裂
  const wood = (u, v, k) => {
    const warp = fbm(n1, u * 4, v * 2, 4, 2, 3) * 0.55;
    const ringv = Math.sin((u * 9 + warp * 7) * Math.PI * 2) * 0.5 + 0.5, fib = fbm(n2, u * 128, v * 4, 128, 4, 3), pore = n1(u * 256, v * 12, 256, 12), big = fbm(n2, u * 3, v * 3, 3, 3, 3);
    const crack = Math.pow(Math.max(0, n2(u * 40, v * 2, 40, 2) - 0.86) * 7, 2);
    return [0.66 + 0.085 * ringv * k + 0.20 * fib + 0.14 * (big - 0.5) - 0.1 * (pore > 0.8) - 0.3 * crack, 0.35 * fib + 0.12 * ringv + 0.2 * pore - 0.8 * crack, 0.60 + 0.25 * (1 - fib)];
  };
  T.wood = texset(512, (u, v) => wood(u, v, 1), 1.5, {aniso});
  T.paint = texset(512, (u, v) => { const f = fbm(n2, u * 90, v * 4, 90, 4, 3), b = fbm(n1, u * 4, v * 4, 4, 4, 5), w = Math.max(0, fbm(n1, u * 24, v * 10, 24, 10, 4) - 0.62) * 1.5; return [0.84 + 0.13 * (b - 0.5) * 2 + 0.07 * f - w * 0.30, 0.3 * f + 0.2 * b - w * 0.8, 0.50 + 0.22 * b + w * 0.5]; }, 1.1, {aniso});
  T.metal = texset(512, (u, v) => { const b = fbm(n1, u * 5, v * 5, 5, 5, 6), s = fbm(n2, u * 60, v * 60, 60, 60, 2), g = Math.max(0, Math.min(1, (b - 0.50) * 4.5)); return [[0.92 - 0.34 * g + 0.10 * (s - 0.5), 0.92 - 0.17 * g + 0.10 * (s - 0.5), 0.92 - 0.05 * g], 0.4 * s + 0.5 * b, 0.62 + 0.38 * g + 0.2 * (s - 0.5)]; }, 0.7, {aniso});
  T.iron = texset(256, (u, v) => { const b = fbm(n1, u * 6, v * 6, 6, 6, 5), s = fbm(n2, u * 50, v * 50, 50, 50, 2); return [0.75 + 0.35 * (b - 0.5) + 0.2 * (s - 0.5), s * 0.8 + b * 0.4, 0.75 + 0.3 * (b - 0.5)]; }, 1.1, {aniso});
  T.stone = texset(512, (u, v) => { const b = fbm(n1, u * 6, v * 6, 6, 6, 6), s = fbm(n2, u * 90, v * 90, 90, 90, 2); return [0.80 + 0.24 * (b - 0.5) + 0.16 * (s - 0.5), s * 0.5 + b * 0.6, 0.85]; }, 0.9, {aniso});
  T.cloth = texset(256, (u, v) => { const w = (Math.sin(u * 402.12) * Math.sin(v * 402.12)) * 0.5 + 0.5, b = fbm(n1, u * 5, v * 3, 5, 3, 4); return [0.88 + 0.12 * (b - 0.5) + 0.05 * w, w * 0.5 + b, 0.9]; }, 0.6, {aniso});

  const std = (t, o, opt) => patch(new THREE.MeshStandardMaterial({...(t ? T[t] : {}), vertexColors: true, ...o}), opt);
  const cl = {side: THREE.DoubleSide, clippingPlanes: [plane], clipShadows: true, shadowSide: THREE.DoubleSide}, sh = {shell: true};
  const M = {
    // 台身（会被剖开）
    red: std('paint', {color: '#7c3022', ...cl}, sh), frame: std('wood', {color: '#a8794e', ...cl}, sh), deck: std('wood', {color: '#a58d70', ...cl}, sh),
    board: std('wood', {color: '#978670', ...cl}, sh), lacq: std('paint', {color: '#23262a', roughness: 0.62, ...cl}, sh), base: std('stone', {color: '#b9b4a8', ...cl}, sh),
    // 机件（不剖）
    wood: std('wood', {color: '#b8946a'}), oak: std('wood', {color: '#8d6e4f'}), dark: std('wood', {color: '#5b4635'}),
    black: std('paint', {color: '#33302d', roughness: 0.42}), iron: std('iron', {color: '#4b4a4a', metalness: 0.85, roughness: 0.72}),
    bronze: std('metal', {color: '#a87c50', metalness: 0.88, roughness: 0.55}), gilt: std('metal', {color: '#cda262', metalness: 0.92, roughness: 0.42}),
    redin: std('paint', {color: '#823424'}), tile: std('stone', {color: '#5b6467', roughness: 0.7}), plaster: std('stone', {color: '#e6dfcf'}),
    cloth: std('cloth', {color: '#ffffff', roughness: 1}), skin: std(null, {color: '#d9b08c', roughness: 0.7}), hat: std('cloth', {color: '#1b1b1d', roughness: 0.8}),
    stone: std('stone', {color: '#b9b4a8'}),
  };
  for (const k of ['wood', 'oak', 'dark', 'red', 'redin', 'frame', 'deck', 'board']) M[k].normalScale.set(0.9, 0.9);
  for (const k of ['black']) M[k].normalScale.set(0.3, 0.3);
  // 龙鳞：叠瓦状的鳞片法线
  T.scale = texset(256, (u, v) => { let h = 0, e = 0; for (let r = -1; r <= 1; r++) { const row = Math.floor(v * 8) + r, cx = ((u * 6 + (row & 1) * 0.5) % 1 + 1) % 1 - 0.5, cy = v * 8 - row, d = Math.hypot(cx * 1.15, (cy - 0.1) * 0.62); if (cy > 0 && d < 0.62) { const q = (1 - d / 0.62) * 0.5 + 0.55 * cy; if (q > h) { h = q; e = d / 0.62; } } } return [0.95 - 0.45 * Math.pow(e, 5), h, 0.7 + 0.3 * e]; }, 3.2, {aniso});
  M.scale = std('scale', {color: '#a87c50', metalness: 0.86, roughness: 0.52});
  // 木阁：和机件同色，但会被剖面切开
  M.pav = {}; for (const k of ['dark', 'redin', 'gilt', 'plaster', 'tile', 'iron']) { const c = M[k].clone(); Object.assign(c, cl); M.pav[k] = patch(c, sh); }
  M.water = patch(new THREE.MeshPhysicalMaterial({color: '#5f8f8a', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.80, envMapIntensity: 1.5, depthWrite: true}));
  return {M, T};
}

// 水流：透明管，纹理沿流向滚动
export function flowMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {uTime: U.uTime, uA: {value: 1}, uSpeed: {value: 1.6}, uLight: {value: new THREE.Color(1, 1, 1)}},
    vertexShader: 'varying vec2 vUv; varying vec3 vN,vV; void main(){vUv=uv; vec4 p=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec2 vUv; varying vec3 vN,vV; uniform float uTime,uA,uSpeed; uniform vec3 uLight;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float s=n(vec2(vUv.x*9.0,vUv.y*7.0-uTime*uSpeed*5.0))*0.6+n(vec2(vUv.x*22.0,vUv.y*18.0-uTime*uSpeed*11.0))*0.4;
        float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.5); vec3 c=mix(vec3(0.36,0.52,0.52),vec3(0.93,0.98,0.98),smoothstep(0.45,0.8,s)*0.75+f*0.35);
        gl_FragColor=vec4(c*uLight, uA*(0.42+0.35*f+0.3*smoothstep(0.5,0.8,s))); #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace('; #include', ';\n#include'),
  });
}

// 白鹤板壁：黑漆地上画白鹤，照《新仪象法要》首图的样子（两列四行一扇）
export function craneTexture(aniso) {
  const c = document.createElement('canvas'), W = 1024, H = 1024; c.width = W; c.height = H; const g = c.getContext('2d'), R = rng(5);
  g.fillStyle = '#23272a'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},${R() * 0.035})`; g.fillRect(R() * W, R() * H, 1 + R() * 2, 20 + R() * 120); }
  const feather = (x, y, a, l, w, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, -w * 0.5); g.quadraticCurveTo(l * 0.6, -w * 0.9, l, 0); g.quadraticCurveTo(l * 0.6, w * 0.6, 0, w * 0.5); g.fill(); g.restore(); };
  const crane = (cx, cy, s, flip, pose) => {
    g.save(); g.translate(cx, cy); g.scale(flip * s, s); g.rotate(pose * 0.16);
    const W1 = '#ece7da', W2 = '#d8d2c2', K = '#3a3f42';
    // 腿
    g.strokeStyle = '#8d8a80'; g.lineWidth = 2.2; g.lineCap = 'round'; for (const o of [0, 4]) { g.beginPath(); g.moveTo(-30, 5 + o); g.quadraticCurveTo(-58, 12 + o, -92, 12 + o * 1.8); g.stroke(); }
    // 远侧翅
    for (let i = 0; i < 9; i++) feather(6 - i * 2.2, -4, -1.05 - i * 0.13, 74 - i * 3.2, 10, i < 4 ? K : W2);
    for (let i = 0; i < 6; i++) feather(6 - i * 2, -4, -1.0 - i * 0.18, 42 - i * 2, 11, W2);
    // 尾、身
    for (let i = 0; i < 5; i++) feather(-24, 2, Math.PI - 0.22 + i * 0.12, 26, 7, K);
    g.fillStyle = W1; g.beginPath(); g.ellipse(0, 1, 32, 12.5, 0.06, 0, 7); g.fill();
    // 颈
    g.strokeStyle = W1; g.lineWidth = 8.5; g.beginPath(); g.moveTo(24, -3); g.bezierCurveTo(42, -10, 44, -26, 66, -27); g.stroke();
    g.strokeStyle = K; g.lineWidth = 5; g.beginPath(); g.moveTo(37, -9); g.bezierCurveTo(44, -17, 48, -25, 62, -27); g.stroke();
    g.fillStyle = W1; g.beginPath(); g.ellipse(70, -28, 8.5, 5.4, 0.1, 0, 7); g.fill(); g.fillStyle = '#b23a26'; g.beginPath(); g.ellipse(70, -32, 5, 2.6, 0.1, 0, 7); g.fill();
    g.fillStyle = '#a79f86'; g.beginPath(); g.moveTo(77, -30); g.lineTo(98, -26); g.lineTo(77, -25.5); g.fill();
    // 近侧翅
    for (let i = 0; i < 10; i++) feather(4 - i * 2.6, 3, 1.22 + i * 0.12, 78 - i * 3.4, 11, i < 4 ? K : W1);
    for (let i = 0; i < 7; i++) feather(6 - i * 2.6, 2, 1.15 + i * 0.16, 44 - i * 2, 12, W1);
    g.restore();
  };
  for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) crane(256 + k * 512 + (R() - 0.5) * 40, 128 + r * 256 + (R() - 0.5) * 16, 1.42 + R() * 0.1, (r + k) % 2 ? -1 : 1, (R() - 0.5) * 2);
  // 旧化
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(35,39,42,${0.2 + R() * 0.4})`; g.fillRect(R() * W, R() * H, R() * 3, R() * 9); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
}

// 浑象球面：黑漆底、二十八宿经线、赤道、黄道、银河
export function globeTexture(aniso) {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#1b2430'; g.fillRect(0, 0, W, H);
  const n = noise(77), D = Math.PI / 180, im = g.getImageData(0, 0, W, H), d = im.data;
  const gp = [Math.cos(27.13 * D) * Math.cos(192.86 * D), Math.cos(27.13 * D) * Math.sin(192.86 * D), Math.sin(27.13 * D)];
  for (let y = 0; y < H; y++) { const dec = (90 - y / H * 180) * D; for (let x = 0; x < W; x++) { const ra = x / W * 2 * Math.PI, b = Math.asin(Math.cos(dec) * Math.cos(ra) * gp[0] + Math.cos(dec) * Math.sin(ra) * gp[1] + Math.sin(dec) * gp[2]) / D; const f = fbm(n, x / 32, y / 32, 64, 32, 5), m = Math.exp(-Math.pow((b + (f - 0.5) * 14) / 9, 2)) * (0.35 + 0.9 * f), k = (y * W + x) * 4, v = (f - 0.5) * 8; d[k] += m * 92 + v; d[k + 1] += m * 96 + v; d[k + 2] += m * 92 + v; } }
  g.putImageData(im, 0, 0);
  const X = ra => ra / 360 * W, Y = dec => (90 - dec) / 180 * H; g.strokeStyle = 'rgba(196,160,96,.62)'; g.lineWidth = 1.6;
  for (const ra of [201.3, 213.2, 222.7, 239.7, 245.3, 253, 271.5, 281.4, 305.3, 311.9, 322.9, 331.4, 346.2, 3.3, 11.8, 28.7, 40.9, 56.2, 67.2, 83.8, 83, 95.7, 127.9, 129.4, 141.9, 147.9, 165, 184]) { g.beginPath(); g.moveTo(X(ra), Y(70)); g.lineTo(X(ra), Y(-55)); g.stroke(); }
  for (const dec of [55.2, -55.2]) { g.beginPath(); g.moveTo(0, Y(dec)); g.lineTo(W, Y(dec)); g.stroke(); }
  g.lineWidth = 5; g.strokeStyle = '#b8412c'; g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.stroke();
  g.strokeStyle = '#d9b45e'; g.beginPath(); for (let l = 0; l <= 360; l += 2) { const L = l * D, ra = (Math.atan2(Math.cos(23.44 * D) * Math.sin(L), Math.cos(L)) / D + 360) % 360, dec = Math.asin(Math.sin(23.44 * D) * Math.sin(L)) / D; if (l === 360) g.lineTo(W, Y(0)); else l ? g.lineTo(X(ra), Y(dec)) : g.moveTo(0, Y(0)); } g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.wrapS = THREE.RepeatWrapping; return t;
}
