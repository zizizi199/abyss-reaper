// API dữ liệu người chơi (Express). Không có mật khẩu: mỗi trình duyệt giữ một mã bí mật, đổi máy bằng mã chuyển dùng một lần.
import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import express from 'express';
import { HAN_DAU, apDung, banDau, doc, docThaoTac, nhap, sachTen, xem } from './luat.js';

const bam = (s) => createHash('sha256').update(s).digest(), ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', PHUT = 60_000;
const COT = 'id, ten, xu, cap, quai, vk, thanh_vat, so_van, xa_nhat, so_thang, so_ha, han_muc, han_luc, bac_loi';
class Loi extends Error { constructor(ma, chu) { super(chu); this.ma = ma; } }

/** Đếm số lần gọi trong một khoảng, theo khoá (địa chỉ mạng hoặc thiết bị). */
function chanDon(toiDa, khoang) {
  const m = new Map(); return (khoa) => { const nay = Date.now(); if (m.size > 20_000) for (const [k, v] of m) if (v.het < nay) m.delete(k); if (m.size > 40_000) m.clear(); let v = m.get(khoa); if (!v || v.het < nay) m.set(khoa, v = { n: 0, het: nay + khoang }); if (++v.n > toiDa) throw new Loi(429, 'Gọi quá nhanh, đợi một chút'); };
}

