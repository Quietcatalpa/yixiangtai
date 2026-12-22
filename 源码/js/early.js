// 先把时辰写出来，再去搭模型：模型要一两秒
import * as TM from './time.js';
const $ = id => document.getElementById(id), ms = Date.now(), r = TM.reading(ms), nx = TM.upcoming(ms)[0], p = n => String(n).padStart(2, '0'), d = new Date(ms), left = Math.ceil((nx.at - ms) / 1000);
if (!location.search.includes('t=')) { $('shi').textContent = r.text; $('ke').textContent = r.ke ? r.keText : '初'; $('clk').textContent = `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; $('src').textContent = '此刻'; $('nx').textContent = `${left >= 60 ? Math.floor(left / 60) + ' 分 ' : ''}${left % 60} 秒后`; }
