// Máy chủ trên Cloudflare Workers. Mỗi phòng là một Durable Object chạy luật chơi 30 nhịp/giây và gửi trạng thái 15 lần/giây.
import { DurableObject } from 'cloudflare:workers';
import { HEROES } from '../src/sim/data.js';
import { apCauHinh } from '../src/sim/cauhinh.js';
import { Phong, clean } from './phong.js';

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

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.p = new Phong(); }

  async nhoCauHinh(o) { await this.ctx.storage.put('ch', { v: o.v, ch: o.ch }); }
  async docCauHinh() { return (await this.ctx.storage.get('ch')) || null; }

  async fetch(req) {
    if (!this.p.game) await (this.nap ||= napCauHinh(this.env).finally(() => { this.nap = null; }));
    const url = new URL(req.url), [mine, theirs] = Object.values(new WebSocketPair()), name = clean(url.searchParams.get('name')), token = url.searchParams.get('token') || '';
    theirs.binaryType = 'arraybuffer'; theirs.accept();
    this.p.join(theirs, name, token, url.searchParams.get('moi') === '1', Math.max(0, Math.min(HEROES.length - 1, parseInt(url.searchParams.get('nv'), 10) || 0)), (url.searchParams.get('tho') || '').slice(0, 80).split('.').map(Number), parseInt(url.searchParams.get('loi'), 10) || 0);
    return new Response(null, { status: 101, webSocket: mine });
  }
}
