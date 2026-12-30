// Máy chủ trên Cloudflare Workers. Mỗi phòng là một Durable Object chạy luật chơi 30 nhịp/giây và gửi trạng thái 15 lần/giây.
import { DurableObject } from 'cloudflare:workers';
import { Game, PH } from '../src/sim/game.js';
import { HEROES, MAX_PLAYERS, TICK } from '../src/sim/data.js';
import { apCauHinh } from '../src/sim/cauhinh.js';
import { decodeInput, encodeSnap } from '../src/net/protocol.js';

const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CODE = /^[A-HJ-NP-Z2-9]{5}$/;
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (v) => ABC[v % ABC.length]).join('');

/** Trang nào được mở phòng: chính địa chỉ này, và các địa chỉ ghi trong biến GAME_ORIGIN (trang game trên Render). */
const duocPhep = (from, url, env) => !from || new URL(from).host === url.host || (env.GAME_ORIGIN || '').split(',').some((s) => s.trim().replace(/\/$/, '') === from);

export default {
  async fetch(req, env) {
    const url = new URL(req.url), from = req.headers.get('Origin'), ok = duocPhep(from, url, env), cors = from && ok ? { 'Access-Control-Allow-Origin': from, Vary: 'Origin' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' } });
    if (!ok) return new Response('Sai nguồn', { status: 403 });
    if (url.pathname === '/api/room' && req.method === 'POST') return Response.json({ code: newCode() }, { headers: cors });
    const m = url.pathname.match(/^\/api\/room\/([^/]+)$/);
    if (!m) return new Response('Không có trang này', { status: 404 });
    const code = m[1].toUpperCase();
    if (!CODE.test(code)) return new Response('Mã phòng sai', { status: 400 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Cần WebSocket', { status: 426 });
    return env.ROOMS.getByName(code).fetch(req);
  },
};

/** Cấu hình quản trị viên lưu ở API. Hỏi mỗi khi mở phòng, tối đa một lần mỗi 20 giây; API đang ngủ thì dùng bản nhớ lần trước, cất trong phòng đặc biệt tên NHO. */
const NHO = 'cau-hinh'; let coCauHinh = -1, hoiLuc = 0;
async function napCauHinh(env) {
  if (!env.API_URL || Date.now() - hoiLuc < 20_000) return; hoiLuc = Date.now(); let o = null; const nho = env.ROOMS.getByName(NHO);
  try { const r = await fetch(`${env.API_URL}/api/cau-hinh`, { signal: AbortSignal.timeout(2500) }); if (r.ok) o = await r.json(); } catch { /* API ngủ hoặc lỗi mạng */ }
  try { if (o && Number.isInteger(o.v)) { if (o.v !== coCauHinh) await nho.nhoCauHinh(o); } else { hoiLuc = 0; if (coCauHinh < 0) o = await nho.docCauHinh(); } } catch { /* không có bản nhớ thì theo mặc định trong mã */ }
  if (o && Number.isInteger(o.v) && o.v !== coCauHinh) { apCauHinh(o.ch); coCauHinh = o.v; }
}

const GRACE = 30_000; // rớt mạng: giữ chỗ 30 giây
const IDLE = 15 * 60_000; // phòng chờ bỏ quên thì đóng, khỏi tốn hạn mức

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.game = null; this.seats = new Map(); this.timer = null; }

  async nhoCauHinh(o) { await this.ctx.storage.put('ch', { v: o.v, ch: o.ch }); }
  async docCauHinh() { return (await this.ctx.storage.get('ch')) || null; }

  async fetch(req) {
    if (!this.game) await (this.nap ||= napCauHinh(this.env).finally(() => { this.nap = null; })); const url = new URL(req.url), [mine, theirs] = Object.values(new WebSocketPair()), name = clean(url.searchParams.get('name')), token = url.searchParams.get('token') || '';
    theirs.binaryType = 'arraybuffer'; theirs.accept(); this.join(theirs, name, token, url.searchParams.get('moi') === '1', Math.max(0, Math.min(HEROES.length - 1, parseInt(url.searchParams.get('nv'), 10) || 0)), (url.searchParams.get('tho') || '').slice(0, 80).split('.').map(Number), parseInt(url.searchParams.get('loi'), 10) || 0);
    return new Response(null, { status: 101, webSocket: mine });
  }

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
    seat.ws = ws; seat.gone = 0; seat.budget = 60; seat.at = Date.now(); const p = this.game.players.get(seat.slot); p.online = true; p.queue = [];
    ws.send(JSON.stringify({ t: 'hello', slot: seat.slot, token: seat.token, loi: this.game.loi, seed: this.game.seed, drops: [...this.game.drops.values()].map((d) => [d.id, d.kind, d.x, d.z]), ruong: this.game.ruong.filter((r) => !r.xong).map((r) => [r.id, r.x, r.z, r.dac]), nen: [...this.game.nen], cong: this.game.cong && [this.game.khu + 1, this.game.cong.x, this.game.cong.z] }));
    if (p.cards) ws.send(JSON.stringify({ t: 'cards', cards: p.cards })); if (p.cho) ws.send(JSON.stringify({ t: 'cho', cho: this.game.xemCho(seat.slot) }));
    ws.addEventListener('message', (e) => this.message(seat, ws, e.data));
    const bye = () => { if (seat.ws !== ws) return; seat.ws = null; seat.gone = Date.now(); const q = this.game?.players.get(seat.slot); if (q) q.online = false; this.roster(); };
    ws.addEventListener('close', bye); ws.addEventListener('error', bye);
    this.used = Date.now(); this.roster();
    if (!this.timer) { this.acc = 0; this.clock = Date.now(); this.timer = setInterval(() => this.beat(), 1000 / 30); }
  }

  message(seat, ws, data) {
    if (seat.ws !== ws) return;
    const now = Date.now(); seat.budget = Math.min(90, seat.budget + (now - seat.at) * 0.06); seat.at = now; // tối đa ~60 gói/giây
    if (--seat.budget < 0) return;
    if (typeof data !== 'string') { const i = decodeInput(data); if (i) { if (i.mx || i.mz) this.used = now; this.game.input(seat.slot, i); } return; }
    if (data.length > 200) return;
    let m; try { m = JSON.parse(data); } catch { return; }
    if (m.t === 'ping' && Number.isFinite(m.at)) ws.send(JSON.stringify({ t: 'pong', at: m.at }));
    else if (m.t === 'pick' && Number.isInteger(m.i)) this.game.pick(seat.slot, m.i);
    else if (m.t === 'mua' && Number.isInteger(m.i)) this.game.mua(seat.slot, m.i);
    else if (m.t === 'khung' && Number.isFinite(m.a) && Number.isFinite(m.b)) this.game.datKhung(seat.slot, m.a, m.b);
    else if (m.t === 'doi') this.game.doiThe(seat.slot);
    else if (m.t === 'doicho') this.game.doiCho(seat.slot);
    else if (m.t === 'xong') this.game.xongCho(seat.slot);
    else if (m.t === 'start' && seat.slot === this.host()) { this.used = now; this.game.start(); }
  }

  host() { return Math.min(...[...this.seats.values()].filter((s) => s.ws).map((s) => s.slot)); }

  roster() { this.all(JSON.stringify({ t: 'roster', host: this.host(), list: [...this.seats.values()].map((s) => ({ slot: s.slot, name: s.name, nv: this.game?.players.get(s.slot)?.hero || 0, on: !!s.ws })) })); }

  all(data) { for (const s of this.seats.values()) if (s.ws) try { s.ws.send(data); } catch { /* sẽ có sự kiện đóng */ } }

  beat() {
    const now = Date.now(), g = this.game; let gone = false;
    for (const s of this.seats.values()) if (!s.ws && now - s.gone > (g.phase === PH.LOBBY ? 3000 : GRACE)) { this.seats.delete(s.slot); g.removePlayer(s.slot); gone = true; }
    if (gone) this.roster();
    if (!this.seats.size || now - this.used > IDLE) return this.shut();
    this.acc = Math.min(this.acc + (now - this.clock) / 1000, 0.2); this.clock = now;
    while (this.acc >= TICK) {
      this.acc -= TICK; g.step();
      if (g.dealt) { g.dealt = false; for (const s of this.seats.values()) if (s.ws) s.ws.send(JSON.stringify({ t: 'cards', cards: g.players.get(s.slot)?.cards || null })); }
      if (g.moCho) { g.moCho = false; for (const s of this.seats.values()) if (s.ws) s.ws.send(JSON.stringify({ t: 'cho', cho: g.xemCho(s.slot) })); }
      if (g.tick % 2 === 0) { this.all(encodeSnap(g, g.events)); g.events = []; }
    }
  }

  shut() { clearInterval(this.timer); this.timer = null; for (const s of this.seats.values()) try { s.ws?.close(4000, 'Phòng đã đóng'); } catch { /* đã đóng */ } this.seats.clear(); this.game = null; }
}

function refuse(ws, why) { ws.send(JSON.stringify({ t: 'no', why })); ws.close(4003, why); }
/** Tên người chơi: bỏ ký tự điều khiển, tối đa 14 chữ. */
const clean = (s) => [...(s || '').replace(/[\p{C}<>]/gu, '').trim()].slice(0, 14).join('') || 'Kẻ Xuống Vực';
