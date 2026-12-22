// 擒纵状态机。输入只有时间；输出是每个零件此刻的位置。
// 一斗 24 秒：前 DUR 秒是放行一辐的七步动作，其余时间在受水。
import {songDay, DOU} from './time.js';

export const N = 36, STEP = 2 * Math.PI / N;
// 每步的结束时刻（秒，从壶满算起）
export const PHASES = [
  {id: 'fork',  end: 0.36, name: '格叉落',   text: '壶满了。格叉托不住它，壶头往下一沉。'},
  {id: 'hit',   end: 0.62, name: '拨牙击关舌', text: '壶侧的铁拨牙滑脱格叉，敲在关舌上。'},
  {id: 'pull',  end: 0.98, name: '天条掣，天衡起', text: '关舌往下拽天条，天衡另一头抬起来。'},
  {id: 'step',  end: 1.52, name: '枢轮过一辐', text: '天关和左天锁让开，满壶的重量把枢轮压过一格。'},
  {id: 'lock',  end: 1.70, name: '左天锁拒次辐', text: '左天锁落回，正好挡住下一根辐。'},
  {id: 'back',  end: 2.30, name: '右天锁止回', text: '枢轮想往回弹，被右天锁顶住。'},
  {id: 'fill',  end: DOU,  name: '受水',     text: '下一只空壶停在渴乌口下，重新接水。'},
];
export const DUR = 2.30;
const cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const ein = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x; };
const ring = (t, f, d) => t < 0 ? 0 : Math.exp(-d * t) * Math.cos(f * t);

export class Escapement {
  constructor() { this.log = null; this.s = {}; }
  // ms：毫秒时间戳。返回状态对象（复用同一个）
  at(ms) {
    const {sec, start} = songDay(ms), n = Math.floor(sec / DOU), p = sec - n * DOU, s = this.s;
    let i = 0; while (p >= PHASES[i].end && i < PHASES.length - 1) i++;
    s.phase = PHASES[i]; s.i = i; s.p = p; s.n = n; s.day = start;
    // 壶：0 = 平，1 = 落到底。先缓慢压下，滑脱后快速落下
    const press = ein(0, 0.36, p) * 0.3;
    s.tilt = Math.min(1, press + ein(0.36, 0.92, p) * 0.7 / 0.7 * 0.7);
    // 格叉：被压下，滑脱后弹回并轻颤
    s.fork = p < 0.36 ? press / 0.3 : ring(p - 0.36, 16, 7) * (p < 2.3 ? 1 : 0);
    if (p > 1.62 && p < 2.3) s.fork += 0.25 * ring(p - 1.62, 20, 8);   // 下一只壶的拨牙搭上来
    // 关舌：拨牙从 0.46 秒碰上，0.92 秒压到底；轮过一辐时滑脱回位
    const free = 1.22;
    s.tongue = p < free ? ss(0.5, 0.92, p) : ring(p - free, 15, 7) * (p < 2.3 ? 1 : 0);
    if (Math.abs(s.tongue) < 1e-4) s.tongue = 0;
    // 天衡：天条拉着它走；松开后靠天衡自重落回
    s.beam = p < free ? s.tongue : Math.max(0, 1 - ein(free, 1.5, p)) + 0.05 * Math.max(0, ring(p - 1.5, 22, 9));
    s.lockL = p < free ? s.beam : Math.max(0, 1 - ein(free, 1.47, p));
    // 枢轮：放行后加速走过一辐，撞上左天锁，回弹被右天锁顶住
    const go = 0.94, hit = 1.52, x = cl((p - go) / (hit - go));
    s.step = p < go ? 0 : p < hit ? x * x * (1.6 - 0.6 * x) : 1 - 0.028 * Math.exp(-6 * (p - hit)) * Math.abs(Math.sin(13 * (p - hit)));
    // 右天锁：被经过的辐顶起再落下（位置由辐的相位决定）
    s.lockR = p > go && p < hit + 0.12 ? Math.pow(Math.sin(Math.PI * cl((s.step - 0.12) / 0.86)), 1) : 0;
    // 注水：落水从不间断。放行时下一只壶已转到渴乌下
    s.fill = p < 1.45 ? 0 : (p - 1.45) / (DOU - 1.45);
    s.turn = n + s.step;                                // 自子初起走过的格数（连续）
    return s;
  }
}
// 第 j 只刚离开受水位的壶还剩多少水：角度（自受水位起顺时针的度数）→ 0..1
export const held = deg => deg <= 34 ? 1 : deg >= 82 ? 0 : 1 - Math.pow((deg - 34) / 48, 1.15);
