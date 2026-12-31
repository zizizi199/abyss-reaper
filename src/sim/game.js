// Luật chơi. Chạy trong Durable Object khi chơi online, chạy ngay trong trang khi chơi một mình.
import { Grid, PLAYER, angDiff, collideStatic, separate, stepPlayer, ARENA } from './physics.js';
import { buildMap, rng } from './map.js';
import { CH, NHANH, suc, bayNhanh, tocVk, DAT, GHEP, LOI, E, ENEMIES, EV, HEROES, KHE, TAM_CHUONG, NHIP_LUA, VANH_LUA, BAC_1, HUONG_MAY, LUA_XA, mauCap, MON, NEN, V_TEN, VONG_VE, XUONG, ST, STATS, TICK, TRUM_DOT, WAVES, WEAPONS, WEAPON_MAX, O_TT, O_VK, dan, danScale, ghepVoi, dmgScale, hpScale, khuCua, maxAlive, spawnRate, waveTime, xpNeed, xpScale } from './data.js';
import { nghiTrum } from './trum.js';
import { stepDat, vaoDot } from './hiem.js';
import { danhVk2, doDon, lanBenh, noDoc, stepVk2, xoaVk2 } from './vukhi2.js';
import { bamChieu, che, napThem, stepChieu } from './chieu.js';
import { DOT_CHO, DOT_RUONG, THANH_VAT, bocDo, giaCho, sachTho, tho, tongDo } from './thanhvat.js';

export const PH = { LOBBY: 0, FIGHT: 1, CARDS: 2, INTER: 3, OVER: 4, WIN: 5, CHO: 6 };
const TAU = Math.PI * 2;
/** Sức của vũ khí theo bậc. */
const yeu = (v) => (v === 1 ? BAC_1 : 1);

/** Sóng chuông chỉ chạy trong ba vùng đỏ hình quạt; giữa hai vùng là khe hở rộng hai lần KHE. */
const inGap = (g, a) => { const t = Math.PI * 2 / 3; let d = (a - g) % t; if (d < 0) d += t; return Math.min(d, t - d) < KHE; };

/** Mắt Vực Thẳm: sát thương mỗi nhịp 0,12 giây; phu: sức của tia thêm so với tia chính. */
const MAT_ = { dau: 36, them: 5.5, phu: 0.6 };
/** Bầy quạ: sát thương mỗi cú mổ theo bậc; từ bậc IV có hai bầy nên mỗi bầy nhẹ hơn. */
const QUA_ = [0, 64, 71, 78, 41, 46];
/** Sức của đòn vọng so với đòn chính. */
export const VONG = 0.5;
/** Khoảng cách từ con quái tới đoạn đường viên đạn vừa bay. */
const gachToi = (e, x, z, sx, sz, di) => { const k = Math.max(0, Math.min(di, (e.x - x) * sx + (e.z - z) * sz)); return Math.hypot(e.x - x - sx * k, e.z - z - sz * k); };
export class Game {
  constructor({ seed = (Math.random() * 1e9) | 0, online = false, loi = 0 } = {}) {
    this.loi = Math.max(0, Math.min(LOI.length - 1, loi | 0)); this.seed = seed; this.online = online; this.R = rng(seed ^ 0x51ed); this.khu = 0;
    this.obstacles = buildMap(seed);
    this.players = new Map(); this.grid = new Grid();
    this.phase = PH.LOBBY; this.tick = 0; this.time = 0;
    this.nextId = 1; this.events = [];
    this.reset();
  }

  reset() {
    this.enemies = []; this.allies = []; this.shots = []; this.bolts = []; this.drops = new Map(); this.rings = []; this.slams = []; this.zones = []; this.hen = []; this.quas = []; this.hoDen = []; xoaVk2(this); this.viec = []; this.hos = []; this.lo = null; this.nen = new Set(); this.ngung = 0; this.ruong = []; this.cong = null; this.qua = 0; this.daCho = false; this.choRuong = false;
    if (this.khu) { this.khu = 0; this.obstacles = buildMap(this.seed); }
    this.wave = 0; this.left = 0; this.level = 1; this.xp = 0; this.pending = 0; this.kills = 0; this.boss = null; this.acc = 0; this.wait = 0; this.runTime = 0;
  }

  ev(type, a = 0, x = 0, z = 0, b = 0, c = 0, d = 0) { this.events.push([type, a, x, z, b, c, d]); }

  // ---------------------------------------------------------------- người chơi
  /** L: cấp các món Điện Thờ mang vào ván. */
  addPlayer(slot, name, hero = 0, L = null) {
    const H = HEROES[hero] || HEROES[0], p = {
      slot, name, hero: HEROES.indexOf(H), H, x: Math.sin(slot * TAU / 4) * 1.6, z: Math.cos(slot * TAU / 4) * 1.6, vx: 0, vz: 0, r: PLAYER.r, face: 0, aim: 0, speed: PLAYER.speed * H.speed,
      hp: H.hp, maxHp: H.hp, safe: 0, down: false, revive: 0, daCuu: false, online: true, vang: 0,
      queue: [], last: { mx: 0, mz: 0 }, ack: 0, cards: null, stats: { ...H.stats }, weapons: WEAPONS.map((_, i) => (i === H.weapon ? 1 : 0)), cd: WEAPONS.map(() => 0), het: new Set(), swing: 0, orbHit: new Map(), kills: 0, nl: 0.5, chieu: null,
      tho: sachTho(L), rel: THANH_VAT.map(() => 0), hon: 0, xu: 0, doi: 0, hoi: 0, giet: 0, hut: 0, daPhuong: false, daHut: false, cho: null, lua: 0, luaN: 0, truot: 0, khung: [11, 14],
      tk: { vk: WEAPONS.map(() => 0), chieu: 0, khac: 0, trum: 0, chiu: 0, hoi: 0, guc: 0, cuu: 0 },
    };
    p.hon = tho(p.tho, 'tui'); p.doi = tho(p.tho, 'so'); if (tho(p.tho, 'to')) p.weapons[H.weapon] = 2; this.tinhDo(p); p.hp = p.maxHp;
    this.players.set(slot, p);
    return p;
  }

  removePlayer(slot) { this.players.delete(slot); }

  /** Người mất kết nối coi như vắng mặt: không đánh, không trúng đòn, quái không đuổi. */
  alive() { return [...this.players.values()].filter((p) => !p.down && p.online); }
  /** Số người đang có mặt, để quái mới ra không tính cả người đang mất kết nối. */
  get coMat() { let n = 0; for (const p of this.players.values()) if (p.online) n++; return n || 1; }

  input(slot, inp) {
    const p = this.players.get(slot);
    if (!p) return;
    p.queue.push(inp);
    if (p.queue.length > 14) p.queue.splice(0, p.queue.length - 14);
  }

  start() {
    if (this.phase === PH.FIGHT || this.phase === PH.CARDS || this.phase === PH.INTER || this.phase === PH.CHO) return;
    this.reset();
    for (const p of this.players.values()) {
      const f = this.addPlayer(p.slot, p.name, p.hero, p.tho);
      f.online = p.online; f.khung = p.khung; f.ack = p.ack; f.queue = p.queue;
    }
    this.nextWave();
  }

  nextWave() {
    this.wave++; this.phase = PH.FIGHT; this.left = waveTime(this.wave); this.acc = 1.5; this.boss = null; this.cong = null; this.qua = 0; this.daCho = false; this.choRuong = DOT_RUONG.includes(this.wave);
    const khu = khuCua(this.wave);
    if (khu !== this.khu) { // sang khu mới: sân khác, cả đội đứng giữa sân và hồi một phần máu
      this.khu = khu; this.hoan = this.time + 1.1; this.obstacles = buildMap(this.seed, khu); this.drops.clear(); this.nen.clear(); this.ruong = []; for (const p of this.players.values()) { p.x = Math.sin(p.slot * TAU / 4) * 1.6; p.z = Math.cos(p.slot * TAU / 4) * 1.6; p.vx = p.vz = 0; if (!p.down) { const h = Math.min(p.maxHp - p.hp, Math.round(p.maxHp * (this.loi >= 3 ? 0 : CH.hoiKhu))); if (h > 0) { p.hp += h; p.tk.hoi += h; } } } this.ev(EV.KHU, khu);
    }
    this.ev(EV.WAVE, this.wave); vaoDot(this);
    for (const p of this.players.values()) if (p.down) this.standUp(p, 0.35);
    const T = TRUM_DOT[this.wave]; this.thapNen(T === undefined ? NEN.dot : NEN.trum);
    if (T !== undefined) { const at = this.spot(9, 11); this.boss = this.spawn(T, at.x, at.z); this.left = 0; this.ev(EV.BOSS, this.boss.id, at.x, at.z); }
  }

  standUp(p, k) { p.down = false; p.revive = 0; p.hp = Math.round(p.maxHp * k); p.safe = 1.5; this.ev(EV.REVIVE, p.slot, p.x, p.z); }

  /** Tổng kết cuối lượt chạy để hiện bảng thống kê (cả một mình và chơi đội). */
  thongKe() {
    return {
      wave: this.wave, level: this.level, time: Math.round(this.runTime || 0), kills: this.kills, win: this.phase === PH.WIN, loi: this.loi,
      players: [...this.players.values()].map((p) => {
        const vk = [];
        p.tk.vk.forEach((d, i) => { if (d > 0 || p.weapons[i]) vk.push([i, Math.round(d), p.weapons[i]]); });
        const tong = Math.round(p.tk.vk.reduce((a, b) => a + b, 0) + p.tk.chieu + p.tk.khac);
        return {
          slot: p.slot, name: p.name, hero: p.hero, kills: p.kills, xu: Math.floor(p.xu),
          tong, trum: Math.round(p.tk.trum), chiu: Math.round(p.tk.chiu), hoi: Math.round(p.tk.hoi),
          guc: p.tk.guc, cuu: p.tk.cuu, chieu: Math.round(p.tk.chieu), khac: Math.round(p.tk.khac), vk,
        };
      }),
    };
  }

  /** Một điểm trống cách người chơi trong khoảng [a, b]. */
  spot(a, b) {
    const ps = this.alive(), c = ps.length ? ps[(this.R() * ps.length) | 0] : { x: 0, z: 0 };
    for (let i = 0; i < 24; i++) {
      const t = this.R() * TAU, d = a + this.R() * (b - a), q = { x: c.x + Math.sin(t) * d, z: c.z + Math.cos(t) * d };
      if (Math.abs(q.x) > ARENA - 1 || Math.abs(q.z) > ARENA - 1) continue;
      if (this.obstacles.every((o) => Math.hypot(o.x - q.x, o.z - q.z) > o.reach + 0.9)) return q;
    }
    return { x: 0, z: 0 };
  }

  spawn(type, x, z) {
    const d = ENEMIES[type], n = this.coMat, hp = Math.round(d.hp * (d.boss ? (1 + (n - 1) * 1.05) * (this.loi >= 5 ? 1.4 : 1) : hpScale(this.wave, n)) * (this.loi ? 1.2 : 1));
    const e = { id: this.nextId = (this.nextId % 65000) + 1, type, def: d, x, z, vx: 0, vz: 0, kx: 0, kz: 0, r: d.r, mass: d.mass, fly: !!d.fly, hp, maxHp: hp, face: this.R() * TAU,
      state: ST.RISE, t: 0, dur: d.boss ? 1.6 : 0.7, cd: this.R() * 1.2, dir: 0, done: false, skill: 0, bias: this.R() < 0.5 ? -1 : 1, wob: this.R() * 9, orb: 0, step: 0, luot: 0, alive: true };
    this.enemies.push(e);
    return e;
  }

  // ---------------------------------------------------------------- một nhịp
  step() {
    const dt = TICK;
    this.tick++;
    const frozen = this.phase === PH.CARDS || this.phase === PH.CHO;
    if (!frozen) this.time += dt;
    if (this.phase === PH.FIGHT || this.phase === PH.INTER) this.runTime += dt;
    for (const p of this.players.values()) {
      p.vang = p.online ? 0 : p.vang + dt;
      const inp = p.queue.shift();
      if (inp) { p.last = inp; p.ack = inp.seq; if (inp.nut && this.phase === PH.FIGHT) { bamChieu(this, p); p.last = { ...inp, nut: 0 }; } }
      p.du = Math.min(p.du ?? 99, p.queue.length); if (this.tick % 20 === 0) { if (p.du > 1 && p.queue.length > 1) p.ack = p.queue.shift().seq; p.du = 99; } // máy khách yếu gửi lệnh dồn cục: giữ lại dùng dần, chỉ bỏ bớt khi hàng đợi thừa suốt cả giây
      if (frozen) continue; const he = p.giu > this.time ? 0 : p.vuong > this.time ? 0.6 : p.lut > this.time ? DAT.lut : 1; if (he !== (p.he ?? 1)) { p.he = he; this.tinhToc(p); } // bị bàn tay giữ chân, hoặc dính lưới
      stepPlayer(p, p.online ? p.last : { mx: 0, mz: 0 }, dt, this.obstacles);
      p.safe = Math.max(0, p.safe - dt);
    }
    if (this.phase === PH.FIGHT) this.fight(dt);
    else if (this.phase === PH.CARDS) {
      this.wait -= dt;
      if (this.online && this.wait <= 0) for (const p of this.players.values()) if (p.cards) this.pick(p.slot, (this.R() * p.cards.length) | 0); // hết giờ: máy bốc ngẫu nhiên giúp
      if ([...this.players.values()].every((p) => !p.cards || p.vang > 5)) for (const p of this.players.values()) if (p.cards) this.pick(p.slot, (this.R() * p.cards.length) | 0); // chỉ còn đợi người mất kết nối: chọn giúp luôn
      if ([...this.players.values()].every((p) => !p.cards)) {
        if (this.pending > 0) this.deal(); else { this.phase = this.after; this.wait = 0.8; }
      }
    } else if (this.phase === PH.CHO) {
      this.wait -= dt; if ([...this.players.values()].every((p) => !p.cho || p.cho.xong || p.vang > 5) || (this.online && this.wait <= 0)) { for (const p of this.players.values()) p.cho = null; this.phase = PH.INTER; this.wait = 0.7; }
    } else if (this.phase === PH.INTER) {
      this.stepNen(); this.moveDrops(dt); this.stepRuong(dt); this.stepHoi(dt); // hết đợt không tự hút: hồn và tim nằm lại, phải đi nhặt
      if (this.phase !== PH.INTER || this.ruong.some((r) => r.dac && !r.xong)) { /* chờ mở rương của trùm */ } else if (this.cong) this.stepCong(dt);
      else { this.wait -= dt; if (this.wait <= 0) this.xongDot(); }
    }
    if (this.phase === PH.INTER && this.pending > 0 && !(this.qua > 0)) { this.after = PH.INTER; this.deal(); }
  }