export function taoUngDung(kho, { nguon = process.env.GAME_ORIGIN || '' } = {}) {
  const app = express(), choPhep = nguon.split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean), chung = chanDon(240, PHUT), taoMoi = chanDon(20, 60 * PHUT), nhapMa = chanDon(12, 15 * PHUT);
  app.disable('x-powered-by'); app.set('trust proxy', 1);
  app.use((req, res, next) => { // danh tính nằm trong tiêu đề Authorization, không dùng cookie
    const o = req.headers.origin; if (o && (!choPhep.length || choPhep.includes(o))) { res.set({ 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'GET, POST, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' }); } res.set({ Vary: 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'OPTIONS') { res.status(204).end(); return; } next();
  });
  app.get('/api/suc-khoe', async (req, res) => { if (req.query.db) await kho.hoi('SELECT 1'); res.json({ ok: true }); }); // Render gọi liên tục: không đụng tới CSDL để Neon còn được ngủ
  app.use((req, res, next) => { chung(req.ip); next(); }); app.use(express.json({ limit: '32kb' }));

  /** Tìm người chơi theo mã thiết bị và khoá dòng đó lại cho tới hết giao dịch. */
  const ai = async (hoi, req) => {
    const t = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization || '')?.[1]; if (!t) throw new Loi(401, 'Thiếu mã thiết bị'); const ma = bam(t);
    const id = (await hoi(`UPDATE thiet_bi SET dung_luc = now() WHERE ma_bam = $1 RETURNING nguoi_choi`, [ma])).rows[0]?.nguoi_choi; if (!id) throw new Loi(401, 'Không nhận ra thiết bị này');
    return { n: doc((await hoi(`SELECT ${COT} FROM nguoi_choi WHERE id = $1 FOR UPDATE`, [id])).rows[0]), ma };
  };
  const ghi = (hoi, n) => hoi(`UPDATE nguoi_choi SET ten = $2, xu = $3, cap = $4, quai = $5, vk = $6, thanh_vat = $7, so_van = $8, xa_nhat = $9, so_thang = $10, so_ha = $11, han_muc = $12, han_luc = $13, bac_loi = $14, sua_luc = now() WHERE id = $1`,
    [n.id, n.ten, n.xu, n.cap, n.quai, n.vk, n.thanh_vat, n.so_van, n.xa_nhat, n.so_thang, n.so_ha, n.han_muc, new Date(n.han_luc), n.bac_loi]);

  // người chơi mới, kèm tiến trình đang có trên máy
  app.post('/api/nguoi-choi', async (req, res) => {
    taoMoi(req.ip); const n = { id: randomUUID(), ten: sachTen(req.body?.ten), han_muc: HAN_DAU, han_luc: Date.now(), ...banDau(req.body?.luu) }, khoa = randomBytes(32).toString('base64url');
    await kho.giao(async (hoi) => { await hoi('INSERT INTO nguoi_choi (id) VALUES ($1)', [n.id]); await ghi(hoi, n); await hoi('INSERT INTO thiet_bi (ma_bam, nguoi_choi) VALUES ($1, $2)', [bam(khoa), n.id]); });
    res.status(201).json({ khoa, luu: xem(n) });
  });

  // gửi các thao tác còn đợi, nhận về bản đúng nhất. thaoTac rỗng: chỉ hỏi bản mới
  app.post('/api/dong-bo', async (req, res) => {
    const L = docThaoTac(req.body?.thaoTac ?? []); if (!L) throw new Loi(400, 'Dữ liệu gửi lên không đúng khuôn');
    const n = await kho.giao(async (hoi) => {
      const { n } = await ai(hoi, req), moi = L.length ? new Set((await hoi('INSERT INTO thao_tac (id, nguoi_choi) SELECT unnest($1::uuid[]), $2 ON CONFLICT DO NOTHING RETURNING id', [L.map((o) => o.id), n.id])).rows.map((r) => r.id)) : new Set(), ten = req.body?.ten === undefined ? n.ten : sachTen(req.body.ten);
      const gio = Date.now(); let doi = ten !== n.ten; n.ten = ten; for (const o of L) if (moi.delete(o.id.toLowerCase())) { apDung(n, o, gio); doi = true; } if (doi) await ghi(hoi, n); return n;
    }); res.json({ luu: xem(n) });
  });

  // mã chuyển máy: 8 ký tự, sống 10 phút, dùng một lần
  app.post('/api/ma-chuyen', async (req, res) => {
    const ma = Array.from({ length: 8 }, () => ABC[randomInt(ABC.length)]).join(''), phut = 10;
    await kho.giao(async (hoi) => { const { n } = await ai(hoi, req); await hoi('DELETE FROM ma_chuyen WHERE nguoi_choi = $1 OR het_han < now()', [n.id]); await hoi(`INSERT INTO ma_chuyen (ma_bam, nguoi_choi, het_han) VALUES ($1, $2, now() + interval '${phut} minutes')`, [bam(ma), n.id]); }); res.json({ ma, phut });
  });
  app.post('/api/nhan-ma', async (req, res) => {
    nhapMa(req.ip); const ma = String(req.body?.ma || '').toUpperCase().replace(/[^A-Z2-9]/g, ''); if (ma.length !== 8) throw new Loi(400, 'Mã chuyển có 8 ký tự');
    const n = await kho.giao(async (hoi) => {
      const { n: b, ma: tb } = await ai(hoi, req), id = (await hoi('DELETE FROM ma_chuyen WHERE ma_bam = $1 AND het_han > now() RETURNING nguoi_choi', [bam(ma)])).rows[0]?.nguoi_choi; if (!id) throw new Loi(404, 'Mã sai hoặc đã hết hạn'); if (id === b.id) throw new Loi(409, 'Hai máy đã chung một tiến trình rồi'); void tb;
      const a = doc((await hoi(`SELECT ${COT} FROM nguoi_choi WHERE id = $1 FOR UPDATE`, [id])).rows[0]); nhap(a, b); await ghi(hoi, a); for (const t of ['thiet_bi', 'thao_tac']) await hoi(`UPDATE ${t} SET nguoi_choi = $1 WHERE nguoi_choi = $2`, [a.id, b.id]); await hoi('DELETE FROM nguoi_choi WHERE id = $1', [b.id]); return a;
    }); res.json({ luu: xem(n) });
  });

  app.delete('/api/nguoi-choi', async (req, res) => { await kho.giao(async (hoi) => { const { n } = await ai(hoi, req); await hoi('DELETE FROM nguoi_choi WHERE id = $1', [n.id]); }); res.status(204).end(); });

  app.use((req, res) => { res.status(404).json({ loi: 'Không có đường dẫn này' }); });
  app.use((e, req, res, next) => { // eslint-disable-line no-unused-vars
    const ma = e instanceof Loi ? e.ma : e.status >= 400 && e.status < 500 ? e.status : 500; if (ma === 500) console.error(req.method, req.path, e.message); res.status(ma).json({ loi: ma === 500 ? 'Máy chủ gặp lỗi, thử lại sau' : e instanceof Loi ? e.message : 'Dữ liệu gửi lên không đúng khuôn' });
  });
  return app;
}
/** Dọn sổ thao tác cũ: quá 30 ngày thì không máy nào còn gửi lại nữa. */
export const donDep = (kho) => kho.hoi(`DELETE FROM thao_tac WHERE luc < now() - interval '30 days'`);
