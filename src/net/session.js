// Phiên chơi. Một mình: chạy luật chơi ngay trong trang. Online: nói chuyện với phòng trên máy chủ qua WebSocket.
// Hai kiểu có cùng cách dùng, nên phần hình và giao diện không cần biết đang chơi kiểu nào.
import { Game, PH } from '../sim/game.js';
import { buildMap } from '../sim/map.js';
import { TICK, khuCua } from '../sim/data.js';
import { stepPlayer } from '../sim/physics.js';
import { decodeSnap, encodeInput, encodeSnap } from './protocol.js';

/** Lúc chọn thẻ và trong Chợ thì mọi người đứng yên. */
const DUNG = (ph) => ph === PH.CARDS || ph === PH.CHO;

/** Ai đang được cứu, và những ai đang cứu: Map số ghế người gục → danh sách số ghế. Khoảng cách như stepRevive trong game.js. */
export function dangCuu(s) {
  const M = new Map(); if (s?.phase !== PH.FIGHT) return M;
  for (const p of s.players) if (p.down && !p.daCuu) { const L = s.players.filter((q) => !q.down && q.online && Math.hypot(q.x - p.x, q.z - p.z) < 1.7).map((q) => q.slot); if (L.length) M.set(p.slot, L); }
  return M;
}

class Session {
  constructor() {
    this.snaps = []; this.slot = 0; this.names = new Map(); this.seq = 0; this.pending = []; this.me = null; this.prev = null; this.err = { x: 0, z: 0 };
    this.acc = 0; this.render = 0; this.delay = 1; this.paused = false; this.tamInfo = null; this.ket = null;
    this.onEvents = () => {}; this.onCards = () => {}; this.onCho = () => {}; this.onRoster = () => {}; this.onTam = () => {}; this.onKet = () => {}; this.onClose = () => {}; this.input = { mx: 0, mz: 0 }; this.queue = []; this.last = null; this.ping = 0;
  }
  setMap(seed, khu = 0) { this.seed = seed; this.khu = khu; this.obstacles = buildMap(seed, khu); }

  snap(ab) {
    const s = decodeSnap(ab); if (this.last?.phase === PH.CHO && s.phase !== PH.CHO) this.onCho(null); if (this.last?.phase === PH.CARDS && s.phase !== PH.CARDS) this.onCards(null, s); /* hết giờ, máy chủ đã chọn hộ */ this.last = s; this.snaps.push(s); if (this.snaps.length > 40) this.snaps.shift();
    if (this.snaps.length === 1) this.render = s.tick - this.delay;
    const khu = khuCua(Math.max(1, s.wave)); if (khu !== this.khu) this.setMap(this.seed, khu); // sang khu mới: vật cản đổi theo
    const mine = s.players.find((p) => p.slot === this.slot);
    if (mine) { // sửa vị trí của mình theo máy chủ rồi chạy lại các lệnh chưa được xác nhận
      const before = this.me && { x: this.me.x, z: this.me.z };
      this.pending = this.pending.filter((i) => ((i.seq - mine.ack) & 65535) < 32768 && i.seq !== mine.ack);
      const own = this.game?.players.get(this.slot), m = own ? { ...mine, x: own.x, z: own.z, vx: own.vx, vz: own.vz, face: own.face, speed: own.speed, r: 0.38 } : { ...mine, r: 0.38 }; // chơi một mình: lấy thẳng số gốc, không qua làm tròn của gói tin
      if (!DUNG(s.phase) && !this.paused) for (const i of this.pending) stepPlayer(m, i, TICK, this.obstacles);
      if (before) { const ex = before.x - m.x, ez = before.z - m.z; if (Math.hypot(ex, ez) < 2.5) { this.err.x += ex; this.err.z += ez; this.prev.x -= ex; this.prev.z -= ez; } else this.prev = { ...m }; } else this.prev = { ...m };
      this.me = m;
    }
    const mineNow = [], rest = []; for (const e of s.events) ((e[0] === 1 || e[0] === 4 || e[0] === 23 || e[0] === 34) && e[1] === this.slot ? mineNow : rest).push(e);
    if (mineNow.length) this.onEvents(mineNow, s); if (rest.length) this.queue.push([s.tick, rest, s]);
  }

