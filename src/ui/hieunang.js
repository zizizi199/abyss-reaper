// Ô hiệu năng hiện trong trận: số khung mỗi giây, thời gian xử lý, lần khựng gần nhất và đồ thị 90 khung cuối.
import { el } from './hud.js';

export class HieuNang {
  constructor(root, nho) {
    this.nho = nho; this.so = el('b'); this.chu = el('span'); this.cv = el('canvas', { width: 90, height: 30 }); this.g = this.cv.getContext('2d'); this.o = el('div.hn', { hidden: true }, this.so, this.cv, this.chu); root.append(this.o); this.L = []; this.js = []; this.khung_ = 0; this.t = 0; this.bat = nho.get('hn') === '1';
  }
  get bat() { return this.bat_; }
  set bat(v) { this.bat_ = v; this.o.hidden = !v; this.nho.set('hn', v ? '1' : '0'); }
  /** Gọi mỗi khung hình. raw: giây giữa hai khung; js: mili giây xử lý của khung này. */
  dem(raw, js, S, view) {
    if (!this.bat_ || document.hidden) return; this.L.push(raw * 1000); this.js.push(js); if (this.L.length > 90) { this.L.shift(); this.js.shift(); } if (raw > 0.1 && raw < 5) { this.khung_++; this.dai = Math.round(raw * 1000); } this.t += raw; if (this.t < 0.4) return; this.t = 0;
    const n = this.L.length, tb = this.L.reduce((a, b) => a + b, 0) / n, tj = this.js.reduce((a, b) => a + b, 0) / n, s = S?.last, fps = Math.round(1000 / tb); this.so.textContent = `${fps} FPS`; this.so.style.color = fps >= 50 ? '#7dff9a' : fps >= 30 ? '#ffc85a' : '#ff6a5a';
    this.chu.textContent = `xử lý ${tj.toFixed(1)} ms · nét ${4 - view.muc}/4 · ${Math.round((view.tamGiac || 0) / 1000)}k tam giác${s ? ` · ${s.enemies.length} quái` : ''}${S?.kind === 'online' ? ` · trễ ${S.ping} ms` : ''}${this.khung_ ? ` · khựng ${this.khung_} lần (${this.dai} ms)` : ''}`;
    const g = this.g; g.clearRect(0, 0, 90, 30); this.L.forEach((v, i) => { const h = Math.min(30, v * 0.6); g.fillStyle = v < 20 ? '#5ad88a' : v < 36 ? '#ffc85a' : '#ff5a4a'; g.fillRect(i, 30 - h, 1, h); });
  }
  /** Nút bật tắt đặt trong Cài đặt và lúc tạm dừng. */
  nut() { const i = el('input', { type: 'checkbox', checked: this.bat_, onchange: (e) => { this.bat = e.target.checked; } }); return el('label.bat_', {}, el('span', {}, 'Hiện FPS'), i); }
}
