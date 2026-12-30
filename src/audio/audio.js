// Âm thanh tổng hợp hoàn toàn bằng WebAudio: không có file âm thanh nào.
const mid = (n) => 440 * 2 ** ((n - 69) / 12);

export class Sound {
  constructor() { this.ctx = null; this.last = {}; this.mood = 'menu'; this.vol = { music: 0.55, sfx: 0.8 }; this.step = 0; }

  /** Trình duyệt chỉ cho phát tiếng sau khi người chơi chạm màn hình. */
  wake() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(), n = c.sampleRate;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5; lim.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = this.vol.sfx; this.sfx.connect(lim); this.music = c.createGain(); this.music.gain.value = this.vol.music; this.music.connect(lim);
    this.noise = c.createBuffer(1, n * 2, n); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const len = n * 2.4 | 0, ir = c.createBuffer(2, len, n); for (let k = 0; k < 2; k++) { const b = ir.getChannelData(k); for (let i = 0; i < len; i++) b[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; } // tiếng vang hầm mộ
    const rev = this.rev = c.createConvolver(); rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.35; rev.connect(rg); rg.connect(lim);
    this.next = c.currentTime + 0.1; this.loop = setInterval(() => this.schedule(), 90);
  }
  volume(k, v) { this.vol[k] = v; if (this.ctx) this[k].gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }

  env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  tone(f0, f1, dur, { type = 'sine', vol = 0.3, at = 0, a = 0.004, wet = 0, out = this.sfx } = {}) {
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); this.env(g, t, a, vol, dur); o.connect(g); g.connect(out);
    if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.rev); } o.start(t); o.stop(t + dur + a + 0.05);
  }
  hiss(dur, f0, f1, { q = 1, vol = 0.3, type = 'bandpass', at = 0, a = 0.004, wet = 0, out = this.sfx } = {}) {
    const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); this.env(g, t, a, vol, dur); s.connect(f); f.connect(g); g.connect(out);
    if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.rev); } s.start(t, Math.random()); s.stop(t + dur + a + 0.05);
  }
  bell(n, vol = 0.3, dur = 3.2, at = 0) { const f = mid(n); for (const [k, v, d] of [[0.5, 0.6, 1], [1, 1, 0.9], [1.19, 0.6, 0.7], [1.5, 0.35, 0.6], [2, 0.5, 0.5], [2.74, 0.3, 0.3], [3.76, 0.18, 0.2]]) this.tone(f * k, f * k * 0.998, dur * d, { vol: vol * v * 0.5, wet: 0.5, at }); }

  /** gap: giãn cách tối thiểu để tiếng giống nhau không chồng thành ồn. */
  play(n, v = 1) {
    if (!this.ctx || this.ctx.state !== 'running') return; const now = this.ctx.currentTime, gap = { hit: 0.045, kill: 0.06, take: 0.04, bolt: 0.08, shot: 0.07, gai: 0.06, bang: 0.12, bell: 0.2 }[n] || 0.02; if (now - (this.last[n] || -1) < gap) return; this.last[n] = now; const r = 0.92 + Math.random() * 0.16;
    switch (n) {
      case 'swing': this.hiss(0.16, 900 * r, 3400 * r, { q: 1.3, vol: 0.32 * v, a: 0.03 }); this.tone(1900 * r, 700, 0.09, { type: 'triangle', vol: 0.04 * v }); break;
      case 'chemto': this.hiss(0.26, 600 * r, 4200 * r, { q: 1.1, vol: 0.46 * v, a: 0.04, wet: 0.15 }); this.tone(240 * r, 90, 0.24, { type: 'sawtooth', vol: 0.12 * v }); break;
      case 'hai': this.hiss(0.34, 500 * r, 2600 * r, { q: 2.4, vol: 0.42 * v, a: 0.07, wet: 0.25 }); this.tone(520 * r, 240, 0.3, { type: 'sine', vol: 0.09 * v, wet: 0.4 }); break;
      case 'gai': this.hiss(0.1, 1300 * r, 300, { vol: 0.22 * v }); this.tone(170 * r, 80, 0.1, { type: 'square', vol: 0.05 * v }); break;
      case 'bang': this.hiss(0.24, 6200 * r, 2200, { q: 3, vol: 0.2 * v, wet: 0.2 }); [88, 93, 97].forEach((k, i) => this.tone(mid(k) * r, mid(k), 0.22, { type: 'triangle', vol: 0.05 * v, at: i * 0.035, wet: 0.35 })); break;
      case 'mat': this.tone(70, 420, 0.32, { type: 'sawtooth', vol: 0.16 * v, a: 0.1, wet: 0.3 }); this.hiss(0.32, 300, 2600, { q: 3, vol: 0.18 * v, a: 0.2 }); break;
      case 'tia': this.tone(150 * r, 135, 0.15, { type: 'sawtooth', vol: 0.09 * v }); this.hiss(0.15, 1900, 1500, { q: 2, vol: 0.1 * v }); break;
      case 'qua_': for (let i = 0; i < 4; i++) this.tone((700 + 160 * (i % 2)) * r, 420, 0.11, { type: 'sawtooth', vol: 0.05 * v, at: i * 0.09, wet: 0.35 }); this.hiss(0.6, 800, 1700, { q: 1.5, vol: 0.14 * v, a: 0.2 }); break;
      case 'vo': this.hiss(0.22, 3800 * r, 900, { q: 2, vol: 0.26 }); [84, 91].forEach((k, i) => this.tone(mid(k), mid(k), 0.28, { type: 'triangle', vol: 0.09, at: i * 0.05, wet: 0.3 })); break;
      case 'ngung': this.tone(900, 90, 0.9, { type: 'triangle', vol: 0.2, wet: 0.5 }); for (let i = 0; i < 6; i++) this.tone(2100 - (i % 2) * 500, 1500, 0.04, { type: 'square', vol: 0.05, at: 0.25 + i * 0.6, wet: 0.2 }); break;
      case 'lua': this.hiss(0.3, 900 * r, 300, { vol: 0.22 * v, a: 0.05 }); break;
      case 'hit': this.tone(210 * r, 70, 0.1, { type: 'triangle', vol: 0.34 * v }); this.hiss(0.06, 2600 * r, 900, { vol: 0.22 * v }); break;
      case 'kill': this.hiss(0.28, 1500 * r, 260, { vol: 0.24 * v, wet: 0.15 }); this.tone(160 * r, 48, 0.2, { type: 'sawtooth', vol: 0.12 * v }); break;
      case 'hurt': this.tone(150, 55, 0.24, { type: 'sawtooth', vol: 0.3 * v }); this.hiss(0.14, 700, 200, { vol: 0.4 * v }); break;
      case 'take': this.tone(880 * r, 1500 * r, 0.09, { vol: 0.09 * v }); break;
      case 'heal': this.tone(mid(72), mid(72), 0.2, { vol: 0.14 }); this.tone(mid(79), mid(79), 0.3, { vol: 0.12, at: 0.08, wet: 0.3 }); break;
      case 'level': [62, 65, 69, 74, 77].forEach((k, i) => this.tone(mid(k), mid(k), 0.42, { type: 'triangle', vol: 0.16, at: i * 0.07, wet: 0.35 })); break;
      case 'pick': this.tone(mid(69), mid(69), 0.12, { type: 'triangle', vol: 0.15 }); this.tone(mid(76), mid(76), 0.25, { type: 'triangle', vol: 0.14, at: 0.07, wet: 0.3 }); break;
      case 'click': this.tone(620, 420, 0.05, { type: 'triangle', vol: 0.14 }); break;
      case 'khien': this.hiss(0.35, 5200, 1200, { q: 2, vol: 0.3 * v, wet: 0.3 }); [91, 84, 79].forEach((k, i) => this.tone(mid(k), mid(k) * 0.7, 0.4, { type: 'triangle', vol: 0.09 * v, at: i * 0.04, wet: 0.45 })); this.tone(130, 45, 0.4, { vol: 0.4 * v }); break;
      case 'dam': this.tone(105 * r, 32, 0.4, { vol: 0.6 * v }); this.hiss(0.28, 520, 90, { type: 'lowpass', vol: 0.45 * v, wet: 0.2 }); break;
      case 'gam': this.tone(88, 46, 0.9, { type: 'sawtooth', vol: 0.26 * v, a: 0.06, wet: 0.45 }); this.tone(132, 61, 0.8, { type: 'sawtooth', vol: 0.15 * v, a: 0.1, wet: 0.45 }); this.hiss(0.8, 340, 900, { q: 1.2, vol: 0.3 * v, a: 0.1, wet: 0.35 }); break;
      case 'trong': this.tone(118 * r, 44, 0.42, { vol: 0.6 * v }); this.tone(236 * r, 90, 0.14, { type: 'triangle', vol: 0.18 * v }); this.hiss(0.09, 900, 260, { vol: 0.24 * v, wet: 0.2 }); break;
      case 'benh': this.hiss(0.4, 500 * r, 1500, { q: 2.2, vol: 0.13 * v, a: 0.12, wet: 0.2 }); break;
      case 'cuoi': for (let i = 0; i < 3; i++) this.tone((430 - i * 60) * r, 300 - i * 40, 0.08, { type: 'sawtooth', vol: 0.05 * v, at: i * 0.075, wet: 0.35 }); this.tone(150 * r, 50, 0.2, { vol: 0.28 * v }); break;
      case 'sap': this.tone(80, 24, 0.95, { vol: 0.85 * v }); this.hiss(0.9, 620, 70, { type: 'lowpass', vol: 0.7 * v, wet: 0.35 }); this.bell(31, 0.3 * v); break;
      case 'rong': this.tone(96, 210, 0.5, { type: 'sawtooth', vol: 0.2 * v, a: 0.12, wet: 0.45 }); this.tone(205, 62, 0.95, { type: 'sawtooth', vol: 0.17 * v, at: 0.42, wet: 0.5 }); this.hiss(1.3, 420, 1300, { q: 1.4, vol: 0.32 * v, a: 0.3, wet: 0.4 }); break;
      case 'trieu': this.hiss(2.2, 260, 900, { q: 0.8, vol: 0.3 * v, a: 0.7, wet: 0.3 }); break;
      case 'warn': this.tone(420 * r, 640, 0.2, { type: 'square', vol: 0.05 * v }); break;
      case 'shot': this.tone(520 * r, 210, 0.22, { type: 'sine', vol: 0.14 * v, wet: 0.2 }); break;
      case 'bolt': this.tone(300 * r, 720, 0.16, { type: 'sine', vol: 0.1 * v }); break;
      case 'zap': this.hiss(0.16, 5200, 1400, { q: 3, vol: 0.3 * v }); this.tone(1300 * r, 160, 0.12, { type: 'sawtooth', vol: 0.1 * v }); break;
      case 'slam': this.tone(95, 30, 0.6, { vol: 0.75 * v }); this.hiss(0.5, 420, 80, { type: 'lowpass', vol: 0.6 * v, wet: 0.3 }); break;
      case 'bell': this.bell(43, 0.55 * v); break;
      case 'roar': this.tone(75, 45, 1.1, { type: 'sawtooth', vol: 0.4, a: 0.15, wet: 0.4 }); this.hiss(1.0, 320, 140, { vol: 0.45, a: 0.2, wet: 0.3 }); this.bell(38, 0.5, 4, 0.2); break;
      case 'chieu': this.tone(110, 330, 0.35, { type: 'sawtooth', vol: 0.2 * v, a: 0.02, wet: 0.4 }); [57, 64, 69].forEach((k, i) => this.tone(mid(k), mid(k), 0.5, { type: 'triangle', vol: 0.15 * v, at: 0.05 + i * 0.05, wet: 0.5 })); this.hiss(0.4, 500, 3600, { vol: 0.2 * v, a: 0.05, wet: 0.3 }); break;
      case 'organ': { const n = [50, 53, 57, 60, 57, 53][(this.dan = (this.dan || 0) + 1) % 6]; for (const k of [0, 12, 19]) this.tone(mid(n + k), mid(n + k), 0.5, { type: 'square', vol: 0.05, a: 0.03, wet: 0.5 }); break; }
      case 'ruong': this.hiss(0.3, 260, 900, { q: 4, vol: 0.4 * v, a: 0.05 }); this.tone(120, 210, 0.3, { type: 'sawtooth', vol: 0.09 * v, a: 0.05 }); [69, 74, 78, 81, 86].forEach((k, i) => this.tone(mid(k), mid(k), 0.5, { type: 'triangle', vol: 0.11 * v, at: 0.22 + i * 0.06, wet: 0.5 })); break;
      case 'cong': this.tone(48, 62, 1.6, { type: 'sawtooth', vol: 0.32, a: 0.3, wet: 0.4 }); this.hiss(1.6, 140, 420, { type: 'lowpass', vol: 0.75, a: 0.25, wet: 0.3 }); this.bell(45, 0.4, 4, 1.35); [57, 64, 69].forEach((k) => this.tone(mid(k), mid(k), 1.4, { type: 'triangle', vol: 0.08, at: 1.35, a: 0.2, wet: 0.7 })); break;
      case 'qua': this.hiss(1.1, 400, 5200, { vol: 0.4, a: 0.5, wet: 0.5 }); this.tone(110, 660, 1.0, { type: 'sine', vol: 0.22, a: 0.3, wet: 0.6 }); break;
      case 'mua': this.tone(mid(81), mid(81), 0.1, { type: 'triangle', vol: 0.14 }); this.tone(mid(88), mid(88), 0.32, { type: 'triangle', vol: 0.13, at: 0.07, wet: 0.3 }); this.hiss(0.08, 5200, 7000, { vol: 0.1 }); break;
      case 'khong': this.tone(180, 130, 0.14, { type: 'square', vol: 0.07 }); break;
      case 'wave': this.bell(50, 0.26, 2.4); break;
      case 'down': [62, 60, 57, 50].forEach((k, i) => this.tone(mid(k), mid(k) * 0.98, 0.6, { type: 'triangle', vol: 0.18, at: i * 0.17, wet: 0.5 })); break;
      case 'win': [50, 57, 62, 66, 69, 74].forEach((k, i) => this.bell(k + 12, 0.16, 3, i * 0.13)); break;
    }
  }

  /** Nhạc nền: đàn ống trầm + trống, soạn theo vòng hoà âm Rê thứ, đổi theo tình huống. */
  schedule() {
    const c = this.ctx; if (c.state !== 'running') { this.next = c.currentTime + 0.1; return; } if (this.next < c.currentTime - 0.5) this.next = c.currentTime;
    const bpm = { menu: 66, fight: 104, boss: 132 }[this.mood], beat = 60 / bpm / 2;
    while (this.next < c.currentTime + 0.3) { this.bar(this.step++, this.next - c.currentTime, beat); this.next += beat; }
  }
  bar(s, at, beat) {
    const prog = this.mood === 'boss' ? [[38, 62, 65, 69], [37, 61, 64, 69], [41, 60, 65, 69], [44, 62, 65, 71]] : [[38, 62, 65, 69], [34, 62, 65, 70], [43, 62, 67, 70], [45, 61, 64, 69]];
    const i = s % 16, ch = prog[(s >> 4) % 4], out = this.music, menu = this.mood === 'menu', boss = this.mood === 'boss';
    if (i === 0) for (const [n, v] of [[ch[0], 0.2], [ch[0] + 12, 0.1], [ch[1] - 12, 0.05], [ch[2] - 12, 0.05], [ch[3] - 12, 0.045]]) for (const d of [0.997, 1.003]) this.tone(mid(n) * d, mid(n) * d, beat * 15, { type: n < 50 ? 'triangle' : 'sawtooth', vol: v * (menu ? 0.7 : 0.55), a: 0.35, at, wet: 0.35, out });
    if (menu) { if (i % 4 === 0 && (s * 7 % 5) < 3) this.tone(mid(ch[1 + (s >> 2) % 3] + 12), mid(ch[1 + (s >> 2) % 3] + 12), 1.4, { type: 'triangle', vol: 0.055, a: 0.02, at, wet: 0.7, out }); return; }
    const seq = boss ? [0, 2, 1, 3, 0, 3, 2, 1] : [0, 1, 2, 3, 2, 1, 0, 2], n = ch[1 + seq[i % 8] % 3] + (seq[i % 8] === 3 ? 12 : 0);
    if (boss || i % 2 === 0 || (s >> 4) % 2) this.tone(mid(n), mid(n), beat * 0.9, { type: 'square', vol: 0.022, at, wet: 0.4, out });
    this.tone(mid(ch[0] - (i % 8 === 6 ? 5 : 0)), mid(ch[0]), beat * 0.8, { type: 'sawtooth', vol: i % 2 ? 0.035 : 0.075, at, out });
    if (i % 8 === 0 || (boss && i % 8 === 3) || i === 10) this.tone(120, 38, 0.2, { vol: 0.42, at, out });
    if (i % 8 === 4) { this.hiss(0.14, 1900, 900, { vol: 0.13, at, wet: 0.15, out }); this.tone(190, 120, 0.08, { type: 'triangle', vol: 0.12, at, out }); }
    if (i % 2 === 1 || boss) this.hiss(0.03, 8200, 7000, { type: 'highpass', vol: 0.035, at, out });
  }
}