  tickInput() {
    if (this.paused) return;
    const i = { seq: this.seq = (this.seq + 1) & 65535, mx: Math.round(this.input.mx * 100) / 100, mz: Math.round(this.input.mz * 100) / 100, nut: this.input.nut ? 1 : 0 }; this.input.nut = 0;
    this.pending.push(i); if (this.pending.length > 60) this.pending.shift(); this.send(i);
    if (this.me && !DUNG(this.last.phase)) { this.prev = { x: this.me.x, z: this.me.z }; stepPlayer(this.me, i, TICK, this.obstacles); }
  }

  /** Gọi mỗi khung hình. */
  update(dt) {
    if (this.paused || this.mat) { this.acc = 0; return; }
    this.acc = Math.min(this.acc + dt, 0.25); while (this.acc >= TICK) { this.acc -= TICK; this.beat(); }
    if (!this.last) return;
    const want = this.last.tick - this.delay, gap = want - this.render; this.render += dt / TICK; this.render += gap > 12 || gap < -12 ? gap : (gap - 0) * Math.min(1, dt * 2.5);
    while (this.queue.length && this.queue[0][0] <= this.render + 0.5) { const [, e, s] = this.queue.shift(); this.onEvents(e, s); }
    const f = Math.exp(-dt * 12); this.err.x *= f; this.err.z *= f;
  }

  /** Hai ảnh chụp kẹp thời điểm đang vẽ và tỉ lệ giữa chúng. */
  frame() {
    const S = this.snaps; let i = S.length - 1; while (i > 0 && S[i].tick > this.render) i--;
    const a = S[i], b = S[Math.min(i + 1, S.length - 1)]; return { a, b, k: b.tick > a.tick ? Math.min(1, Math.max(0, (this.render - a.tick) / (b.tick - a.tick))) : 1 };
  }
  /** Vị trí của mình, mượt giữa hai nhịp. */
  self() { if (this.paused || this.mat) return { ...this.me }; const k = this.acc / TICK, m = this.me, p = this.prev; return { ...m, x: p.x + (m.x - p.x) * k + this.err.x, z: p.z + (m.z - p.z) * k + this.err.z }; }
}

export class LocalSession extends Session {
  constructor(name, opt = {}) {
    super(); this.kind = 'local'; this.game = new Game({ seed: opt.seed, loi: opt.loi }); this.loi = this.game.loi; this.setMap(this.game.seed); this.game.addPlayer(0, name, opt.hero || 0, opt.tho); this.names.set(0, name); this.paused = false; this.delay = 1;
    this.game.start(); if (opt.wave) { this.game.wave = opt.wave - 1; this.game.nextWave(); }
    this.push();
  }
  send(i) { this.game.input(0, i); }
  beat() {
    if (this.paused) return;
    this.tickInput(); this.game.step(); if (this.game.dealt) { this.game.dealt = false; this.onCards(this.game.players.get(0).cards); } this.push(); if (this.game.moCho) { this.game.moCho = false; this.onCho(this.game.xemCho(0)); }
  }
  push() { this.snap(encodeSnap(this.game, this.game.events)); this.game.events = []; }
  pick(i) { this.game.pick(0, i); this.onCards(null); }
  doiThe() { this.game.doiThe(0); }
  datKhung(a, b) { this.game.datKhung(0, a, b); }
  mua(i) { this.game.mua(0, i); }
  doiCho() { this.game.doiCho(0); }
  xongCho() { this.game.xongCho(0); }
  thongKe() { return this.game.thongKe(); }
  start() { this.queue = []; this.game.start(); }
  close() {}
}

