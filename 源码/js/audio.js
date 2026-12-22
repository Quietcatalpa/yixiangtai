// 声音全部现场合成：水声、机括声、鼓、铃、钟、钲。默认关
export class Sound {
  constructor() { this.on = false; }
  async toggle() { if (!this.ctx) this.boot(); this.on = !this.on; if (this.on) await this.ctx.resume(); this.master.gain.setTargetAtTime(this.on ? 0.8 : 0, this.ctx.currentTime, 0.15); return this.on; }
  boot() {
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), m = this.master = c.createGain(); m.gain.value = 0; const lim = c.createDynamicsCompressor(); m.connect(lim); lim.connect(c.destination);
    const n = c.sampleRate * 3, buf = this.noise = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // 短混响：木楼里的回声
    const L = c.sampleRate * 1.6 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const e = ir.getChannelData(k); for (let i = 0; i < L; i++) e[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2) * 0.5; } const rv = this.rv = c.createConvolver(); rv.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.35; rv.connect(rg); rg.connect(m);
    // 流水：两条带通噪声，轻微起伏，加零碎的滴落
    const wg = this.water = c.createGain(); wg.gain.value = 0.05; wg.connect(m); for (const [f, q, g] of [[620, 0.7, 0.7], [1900, 1.1, 0.35], [3600, 2, 0.12]]) { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = 0.8 + Math.random() * 0.3; const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const a = c.createGain(); a.gain.value = g; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.23 + Math.random() * 0.5; lg.gain.value = f * 0.18; lfo.connect(lg); lg.connect(b.frequency); lfo.start(); s.connect(b); b.connect(a); a.connect(wg); s.start(); }
    const drip = () => { if (this.on) this.ping(700 + Math.random() * 900, 0.05, 0.018 * Math.random(), 1.6); setTimeout(drip, 90 + Math.random() * 420); }; drip();
  }
  out(g) { g.connect(this.master); g.connect(this.rv); }
  ping(f, dur, vol, slide = 1, type = 'sine', t = this.ctx.currentTime) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.002); g.gain.exponentialRampToValueAtTime(1e-4, t + dur); o.connect(g); this.out(g); o.start(t); o.stop(t + dur + 0.05); }
  hit(f, q, dur, vol, t) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(1e-4, t + dur); s.connect(b); b.connect(g); this.out(g); s.start(t, Math.random() * 2, dur + 0.05); }
  live() { return this.on && this.ctx; }
  step(id) { if (!this.live()) return; const t = this.ctx.currentTime; if (id === 'hit') { this.hit(2400, 6, 0.05, 0.5, t); this.ping(1250, 0.09, 0.03, 1, 'sine', t); } if (id === 'pull') for (let i = 0; i < 4; i++) this.hit(4200 + i * 300, 12, 0.03, 0.12, t + i * 0.05); if (id === 'lock') { this.hit(420, 3, 0.16, 1.5, t); this.hit(1100, 5, 0.07, 0.6, t); this.ping(118, 0.22, 0.28, 0.8, 'sine', t); } if (id === 'back') this.hit(900, 5, 0.06, 0.4, t); if (id === 'step') this.hit(300, 1.2, 0.5, 0.22, t); }
  chime(kind) { if (!this.live()) return; const t = this.ctx.currentTime;
    if (kind === 'ke') { this.ping(150, 0.7, 0.75, 0.62, 'sine', t); this.ping(232, 0.35, 0.2, 0.8, 'sine', t); this.hit(700, 1, 0.07, 0.8, t); }
    if (kind === 'zheng') for (const [r, a, d] of [[0.5, 0.18, 6], [1, 0.26, 5], [1.19, 0.15, 3.6], [1.56, 0.12, 2.6], [2.0, 0.14, 2.4], [2.66, 0.07, 1.5], [3.76, 0.04, 0.9]]) this.ping(392 * r, d, a, 1, 'sine', t);
    if (kind === 'chu') for (let i = 0; i < 17; i++) for (const [r, a] of [[1, 0.05], [2.41, 0.035], [3.9, 0.02]]) this.ping(2350 * r * (1 + (i % 2) * 0.004), 0.5, a * (0.7 + 0.3 * Math.random()), 1, 'sine', t + i * 0.165 + Math.random() * 0.015);
    if (kind === 'ye') for (const [r, a, d] of [[1, 0.16, 2.2], [1.48, 0.14, 1.8], [2.09, 0.12, 1.5], [2.56, 0.09, 1.1], [3.39, 0.07, 0.8], [4.08, 0.05, 0.6]]) this.ping(620 * r, d, a, 0.985, 'triangle', t); }
}
