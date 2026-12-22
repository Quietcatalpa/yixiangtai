// 逻辑自检：node 源码/test.mjs
import assert from 'node:assert';
import * as T from './js/time.js';
import {Escapement, PHASES, DUR} from './js/mech.js';
const at = (h, m, s = 0) => new Date(2026, 11, 22, h, m, s).getTime();
const say = ms => { const r = T.reading(ms); return r.text + ' ' + r.keText; };
// 手算的对照：子初 23:00，子正 0:00，每刻 14 分 24 秒从时初起数
for (const [h, m, s, want] of [[23, 0, 0, '子初 初刻'], [0, 0, 0, '子正 四刻'], [0, 59, 59, '子正 八刻'], [1, 0, 0, '丑初 初刻'], [11, 14, 24, '午初 一刻'], [11, 14, 23, '午初 初刻'], [12, 0, 0, '午正 四刻'], [16, 5, 0, '申正 四刻'], [16, 12, 0, '申正 五刻'], [22, 59, 59, '亥正 八刻']])
  assert.equal(say(at(h, m, s)), want, `${h}:${m}`);
const S = T.songDay(at(12, 0)).start, ev = T.schedule(S), cnt = k => ev.filter(e => e.kind === k).length;
console.log('一昼夜事件：时初', cnt('chu'), '时正', cnt('zheng'), '刻', cnt('ke'), '夜漏', cnt('ye'), '共', ev.length);
assert.deepEqual([cnt('chu'), cnt('zheng'), cnt('ke')], [12, 12, 96]);
assert(ev.every(e => e.t % 24 === 0), '所有事件都落在整斗上');
const d = T.daylight(at(12, 0)), f = s => `${s / 3600 | 0}:${String((s / 60 | 0) % 60).padStart(2, '0')}`;
console.log('开封 12-22 日出', f(d.rise), '日入', f(d.set), '夜长（刻）', ((86400 - d.set + d.rise) / 864).toFixed(1));
// 一整天不同帧率、不同倍速跑过去，事件一个不漏、一个不重
for (const [rate, fps] of [[1, 5], [60, 60], [600, 30], [7200, 24]]) {
  let t = S - 1, got = [], end = S + 86400000 - 1; const dt = rate * 1000 / fps;
  while (t < end) { const b = Math.min(end, t + dt); got.push(...T.between(t, b)); t = b; }
  assert.deepEqual(got.map(e => e.name + e.kind), ev.map(e => e.name + e.kind), `倍速 ${rate}`);
  console.log(`倍速 ${rate}×：触发 ${got.length} 次，与时刻表逐条一致`);
}
// 四季都查一遍跨日
for (let k = 0; k < 366; k++) { const s = T.songDay(new Date(2026, 0, 1 + k, 12).getTime()).start, y = T.schedule(s).filter(e => e.kind === 'ye').length; assert(y >= 37 && y <= 40, `${k} 天夜漏 ${y}`); }
// 擒纵：连续、单向、每斗恰好一格、每次都走全七步
const E = new Escapement(); let last = null, steps = 0, seen = new Set(), maxBack = 0, maxJump = 0;
for (let t = S; t < S + 24 * 40 * 1000; t += 4) {
  const s = E.at(t); seen.add(s.n + s.phase.id);
  for (const k of ['tilt', 'fork', 'tongue', 'beam', 'step', 'fill']) assert(Number.isFinite(s[k]), k);
  if (last) { maxBack = Math.max(maxBack, last.turn - s.turn); maxJump = Math.max(maxJump, s.turn - last.turn, Math.abs(s.beam - last.beam)); if (s.n > last.n) steps++; }
  last = {turn: s.turn, n: s.n, beam: s.beam};
}
assert.equal(steps, 39); assert.equal(seen.size, 40 * 7);
console.log('擒纵 40 斗：走', steps + 1, '格，七步齐全；最大回弹', (maxBack * 10).toFixed(3), '度/4ms，单帧最大跳变', maxJump.toFixed(3));
// 夏令时、闰日之类的边界由本地日历处理；这里只确认取整
assert.equal(E.at(at(12, 0, 0)).n, 13 * 150);
console.log('全部通过');
// 回归：毫秒带小数时，同一宋日的起点必须是同一个值（否则每帧重做木人牌面）
{ const a = T.songDay(at(10, 5, 12) + 0.123).start, b = T.songDay(at(10, 5, 13) + 0.777).start; assert.equal(a, b); console.log('宋日起点稳定'); }