/** Phòng chơi nằm ở Cloudflare. Bản chạy thử và bản đặt chung một chỗ thì để trống, gọi ngay trang này. */
const PHONG = (import.meta.env?.VITE_ONLINE_URL || '').replace(/\/$/, '');

const HOM = 'phong-cu';
/** Phòng vừa chơi trên máy này nếu còn được giữ chỗ: { c: mã, t: khoá ghế, n: tên, h: nhân vật }. */
export function phongCu() { try { const o = JSON.parse(localStorage.getItem(HOM)); return o?.c && o.t && Date.now() - o.luc < o.giu * 1000 ? o : null; } catch { return null; } }
export function quenPhong() { try { localStorage.removeItem(HOM); } catch { /* trình duyệt chặn lưu trữ */ } }

export class OnlineSession extends Session {
  /** mat: đang mất kết nối và tự vào lại, { tu, han } theo performance.now(). */
  constructor() { super(); this.kind = 'online'; this.delay = 4; this.open = false; this.mat = null; this.giu = 30; this.onLai = () => {}; }
  /** code: mã phòng, null = tạo phòng mới. */
  async join(code, name, hero = 0, L = [], loi = 0, khoa = '') {
    const moi = code ? '0' : '1';
    if (!code) { const r = await fetch(PHONG + '/api/room', { method: 'POST' }); if (!r.ok) throw new Error('Máy chủ chưa sẵn sàng'); code = (await r.json()).code; }
    this.code = code; this.token = khoa; if (!khoa) try { this.token = sessionStorage.getItem('phong-' + code) || ''; } catch { /* trình duyệt chặn lưu trữ */ }
    this.hoSo = { name, nv: hero, tho: L.join('.'), loi }; this.matMang_ ||= () => { if (this.open) this.boDuong(); }; addEventListener('offline', this.matMang_); return this.noi(moi);
  }
  /** Ghi nhớ phòng để tắt trang rồi mở lại vẫn vào được. */
  nhoPhong() { try { localStorage.setItem(HOM, JSON.stringify({ c: this.code, t: this.token, n: this.hoSo.name, h: this.hoSo.nv, giu: this.giu, luc: Date.now() })); } catch { /* bỏ qua */ } }
  /** Mở một đường nối tới phòng. Có khoá ghế thì máy chủ trả đúng chỗ cũ. */
  noi(moi) {
    const code = this.code, q = new URLSearchParams({ ...this.hoSo, token: this.token, moi }), ws = this.ws = new WebSocket(`${(PHONG || location.origin).replace(/^http/, 'ws')}/api/room/${code}?${q}`); ws.binaryType = 'arraybuffer';
    return new Promise((ok, no) => {
      const hen = setTimeout(() => { if (this.ws === ws && !this.open) { no(new Error('Máy chủ không trả lời')); ws.close(); } }, 8000);
      ws.onmessage = (e) => {
        if (this.ws !== ws) return; this.im = 0;
        if (typeof e.data !== 'string') { if (this.open) this.snap(e.data); return; }
        const m = JSON.parse(e.data);
        if (m.t === 'hello') { clearTimeout(hen); const lai = !!this.mat; if (lai) { this.snaps = []; this.queue = []; this.pending = []; this.me = this.prev = this.last = null; this.err = { x: 0, z: 0 }; this.acc = 0; this.paused = false; this.tamInfo = null; this.ket = null; this.mat = null; } this.giu = m.giu || 30; this.pha = m.pha || 0; this.dot = m.dot || 0; this.token = m.token; this.slot = m.slot; this.loi = m.loi || 0; this.setMap(m.seed, m.khu || 0); this.drops = m.drops; this.ruong = m.ruong; this.nen = m.nen; this.cong = m.cong; this.open = true; try { sessionStorage.setItem('phong-' + code, m.token); } catch { /* bỏ qua */ } this.nhoPhong(); if (lai) this.onLai(); ok(this); }
        else if (m.t === 'roster') { this.names = new Map(m.list.map((p) => [p.slot, p.name])); this.host = m.host; this.roster = m.list; this.onRoster(m); }
        else if (m.t === 'cards') this.onCards(m.cards);
        else if (m.t === 'cho') this.onCho(m.cho);
        else if (m.t === 'tam') {
          if (m.on) { this.paused = true; this.pending = []; this.tamInfo = { by: m.by, slot: m.slot, cho: !!m.cho, den: m.con ? performance.now() + m.con : 0 }; }
          else { this.paused = false; this.tamInfo = null; this.acc = 0; }
          this.onTam(this.tamInfo);
        }
        else if (m.t === 'ket') { this.ket = m.data; this.onKet(m.data); }
        else if (m.t === 'pong') this.ping = Math.round(performance.now() - m.at);
        else if (m.t === 'no') no(Object.assign(new Error(m.why), { han: true }));
      };
      ws.onclose = (e) => { clearTimeout(hen); no(new Error('Không vào được phòng')); if (this.ws === ws) this.dut(e.code); };
      ws.onerror = () => no(new Error('Không kết nối được máy chủ'));
      clearInterval(this.beatId); this.im = 0;
      this.beatId = setInterval(() => { if (!this.open) return; if (++this.im > 4) { this.boDuong(); return; } if (this.im % 2) this.say({ t: 'ping', at: performance.now() }); this.nhoPhong(); }, 1000); // bốn giây không nghe gì: mạng đã đứt mà trình duyệt chưa biết
    });
  }
  /** Bỏ đường nối đã chết, không đợi nó tự báo đóng. */
  boDuong() { const w = this.ws; this.ws = null; w?.close(); this.dut(0); }
  /** Đường nối vừa đứt. Tự vào lại, trừ khi phòng đã đóng (4000) hoặc ghế này vừa mở ở nơi khác (4001). */
  dut(ma) {
    clearInterval(this.beatId); if (!this.open) return; this.open = false; if (this.left) return;
    if (ma === 4000) { quenPhong(); this.onClose('Phòng đã đóng'); } else if (ma === 4001) this.onClose('Phòng này vừa được mở ở nơi khác'); else this.vaoLai();
  }
  async vaoLai() {
    const tu = performance.now(), m = this.mat = { tu, han: tu + this.giu * 1000 }; let loi = 'Không vào lại được phòng';
    for (let lan = 0; !this.left && performance.now() < m.han; lan++) {
      try { await this.noi('0'); return; } catch (e) { if (e.han) { loi = e.message; break; } }
      await new Promise((xong) => { const t = setTimeout(xong, Math.min(3000, 400 * 2 ** lan)); addEventListener('online', () => { clearTimeout(t); xong(); }, { once: true }); });
    }
    if (this.left) return; this.mat = null; quenPhong(); this.onClose(loi);
  }
  say(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  send(i) { if (this.ws?.readyState === 1) this.ws.send(encodeInput(i)); }
  beat() { if (this.open && !this.paused) this.tickInput(); }
  datTam(on) { this.say({ t: 'tam', on: !!on }); }
  pick(i) { this.say({ t: 'pick', i }); this.onCards(null); }
  doiThe() { this.say({ t: 'doi' }); }
  datKhung(a, b) { this.say({ t: 'khung', a: Math.round(a * 10) / 10, b: Math.round(b * 10) / 10 }); }
  mua(i) { this.say({ t: 'mua', i }); }
  doiCho() { this.say({ t: 'doicho' }); }
  xongCho() { this.say({ t: 'xong' }); }
  start() { this.ket = null; this.say({ t: 'start' }); }
  /** Tự rời phòng: trả chỗ ngay, không giữ. */
  close() { if (this.left) return; this.left = true; clearInterval(this.beatId); removeEventListener('offline', this.matMang_); if (this.open || this.mat) quenPhong(); this.say({ t: 'roi' }); this.ws?.close(); }
}