  fight(dt) {
    const w = this.wave, n = this.coMat;
    if (this.boss) {
      const second = this.boss.hp < this.boss.maxHp * 0.5;
      this.acc += dt * (second ? 0.55 : 0.28) * (1 + (n - 1) * 0.4);
      if (this.acc >= 1) { this.acc = 0; if (this.enemies.length < 14 + n * 4) this.pack(1 + (second ? 1 : 0)); }
    } else {
      this.left -= dt;
      this.acc += dt * spawnRate(w, n) * (this.left < 8 ? 1.35 : 1) * (this.loi >= 5 ? 1.2 : 1);
      while (this.acc >= 1 && this.left > 2) {
        const size = Math.min(1 + ((this.R() * (1.5 + w * 0.5)) | 0), 4);
        this.acc -= size;
        if (this.enemies.length < maxAlive(w, n)) this.pack(size);
      }
    }
    this.stepEnemies(dt);
    this.stepViec(dt);
    stepChieu(this, dt);
    this.stepWeapons(dt);
    this.stepAllies(dt);
    this.stepZones(dt);
    this.stepShots(dt);
    this.stepNen(); this.moveDrops(dt);
    stepDat(this, dt); this.stepRevive(dt); this.stepHoi(dt); this.stepRuong(dt);
    if (this.phase !== PH.FIGHT) return;
    if (this.choRuong && this.left < waveTime(w) * 0.62) { this.choRuong = false; const q = this.spot(4.5, 8); this.thaRuong(q.x, q.z, 0); }
    this.enemies = this.enemies.filter((e) => e.alive);
    if (![...this.players.values()].some((p) => !p.down)) { this.phase = PH.OVER; return; }
    if (this.boss && !this.boss.alive) {
      const D = this.boss.def;
      if (D.sau) { // chết đi sống lại ở hình dạng khác
        const o = this.boss; this.viec = []; this.shots.forEach((v) => { v.life = 0; }); this.boss = this.spawn(D.sau, o.x, o.z); this.boss.dur = 2.4; this.ev(EV.HOA, this.boss.id, o.x, o.z); return;
      }
      const o = this.boss; this.clear(); this.congXu(D.phu ? 22 : 40); if (w >= WAVES) { this.congXu(150); this.phase = PH.WIN; return; }
      this.phase = PH.INTER; this.wait = 1.4; this.ev(EV.CLEAR, w); this.thaRuong(o.x, o.z, D.phu ? 1 : 2); return;
    }
    if (!this.boss && this.left <= 0) {
      this.clear(); this.congXu(3 + w * 0.7); this.phase = PH.INTER; this.wait = 2.2; this.ev(EV.CLEAR, w);
    } else if (this.pending > 0 && this.time >= (this.hoan || 0)) { this.after = PH.FIGHT; this.deal(); }
  }

