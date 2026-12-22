// 时间引擎：把系统时间换成宋代的时、刻、更、筹，并排出一昼夜所有木人动作。
// 依据见 考据.md「计时：一刻、一斗」。所有函数都是纯函数，不读系统时钟。
export const SHI = '子丑寅卯辰巳午未申酉戌亥';
export const NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
export const KE = 864, DOU = 24, SHICHEN = 7200;      // 秒
export const LAT = 34.8;                              // 开封
const H = 3600, D2R = Math.PI / 180;

// 当天 0 点（本地钟面时）
export const midnight = ms => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
// 从子初（前一晚 23:00）起算的“日内秒”，0 <= s < 86400；day 是它所属宋日的子初时刻
export function songDay(ms) {
  const d = new Date(ms), s = d.getHours() * H + d.getMinutes() * 60 + d.getSeconds() + (d.getMilliseconds() + ms - Math.floor(ms)) / 1000;
  const sec = (s + H) % 86400;
  return {sec, start: Math.round(ms - sec * 1000)};   // 取整：ms 带小数时，同一天必须得到同一个值
}

// 太阳位置（低精度，约 0.01 度）
export function sun(ms) {
  const n = ms / 86400000 + 2440587.5 - 2451545.0, g = (357.529 + 0.98560028 * n) * D2R, q = 280.459 + 0.98564736 * n;
  const lam = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * D2R, e = 23.439 * D2R;
  return {lam, ra: Math.atan2(Math.cos(e) * Math.sin(lam), Math.cos(lam)), dec: Math.asin(Math.sin(e) * Math.sin(lam))};
}
// 日出日入（钟面当平太阳时，关于正午对称），返回距当天 0 点的秒
export function daylight(ms) {
  const {dec} = sun(midnight(ms) + 12 * H * 1000), c = (Math.sin(-0.833 * D2R) - Math.sin(LAT * D2R) * Math.sin(dec)) / (Math.cos(LAT * D2R) * Math.cos(dec));
  const h = Math.acos(Math.max(-1, Math.min(1, c))) / D2R / 15 * H;
  return {rise: 12 * H - h, set: 12 * H + h, dec};
}

const up = s => Math.ceil(s / DOU - 1e-9) * DOU;      // 夜漏时刻落到下一斗

// 一个宋日（子初起 86400 秒）里的全部事件，按时间排序
// kind: chu 时初摇铃 / ke 刻击鼓 / zheng 时正扣钟 / ye 夜漏击钲
export function schedule(dayStart) {
  const ev = [];
  for (let i = 0; i < 12; i++) {
    const t = i * SHICHEN;
    ev.push({t, kind: 'chu', shi: i, name: SHI[i] + '初', color: '绯'});
    ev.push({t: t + 3600, kind: 'zheng', shi: i, name: SHI[i] + '正', color: '紫'});
    for (let k = 1; k <= 8; k++) ev.push({t: t + k * KE, kind: 'ke', shi: i, k, name: SHI[i] + '时' + NUM[k] + '刻', color: '绿'});
  }
  for (const e of night(dayStart)) ev.push(e);
  return ev.sort((a, b) => a.t - b.t || (a.kind === 'ye') - (b.kind === 'ye'));
}

// 夜漏：日入 → 昏 → 五更二十五筹 → 待旦十刻 → 晓 → 日出
// 宋日从 23:00 起，夜被切成两段：清晨段属于前一晚，傍晚段属于当晚
export function night(dayStart) {
  const m0 = dayStart + H * 1000, out = [];           // 当天 0 点
  const one = (setSec, riseSec) => {                  // 都以 dayStart 为 0
    const hun = setSec + 2.5 * KE, xiao = riseSec - 2.5 * KE, dan = xiao - 10 * KE, step = (dan - hun) / 25;
    const a = [{t: setSec, name: '日入', color: '绯'}];
    for (let i = 0; i < 25; i++) {
      const g = Math.floor(i / 5), c = i % 5;
      a.push({t: hun + i * step, name: NUM[g + 1] + '更' + (c ? NUM[c + 1] + '筹' : '初筹'), geng: g + 1, chou: c + 1, color: c ? '绿' : '绯', hun: i === 0});
    }
    for (let i = 0; i < 10; i++) a.push({t: dan + i * KE, name: i ? '待旦' + NUM[i + 1] + '刻' : '待旦', dan: i + 1, color: '绿'});
    a.push({t: xiao, name: '晓', color: '绿'}, {t: riseSec, name: '日出', color: '绯'});
    return a.map(e => ({...e, kind: 'ye', t: up(e.t)}));
  };
  const y = daylight(m0 - 12 * H * 1000), d = daylight(m0 + 12 * H * 1000), n = daylight(m0 + 36 * H * 1000);
  for (const e of [...one(y.set - 86400 + H, d.rise + H), ...one(d.set + H, n.rise + 86400 + H)]) if (e.t >= 0 && e.t < 86400) out.push(e);
  return out;
}

// 现在是什么时候
export function reading(ms) {
  const {sec, start} = songDay(ms), i = Math.floor(sec / SHICHEN), r = sec - i * SHICHEN, k = Math.floor(r / KE);
  return {sec, start, shi: i, half: r < 3600 ? '初' : '正', ke: k, into: r - k * KE,
    text: SHI[i] + (r < 3600 ? '初' : '正'), keText: k ? NUM[k] + '刻' : '初刻'};
}

// 夜里的更筹；白天返回 null
export function watch(ms) {
  const {sec, start} = songDay(ms);
  const all = [...night(start - 86400000).map(e => ({...e, t: e.t - 86400})), ...night(start), ...night(start + 86400000).map(e => ({...e, t: e.t + 86400}))];
  let cur = null;
  for (const e of all) if (e.t <= sec) cur = e;
  return cur && cur.name !== '日出' ? cur : null;
}

const cache = new Map();
export function day(start) {
  if (!cache.has(start)) { if (cache.size > 8) cache.clear(); cache.set(start, schedule(start)); }
  return cache.get(start);
}
// 时刻 ms 之后的下 n 批事件（同一刻的合成一批）
export function upcoming(ms, n = 1, filter = null) {
  const {sec, start} = songDay(ms), out = [];
  for (let d = 0; d < 3 && out.length < n; d++) {
    const s0 = songDay(start + d * 86400000 + 1000).start;
    for (const e of day(s0)) {
      const at = s0 + e.t * 1000;
      if (at <= ms || (filter && !filter(e))) continue;
      const last = out[out.length - 1];
      if (last && last.at === at) last.list.push(e);
      else if (out.length < n) out.push({at, list: [e]});
      else break;
    }
  }
  return out;
}
// (a, b] 之间触发的事件
export function between(a, b) {
  const out = [];
  if (b <= a) return out;
  for (let s = songDay(a).start; s <= b; ) {
    for (const e of day(s)) { const at = s + e.t * 1000; if (at > a && at <= b) out.push({...e, at}); }
    s = songDay(s + 86400000 + 1000).start;
  }
  return out;
}
// 每种木人上一次动作是什么时候（给姿态用：姿态只取决于时间，不会漏）
export function lastOf(ms) {
  const {sec, start} = songDay(ms), r = {};
  for (const e of day(start)) if (e.t <= sec) r[e.kind] = {...e, ago: sec - e.t};
  return r;
}
export const ACT = {chu: '摇铃', ke: '击鼓', zheng: '扣钟', ye: '击钲'};
