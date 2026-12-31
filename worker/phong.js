// Luật điều phối một phòng chơi chung (tách khỏi DurableObject để kiểm thử trực tiếp được).
import { Game, PH } from '../src/sim/game.js';
import { CH, MAX_PLAYERS, TICK } from '../src/sim/data.js';
import { decodeInput, encodeSnap } from '../src/net/protocol.js';

export const GIU_SANH = 15_000; // rớt mạng lúc chưa vào trận: giữ chỗ 15 giây. Trong trận: CH.giuCho
export const IM = 8000; // máy khách báo mỗi 2 giây; im 8 giây là đường truyền đã chết dù chưa đóng
export const IDLE = 15 * 60_000; // phòng chờ bỏ quên thì đóng, khỏi tốn hạn mức
export const DEM_TIEP = 2000; // đếm 2 giây rồi chạy lại sau khi bấm Chơi tiếp

export function refuse(ws, why) { ws.send(JSON.stringify({ t: 'no', why })); ws.close(4003, why); }
/** Tên người chơi: bỏ ký tự điều khiển, tối đa 14 chữ. */
export const clean = (s) => [...(s || '').replace(/[\p{C}<>]/gu, '').trim()].slice(0, 14).join('') || 'Kẻ Xuống Vực';

export class Phong {
  constructor({ now = () => Date.now(), autoTimer = true } = {}) {
    this.now = now; this.autoTimer = autoTimer;
    this.game = null; this.seats = new Map(); this.timer = null; this.tam = null; this.ket = null;
  }

  /** Gói tin báo trạng thái tạm dừng (hoặc đã chạy tiếp). */
  goiTam(now = this.now()) {
    return JSON.stringify(this.tam ? { t: 'tam', on: true, by: this.tam.name, slot: this.tam.slot, con: this.tam.den ? Math.max(0, this.tam.den - now) : 0, ...(this.tam.cho ? { cho: true } : {}) } : { t: 'tam', on: false });
  }

  /** Bỏ tạm dừng và đặt lại đồng hồ phòng để không bị nhảy cóc. */
  choiTiep(now = this.now()) {
    this.tam = null; this.clock = now; this.acc = 0;
    if (this.game) for (const p of this.game.players.values()) p.queue = [];
    this.all(this.goiTam(now));
  }

  /** Trận phải đứng đợi khi không còn ai có mặt, hoặc người còn đứng duy nhất đang mất kết nối. Trả về ghế đang được đợi. */
  canDoi() {
    const g = this.game; if (!g || g.phase === PH.LOBBY || g.phase === PH.OVER || g.phase === PH.WIN) return null;
    const L = [...this.seats.values()], xa = L.filter((s) => !s.ws); if (!xa.length) return null; if (xa.length === L.length) return xa[0];
    if ((g.phase !== PH.FIGHT && g.phase !== PH.INTER) || L.some((s) => s.ws && !g.players.get(s.slot).down)) return null;
    return xa.find((s) => !g.players.get(s.slot).down) || null;
  }

  /** Bắt đầu đợi, hoặc đợi xong thì đếm 2 giây rồi chạy lại. */
  xetDoi(now = this.now()) {
    const s = this.canDoi();
    if (s) { if (!this.tam?.cho || this.tam.den) { this.tam = { slot: s.slot, name: s.name, den: 0, cho: true }; this.all(this.goiTam(now)); } }
    else if (this.tam?.cho && !this.tam.den) { this.tam.den = now + DEM_TIEP; this.used = now; this.all(this.goiTam(now)); }
  }

  /** Bỏ hẳn một ghế. */
  boGhe(s) { this.seats.delete(s.slot); this.game?.removePlayer(s.slot); }