  // ---------------------------------------------------------------- rương, cổng, chợ, thánh vật
  /** dac: 0 rương thường, 1 rương trùm phụ, 2 rương trùm chính. */
  thaRuong(x, z, dac) { const q = { x: Math.max(-ARENA + 2, Math.min(ARENA - 2, x)), z: Math.max(-ARENA + 2, Math.min(ARENA - 2, z)), r: 0.8 }; collideStatic(q, this.obstacles); const r = { id: this.nextId = (this.nextId % 65000) + 1, x: q.x, z: q.z, dac, t: 0, mo: 0, xong: false }; this.ruong.push(r); this.ev(EV.RUONG, r.id, r.x, r.z, dac); }
  stepRuong(dt) {
    for (const r of this.ruong) {
      r.t += dt; if (r.xong) continue;
      if (!r.mo) { const p = r.t > 0.55 && this.alive().find((q) => Math.hypot(q.x - r.x, q.z - r.z) < 1.5); if (p || (this.online && r.dac && r.t > 45)) { r.mo = 1e-6; r.ai = p || this.alive()[0]; this.ev(EV.RUONG_MO, r.id, r.x, r.z, r.dac); } continue; }
      r.mo += dt; if (r.mo < 0.75) continue; r.xong = true;
      if (r.dac) { this.bocRuong(r.dac); return; }
      this.congXu(6 + this.wave * 0.8); const q = this.R(), p = r.ai; if (q < 0.45 && p) this.nhanDo(p, bocDo(() => this.R(), this.wave, p.m.luck, p.rel, 0, [], p.weapons));
      else if (q < 0.75) for (const a of this.players.values()) { const n = Math.round(16 * giaCho(this.wave) * CH.hon * (1 + a.m.greed)); a.hon += n; this.ev(EV.HON, a.slot, a.x, a.z, n); }
      else for (const a of this.alive()) this.hoiMau(a, a.maxHp * 0.35);
    }
    this.ruong = this.ruong.filter((r) => !r.xong || r.t < 90);
  }
  /** Cho nến trên sân bùng lửa xanh tới khi đủ n ngọn. */
  thapNen(n) {
    const L = this.obstacles.map((o, i) => (o.kind === 'candle' && !this.nen.has(i) ? i : -1)).filter((i) => i >= 0);
    while (this.nen.size < n && L.length) { const [i] = L.splice((this.R() * L.length) | 0, 1); this.nen.add(i); this.ev(EV.NEN, i, 0, 0, 1); }
  }
  /** Tới sát hoặc bắn trúng thì nến xanh vỡ. */
  stepNen() { if (this.nen.size) for (const p of this.alive()) this.dapNen(p.x, p.z, 0.75); }
  dapNen(x, z, r) { for (const i of this.nen) { const o = this.obstacles[i]; if (Math.hypot(o.x - x, o.z - z) - o.r < r) this.voNen(i, o); } }
  voNen(i, o) {
    this.nen.delete(i); this.ev(EV.NEN, i, o.x, o.z, 0); const q = this.R();
    if (q < NEN.hiem) { let k = this.R() * MON.reduce((a, m) => a + (m?.ti || 0), 0), m = 2; while (m < MON.length - 1 && k >= MON[m].ti) k -= MON[m++].ti; this.drop(m, o.x, o.z); }
    else if (q < NEN.hiem + NEN.tim) this.drop(1, o.x, o.z); else for (let j = 0; j < 3; j++) this.drop(0, o.x + (this.R() - 0.5) * 1.6, o.z + (this.R() - 0.5) * 1.6, xpScale(this.wave));
  }
  /** Các trạng thái đang mang, theo thứ tự TT trong data.js. */
  trangThai(p) { const T = this.time; return p.down ? 0 : (p.vuong > T || p.lut > T ? 1 : 0) | (p.giu > T ? 2 : 0) | (p.chayDen > T ? 4 : 0) | (p.safe > 0.42 ? 8 : 0) | (p.lua > 0 ? 16 : 0) | (this.ngung > T ? 32 : 0); }
  /** Trạng thái của quái: 1 chậm, 2 cháy, 4 choáng. */
  ttQuai(e) { return (e.cham > this.time ? 1 : 0) | (e.chayDen > this.time ? 2 : 0) | (e.state === ST.STUN ? 4 : 0); }
  /** Phần sân người chơi đang nhìn thấy: nửa bề ngang và nửa bề sâu, do máy người chơi báo. */
  datKhung(slot, a, b) { const p = this.players.get(slot); if (p && a > 0 && b > 0) p.khung = [Math.min(24, a), Math.min(24, b)]; }
  dungMon(p, k) {
    this.ev(EV.MON, p.slot, p.x, p.z, k, MON[k].dai);
    if (k === 2) { for (const d of this.drops.values()) if (!d.kind) { d.to = p; d.v = 3; } }
    else if (k === 3) {
      const c = Math.cos(HUONG_MAY), s = Math.sin(HUONG_MAY); this.dangChuong = true;
      for (const e of [...this.enemies]) { const dx = e.x - p.x, dz = e.z - p.z; if (!e.alive || Math.abs(dx * c - dz * s) > p.khung[0] || Math.abs(dx * s + dz * c) > p.khung[1]) continue; if (e.def.boss) this.hurtEnemy(e, e.maxHp * 0.05, p, dx, dz, 0, false, 'khac'); else { if (e.state === ST.RISE) e.state = ST.MOVE; this.hurtEnemy(e, e.hp + 1, p, dx, dz, 6, false, 'khac'); } }
      this.dangChuong = false;
    } else if (k === 4) this.ngung = this.time + MON[4].dai; else if (k === 5) { p.lua = MON[5].dai; p.luaN = 0; }
  }
  /** Rương trùm: mỗi người chọn một trong ba thánh vật. */
  bocRuong(dac) {
    for (const p of this.players.values()) { const L = []; for (let i = 0; i < 3; i++) { const k = bocDo(() => this.R(), this.wave, p.m.luck, p.rel, dac === 2 && !i ? 2 : 1, L, p.weapons); if (k !== undefined) L.push(k); } p.cards = L.map((k) => ({ r: k })); }
    this.after = this.phase; this.phase = PH.CARDS; this.wait = CH.chonVat; this.dealt = true;
  }
  nhanDo(p, i) { if (i === undefined) return; p.rel[i]++; this.tinhDo(p); this.ev(EV.DO, p.slot, p.x, p.z, i); }
  hoiMau(p, n) { const h = Math.min(p.maxHp - p.hp, Math.round(n)); if (h > 0 && !p.down) { p.hp += h; p.tk.hoi += h; this.ev(EV.HEAL, p.slot, p.x, p.z, h); } }
  congXu(n) { for (const p of this.players.values()) p.xu += n * CH.xu * (1 + tho(p.tho, 'vang') + LOI[this.loi].xu); }
  /** Tính lại chỉ số sau khi đổi thánh vật, thuộc tính. */
  tinhDo(p) {
    p.m = tongDo(p.rel, p.tho); const cu = p.maxHp; p.maxHp = Math.max(5, Math.round(CH.nguoiMau * (p.H.hp + (p.stats.hp || 0) * 20 + p.m.hp + mauCap(this.level)) * (1 + tho(p.tho, 'mau')))); if (!p.down) p.hp = Math.max(1, Math.min(p.maxHp, p.hp + Math.max(0, p.maxHp - cu))); this.tinhToc(p);
  }
  /** Máu hồi theo giây, máu từ hạ quái (có hạn mức), hút hồn định kỳ. */
  stepHoi(dt) {
    for (const p of this.players.values()) {
      if (p.down) continue; const g = Math.min(p.giet, p.maxHp * 0.02 * dt); p.giet = Math.min(4, p.giet - g); p.hoi += p.m.regen * dt + g;
      if (p.hoi >= 1) { if (p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + 1); p.tk.hoi += 1; } p.hoi -= 1; } else if (p.hoi <= -1) { p.hp = Math.max(1, p.hp - 1); p.hoi += 1; }
      if (p.m.hut) { p.hut += dt; if (p.hut > 10) { p.hut = 0; for (const d of this.drops.values()) if (!d.kind && !d.to) { d.to = p; d.v = 3; } } }
    }
  }
  /** Hết việc trong đợt: vào Chợ, hoặc cổng trồi lên, hoặc sang đợt sau. */
  xongDot() {
    if (DOT_CHO.includes(this.wave) && !this.daCho) { this.daCho = true; for (const p of this.players.values()) p.cho = { hang: this.bayHang(p), n: 0, xong: false }; this.phase = PH.CHO; this.wait = CH.gioCho; this.moCho = true; return; }
    if (khuCua(this.wave + 1) !== this.khu) { const q = this.choCong(), k = khuCua(this.wave + 1); this.cong = { x: q.x, z: q.z, t: 0 }; this.ev(EV.CONG, k, q.x, q.z); return; }
    this.nextWave();
  }
  /** Chỗ dựng cổng: gần người chơi, thoáng nhất, không bị cột đứng trước che. */
  choCong() { let b = null, bd = -1; for (let i = 0; i < 48; i++) { const q = this.spot(4, 8), M = ARENA - 3; q.x = Math.max(-M, Math.min(M, q.x)); q.z = Math.max(-M, Math.min(M, q.z)); let d = 4; for (const o of this.obstacles) d = Math.min(d, Math.hypot(o.x - q.x, o.z - q.z) - o.reach, o.tall ? Math.hypot(o.x - q.x - 1.6, o.z - q.z - 1.6) - 1.4 : 9); for (const r of this.ruong) if (!r.xong) d = Math.min(d, Math.hypot(r.x - q.x, r.z - q.z) - 1); if (d > bd) { bd = d; b = q; } } return b; }
  stepCong(dt) {
    const c = this.cong; c.t += dt; if (this.qua > 0) { this.qua -= dt; if (this.qua <= 0) this.nextWave(); return; }
    if ((c.t > 1.7 && this.alive().some((p) => Math.hypot(p.x - c.x, p.z - c.z) < 1.15)) || (this.online && c.t > 45)) { this.qua = 1.2; this.ev(EV.QUA, 0, c.x, c.z); this.hutHet(c); }
  }
  /** Bước vào cổng: tiền còn nằm dưới đất bay hết về đội trước khi rời sân cũ. */
  hutHet(c) { const L = this.alive(); if (!L.length) return; const p = L.reduce((a, b) => (Math.hypot(b.x - c.x, b.z - c.z) < Math.hypot(a.x - c.x, a.z - c.z) ? b : a)); for (const d of [...this.drops.values()]) if (!d.kind) { this.drops.delete(d.id); this.ev(EV.TAKE, d.id, p.x, p.z, p.slot, 0); this.gain(d.n * (1 + (p.stats.xp || 0) * 0.08)); } }
  bayHang(p) {
    const k = giaCho(this.wave), bo = [], hang = []; for (let i = 0; i < 4; i++) { const d = bocDo(() => this.R(), this.wave, p.m.luck, p.rel, 0, bo, p.weapons); if (d === undefined) break; bo.push(d); hang.push({ k: 'do', i: d, gia: Math.round(THANH_VAT[d].gia * k) }); }
    hang.push({ k: 'mau', gia: Math.round(12 * k) }); const v = p.weapons.map((x, i) => (x && x < WEAPON_MAX ? i : -1)).filter((i) => i >= 0); if (v.length) hang.push({ k: 'mai', i: v[(this.R() * v.length) | 0], gia: Math.round(26 * k) }); return hang;
  }
  giaDoi(p) { return Math.round(5 * giaCho(this.wave) * 1.6 ** (p.cho?.n || 0)); }
  mua(slot, i) {
    const p = this.players.get(slot), h = p?.cho?.hang[i]; if (!h || h.mua || p.cho.xong || p.hon < h.gia || (h.k === 'mau' && p.hp >= p.maxHp)) return false; p.hon -= h.gia; h.mua = true;
    if (h.k === 'do') this.nhanDo(p, h.i); else if (h.k === 'mau') { if (p.down) this.standUp(p, 0.4); else this.hoiMau(p, p.maxHp * 0.4); } else if (p.weapons[h.i] && p.weapons[h.i] < WEAPON_MAX) p.weapons[h.i]++; this.moCho = true; return true;
  }
  doiCho(slot) { const p = this.players.get(slot); if (!p?.cho || p.cho.xong || p.hon < this.giaDoi(p)) return false; p.hon -= this.giaDoi(p); p.cho.n++; p.cho.hang = this.bayHang(p); this.moCho = true; return true; }
  xongCho(slot) { const p = this.players.get(slot); if (p?.cho) { p.cho.xong = true; this.moCho = true; } }
  /** Thứ màn hình Chợ của một người cần biết. */
  xemCho(slot) { const p = this.players.get(slot); return p?.cho ? { hon: Math.floor(p.hon), hang: p.cho.hang, doi: this.giaDoi(p), xong: p.cho.xong, day: p.hp >= p.maxHp } : null; }

  /** Việc hẹn giờ: đòn báo trước rồi mới giáng. chu: con ra đòn, chết thì thôi. */
  sau(t, fn, chu = null) { this.viec.push({ t, fn, chu }); }
  stepViec(dt) {
    const L = this.viec; this.viec = []; for (const v of L) { if (v.chu && !v.chu.alive) continue; v.t -= dt; if (v.t <= 1e-6) v.fn(); else this.viec.push(v); }
    for (const h of this.hos) { h.life -= dt; h.cho -= dt; h.nh -= dt; if (h.cho > 0 || h.nh > 0) continue; if (h.luoi) { for (const q of this.players.values()) if (Math.hypot(q.x - h.x, q.z - h.z) < h.r) q.vuong = this.time + 0.2; continue; } for (const q of this.players.values()) if (Math.hypot(q.x - h.x, q.z - h.z) < h.r - 0.12) this.bong(q, h.dmg, h.x, h.z); }
    this.hos = this.hos.filter((h) => h.life > 0);
    const o = this.lo; if (o) { o.life -= dt; o.cho -= dt; if (o.cho <= 0) for (const q of this.players.values()) { const d = Math.hypot(q.x - o.x, q.z - o.z); if (d > o.r + 0.12 && d < o.r + VANH_LUA - 0.12) this.bong(q, o.dmg, o.x, o.z); } if (o.life <= 0) this.lo = null; }
  }
  /** Bỏng vì lửa dưới đất: nhiều hố chồng nhau cũng chỉ tính một lần mỗi nhịp. */
  bong(q, dmg, x, z) { if (q.bongDen > this.time || !this.hurtPlayer(q, dmg, x, z)) return; q.bongDen = this.time + NHIP_LUA; q.chayDen = this.time + 0.5; }
  /** Vùng nguy hiểm của quái nằm lại trên sân. kieu: 1 sáp nến, 2 than hồng, 3 huyệt, 4 lưới nhện (chỉ làm chậm). */
  ho(x, z, r, cho, life, dmg, kieu) { if (this.hos.length > 24) return; this.hos.push({ x, z, r, cho, life: life + cho, dmg, nh: 0, luoi: kieu === 4 }); this.ev(EV.HO, kieu, x, z, r, life + cho, cho); }

  clear() {
    for (const e of this.enemies) if (e.alive) { e.alive = false; this.ev(EV.KILL, e.id, e.x, e.z, e.kx, e.kz, e.type); }
    this.enemies = []; this.allies = []; this.shots = []; this.rings = []; this.slams = []; this.bolts = []; this.zones = []; this.hen = []; this.quas = []; this.hoDen = []; xoaVk2(this); this.viec = []; this.hos = []; this.lo = null; this.dat = null; for (const p of this.players.values()) if (p.chieu) { p.chieu = null; this.tinhToc(p); }
  }

  pack(size) {
    const mix = dan(this.wave), sum = mix.reduce((a, b) => a + b[1], 0), at = this.spot(8, 13), xa = (d) => d.kieu === 'phep' || d.kieu === 'tho', gan = mix.filter(([k]) => !xa(ENEMIES[k])).reduce((a, b) => (b[1] > a[1] ? b : a))[0]; // gan: loại đánh gần đông nhất của đợt, thế chỗ khi quái bắn đã đủ
    for (let i = 0; i < size; i++) {
      let k = this.R() * sum, q = 0;
      while (q < mix.length - 1 && k >= mix[q][1]) k -= mix[q++][1];
      let t = mix[q][0]; const D = ENEMIES[t]; if (D.phan && this.enemies.filter((e) => e.type === t).length >= 1 + this.players.size) t = gan; // gương nhiều quá thì cung nỏ thành vô dụng
      if (this.wave >= 13 && xa(D) && !D.phan && this.enemies.filter((e) => xa(e.def) && !e.def.phan).length >= CH.sung + 2 * (this.coMat - 1)) t = gan; // đủ xạ thủ rồi: thêm nữa thì đạn kín sân, không còn chỗ né
      const a = this.R() * TAU;
      if (D.bay) for (let j = 1; j < D.bay; j++) { const b = this.R() * TAU, r = 0.5 + this.R() * 1.3; this.spawn(t, at.x + Math.sin(b) * r, at.z + Math.cos(b) * r); }
      this.spawn(t, at.x + Math.sin(a) * 0.9 * i, at.z + Math.cos(a) * 0.9 * i);
    }
  }

  // ---------------------------------------------------------------- quái
  nearest(x, z, far = 1e9) {
    let best = null, bd = far * far;
    for (const p of this.players.values()) {
      if (p.down || !p.online) continue;
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  go(e, state, dur) { e.state = state; e.t = 0; e.dur = dur; e.done = false; }

  stepEnemies(dt) {
    this.grid.build(this.enemies);
    for (const e of this.enemies) {
      if (this.ngung > this.time && !e.def.boss) { const f = Math.exp(-7 * dt); e.vx = e.vz = 0; e.kx *= f; e.kz *= f; e.x += e.kx * dt; e.z += e.kz * dt; continue; } // thời gian ngừng: chỉ còn bị đẩy lùi
      e.t += dt; e.cd -= dt;
      const p = this.nearest(e.x, e.z);
      if (!p) continue;
      const dx = p.x - e.x, dz = p.z - e.z, dist = Math.hypot(dx, dz) || 1e-3, to = Math.atan2(dx, dz);
      let vx = 0, vz = 0;
      if (e.state === ST.RISE) { if (e.t >= e.dur) this.go(e, ST.MOVE, 1); }
      else if (e.def.boss) [vx, vz] = nghiTrum(this, e, p, dist, to, dt);
      else if (e.state === ST.STUN) { if (e.t >= e.dur) this.go(e, ST.MOVE, 1); }
      else if (e.state === ST.MOVE) {
        const d = e.def; let turn = angDiff(e.face, to), huong = to; // bị doạ thì chạy ngược lại, bị dụ thì đuổi theo mồi
        if (e.so > this.time) { huong = Math.atan2(e.x - e.soTu.x, e.z - e.soTu.z); turn = angDiff(e.face, huong); } else if (e.duDen > this.time && e.du) { huong = Math.atan2(e.du.x - e.x, e.du.z - e.z); turn = angDiff(e.face, huong); }
        e.face += Math.max(-7 * dt, Math.min(7 * dt, turn));
        if (e.dien && e.dien < this.time) { e.dien = 0; e.skill = 0; } let sp = d.speed * (e.so > this.time ? 1.25 : 1) * (e.dien ? 1.4 : 1), dir = huong; const roi = huong !== to;
        if (!roi && (d.kieu === 'phep' || d.kieu === 'tho' || d.kieu === 'luoi')) { // giữ khoảng cách rồi mới niệm
          if (dist < (d.kieu === 'luoi' ? 3.6 : 5)) dir = to + Math.PI; else if (dist < 7.5) { dir = to + Math.PI / 2 * e.bias; sp *= 0.6; }
        } else if (!roi && e.type === E.DOI) dir = to + Math.sin(this.time * 2.4 + e.wob) * 0.8;
        dir = this.steer(e, dir);
        vx = Math.sin(dir) * sp; vz = Math.cos(dir) * sp;
        if (!roi && e.cd <= 0 && dist < d.range && Math.abs(turn) < 0.6) { this.go(e, ST.WIND, d.wind); e.dir = to; if (d.kieu === 'nen') { e.tx = e.x + Math.sin(to) * 1.3; e.tz = e.z + Math.cos(to) * 1.3; this.ev(EV.WARN, e.id, e.tx, e.tz, 1.7, d.wind); }
          else if (d.kieu === 'dao' || d.kieu === 'luoi') { e.tx = p.x + p.vx * (d.kieu === 'luoi' ? 0.45 : 0); e.tz = p.z + p.vz * (d.kieu === 'luoi' ? 0.45 : 0); e.can = d.kieu === 'luoi' && dist < 1.9; if (d.kieu === 'dao') this.ev(EV.WARN, e.id, e.tx, e.tz, 1.25, d.wind); }
          else if (d.kieu === 'no') this.ev(EV.WARN, e.id, e.x, e.z, 2.3, d.wind); }
      } else if (e.state === ST.WIND) {
        if (e.def.kieu === 'dao' && e.t > e.dur * 0.5 && !e.done) { e.done = true; e.x = e.tx; e.z = e.tz; e.kx = e.kz = 0; } // đã lặn hẳn: chuyển tới dưới chân mục tiêu
        if (e.t < e.dur * 0.65) e.dir = to; // những nhịp cuối khoá hướng: chừa đường né
        e.face += angDiff(e.face, e.dir) * Math.min(1, dt * 12);
        if (e.t >= e.dur) this.go(e, ST.HIT, e.def.hit);
      } else if (e.state === ST.HIT) {
        const sx = Math.sin(e.dir), sz = Math.cos(e.dir), dmg = e.def.dmg * dmgScale(this.wave), dan_ = e.def.dmg * danScale(this.wave);
        if (!e.done) {
          e.done = true;
          const K = e.def.kieu, quat = (R, half) => { for (const q of this.players.values()) if (Math.hypot(q.x - e.x, q.z - e.z) < R && Math.abs(angDiff(e.dir, Math.atan2(q.x - e.x, q.z - e.z))) < half) this.hurtPlayer(q, dmg, e.x, e.z); };
          if (K === 'cao') quat(1.27 + e.r, 1.1); // đứng tại chỗ cào hoặc cắn, không lao tới
          else if (K === 'chem') quat(1.65 + e.r, 1);
          else if (K === 'nen') { this.ev(EV.SLAM, 1, e.tx, e.tz, 1.7); for (const q of this.players.values()) if (Math.hypot(q.x - e.tx, q.z - e.tz) < 1.7 + q.r * 0.5) this.hurtPlayer(q, dmg, e.x, e.z); }
          else if (K === 'dao') { this.ev(EV.SLAM, 1, e.x, e.z, 1.25); for (const q of this.players.values()) if (Math.hypot(q.x - e.x, q.z - e.z) < 1.25 + q.r * 0.5 && this.hurtPlayer(q, dmg, e.x, e.z)) q.giu = this.time + 0.6; }
          else if (K === 'luoi') { if (e.can) quat(1.5 + e.r, 1.1); else this.ho(e.tx, e.tz, 1.75, 0.45, 5, 0, 4); }
          else if (K === 'no') { this.ev(EV.SLAM, 1, e.x, e.z, 2.3); for (const q of this.players.values()) if (Math.hypot(q.x - e.x, q.z - e.z) < 2.3 + q.r * 0.5) this.hurtPlayer(q, dmg, e.x, e.z); this.ho(e.x, e.z, 1.6, 0.3, 3, dmg * 0.35, 1); e.alive = false; this.ev(EV.KILL, e.id, e.x, e.z, 0, 0, e.type); }
          else if (K === 'phep') { const n = e.def.phan ? 3 : this.wave >= 4 ? 2 : 1; for (let i = 0; i < n; i++) this.shoot(e.x + sx * 0.6, e.z + sz * 0.6, e.dir + (i - (n - 1) / 2) * (e.def.phan ? 0.4 : 0.24), 6.2, dan_, e.def.phan ? 5 : 0); }
          else if (K === 'tho') { for (let i = 0; i < 8; i++) this.shoot(e.x, e.z, e.dir + i / 8 * TAU, 4.2, dan_ * 0.8, 2); }
          else for (const q of this.players.values()) {
            const qx = q.x - e.x, qz = q.z - e.z, f = qx * sx + qz * sz, s = Math.abs(qx * sz - qz * sx);
            if (f > 0 && f < 3 && s < 0.62) this.hurtPlayer(q, dmg, e.x, e.z);
          }
        }
        if (e.t >= e.dur) this.go(e, ST.REST, e.def.rest);
      } else if (e.t >= e.dur) { this.go(e, ST.MOVE, 1); e.cd = e.def.cd * (0.7 + this.R() * 0.6); }
      // gia tốc về vận tốc mong muốn, cộng thêm lực văng khi trúng đòn
      if (e.cham > this.time) { const c = e.def.boss ? 0.85 : 0.6; vx *= c; vz *= c; } if (this.ngung > this.time) { vx *= 0.45; vz *= 0.45; } // dính băng, hoặc trùm lúc thời gian ngừng: đi chậm
      const k = Math.min(1, dt * (e.state === ST.HIT ? 30 : 9));
      e.vx += (vx - e.vx) * k; e.vz += (vz - e.vz) * k;
      const f = Math.exp(-7 * dt); e.kx *= f; e.kz *= f;
      e.x += (e.vx + e.kx) * dt; e.z += (e.vz + e.kz) * dt;
    }
    separate(this.enemies, this.grid);
    for (const e of this.enemies) {
      e.wall = collideStatic(e, this.obstacles, e.fly);
      for (const p of this.players.values()) { // quái không đứng chồng lên người
        if (p.down || !p.online || e.fly || (e.def.kieu === 'dao' && e.state === ST.WIND)) continue;
        const dx = e.x - p.x, dz = e.z - p.z, rr = e.r + p.r * 0.8, d2 = dx * dx + dz * dz;
        if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), q = (rr - d) / d; e.x += dx * q; e.z += dz * q; }
      }
    }
  }

  /** Lái vòng qua vật cản: nhìn trước 2 mét, vướng thì bẻ hướng theo tiếp tuyến. */
  steer(e, dir) {
    let bend = 0, best = 2.2;
    const sx = Math.sin(dir), sz = Math.cos(dir);
    for (const o of this.obstacles) {
      if (e.fly && !o.tall) continue;
      const dx = o.x - e.x, dz = o.z - e.z, f = dx * sx + dz * sz, clear = o.reach + e.r + 0.25;
      if (f < 0 || f - o.reach > best) continue;
      const side = dx * sz - dz * sx;
      if (Math.abs(side) > clear) continue;
      best = Math.max(0, f - o.reach);
      const s = Math.abs(side) < 0.25 ? e.bias : Math.sign(side);
      bend = -s * (1.45 - 0.35 * best);
    }
    return dir + bend;
  }

  slam(x, z, r, dmg) {
    this.ev(EV.SLAM, 0, x, z, r);
    for (const q of this.players.values()) if (Math.hypot(q.x - x, q.z - z) < r + q.r * 0.5) this.hurtPlayer(q, dmg, x, z);
  }

  /** them.treo: đạn đứng yên chừng ấy giây rồi mới bay với vận tốc v2. */
  shoot(x, z, a, v, dmg, kind, them = null) {
    if (this.shots.length > 260) return; const s = { id: this.nextId = (this.nextId % 65000) + 1, x, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, dmg, life: 4.2, a, kind, ...them };
    this.shots.push(s);
    this.ev(EV.SHOT, s.id, x, z, s.vx, s.vz, kind);
  }

  // ---------------------------------------------------------------- vũ khí
  /** Đặc tính của Morthis: xác nổ tung, không nổ dây chuyền. */
  noXac(e, p) { const r = 1.7 + e.r * 0.5, d = Math.min(e.maxHp * 0.3, 300) * this.power(p) + 10; this.dangXac = true; this.ev(EV.XAC, e.id, e.x, e.z, r); for (const q of this.enemies) if (q !== e && q.alive && Math.hypot(q.x - e.x, q.z - e.z) - q.r < r) this.hurtEnemy(q, d, p, q.x - e.x, q.z - e.z, 4, false, 'khac'); this.dangXac = false; }
  hurtEnemy(e, dmg, p, kx, kz, push, crit = false, nguon = null) {
    if (!e.alive || e.state === ST.RISE) return; if (e.dau > this.time && !crit) { dmg *= 2; crit = true; } // đang bị Vesna đánh dấu: mọi đòn đều chí mạng
    dmg = Math.max(1, Math.round(dmg * (e.mass > 3 ? 1 + (p.stats.trum || 0) * 0.09 : 1))); push *= 1 + (p.stats.day || 0) * 0.15;
    const truoc = Math.max(0, e.hp);
    e.hp -= dmg;
    const that = Math.min(truoc, dmg);
    if (that > 0 && p?.tk) {
      const g = nguon ?? (p.dangChieu ? 'chieu' : 'khac');
      if (typeof g === 'number' && g >= 0 && g < p.tk.vk.length) p.tk.vk[g] += that;
      else if (g === 'chieu') p.tk.chieu += that;
      else p.tk.khac += that;
      if (e.def.boss) p.tk.trum += that;
    }
    const l = Math.hypot(kx, kz) || 1, imp = push / e.mass;
    e.kx += kx / l * imp; e.kz += kz / l * imp;
    this.ev(EV.HURT_E, e.id, e.x, e.z, dmg / 100, crit ? 1 : 0, p.slot);
    if (p.m.slow && this.R() < p.m.slow) e.cham = Math.max(e.cham || 0, this.time + 1.3);
    if (p.m.boom && !this.dangNo && this.R() < p.m.boom) { this.dangNo = true; this.ev(EV.BURST, e.id, e.x, e.z, 1.5); for (const q of this.enemies) if (q !== e && q.alive && Math.hypot(q.x - e.x, q.z - e.z) - q.r < 1.5) this.hurtEnemy(q, dmg * 0.5, p, q.x - e.x, q.z - e.z, 3, false, 'khac'); this.dangNo = false; }
    if (!e.def.boss && e.mass < 2 && push > 5 && (e.state === ST.MOVE || (e.state === ST.WIND && e.t < e.dur * 0.5))) this.go(e, ST.STUN, 0.22);
    if (e.hp > 0) return;
    e.alive = false; if (e.benhDen > this.time) { lanBenh(this, e); noDoc(this, e); } this.kills++; p.kills++; napThem(p); if (p.m.giet) p.giet += 0.4 * p.m.giet; if (e.def.chay && !this.dangChuong) this.ho(e.x, e.z, 1.25, 0.5, 2.6, e.def.dmg * dmgScale(this.wave) * 0.45, 1);
    this.ev(EV.KILL, e.id, e.x, e.z, e.kx + kx / l * 4, e.kz + kz / l * 4, e.type);
    if (p.H.noXac && !this.dangXac && !this.dangChuong && this.R() < p.H.noXac) this.noXac(e, p);
    if (e.def.tach !== undefined && !this.dangChuong) for (const k of [-1, 1]) { const q = this.spawn(e.def.tach, e.x + k * 0.5, e.z); q.dur = 0.35; q.kx = k * 5; }
    if (e.def.bay && !this.dangChuong) for (const q of this.enemies) if (q !== e && q.alive && q.type === e.type && Math.hypot(q.x - e.x, q.z - e.z) < 6) { q.dien = this.time + 3; q.skill = 1; } // chết một con, cả bầy nổi điên
    const B = e.def.boss, tong = e.def.xp * (B ? 1 : xpScale(this.wave)), n = B ? 14 : Math.min(4, Math.max(1, Math.round(e.def.xp))), xa = B ? 4 : 0.9;
    if (tong) for (let i = 0; i < n; i++) this.drop(0, e.x + (this.R() - 0.5) * xa, e.z + (this.R() - 0.5) * xa, tong / n);
    if (B) for (let i = 0; i < (e.def.sau ? 1 : 2); i++) this.drop(1, e.x + (this.R() - 0.5) * 3, e.z + (this.R() - 0.5) * 3); else if (this.R() < CH.timRoi) this.drop(1, e.x, e.z);
  }

  /** Mặt kính dội tên và cầu bay tới từ phía trước: chỉ chừa sau lưng, đòn cận chiến, sét và vũng cháy. */
  doi_(e, b) {
    if (!e.def.phan || e.state === ST.STUN || Math.abs(angDiff(e.face, b.a + Math.PI)) > 1.05) return false; b.life = 0; this.ev(EV.PHAN, e.id, e.x + Math.sin(e.face) * 0.4, e.z + Math.cos(e.face) * 0.4, e.face);
    if (!(e.phanDen > this.time)) { e.phanDen = this.time + 0.5; this.shoot(e.x + Math.sin(e.face) * 0.6, e.z + Math.cos(e.face) * 0.6, b.a + Math.PI + (this.R() - 0.5) * 0.3, 6.6, e.def.dmg * danScale(this.wave) * 0.7, 5); } return true;
  }
  power(p) { return CH.nguoiDon * (p.H.power || 1) * (1 + tho(p.tho, 'manh')) * Math.max(0.3, 1 + p.m.dmg + (p.stats.dmg || 0) * 0.14 + (p.H.reap ? Math.min(0.5, p.kills * 0.003) : 0)); }
  tinhToc(p) { p.speed = PLAYER.speed * p.H.speed * Math.max(0.6, 1 + p.m.speed + (p.stats.speed || 0) * 0.06) * (p.chieu ? (p.hero === 0 ? 0.4 : p.hero === 2 ? 1.2 : 1) : 1) * (p.he ?? 1); }
  crit(p) { return 0.08 + p.m.crit + (p.H.crit || 0) + (p.stats.crit || 0) * 0.05; }
  /** Đòn chí mạng nhân mấy lần. */
  cx(p) { return 2 + p.m.critx; }
  haste(p) { return Math.max(0.4, 1 + p.m.rate + (p.H.rate || 0) + (p.stats.rate || 0) * 0.1); }

  /** Hệ số tầm đánh và nhịp tay, làm tròn đúng như trong gói tin để máy người chơi vẽ khớp. bay: đạn bay nhanh theo tốc đánh. */
  tam(p) { return Math.round((1 + (p.stats.area || 0) * 0.06 + p.m.area + (p.H.area || 0)) * 100) / 100; }
  nhipTay(p) { return Math.round(this.haste(p) * 50) / 50; }
  bay(p) { return bayNhanh(this.nhipTay(p)); }
  /** Mỗi viên đạn cộng thêm cho vũ khí cận chiến một đòn vọng, yếu hơn đòn chính. */
  vongLai(p, n, cach, f) { for (let i = 1; i <= n; i++) this.sau(cach * i, () => { if (!p.down && this.players.has(p.slot)) f(i); }); }
  /** Thêm n con nữa cho các đòn đánh nhiều chỗ: ưu tiên con đứng xa những chỗ đã chọn. */
  themCho(p, r, L, n) { const G = n ? this.gan(p, r, 30) : []; for (; n > 0; n--) { const t = G.find((e) => L.every((q) => Math.hypot(q.x - e.x, q.z - e.z) > 2)) || G.find((e) => !L.includes(e)) || L[0]; L.push(t); } return L; }

  /** Sét nảy qua n con, bắt đầu từ con đầu tiên (dau) hoặc từ con vừa chạm (tu). */
  set_(p, tu, n, dmg, roll, dau = null, nguon = 3, v5 = false) {
    n += p.m.chain; const A = this.tam(p), lan = dau ? (A - 1) * 1.8 : 0, seen = new Set(tu ? [tu] : []); let from = tu || p, t = dau, cuoi = null;
    for (let i = 0; i < n; i++) {
      if (!t) { let bd = 4.2 * A; for (const e of this.enemies) { const d = Math.hypot(e.x - from.x, e.z - from.z); if (e.alive && !seen.has(e) && e.state !== ST.RISE && d < bd) { bd = d; t = e; } } if (!t) break; }
      seen.add(t); cuoi = t; this.ev(EV.ZAP, i, from.x, from.z, t.x, t.z); const [g, c] = roll(dmg); this.hurtEnemy(t, g, p, t.x - from.x, t.z - from.z, 3, c, nguon); if (lan > 0.05) for (const e of this.enemies) if (e !== t && e.alive && e.state !== ST.RISE && Math.hypot(e.x - t.x, e.z - t.z) - e.r < lan) this.hurtEnemy(e, g * 0.5, p, e.x - t.x, e.z - t.z, 1, c, nguon); from = t; t = null;
    }
    if (v5 && cuoi) { // Trượng Dẫn Sét bậc V: con cuối chuỗi bị sét trời giáng và choáng
      const r = 1.5 * A; this.ev(EV.V5, 3, cuoi.x, cuoi.z, r);
      this.vong(p, cuoi.x, cuoi.z, r, dmg * 0.6, { day: 5, choang: 0.8, nguon });
    }
  }
  /** Cầu tự tìm quái. vo: số mảnh khi vỡ; bo: con không nhắm tới. */
  bolt(p, x, z, a, dmg, life, vo = 0, bo = 0, nguon = 2, v5 = false) { const b = { id: this.nextId = (this.nextId % 65000) + 1, x, z, a, v: 10 * this.bay(p), life, p, dmg, vo, bo, k2: 1, nguon, v5 }; this.bolts.push(b); this.ev(EV.BOLT, b.id, x, z, a, p.slot, 0); return b; }
  /** Mũi tên bay thẳng. k: 1 tên nỏ, 4 tên băng (trúng thì nổ mảnh), 5 lông quạ (bay đi rồi quay về), 7 mảnh băng, 8 kiếm khí lửa, 9 đại tiễn máu, 10 lông máu. tu: bắn ra từ đâu. */
  ten(p, a, dmg, life, pierce, k, tu = null, nguon = null, opt = null) {
    const A = this.tam(p), f = this.bay(p), g = nguon ?? (k === 1 || k === 9 ? 4 : k === 4 || k === 7 ? 13 : k === 5 ? 14 : k === 8 ? 0 : k === 10 ? 17 : null);
    const b = { id: this.nextId = (this.nextId % 65000) + 1, kind: k, hit: new Set(), pierce, x: (tu || p).x + Math.sin(a) * 0.5, z: (tu || p).z + Math.cos(a) * 0.5, a, v: V_TEN[k] * f, f, w: (0.32 + (A - 1) * 1.1) * (k === 9 ? 1.75 : 1), vong: VONG_VE * A / f, life: k === 5 ? life * A : life * A / f, p, dmg, t: 0, nguon: g, ...opt };
    this.bolts.push(b); this.ev(EV.BOLT, b.id, b.x, b.z, a, p.slot, k); return b;
  }
  /** Các con gần nhất, và con đứng giữa chỗ đông nhất. */
  gan(p, r, n) { return this.enemies.filter((e) => e.alive && e.state !== ST.RISE && Math.hypot(e.x - p.x, e.z - p.z) < r).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, n); }
  dong(p, r) { let t = null, bn = 0; for (const e of this.gan(p, r, 14)) { let n = 0; for (const q of this.enemies) if (Math.hypot(q.x - e.x, q.z - e.z) < 1.6) n++; if (n > bn) { bn = n; t = e; } } return t; }
  /** Vùng trên đất: kind 0 vũng lửa, 1 vũng băng hoả (cháy và làm chậm), 2 đất thánh. */
  zone(p, x, z, r, life, dmg, kind, nguon = null, v5 = false) { life *= 1 + p.m.dur; this.zones.push({ p, x, z, r, life, dmg, kind, nh: 0, nguon: nguon ?? (kind === 0 ? 12 : kind === 1 ? 16 : 8), v5 }); this.ev(EV.ZONE, p.slot, x, z, r, life, kind); }
  /** Đòn trồi lên hoặc rơi xuống sau một nhịp chờ. loai: 0 gai, 1 thiên thạch, 2 búa thánh, 3 thánh kiếm. nho: các con đã trúng, dùng chung cho cả hàng gai. */
  spike(p, x, z, r, dmg, cho = 0.35, loai = 0, nho = null, nguon = null, v5 = false) {
    this.hen.push({ p, x, z, r, dmg, cho, loai, nho, nguon: nguon ?? (loai === 0 ? 15 : loai === 1 ? 16 : loai === 2 ? 5 : 8), v5 });
    if (loai >= 2) this.ev(EV.ROI, loai, x, z, r, cho, p.slot);
    else if (loai === 1 && v5) this.ev(EV.V5, 16, x, z, r, cho);
    else this.ev(loai ? EV.METEOR : EV.SPIKE, p.slot, x, z, r, cho);
  }
  /** Làm choáng hoặc đóng băng. Hết choáng thì miễn một lúc, để không khoá chết ai mãi. */
  choang(e, s, bang = false) {
    if (!e.alive || e.def.boss || e.state === ST.RISE || (e.def.kieu === 'dao' && e.state === ST.WIND) || e.khang > this.time) return false; this.go(e, ST.STUN, s); e.khang = this.time + s + 1.4; if (bang) this.ev(EV.DONG, e.id, e.x, e.z, s); return true;
  }
  /** Bén lửa: mất máu dần. */
  thieu(e, p, dmg, s, nguon = 0) { if (!(e.chayDen > this.time)) this.ev(EV.CHAY, e.id, e.x, e.z, s); e.chayDen = this.time + s; e.chayDmg = dmg; e.chayP = p; e.chayN ||= 0.4; e.chayNguon = nguon; }
  /** Sét trời giáng lên con vừa bị Bão Từ Băng Giá bậc V đóng băng. */
  setBang(p, e, bao, A) {
    const r = 1.3 * A; this.ev(EV.V5, 9, e.x, e.z, r);
    this.vong(p, e.x, e.z, r, (55 + bao * 12) * suc(9, bao, p) * 0.65, { day: 3, nguon: 9 });
  }
  /** Đánh mọi con trong vòng tròn. o: day đẩy, cham giây làm chậm, choang giây choáng, bang đóng băng, gat gặt con còn dưới chừng ấy máu, nguon mã vũ khí, trenDong gọi khi vừa đóng băng. */
  vong(p, x, z, r, dmg, o = {}) {
    for (const e of [...this.enemies]) {
      const dx = e.x - x, dz = e.z - z; if (!e.alive || e.state === ST.RISE || Math.hypot(dx, dz) - e.r > r || o.nho?.has(e.id)) continue; o.nho?.add(e.id); if (o.cham) e.cham = Math.max(e.cham || 0, this.time + o.cham);
      const cr = this.R() < this.crit(p) ? this.cx(p) : 1; this.hurtEnemy(e, dmg * this.power(p) * (0.9 + this.R() * 0.2) * cr, p, dx, dz, o.day || 0, cr > 1, o.nguon);
      if (e.alive && o.gat && !e.def.boss && e.hp < e.maxHp * o.gat) this.hurtEnemy(e, e.hp + 1, p, dx, dz, 2, true, o.nguon);
      if (o.choang && this.choang(e, o.choang, o.bang) && o.trenDong) o.trenDong(e);
    }
  }
  stepZones(dt) {
    for (const h of this.hen) {
      h.cho -= dt; if (h.cho > 0) continue; const L = h.loai; if (L) this.dapNen(h.x, h.z, h.r);
      if (L === 0 && h.v5) this.ev(EV.V5, 15, h.x, h.z, h.r);
      this.vong(h.p, h.x, h.z, h.r, h.dmg, L === 0 ? { day: h.v5 ? 4 : 1, choang: h.v5 ? 0.8 : h.nho ? 0.55 : 0, nho: h.nho, nguon: h.nguon } : L === 1 ? { day: h.v5 ? 11 : 8, cham: 1.5, choang: h.v5 ? 0.9 : 0, nguon: h.nguon } : { day: L === 2 ? 9 : 7, choang: L === 2 ? 0.8 : 0.7, nguon: h.nguon });
      if (L === 1) this.zone(h.p, h.x, h.z, h.r * (h.v5 ? 0.85 : 0.8), h.v5 ? 3 : 2.4, h.dmg * 0.13, 1, h.nguon);
      else if (L === 2 && h.v5) { // Búa Hành Lễ bậc V: dư chấn lan thêm một vòng rộng
        const r2 = h.r * 1.65;
        this.sau(0.26, () => { if (this.players.has(h.p.slot)) { this.ev(EV.V5, 5, h.x, h.z, r2); this.vong(h.p, h.x, h.z, r2, h.dmg * 0.35, { day: 7, choang: 0.45, nguon: 5 }); } });
      } else if (L === 3) {
        this.zone(h.p, h.x, h.z, h.r * 0.75, 1.6, h.dmg * 0.1, 2, h.nguon);
        if (h.v5) { // Đại Kiếm Phán Quyết bậc V: thánh kiếm toả bốn luồng kiếm khí
          const A = this.tam(h.p), len = 7.5 * A, w = 1.15 * A, a0 = this.R() * Math.PI / 2;
          this.ev(EV.V5, 8, h.x, h.z, len, a0);
          for (let q = 0; q < 4; q++) {
            const a = a0 + q * Math.PI / 2, sx = Math.sin(a), sz = Math.cos(a);
            for (const e of [...this.enemies]) {
              const dx = e.x - h.x, dz = e.z - h.z, f = dx * sx + dz * sz;
              if (!e.alive || e.state === ST.RISE || f < 0 || f > len || Math.abs(dx * sz - dz * sx) > w + e.r) continue;
              const cr = this.R() < this.crit(h.p) ? this.cx(h.p) : 1;
              this.hurtEnemy(e, h.dmg * 0.55 * this.power(h.p) * (0.9 + this.R() * 0.2) * cr, h.p, sx, sz, 6, cr > 1, 8);
            }
          }
        }
      }
    }
    this.hen = this.hen.filter((h) => h.cho > 0);
    for (const o of this.zones) {
      o.life -= dt; o.nh -= dt;
      if (o.nh <= 0) { o.nh = 0.4; this.vong(o.p, o.x, o.z, o.r, o.dmg, { cham: o.kind === 1 ? 0.8 : 0, nguon: o.nguon }); }
      if (o.life <= 0 && o.kind === 0 && o.v5) { // Bình Hỏa Ngục bậc V: vũng lửa tàn thì phun trào
        const r2 = o.r * 1.4; this.ev(EV.V5, 12, o.x, o.z, r2);
        this.vong(o.p, o.x, o.z, r2, o.dmg * 2.4, { day: 8, nguon: 12 });
        for (const e of this.enemies) if (e.alive && e.state !== ST.RISE && Math.hypot(e.x - o.x, e.z - o.z) - e.r < r2) this.thieu(e, o.p, o.dmg * 0.6, 2, 12);
      }
    }
    this.zones = this.zones.filter((o) => o.life > 0);
    for (const h of this.hoDen) { // Cầu Hư Không bậc V: hố đen kéo quái lại
      h.life -= dt; h.nh -= dt;
      for (const e of this.enemies) if (e.alive && e.state !== ST.RISE && !e.def.boss) {
        const dx = h.x - e.x, dz = h.z - e.z, d = Math.hypot(dx, dz) || 1;
        if (d < h.r) { const v = Math.min(d, (4.2 - d * 0.45) * dt); e.x += dx / d * v; e.z += dz / d * v; }
      }
      if (h.nh <= 0) { h.nh = 0.45; this.vong(h.p, h.x, h.z, h.r * 0.85, h.dmg, { day: -2, nguon: h.nguon }); }
    }
    this.hoDen = this.hoDen.filter((h) => h.life > 0);
    for (const e of this.enemies) if (e.chayDen > this.time && e.alive) { e.chayN -= dt; if (e.chayN <= 0) { e.chayN = 0.5; const cr = this.R() < this.crit(e.chayP) ? this.cx(e.chayP) : 1; this.hurtEnemy(e, e.chayDmg * this.power(e.chayP) * cr, e.chayP, 0, 1, 0, cr > 1, e.chayNguon ?? 0); } }
    // bầy quạ: cơn lốc đuổi theo chỗ có quái, vừa mổ vừa giật sét
    for (const q of this.quas) {
      q.life -= dt; q.nh -= dt; q.bao -= dt; let t = null, bd = 12; for (const e of this.enemies) { const d = Math.hypot(e.x - q.x, e.z - q.z) + (q.tranh === e.id ? 3 : 0); if (e.alive && e.state !== ST.RISE && d < bd) { bd = d; t = e; } }
      if (t) { const dx = t.x - q.x, dz = t.z - q.z, d = Math.hypot(dx, dz) || 1, v = Math.min(5.6, d * 5) * dt; q.x += dx / d * v; q.z += dz / d * v; if (d < 0.6) q.tranh = t.id; }
      if (q.nh <= 0) { q.nh = 0.3; this.vong(q.p, q.x, q.z, q.r, q.dmg, { day: -1.5, nguon: 17 }); if (t && this.R() < 0.45) this.set_(q.p, { x: q.x, z: q.z }, 2, q.dmg * 1.3, (b) => { const c = this.R() < this.crit(q.p); return [b * this.power(q.p) * (c ? this.cx(q.p) : 1), c]; }, null, 17); }
      if (q.bao <= 0) { q.bao = 0.13; this.ev(EV.BAYQUA, q.id, q.x, q.z, q.r, q.life); }
      if (q.life <= 0 && q.v5) { // Bầy Quạ Huyết Lôi bậc V: bầy quạ tan thành mưa lông máu
        this.ev(EV.V5, 17, q.x, q.z, q.r * 1.6);
        this.vong(q.p, q.x, q.z, q.r * 1.35, q.dmg * 1.2, { day: 5, nguon: 17 });
        const a0 = this.R() * TAU;
        for (let i = 0; i < 10; i++) this.ten(q.p, a0 + i / 10 * TAU, q.dmg * 1.15, 0.36, 99, 10, q, 17);
      }
    }
    this.quas = this.quas.filter((q) => q.life > 0); stepVk2(this, dt);
  }

  stepWeapons(dt) {
    this.nhip = dt;
    for (const p of this.players.values()) {
      if (p.down || !p.online) continue;
      const near = (r) => {
        let best = null, bd = r;
        for (const e of this.enemies) { const d = Math.hypot(e.x - p.x, e.z - p.z) - e.r; if (e.alive && e.state !== ST.RISE && d < bd) { bd = d; best = e; } }
        return best;
      };
      { let n = 0; for (const e of this.enemies) if (e.alive && Math.hypot(e.x - p.x, e.z - p.z) < 9) n++; p.it = Math.max(0, Math.min(1, (20 - n) / 19)); }
      const roll = (base) => { const crit = this.R() < this.crit(p); return [base * this.power(p) * (0.9 + this.R() * 0.2) * (crit ? this.cx(p) : 1), crit]; };
      for (let i = 0; i < p.cd.length; i++) p.cd[i] -= dt * this.haste(p) * (i === 6 ? 1 : tocVk(p.weapons[i], WEAPONS[i].leg)) * NHANH[i];
      const [k, v, h, s, bow, ham, tome, scy, kiem, bao, quan, mat, binh, cung, qua, gai, thach, bay] = p.weapons, A = this.tam(p), dan_ = p.m.proj;
      if (p.lua > 0) { p.lua -= dt; p.luaN -= dt; if (p.luaN <= 0) { p.luaN = 0.2; for (const d of [2, 5, 8]) this.dapNen(p.x + Math.sin(p.face) * d, p.z + Math.cos(p.face) * d, 1.2 + d * 0.12); for (const e of this.enemies) { const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (!e.alive || d - e.r > LUA_XA || (d > 0.8 && Math.abs(angDiff(p.face, Math.atan2(dx, dz))) > 0.4 + e.r / d)) continue; const [g, c] = roll(6.6 * hpScale(this.wave, this.players.size)); this.hurtEnemy(e, g, p, dx, dz, 2, c, 'khac'); } } }
      // nhát chém có hai nhịp: vung (nhìn thấy) rồi mới trúng
      if (p.hitIn > 0) {
        p.hitIn -= dt;
        if (p.hitIn <= 0) {
          const lua = p.nhat === 2, reach = (2.35 + k * 0.17) * A * (lua ? 1.3 : 1), half = (1.15 + k * 0.06) * (lua ? 1.7 : 1); this.dapNen(p.x, p.z, 1.9 * A);
          const chem = (huong, nhe) => { for (const e of [...this.enemies]) {
            const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz);
            if (!e.alive || d - e.r > reach || (d > 0.9 && Math.abs(angDiff(huong, Math.atan2(dx, dz))) > half + e.r / d)) continue;
            const [g, c] = roll((10.5 + k * 5.7) * yeu(k) * (lua ? 1.35 : 0.85) * nhe * suc(0, k, p));
            this.hurtEnemy(e, g, p, dx, dz, (lua ? 11 : 7) * nhe, c, 0); if (lua) this.thieu(e, p, (2 + k * 1.4) * yeu(k) * suc(0, k, p), 2, 0);
          } }; chem(p.aim, 1);
          if (lua && k >= 5) this.ten(p, p.aim, (12 + k * 5.7) * suc(0, k, p) * 0.55, 0.62, 99, 8, p, 0, { w: 1.1 * A, burnDmg: (2 + k * 1.4) * suc(0, k, p) }); // Kiếm Tro bậc V: phóng kiếm khí lửa bay xa
          this.vongLai(p, dan_, 0.16, (i) => { const a = p.aim + (i % 2 ? Math.PI : 0); this.ev(EV.SWING, p.slot, p.x, p.z, a, i % 2, reach); chem(a, VONG); }); // nhát vọng chém ra sau lưng
        }
      }
      if (k && p.cd[0] <= 0) {
        const t = near((2.5 + k * 0.17) * A);
        if (t) { p.nhat = ((p.nhat ?? 2) + 1) % 3; p.cd[0] = (0.66 - k * 0.04) * (p.nhat === 2 ? 1.25 : 0.92); p.aim = Math.atan2(t.x - p.x, t.z - p.z); p.swing ^= 1; p.hitIn = 0.1; this.ev(EV.SWING, p.slot, p.x, p.z, p.aim, p.nhat === 2 ? 5 : p.swing, (2.35 + k * 0.17) * A * (p.nhat === 2 ? 1.3 : 1)); }
      }
      if (v || bao) { // Băng Luân, hoặc bản huyền thoại: nhiều bánh hơn, chạm thì sét nảy
        let bung = 1;
        if (v >= 5 && !bao) {
          if (p.vanhBung > 0) { p.vanhBung = Math.max(0, p.vanhBung - dt); bung = 1 + 0.5 * Math.sin((1 - p.vanhBung / 1.8) * Math.PI); }
          else { p.vanhT = (p.vanhT || 0) + dt * this.haste(p); if (p.vanhT >= 5.2) { p.vanhT = 0; p.vanhBung = 1.8; p.orbHit.clear(); this.ev(EV.V5, 1, p.x, p.z, 1.8, p.slot); } }
        }
        const n = (bao ? 6 + bao : 1 + v) + dan_, nt = this.nhipTay(p) * NHANH[bao ? 9 : 1], R = (bao ? 2.7 + bao * 0.1 : 2.05 + v * 0.08) * A * bung, a0 = this.time * (bao ? 3.3 : 2.7) * this.nhipTay(p);
        for (let i = 0; i < n; i++) {
          const a = a0 + i / n * TAU, ox = p.x + Math.sin(a) * R, oz = p.z + Math.cos(a) * R;
          for (const e of this.enemies) {
            if (!e.alive || Math.hypot(e.x - ox, e.z - oz) > e.r + (bao ? 0.42 : 0.34) || (p.orbHit.get(e.id) || 0) > this.time) continue;
            p.orbHit.set(e.id, this.time + (bao ? 0.4 / tocVk(bao, 1) : 0.5 / tocVk(v)) / nt / (1 + dan_ * 0.15));
            const [g, c] = roll(bao ? (42 + bao * 8) * suc(9, bao, p) : (6 + v * 3) * yeu(v) * suc(1, v, p));
            this.hurtEnemy(e, g, p, e.x - p.x, e.z - p.z, 4.5, c, bao ? 9 : 1); e.cham = Math.max(e.cham || 0, this.time + 0.7); e.lanh = (e.lanh || 0) + 1;
            if (e.lanh >= 3) { e.lanh = 0; if (this.choang(e, bao ? 1.3 : 1, true) && bao >= 5) this.setBang(p, e, bao, A); }
            if (bao && this.R() < 0.35) this.set_(p, e, 2 + (bao >> 1), (32 + bao * 7) * suc(9, bao, p), roll, null, 9);
          }
        }
        if (p.orbHit.size > 200) p.orbHit.clear();
        if (bao && p.cd[9] <= 0 && near(4 * A)) {
          p.cd[9] = 4.6 - bao * 0.2; this.ev(EV.BANG, p.slot, p.x, p.z, 4.4 * A); let setCon = 8;
          this.vong(p, p.x, p.z, 4.4 * A, (58 + bao * 15) * suc(9, bao, p), { day: 5, cham: 2.5, choang: 1.2, bang: true, nguon: 9, trenDong: bao >= 5 ? (e) => { if (setCon-- > 0) this.setBang(p, e, bao, A); } : null });
          this.vongLai(p, dan_, 0.5, () => { this.ev(EV.BANG, p.slot, p.x, p.z, 4.4 * A); this.vong(p, p.x, p.z, 4.4 * A, (58 + bao * 15) * suc(9, bao, p) * VONG, { day: 3, cham: 2.5, nguon: 9 }); });
        }
      }
      if (h && p.cd[2] <= 0) {
        const t = near(10 * A);
        if (t) {
          p.cd[2] = 1.35 - h * 0.08; this.ev(EV.CAST, p.slot, p.x, p.z, Math.atan2(t.x - p.x, t.z - p.z), 2);
          for (let i = 0; i < 1 + (h >> 1) + (p.H.orb || 0) + dan_; i++) { // Seraphine bắn thêm cầu
            const a = Math.atan2(t.x - p.x, t.z - p.z) + (i % 2 ? 1 : -1) * (0.5 + i * 0.25), b = { id: this.nextId = (this.nextId % 65000) + 1, x: p.x, z: p.z, a, v: 9 * this.bay(p), life: 2.2, p, dmg: (9.5 + h * 2.7) * yeu(h) * suc(2, h, p), nay: (h > 1) + (h > 3), nguon: 2, v5: h >= 5 };
            this.bolts.push(b); this.ev(EV.BOLT, b.id, b.x, b.z, a, p.slot);
          }
        }
      }
      if (s && p.cd[3] <= 0) {
        const t = near(7.5 * A);
        if (t) {
          p.cd[3] = 2.5 - s * 0.16; this.ev(EV.CAST, p.slot, p.x, p.z, Math.atan2(t.x - p.x, t.z - p.z), 3);
          for (const q of this.themCho(p, 7.5 * A, [t], dan_)) this.set_(p, null, 2 + s, (11 + s * 5) * yeu(s) * suc(3, s, p), roll, q, 3, s >= 5);
        }
      }
      if (bow && p.cd[4] <= 0) { // có con áp sát thì bắn nó, không thì nhắm con còn nhiều máu nhất; bắn liên tiếp cùng một hướng
        let t = near(2.4), m = 0; if (!t) for (const e of this.enemies) if (e.alive && e.state !== ST.RISE && e.hp > m && Math.hypot(e.x - p.x, e.z - p.z) < 10.5 * A) { m = e.hp; t = e; }
        if (t) { p.cd[4] = 1.18 - bow * 0.05; p.noA = Math.atan2(t.x - p.x, t.z - p.z); p.noN = 1 + (bow > 2) + (bow > 4) + dan_; p.noT = 0; this.ev(EV.CAST, p.slot, p.x, p.z, p.noA, 4); }
      }
      if (p.noN > 0) { p.noT -= dt; if (p.noT <= 0) { p.noT = 0.11; p.noN--; const dai = bow >= 5 && p.noN === 0; this.ten(p, p.noA, (12 + bow * 7.2) * yeu(bow) * suc(4, bow, p) * (dai ? 1.15 : 1), dai ? 0.54 : 0.46, 99, dai ? 9 : 1, null, 4, dai ? { alwaysCrit: true, v5: true } : null); } }
      if (ham && p.cd[5] <= 0) { const t = this.dong(p, 6 * A); if (t) { p.cd[5] = 2 - ham * 0.12; const a = Math.atan2(t.x - p.x, t.z - p.z); this.ev(EV.SWING, p.slot, p.x, p.z, a, 2, 2); this.themCho(p, 6 * A, [t], dan_).forEach((q, i) => this.spike(p, q.x + q.vx * 0.3, q.z + q.vz * 0.3, (1.75 + ham * 0.13) * A, (17 + ham * 8.2) * yeu(ham) * suc(5, ham, p), 0.45 + i * 0.16, 2, null, 5, ham >= 5 && i === 0)); } }
      if (scy) { // quét một vòng, móc quái lại gần; bậc V nhát thứ ba rộng gấp rưỡi, kết liễu mạnh hơn
        const R = (2.6 + scy * 0.16) * A;
        if (p.scyIn > 0) {
          p.scyIn -= dt;
          if (p.scyIn <= 0) {
            const to = scy >= 5 && p.haiTo, r0 = to ? R * 1.5 : R, gat = to ? 0.3 : 0.1 + scy * 0.02, md = to ? 1.05 : 1;
            this.dapNen(p.x, p.z, r0); if (to) this.ev(EV.V5, 7, p.x, p.z, r0, p.haiA || 0);
            this.vong(p, p.x, p.z, r0, (14 + scy * 5.5) * yeu(scy) * suc(7, scy, p) * md, { day: to ? -7 : -5, gat, nguon: 7 });
            this.vongLai(p, dan_, 0.24, () => { this.ev(EV.SWING, p.slot, p.x, p.z, p.face + Math.PI, 3, R); this.vong(p, p.x, p.z, R, (14 + scy * 5.5) * yeu(scy) * suc(7, scy, p) * VONG, { day: -2, gat: 0.1 + scy * 0.02, nguon: 7 }); });
          }
        } else if (p.cd[7] <= 0) {
          const t = near(R * 0.92);
          if (t) { p.cd[7] = 1.15 - scy * 0.06; p.scyIn = 0.2; p.haiN = ((p.haiN || 0) + 1) % 3; p.haiTo = scy >= 5 && p.haiN === 0; p.haiA = Math.atan2(t.x - p.x, t.z - p.z); this.ev(EV.SWING, p.slot, p.x, p.z, p.haiA, 3, p.haiTo ? R * 1.5 : R); }
        }
      }
      if (kiem) { // Đại Kiếm Phán Quyết: chém tròn, cứ hai nhát thì gọi thánh kiếm giáng xuống chỗ đông nhất
        const R = (3 + kiem * 0.14) * A;
        if (p.kiemIn > 0) { p.kiemIn -= dt; if (p.kiemIn <= 0) { this.dapNen(p.x, p.z, R); this.vong(p, p.x, p.z, R, (60 + kiem * 11) * suc(8, kiem, p), { day: 9, nguon: 8 }); this.vongLai(p, dan_, 0.26, () => { this.ev(EV.SWING, p.slot, p.x, p.z, p.face + Math.PI, 4, R); this.vong(p, p.x, p.z, R, (60 + kiem * 11) * suc(8, kiem, p) * VONG, { day: 4, nguon: 8 }); }); if ((p.kiemN = (p.kiemN || 0) + 1) % 2 === 0) { const t = this.dong(p, 7.5 * A); if (t) this.themCho(p, 7.5 * A, [t], dan_).forEach((q, i) => this.spike(p, q.x, q.z, (2.5 + kiem * 0.12) * A, (112 + kiem * 24) * suc(8, kiem, p) * (i ? VONG : 1), 0.55 + i * 0.2, 3, null, 8, kiem >= 5 && i === 0)); } } }
        else if (p.cd[8] <= 0) { const t = near(Math.max(R, 5)); if (t) { p.cd[8] = 1.15 - kiem * 0.05; p.kiemIn = 0.2; this.ev(EV.SWING, p.slot, p.x, p.z, Math.atan2(t.x - p.x, t.z - p.z), 4, R); } }
      }
      if (mat) { // Mắt Vực Thẳm: mỗi tia bám một con, con khoẻ nhất trước; thêm đạn thì thêm tia; bậc V tia tắt thì con ngươi nổ tung ở đích
        const xaT = Math.min(19, 10.5 * A); if (p.tia > 0) {
          p.tia -= dt; p.tiaN -= dt; const L = this.gan(p, xaT - 0.5, 60).sort((a, b) => b.hp - a.hp), chon = []; p.tiaA.forEach((a, i) => { const t = L.find((e) => !chon.includes(e) && (!i || chon.every((c) => Math.abs(angDiff(Math.atan2(c.x - p.x, c.z - p.z), Math.atan2(e.x - p.x, e.z - p.z))) > 0.35))) || L[0]; if (!t) return; const trung = chon.includes(t); chon.push(t); p.tiaA[i] = a + Math.max(-1.9 * dt, Math.min(1.9 * dt, angDiff(a, Math.atan2(t.x - p.x, t.z - p.z) + (trung ? (i % 2 ? 0.07 : -0.07) : 0)))); });
          if (p.tiaN <= 0) { p.tiaN = 0.12; const w = 0.5 * A; p.tiaA.forEach((g0, i) => { const sx = Math.sin(g0), sz = Math.cos(g0); this.ev(EV.MAT, p.slot, p.x, p.z, g0, i * 20 + xaT, w); let dich = null, xaN = 0; for (const e of [...this.enemies]) { const dx = e.x - p.x, dz = e.z - p.z, f = dx * sx + dz * sz; if (!e.alive || e.state === ST.RISE || f < 0 || f > xaT || Math.abs(dx * sz - dz * sx) > w + e.r) continue; if (f > xaN) { xaN = f; dich = [e.x, e.z]; } const [g, c] = roll((MAT_.dau + mat * MAT_.them) * suc(11, mat, p) * (i ? MAT_.phu : 1)); this.hurtEnemy(e, g, p, sx, sz, 1.2, c, 11); } if (dich) (p.tiaDich ||= [])[i] = dich; }); }
          if (p.tia <= 0 && mat >= 5) {
            const R = 2.6 * A;
            p.tiaA.slice(0, 3).forEach((g0, i) => {
              const d = p.tiaDich?.[i], fx = d ? d[0] : p.x + Math.sin(g0) * Math.min(xaT * 0.72, 7.5), fz = d ? d[1] : p.z + Math.cos(g0) * Math.min(xaT * 0.72, 7.5);
              const ex = Math.max(-ARENA + 1, Math.min(ARENA - 1, fx)), ez = Math.max(-ARENA + 1, Math.min(ARENA - 1, fz));
              this.ev(EV.V5, 11, ex, ez, R);
              this.vong(p, ex, ez, R, (MAT_.dau + mat * MAT_.them) * suc(11, mat, p) * 3.2 * (i ? MAT_.phu : 1), { day: 10, nguon: 11 });
            });
            p.tiaDich = null;
          }
        } else if (p.cd[11] <= 0) { const t = near(xaT - 1); if (t) { p.cd[11] = 2.7 - mat * 0.12; p.tia = 1.15 + mat * 0.09; p.tiaN = 0.25; p.tiaDich = []; const a = Math.atan2(t.x - p.x, t.z - p.z); p.tiaA = Array.from({ length: 1 + Math.min(4, dan_) }, (_, i) => a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5); this.ev(EV.MAT, p.slot, p.x, p.z, a, 0, 0); this.ev(EV.CAST, p.slot, p.x, p.z, a, 4); } }
      }
      if (binh && p.cd[12] <= 0) { const t = this.dong(p, 7.5 * A); if (t) { p.cd[12] = 2.5 - binh * 0.12; this.ev(EV.CAST, p.slot, p.x, p.z, Math.atan2(t.x - p.x, t.z - p.z), 3); for (const q of this.themCho(p, 7.5 * A, [t], dan_)) this.zone(p, q.x, q.z, (1.35 + binh * 0.08) * A, 2.6 + binh * 0.15, (5 + binh * 2.6) * yeu(binh) * suc(12, binh, p), 0, 12, binh >= 5); } }
      if (cung && p.cd[13] <= 0) { const t = near(10 * A); if (t) { p.cd[13] = 1.25 - cung * 0.06; const n = 1 + (cung > 3) + dan_, a0 = Math.atan2(t.x - p.x, t.z - p.z); this.ev(EV.CAST, p.slot, p.x, p.z, a0, 4); for (let i = 0; i < n; i++) this.ten(p, a0 + (i - (n - 1) / 2) * 0.3, (13 + cung * 5.5) * yeu(cung) * suc(13, cung, p), 0.8, 0, 4, null, 13, { v5: cung >= 5 }).manh = 4 + (cung >> 1) + Math.round((A - 1) * 10); } }
      if (qua && p.cd[14] <= 0) { const t = near(6.5 * A); if (t) { p.cd[14] = 1.55 - qua * 0.07; const n = 2 + (qua >> 1) + dan_, a0 = Math.atan2(t.x - p.x, t.z - p.z); this.ev(EV.CAST, p.slot, p.x, p.z, a0, 4); for (let i = 0; i < n; i++) this.ten(p, a0 + (i - (n - 1) / 2) * 0.36, (6 + qua * 2.1) * yeu(qua) * suc(14, qua, p), 1.7, 99, 5, null, 14, { v5: qua >= 5, setT: 0 }); } }
      if (gai && p.cd[15] <= 0) { const t = near(7); if (t) { p.cd[15] = 1.95 - gai * 0.09; const a0 = Math.atan2(t.x - p.x, t.z - p.z), n = 4 + (gai >> 1) + Math.round((A - 1) * 4), rg = 0.85 + (A - 1) * 2; this.ev(EV.CAST, p.slot, p.x, p.z, a0, 4); for (let q = 0; q <= dan_; q++) { const a = a0 + (q ? (q % 2 ? 1 : -1) * 0.55 * Math.ceil(q / 2) : 0), nho = new Set(); for (let j = 0; j < n; j++) { const d = 1.1 + j * 1.15, hoa = gai >= 5 && j === n - 1; this.spike(p, p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, hoa ? rg * 1.85 : rg, (17 + gai * 7) * yeu(gai) * suc(15, gai, p) * (hoa ? 1.2 : 1), 0.12 + j * 0.07, 0, hoa ? null : nho, 15, hoa); } } } }
      if (thach && p.cd[16] <= 0) { const n = 2 + (thach >> 1) + dan_, L = this.gan(p, 9 * A, n); if (L.length) { for (let i = 0; L.length < n; i++) L.push(L[i]); p.cd[16] = 2.1 - thach * 0.1; const roi = (e, to) => this.spike(p, e.x, e.z, (to ? 3.4 : 2.1) * A, (100 + thach * 9) * suc(16, thach, p) * (to ? 1.75 : 1), to ? 0.72 : 0.55, 1, null, 16, to); L.forEach((e, i) => { const to = thach >= 5 && i === 0, lap = L.slice(0, i).filter((q) => q === e).length; if (lap) this.sau(lap * 0.3, () => { if (e.alive) roi(e, to); }, e); else roi(e, to); }); } }
      danhVk2(this, p, A, dan_);
      if (bay && p.cd[17] <= 0) { const t = near(10); if (t) { p.cd[17] = 3.9 - bay * 0.16; this.ev(EV.CAST, p.slot, p.x, p.z, Math.atan2(t.x - p.x, t.z - p.z), 4); for (let i = 0; i < 1 + (bay > 3) + Math.min(3, dan_); i++) this.quas.push({ id: this.nextId = (this.nextId % 65000) + 1, p, x: p.x + i * 0.8, z: p.z, r: (1.45 + bay * 0.05) * A, dmg: QUA_[bay] * suc(17, bay, p), life: (3.3 + bay * 0.15) * (1 + p.m.dur), nh: 0.2, bao: 0, tranh: 0, v5: bay >= 5 }); } }
      this.goiQuan(p, tome, quan, dt);
    }
    for (const b of this.bolts) {
      b.life -= dt; if (this.nen.size) this.dapNen(b.x, b.z, 0.35);
      if (b.kind) { // tên nỏ, tên băng, lông quạ, kiếm khí lửa, đại tiễn, lông máu
        if (b.kind === 5) { // lông quạ: bay chậm dần, rồi quay về tay chủ; bậc V gọi sét dọc đường về
          const t0 = b.t; b.t += dt; if (b.t < b.vong) b.v = V_TEN[5] * b.f * (1 - b.t / b.vong * 0.85); else {
            if (t0 < b.vong) b.hit.clear(); const dx = b.p.x - b.x, dz = b.p.z - b.z; b.a = Math.atan2(dx, dz); b.v = Math.min(20, 3 + (b.t - b.vong) * 34) * b.f; if (Math.hypot(dx, dz) < 0.55 + b.v * dt) b.life = 0;
            if (b.v5 && b.life > 0) {
              b.setT = (b.setT || 0) - dt;
              if (b.setT <= 0) {
                b.setT = 0.24; const A = this.tam(b.p); let q = null, bd = 2.8 * A;
                for (const e of this.enemies) { const d = Math.hypot(e.x - b.x, e.z - b.z); if (e.alive && e.state !== ST.RISE && d < bd) { bd = d; q = e; } }
                if (q) { const cr = this.R() < this.crit(b.p) ? this.cx(b.p) : 1; this.ev(EV.V5, 14, b.x, b.z, q.x, q.z); this.hurtEnemy(q, b.dmg * 0.5 * this.power(b.p) * (0.9 + this.R() * 0.2) * cr, b.p, q.x - b.x, q.z - b.z, 3, cr > 1, 14); }
              }
            }
          }
        }
        const sx = Math.sin(b.a), sz = Math.cos(b.a), di = b.v * dt, x0 = b.x, z0 = b.z; b.x += sx * di; b.z += sz * di; // xét cả đoạn vừa bay qua, đạn nhanh mấy cũng không lọt qua quái
        for (const e of this.enemies) if (b.life > 0 && e.alive && e.state !== ST.RISE && !b.hit.has(e.id) && gachToi(e, x0, z0, sx, sz, di) < e.r + b.w) {
          if (b.kind !== 8 && this.doi_(e, b)) break; b.hit.add(e.id);
          if (b.kind === 4 || b.kind === 7) e.cham = this.time + 1.6;
          if (b.kind === 4 && b.v5) this.choang(e, 1.1, true);
          const crit = b.alwaysCrit || this.R() < this.crit(b.p);
          this.hurtEnemy(e, b.dmg * this.power(b.p) * (0.9 + this.R() * 0.2) * (crit ? this.cx(b.p) : 1), b.p, Math.sin(b.a), Math.cos(b.a), b.kind === 8 ? 6 : 5, crit, b.nguon);
          if (b.kind === 8 && b.burnDmg) this.thieu(e, b.p, b.burnDmg, 2, 0);
          if (b.kind === 9 && b.hit.size === 1) this.ev(EV.V5, 4, e.x, e.z, b.a);
          if (b.manh) {
            if (b.v5) {
              const nm = b.manh + 2; this.ev(EV.V5, 13, b.x, b.z, 1.5);
              for (let i = 0; i < nm; i++) { const m = this.ten(b.p, b.a + i / nm * TAU, b.dmg * 0.55, 0.34, 1, 7, b, 13); m.hit.add(e.id); }
            } else {
              for (let i = 0; i < b.manh; i++) { const m = this.ten(b.p, b.a + (i / (b.manh - 1) - 0.5) * 1.5, b.dmg * 0.42, 0.3, 1, 7, b, 13); m.hit.add(e.id); }
            }
          }
          if (b.hit.size > b.pierce) b.life = 0;
        }
        if (b.kind !== 5 && b.kind !== 8 && this.obstacles.some((o) => o.tall && Math.hypot(o.x - b.x, o.z - b.z) < o.r)) b.life = 0;
        if (b.life <= 0) this.ev(EV.BOLT_END, b.id, b.x, b.z, b.kind);
        continue;
      }
      const A = this.tam(b.p); let t = null, bd = 9 * A;
      for (const e of this.enemies) { const d = Math.hypot(e.x - b.x, e.z - b.z); if (e.alive && e.state !== ST.RISE && e.id !== b.bo && d < bd) { bd = d; t = e; } }
      if (t) b.a += Math.max(-7 * dt, Math.min(7 * dt, angDiff(b.a, Math.atan2(t.x - b.x, t.z - b.z))));
      b.x += Math.sin(b.a) * b.v * dt; b.z += Math.cos(b.a) * b.v * dt;
      if (t && Math.hypot(t.x - b.x, t.z - b.z) < t.r + 0.35 && !this.doi_(t, b)) {
        const cr = this.R() < this.crit(b.p) ? this.cx(b.p) : 1;
        this.hurtEnemy(t, b.dmg * this.power(b.p) * cr, b.p, Math.sin(b.a), Math.cos(b.a), b.p.H.no ? 5.5 : 3.5, cr > 1, b.nguon ?? 2); b.life = 0;
        for (let i = 0; i < (b.vo || 0); i++) this.bolt(b.p, b.x, b.z, b.a + 1.2 + i * 1.9, b.dmg * 0.4, 0.9, 0, t.id, b.nguon ?? 2, false); // vỡ thành ba mảnh, mảnh né con vừa trúng
        if (b.nay) { let q = null, qd = 5.5 * A; for (const e of this.enemies) { const d = Math.hypot(e.x - b.x, e.z - b.z); if (e !== t && e.alive && e.state !== ST.RISE && d < qd) { qd = d; q = e; } } if (q) { const nb = this.bolt(b.p, b.x, b.z, Math.atan2(q.x - b.x, q.z - b.z), b.dmg * 0.75, 1.2, 0, t.id, b.nguon ?? 2, b.v5); nb.nay = b.nay - 1; } else if (b.v5 && this.hoDen.length < 4) { const rH = 2.0 * A; this.hoDen.push({ p: b.p, x: b.x, z: b.z, r: rH, life: 1.2, nh: 0.4, dmg: b.dmg * 0.16, nguon: 2 }); this.ev(EV.V5, 2, b.x, b.z, rH, 1.2); } } // nảy sang con khác
        else if (b.v5 && this.hoDen.length < 4) { const rH = 2.0 * A; this.hoDen.push({ p: b.p, x: b.x, z: b.z, r: rH, life: 1.2, nh: 0.4, dmg: b.dmg * 0.16, nguon: 2 }); this.ev(EV.V5, 2, b.x, b.z, rH, 1.2); } // Cầu Hư Không bậc V: hố đen kéo quái lại
        const no = (b.p.H.no || 0) * A + Math.max(0, A - 1 - (b.p.H.area || 0)) * 2.4; if (no > 0.1) { if (no > 0.4) this.ev(EV.BURST, b.id, b.x, b.z, no); for (const e of this.enemies) if (e !== t && e.alive && Math.hypot(e.x - b.x, e.z - b.z) - e.r < no) this.hurtEnemy(e, b.dmg * this.power(b.p) * 0.5 * cr, b.p, e.x - b.x, e.z - b.z, b.p.H.no ? 5 : 2, cr > 1, b.nguon ?? 2); }
      } // cầu của Seraphine nổ lan, đẩy đám đông ra
      if (b.life <= 0) this.ev(EV.BOLT_END, b.id, b.x, b.z);
    }
    this.bolts = this.bolts.filter((b) => b.life > 0);
  }

  /** Giữ đủ quân cho một người: xương theo bậc sách, không quá ba con; huyền thoại thì thêm một Tử Thần. */
  goiQuan(p, tome, quan, dt) {
    const con = Math.min(XUONG.max, (quan ? XUONG.max : XUONG.con[tome]) + p.m.minion), co = this.allies.filter((a) => a.p === p && !a.than).length;
    if (co < con && p.cd[6] <= 0) { p.cd[6] = quan ? 2.4 : XUONG.nhip[tome]; this.goiXuong(p, quan ? 5 : XUONG.song[tome] || 3); }
    if (quan && !this.allies.some((a) => a.p === p && a.than)) { const m = this.goiXuong(p, 1e9); m.than = true; m.dur = 0.9; m.cd = 1; }
  }
  goiXuong(p, song) { const a = this.R() * TAU, m = { id: this.nextId = (this.nextId % 65000) + 1, p, x: p.x + Math.sin(a) * 1.2, z: p.z + Math.cos(a) * 1.2, vx: 0, vz: 0, r: 0.34, face: a, state: ST.RISE, t: 0, dur: 0.6, cd: 0, life: song * (1 + p.m.dur + p.m.minion * 0.2), seed: this.R() * TAU }; this.allies.push(m); this.ev(EV.CALL, p.slot, m.x, m.z); return m; }
  /** Tử Thần: lướt tới chỗ quái đông nhất quanh chủ rồi quét hái một vòng lớn. Lúc rảnh đứng bên phải màn hình, chừa sau lưng cho Susano'o. */
  stepThan(m, dt) {
    const q = m.p.weapons[10]; if (!q) { m.life = 0; return; } if (m.p.down) return; const R = (2.9 + q * 0.12) * this.tam(m.p);
    if (m.state === ST.RISE) { if (m.t >= m.dur) { m.state = ST.MOVE; m.t = 0; } return; }
    if (m.state === ST.HIT) {
      if (!m.done && m.t > 0.3) {
        m.done = true; this.ev(EV.GAT, m.p.slot, m.x, m.z, R, m.face);
        this.vong(m.p, m.x, m.z, R, (74 + q * 15) * suc(10, q, m.p), { day: -4, gat: 0.16, nguon: 10 });
        if (q >= 5) { // Đạo Quân Tử Thần bậc V: quét thêm nhát thứ hai, rộng hơn
          const R2 = R * 1.4, x2 = m.x, z2 = m.z, a2 = m.face + Math.PI;
          this.sau(0.28, () => { if (!m.p.down && this.players.has(m.p.slot)) { this.ev(EV.V5, 10, x2, z2, R2, a2); this.vong(m.p, x2, z2, R2, (74 + q * 15) * suc(10, q, m.p) * 0.8, { day: -6, gat: 0.22, nguon: 10 }); } });
        }
        this.vongLai(m.p, m.p.m.proj, 0.26, () => { this.ev(EV.GAT, m.p.slot, m.x, m.z, R, m.face + Math.PI); this.vong(m.p, m.x, m.z, R, (74 + q * 15) * suc(10, q, m.p) * VONG, { day: -2, gat: 0.16, nguon: 10 }); });
      }
      if (m.t >= m.dur) { m.state = ST.MOVE; m.t = 0; m.cd = (1.55 - q * 0.08) / tocVk(q, 1) / this.haste(m.p) / NHANH[10]; } return;
    }
    if (m.cd <= 0 && (!m.dich?.alive || m.t > 2)) { m.dich = this.dong(m.p, 8.5); m.t = 0; } const t = m.cd <= 0 && m.dich?.alive ? m.dich : null, gx = t ? t.x : m.p.x + Math.cos(HUONG_MAY) * 2.2, gz = t ? t.z : m.p.z - Math.sin(HUONG_MAY) * 2.2, dx = gx - m.x, dz = gz - m.z, d = Math.hypot(dx, dz) || 1e-3, v = Math.min(t ? 11 : 6, d * 5);
    m.x += dx / d * v * dt; m.z += dz / d * v * dt; m.vx = dx / d * v; m.vz = dz / d * v; if (d > 0.3) m.face += angDiff(m.face, Math.atan2(dx, dz)) * Math.min(1, dt * 9); if (t && d < 1.1) { m.state = ST.HIT; m.t = 0; m.dur = 0.62; m.done = false; m.dich = null; }
  }
  /** Lính xương của Morthis: bám theo chủ, thấy quái gần thì lao vào chém. */
  stepAllies(dt) {
    for (const m of this.allies) {
      m.t += dt; m.life -= dt; m.cd -= dt;
      if (m.life <= 0 && !m.than && this.players.has(m.p.slot)) {
        const nguon = m.p.weapons[10] ? 10 : 6, q = m.p.weapons[10] ? 5 : m.p.weapons[6], v5 = m.p.weapons[6] >= 5 && !m.p.weapons[10];
        const R = 1.8 * (v5 ? 1.5 : 1) * this.tam(m.p);
        this.ev(EV.CALL, m.p.slot, m.x, m.z, R); if (v5) this.ev(EV.V5, 60, m.x, m.z, R);
        this.vong(m.p, m.x, m.z, R, (18 + q * 10) * yeu(q) * (m.p.weapons[10] ? suc(10, m.p.weapons[10], m.p) : suc(6, q, m.p)) * (v5 ? 1.1 : 1), { day: v5 ? 9 : 7, nguon }); continue;
      } // hết hạn thì nổ hồn (Kinh Gọi Hồn bậc V nổ to gấp rưỡi)
      if (!this.players.has(m.p.slot)) m.life = 0; if (m.than) { this.stepThan(m, dt); continue; }
      let t = null, bd = 7.5; for (const e of this.enemies) { const d = Math.hypot(e.x - m.x, e.z - m.z) - e.r; if (e.alive && e.state !== ST.RISE && d < bd && Math.hypot(e.x - m.p.x, e.z - m.p.z) < 9) { bd = d; t = e; } }
      let vx = 0, vz = 0;
      if (m.state === ST.RISE) { if (m.t >= m.dur) { m.state = ST.MOVE; m.t = 0; } }
      else if (m.state === ST.HIT) {
        if (!m.done && m.t > 0.16) {
          m.done = true; const R = 1.35 * this.tam(m.p), nguon = m.p.weapons[10] ? 10 : 6, v5 = m.p.weapons[6] >= 5 && !m.p.weapons[10];
          if (v5) this.ev(EV.V5, 6, m.x, m.z, R);
          const chem = (nhe) => { for (const e of [...this.enemies]) { const dx = e.x - m.x, dz = e.z - m.z, cr = this.R() < this.crit(m.p) ? this.cx(m.p) : 1; if (e.alive && e.state !== ST.RISE && Math.hypot(dx, dz) - e.r < R * (nhe < 1 ? 1.35 : 1) && (v5 || nhe < 1 || Math.abs(angDiff(m.face, Math.atan2(dx, dz))) < 1.1)) this.hurtEnemy(e, (m.p.weapons[10] ? (57 + m.p.weapons[10] * 11) * suc(10, m.p.weapons[10], m.p) : (30 + m.p.weapons[6] * 9) * yeu(m.p.weapons[6]) * suc(6, m.p.weapons[6], m.p)) * this.power(m.p) * (0.9 + this.R() * 0.2) * cr * nhe, m.p, dx, dz, 5, cr > 1, nguon); } };
          chem(1); this.vongLai(m.p, m.p.m.proj, 0.2, () => chem(VONG));
        }
        if (m.t >= m.dur) { m.state = ST.MOVE; m.t = 0; m.cd = 0.45 / this.haste(m.p); }
      } else {
        const gx = t ? t.x : m.p.x + Math.sin(m.seed) * 1.7, gz = t ? t.z : m.p.z + Math.cos(m.seed) * 1.7, dx = gx - m.x, dz = gz - m.z, d = Math.hypot(dx, dz) || 1e-3, far = Math.hypot(m.p.x - m.x, m.p.z - m.z);
        if (far > 16) { m.x = m.p.x; m.z = m.p.z; }
        if (t && bd < 0.95) { m.face += angDiff(m.face, Math.atan2(dx, dz)) * Math.min(1, dt * 12); if (m.cd <= 0) { m.state = ST.HIT; m.t = 0; m.dur = 0.5; m.done = false; } }
        else if (d > 0.35) { const dir = this.steer({ x: m.x, z: m.z, r: m.r, bias: 1 }, Math.atan2(dx, dz)), v = t || d > 3 ? 4.6 : 2.6; vx = Math.sin(dir) * v; vz = Math.cos(dir) * v; m.face += angDiff(m.face, dir) * Math.min(1, dt * 10); }
      }
      const k = Math.min(1, dt * 9); m.vx += (vx - m.vx) * k; m.vz += (vz - m.vz) * k; for (const o of this.allies) if (o !== m) { const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz); if (d < 0.7 && d > 1e-4) { m.x += dx / d * (0.7 - d) * 0.3; m.z += dz / d * (0.7 - d) * 0.3; } }
      m.x += m.vx * dt; m.z += m.vz * dt; collideStatic(m, this.obstacles);
    }
    this.allies = this.allies.filter((m) => m.life > 0);
  }

  stepShots(dt) {
    for (const s of this.shots) {
      if (s.treo > 0) { s.treo -= dt; if (s.treo <= 0) { s.vx = Math.sin(s.a) * s.v2; s.vz = Math.cos(s.a) * s.v2; this.ev(EV.SHOT, s.id, s.x, s.z, s.vx, s.vz, s.kind); } }
      const x0 = s.x, z0 = s.z;
      s.x += s.vx * dt; s.z += s.vz * dt; s.life -= dt;
      if (Math.abs(s.x) > ARENA || Math.abs(s.z) > ARENA || this.obstacles.some((o) => o.tall && Math.hypot(o.x - s.x, o.z - s.z) < o.r + 0.1)) s.life = 0;
      const dx = s.x - x0, dz = s.z - z0, di = Math.hypot(dx, dz);
      for (const p of this.players.values()) if (s.life > 0 && !p.down && p.online && (di > 1e-4 ? gachToi(p, x0, z0, dx / di, dz / di, di) : Math.hypot(p.x - s.x, p.z - s.z)) < p.r + 0.2) { this.hurtPlayer(p, s.dmg, x0, z0); s.life = 0; }
      if (s.life <= 0) this.ev(EV.SHOT_END, s.id, s.x, s.z);
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    for (const r of this.rings) {
      r.r += 7.2 * dt;
      for (const p of this.players.values()) if (!r.hit.has(p.slot) && Math.abs(Math.hypot(p.x - r.x, p.z - r.z) - r.r) < 0.42 && !p.down && p.online) {
        if (inGap(r.khe, Math.atan2(p.x - r.x, p.z - r.z))) { r.hit.add(p.slot); continue; } // đứng đúng khe hở thì vòng âm đi qua
        if (this.hurtPlayer(p, r.dmg, r.x, r.z)) r.hit.add(p.slot);
      }
    }
    this.rings = this.rings.filter((r) => r.r < TAM_CHUONG);
  }

  hurtPlayer(p, dmg, x, z) {
    if (p.down || !p.online || p.safe > 0) return false; if (this.loi >= 2) dmg *= 1.25;
    if (p.m.dodge && this.R() < p.m.dodge) { p.safe = 0.3; this.ev(EV.BLOCK, p.slot, p.x, p.z); return true; }
    if (p.m.phan) { const e = this.enemies.find((q) => q.alive && Math.hypot(q.x - x, q.z - z) < 0.6 + q.r); if (e) this.hurtEnemy(e, dmg * 0.4 * hpScale(this.wave, 1), p, e.x - p.x, e.z - p.z, 6, false, 'khac'); }
    const chan = che(this, p); if (!chan) { p.safe = 0.12; return true; } if (doDon(this, p)) return true; dmg *= chan * (p.H.chiu || 1);
    if (p.stats.gai) for (const e of this.enemies) if (Math.hypot(e.x - p.x, e.z - p.z) - e.r < 1.6) this.hurtEnemy(e, p.stats.gai * 12, p, e.x - p.x, e.z - p.z, 6, false, 'khac');
    dmg = Math.max(1, Math.round(dmg - (p.stats.armor || 0) * 2 - p.m.armor));
    const mat = Math.min(Math.max(0, p.hp), dmg); p.tk.chiu += mat;
    p.hp -= dmg; p.safe = 0.4;
    this.ev(EV.HURT_P, p.slot, p.x, p.z, dmg, p.x - x, p.z - z);
    if (p.hp <= 0 && ((p.m.phuong && !p.daPhuong) || (tho(p.tho, 'hut') && !p.daHut))) { const f = p.m.phuong && !p.daPhuong; if (f) p.daPhuong = true; else p.daHut = true; p.hp = Math.round(p.maxHp * (f ? 0.5 : 0.4)); p.safe = 2; this.ev(EV.REVIVE, p.slot, p.x, p.z); return true; }
    if (p.hp <= 0) { p.hp = 0; p.down = true; p.revive = 0; p.tk.guc++; this.ev(EV.DOWN, p.slot, p.x, p.z); }
    return true;
  }

  stepRevive(dt) {
    for (const p of this.players.values()) {
      if (!p.down || p.daCuu) { if (p.down) p.revive = 0; continue; }
      const mates = [...this.players.values()].filter((q) => !q.down && q.online && Math.hypot(q.x - p.x, q.z - p.z) < 1.7);
      p.revive = Math.max(0, p.revive + (mates.length ? dt / 2.8 : -dt / 4));
      if (p.revive >= 1) { p.daCuu = true; for (const m of mates) m.tk.cuu++; this.standUp(p, 0.4); }
    }
  }

  // ---------------------------------------------------------------- hồn, tim, lên cấp
  drop(kind, x, z, gia = 1) {
    if (!kind && this.drops.size > 90) { for (const d of this.drops.values()) if (!d.kind) { d.n += gia; return; } }
    const d = { id: this.nextId = (this.nextId % 65000) + 1, kind, x, z, n: gia, to: null, v: 0 };
    this.drops.set(d.id, d);
    this.ev(EV.DROP, d.id, x, z, kind);
  }

  moveDrops(dt) {
    for (const d of this.drops.values()) {
      if (!d.to || d.to.down) {
        d.to = null;
        for (const p of this.players.values()) {
          if (p.down || !p.online) continue;
          const r = 1.7 * (1 + p.m.reach + (p.stats.reach || 0) * 0.25), k = Math.hypot(p.x - d.x, p.z - d.z);
          if (k < r && (d.kind !== 1 || p.hp < p.maxHp)) { d.to = p; d.v = 3; }
        }
        if (!d.to) continue;
      }
      d.v += 34 * dt;
      const dx = d.to.x - d.x, dz = d.to.z - d.z, l = Math.hypot(dx, dz);
      if (l < 0.35 + d.v * dt) {
        this.drops.delete(d.id); this.ev(EV.TAKE, d.id, d.to.x, d.to.z, d.to.slot, d.kind);
        if (d.kind > 1) this.dungMon(d.to, d.kind); else if (d.kind) { const h = Math.round(Math.max(10 * CH.timHoi / 0.12, d.to.maxHp * CH.timHoi)), that = Math.min(d.to.maxHp - d.to.hp, h); d.to.hp = Math.min(d.to.maxHp, d.to.hp + h); if (that > 0) d.to.tk.hoi += that; this.ev(EV.HEAL, d.to.slot, d.to.x, d.to.z, h); } else this.gain(d.n * (1 + (d.to.stats.xp || 0) * 0.08));
      } else { d.x += dx / l * d.v * dt; d.z += dz / l * d.v * dt; }
    }
  }

  gain(n) {
    const doi = this.coMat, h = n * 0.12 * CH.hon * (doi > 1 ? CH['hon' + Math.min(4, doi)] : 1); for (const p of this.players.values()) p.hon += h * (1 + p.m.greed);
    this.xp += n * CH.kn * (1 + (this.coMat - 1) * -0.12);
    while (this.xp >= xpNeed(this.level)) { this.xp -= xpNeed(this.level); this.level++; for (const p of this.players.values()) this.tinhDo(p); if ([...this.players.values()].some((p) => this.conNang(p))) this.pending++; else for (const p of this.players.values()) if (!p.down) { const h = Math.min(p.maxHp - p.hp, Math.round(p.maxHp * 0.12)); if (h > 0) { p.hp += h; p.tk.hoi += h; this.ev(EV.HEAL, p.slot, p.x, p.z, h); } } this.ev(EV.LEVEL, this.level); }
  }

  /** Còn món nào nâng được không; hết rồi thì lên cấp chỉ hồi máu. */
  conNang(p) { return p.weapons.some((v, i) => v && v < WEAPON_MAX) || p.weapons.filter((v) => v).length < O_VK || STATS.filter((x) => p.stats[x.id]).length < O_TT || STATS.some((x) => p.stats[x.id] && p.stats[x.id] < x.max) || WEAPONS.some((w) => w.leg && p.weapons[w.a] >= WEAPON_MAX && p.weapons[w.b] >= WEAPON_MAX && p.stats[w.can]); }

  deal() {
    this.pending--; this.phase = PH.CARDS; this.wait = CH.chonThe;
    for (const p of this.players.values()) p.cards = this.boThe(p);
    this.dealt = true;
  }
  /** Đổi cả bộ thẻ lên cấp, số lần mua ở Điện Thờ. */
  doiThe(slot) { const p = this.players.get(slot); if (!p?.cards || p.cards[0].r !== undefined || p.doi < 1) return false; p.doi--; p.cards = this.boThe(p) || p.cards; this.dealt = true; return true; }
  boThe(p) {
    // ghép huyền thoại (đủ điều kiện rồi vẫn phải may, trượt nhiều thì dễ dần), rồi bốc trong các món nâng được hoặc còn ô trống
    const pool = [], out = [], ghep = [], st = (id) => p.stats[id] || 0, vk = p.weapons.filter((x) => x).length, tt = STATS.filter((x) => st(x.id)).length;
    WEAPONS.forEach((w, i) => {
      const lv = p.weapons[i];
      if (w.leg && !lv) { if (p.weapons[w.a] >= WEAPON_MAX && p.weapons[w.b] >= WEAPON_MAX && st(w.can)) ghep.push({ w: i, lv: 1, ghep: 1 }); return; }
      if (lv >= WEAPON_MAX || p.het.has(i) || (!lv && vk >= O_VK)) return;
      const g = w.leg ? null : ghepVoi(i); for (let k = lv ? (w.leg ? 4 : 5) : g && p.weapons[g.ban] ? 2 : vk < 2 ? 2 : 1; k--;) pool.push({ w: i, lv: lv + 1 }); // ưu tiên món đang nuôi và món ghép được với nó
    });
    STATS.forEach((x, i) => { const lv = st(x.id); if (lv < x.max && (lv || tt < O_TT)) for (let k = lv ? 2 : 1; k--;) pool.push({ s: i, lv: lv + 1 }); });
    if (ghep.length) { const co = p.weapons.filter((v, i) => v && WEAPONS[i].leg).length; if (!pool.length || this.R() < Math.max(GHEP.san, GHEP.dau - co * GHEP.bot) + p.truot * GHEP.truot) { p.truot = 0; out.push(ghep[(this.R() * ghep.length) | 0]); } else p.truot++; }
    while (out.length < 3 && pool.length) { const c = pool[(this.R() * pool.length) | 0]; out.push(c); for (let i = pool.length; i--;) if (pool[i].w === c.w && pool[i].s === c.s) pool.splice(i, 1); }
    return out.length ? out : null;
  }

  pick(slot, i) {
    const p = this.players.get(slot), c = p?.cards?.[i];
    if (!c) return false;
    if (c.r !== undefined) this.nhanDo(p, c.r);
    else if (c.ghep) { const w = WEAPONS[c.w]; for (const i of [w.a, w.b]) { p.weapons[i] = 0; p.het.add(i); } p.weapons[c.w] = 1; p.hitIn = p.scyIn = p.noN = 0; this.ev(EV.FUSE, p.slot, p.x, p.z, c.w); } // hai ô vũ khí gộp thành một, thuộc tính giữ nguyên
    else if (c.w !== undefined) p.weapons[c.w]++;
    else {
      const id = STATS[c.s].id; p.stats[id] = (p.stats[id] || 0) + 1;
      this.tinhDo(p);
    }
    p.cards = null;
    return true;
  }
}