  join(ws, name, token, fresh, hero, L, loi) {
    if (!this.game && !fresh) return refuse(ws, 'Không có phòng này');
    this.game ||= new Game({ online: true, loi }); // người mở phòng chọn Lời Nguyền
    let seat = token && [...this.seats.values()].find((s) => s.token === token);
    if (seat) { if (seat.ws) { const old = seat.ws; seat.ws = null; try { old.close(4001, 'Mở ở nơi khác'); } catch { /* đã đóng */ } } }
    else {
      const slot = [0, 1, 2, 3].find((i) => !this.seats.has(i));
      if (slot === undefined || this.seats.size >= MAX_PLAYERS) return refuse(ws, 'Phòng đã đủ 4 người');
      if (this.game.phase !== PH.LOBBY && this.game.phase !== PH.OVER && this.game.phase !== PH.WIN) return refuse(ws, 'Phòng đang trong trận, đợi trận sau');
      seat = { slot, token: crypto.randomUUID(), name }; this.seats.set(slot, seat); this.game.addPlayer(slot, name, hero, L);
    }
    const now = this.now();
    seat.ws = ws; seat.gone = 0; seat.budget = 60; seat.at = now; const p = this.game.players.get(seat.slot); if (!p.online) p.safe = Math.max(p.safe, 2.5); p.online = true; p.queue = []; this.xetDoi(now);
    ws.send(JSON.stringify({ t: 'hello', slot: seat.slot, token: seat.token, loi: this.game.loi, giu: CH.giuCho, pha: this.game.phase, dot: this.game.wave, khu: this.game.khu, seed: this.game.seed, drops: [...this.game.drops.values()].map((d) => [d.id, d.kind, d.x, d.z]), ruong: this.game.ruong.filter((r) => !r.xong).map((r) => [r.id, r.x, r.z, r.dac]), nen: [...this.game.nen], cong: this.game.cong && [this.game.khu + 1, this.game.cong.x, this.game.cong.z] }));
    if (p.cards) ws.send(JSON.stringify({ t: 'cards', cards: p.cards }));
    if (p.cho) ws.send(JSON.stringify({ t: 'cho', cho: this.game.xemCho(seat.slot) }));
    if (this.tam) { ws.send(encodeSnap(this.game, [])); ws.send(this.goiTam(now)); }
    else if (this.ket && (this.game.phase === PH.OVER || this.game.phase === PH.WIN)) { ws.send(encodeSnap(this.game, [])); ws.send(JSON.stringify({ t: 'ket', data: this.ket })); }
    ws.addEventListener('message', (e) => this.message(seat, ws, e.data));
    const bye = () => {
      if (seat.ws !== ws) return;
      seat.ws = null; seat.gone = this.now(); const q = this.game?.players.get(seat.slot); if (q) q.online = false;
      if (this.tam && !this.tam.cho && this.tam.slot === seat.slot && !this.tam.den) this.choiTiep(this.now()); // người đã dừng rời phòng hoặc rớt mạng thì tự chạy tiếp
      this.roster();
    };
    seat.bye = bye; ws.addEventListener('close', bye); ws.addEventListener('error', bye);
    this.used = now; this.roster();
    if (!this.timer) { this.acc = 0; this.clock = now; if (this.autoTimer) this.timer = setInterval(() => this.beat(), 1000 / 30); }
  }

  message(seat, ws, data) {
    if (seat.ws !== ws) return;
    const now = this.now(); seat.budget = Math.min(90, seat.budget + (now - seat.at) * 0.06); seat.at = now; // tối đa ~60 gói/giây
    if (--seat.budget < 0) return;
    if (typeof data !== 'string') { if (this.tam) return; const i = decodeInput(data); if (i) { if (i.mx || i.mz) this.used = now; this.game.input(seat.slot, i); } return; }
    if (data.length > 200) return;
    let m; try { m = JSON.parse(data); } catch { return; }
    if (m.t === 'ping' && Number.isFinite(m.at)) ws.send(JSON.stringify({ t: 'pong', at: m.at }));
    else if (m.t === 'tam') {
      if (m.on) {
        if (!this.tam && (this.game.phase === PH.FIGHT || this.game.phase === PH.INTER)) {
          this.tam = { slot: seat.slot, name: seat.name, den: 0 }; this.used = now; this.acc = 0; this.clock = now; this.all(this.goiTam(now));
        }
      } else if (this.tam && !this.tam.den && !this.tam.cho) {
        this.tam.den = now + DEM_TIEP; this.used = now; this.all(this.goiTam(now));
      }
    }
    else if (m.t === 'roi') { seat.bye(); this.boGhe(seat); this.roster(); try { ws.close(1000); } catch { /* đã đóng */ } } // tự bấm rời phòng: trả chỗ ngay
    else if (m.t === 'pick' && Number.isInteger(m.i)) this.game.pick(seat.slot, m.i);
    else if (m.t === 'mua' && Number.isInteger(m.i)) this.game.mua(seat.slot, m.i);
    else if (m.t === 'khung' && Number.isFinite(m.a) && Number.isFinite(m.b)) this.game.datKhung(seat.slot, m.a, m.b);
    else if (m.t === 'doi') this.game.doiThe(seat.slot);
    else if (m.t === 'doicho') this.game.doiCho(seat.slot);
    else if (m.t === 'xong') this.game.xongCho(seat.slot);
    else if (m.t === 'start' && seat.slot === this.host()) { this.used = now; this.tam = null; this.ket = null; this.clock = now; this.acc = 0; this.game.start(); }
  }

  host() { return Math.min(...[...this.seats.values()].filter((s) => s.ws).map((s) => s.slot)); }

  roster() { this.all(JSON.stringify({ t: 'roster', host: this.host(), list: [...this.seats.values()].map((s) => ({ slot: s.slot, name: s.name, nv: this.game?.players.get(s.slot)?.hero || 0, on: !!s.ws })) })); }

  all(data) { for (const s of this.seats.values()) if (s.ws) try { s.ws.send(data); } catch { /* sẽ có sự kiện đóng */ } }

  beat() {
    const now = this.now(), g = this.game; if (!g) return; let gone = false;
    for (const s of this.seats.values()) if (s.ws && now - s.at > IM) { const w = s.ws; s.bye(); try { w.close(4002, 'Mất tín hiệu'); } catch { /* đã đóng */ } }
    for (const s of this.seats.values()) if (!s.ws && now - s.gone > (g.phase === PH.LOBBY ? GIU_SANH : CH.giuCho * 1000)) { this.boGhe(s); gone = true; }
    if (gone) this.roster();
    if (!this.seats.size || now - this.used > IDLE) return this.shut();
    this.xetDoi(now);
    if (this.tam) {
      if (this.tam.den > 0 && now >= this.tam.den) this.choiTiep(now);
      else { this.clock = now; this.acc = 0; return; }
    }
    this.acc = Math.min(this.acc + (now - this.clock) / 1000, 0.2); this.clock = now;
    while (this.acc >= TICK) {
      this.acc -= TICK; g.step(); if (g.players.size > 1 && this.canDoi()) this.acc = 0;
      if (g.dealt) { g.dealt = false; for (const s of this.seats.values()) if (s.ws) s.ws.send(JSON.stringify({ t: 'cards', cards: g.players.get(s.slot)?.cards || null })); }
      if (g.moCho) { g.moCho = false; for (const s of this.seats.values()) if (s.ws) s.ws.send(JSON.stringify({ t: 'cho', cho: g.xemCho(s.slot) })); }
      if ((g.phase === PH.OVER || g.phase === PH.WIN) && !this.ket) { this.ket = g.thongKe(); this.all(encodeSnap(g, g.events)); g.events = []; this.all(JSON.stringify({ t: 'ket', data: this.ket })); continue; }
      if (g.tick % 2 === 0) { this.all(encodeSnap(g, g.events)); g.events = []; }
    }
  }

  shut() { clearInterval(this.timer); this.timer = null; for (const s of this.seats.values()) try { s.ws?.close(4000, 'Phòng đã đóng'); } catch { /* đã đóng */ } this.seats.clear(); this.game = null; this.tam = null; this.ket = null; }
}
