// API dữ liệu người chơi (Express). Mỗi trình duyệt giữ một mã bí mật (phiên). Khách chơi không cần tài khoản; đăng nhập thì phiên được nối vào tài khoản.
import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import express from 'express';
import { HAN_DAU, apDung, banDau, coGi, doc, docThaoTac, nhap, sachTen, xem } from './luat.js';
import { docAdmin, ganQuanTri, giuCauHinh } from './quan-tri.js';
import { bamMatKhau, dungMatKhau, xetMatKhau, xetTen } from './mat-khau.js';

const bam = (s) => createHash('sha256').update(s).digest(), ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', PHUT = 60_000;
const COT = 'id, ten, xu, cap, quai, vk, thanh_vat, so_van, xa_nhat, so_thang, so_ha, han_muc, han_luc, bac_loi';
class Loi extends Error { constructor(ma, chu, them) { super(chu); this.ma = ma; this.them = them; } }
const SAI = 'Sai tên đăng nhập hoặc mật khẩu';

/** Đếm số lần đăng nhập sai. Đủ số lần thì khoá tới hết khoảng; đúng một lần là xoá. */
function demSai(toiDa, khoang) {
  const m = new Map(), lay = (k) => { const v = m.get(k); if (v && v.het < Date.now()) { m.delete(k); return null; } return v; };
  return { xet(k) { const v = lay(k); if (v && v.n >= toiDa) throw new Loi(429, `Sai quá nhiều lần, thử lại sau ${Math.max(1, Math.ceil((v.het - Date.now()) / PHUT))} phút`); }, them(k) { if (m.size > 20_000) for (const [q, v] of m) if (v.het < Date.now()) m.delete(q); if (m.size > 40_000) m.clear(); const v = lay(k); if (v) v.n++; else m.set(k, { n: 1, het: Date.now() + khoang }); }, xoa(k) { m.delete(k); } };
}
/** Nhật ký đăng nhập: việc gì, tên nào, từ đâu, kết quả. Không bao giờ có mật khẩu hay mã phiên. */
const nhatKy = (viec, req, ten, kq) => { if (!process.env.NODE_TEST_CONTEXT) console.log(JSON.stringify({ luc: new Date().toISOString(), viec, ten: String(ten ?? '').slice(0, 20).replace(/[^\w.]/g, '?'), ip: req.ip, kq })); };

/** Đếm số lần gọi trong một khoảng, theo khoá (địa chỉ mạng hoặc thiết bị). */
function chanDon(toiDa, khoang) {
  const m = new Map(); return (khoa) => { const nay = Date.now(); if (m.size > 20_000) for (const [k, v] of m) if (v.het < nay) m.delete(k); if (m.size > 40_000) m.clear(); let v = m.get(khoa); if (!v || v.het < nay) m.set(khoa, v = { n: 0, het: nay + khoang }); if (++v.n > toiDa) throw new Loi(429, 'Gọi quá nhanh, đợi một chút'); };
}

export function taoUngDung(kho, { nguon = process.env.GAME_ORIGIN || '', admin = docAdmin() } = {}) {
  const giu = giuCauHinh(kho); let laAdmin = () => false;
  const app = express(), choPhep = nguon.split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean), chung = chanDon(240, PHUT), taoMoi = chanDon(20, 60 * PHUT), nhapMa = chanDon(12, 15 * PHUT), taoTk = chanDon(8, 60 * PHUT), dnMang = chanDon(40, 15 * PHUT), saiCap = demSai(5, 15 * PHUT), saiTen = demSai(30, 15 * PHUT);
  app.disable('x-powered-by'); app.set('trust proxy', 1);
  app.use((req, res, next) => { // danh tính nằm trong tiêu đề Authorization, không dùng cookie
    const o = req.headers.origin; if (o && (!choPhep.length || choPhep.includes(o))) { res.set({ 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'GET, POST, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Quan-Tri', 'Access-Control-Max-Age': '86400' }); } res.set({ Vary: 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Strict-Transport-Security': 'max-age=31536000' });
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

  /** Tên đăng nhập của người chơi, hoặc null nếu là khách. */
  const tkCua = async (hoi, id) => (await hoi('SELECT ten_dn FROM tai_khoan WHERE nguoi_choi = $1', [id])).rows[0]?.ten_dn ?? null;
  /** Đổi mã phiên của máy này và nối nó vào người chơi id. Mã cũ hết dùng được. */
  const phienMoi = async (hoi, maCu, id) => { const khoa = randomBytes(32).toString('base64url'); await hoi('DELETE FROM thiet_bi WHERE ma_bam = $1', [maCu]); await hoi('INSERT INTO thiet_bi (ma_bam, nguoi_choi) VALUES ($1, $2)', [bam(khoa), id]); return khoa; };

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
      const gio = Date.now(); let doi = ten !== n.ten; n.ten = ten; for (const o of L) if (moi.delete(o.id.toLowerCase())) { apDung(n, o, gio); doi = true; } if (doi) await ghi(hoi, n); n.tk = await tkCua(hoi, n.id); return n;
    }); res.json({ luu: xem(n), tk: n.tk, qt: laAdmin(n.tk), chv: (await giu.lay()).v });
  });

  // mã chuyển máy: 8 ký tự, sống 10 phút, dùng một lần
  app.post('/api/ma-chuyen', async (req, res) => {
    const ma = Array.from({ length: 8 }, () => ABC[randomInt(ABC.length)]).join(''), phut = 10;
    await kho.giao(async (hoi) => { const { n } = await ai(hoi, req); await hoi('DELETE FROM ma_chuyen WHERE nguoi_choi = $1 OR het_han < now()', [n.id]); await hoi(`INSERT INTO ma_chuyen (ma_bam, nguoi_choi, het_han) VALUES ($1, $2, now() + interval '${phut} minutes')`, [bam(ma), n.id]); }); res.json({ ma, phut });
  });
  app.post('/api/nhan-ma', async (req, res) => {
    nhapMa(req.ip); const ma = String(req.body?.ma || '').toUpperCase().replace(/[^A-Z2-9]/g, ''); if (ma.length !== 8) throw new Loi(400, 'Mã chuyển có 8 ký tự');
    const n = await kho.giao(async (hoi) => {
      const { n: b, ma: tb } = await ai(hoi, req), id = (await hoi('DELETE FROM ma_chuyen WHERE ma_bam = $1 AND het_han > now() RETURNING nguoi_choi', [bam(ma)])).rows[0]?.nguoi_choi; if (!id) throw new Loi(404, 'Mã sai hoặc đã hết hạn'); if (id === b.id) throw new Loi(409, 'Hai máy đã chung một tiến trình rồi'); void tb; if (await tkCua(hoi, b.id)) throw new Loi(409, 'Đăng xuất tài khoản trước rồi hãy nhập mã');
      const a = doc((await hoi(`SELECT ${COT} FROM nguoi_choi WHERE id = $1 FOR UPDATE`, [id])).rows[0]); nhap(a, b); await ghi(hoi, a); for (const t of ['thiet_bi', 'thao_tac']) await hoi(`UPDATE ${t} SET nguoi_choi = $1 WHERE nguoi_choi = $2`, [a.id, b.id]); await hoi('DELETE FROM nguoi_choi WHERE id = $1', [b.id]); a.tk = await tkCua(hoi, a.id); return a;
    }); res.json({ luu: xem(n), tk: n.tk });
  });

  // ---- tài khoản ----
  // tạo tài khoản: tiến trình đang chơi kiểu khách trở thành của tài khoản
  app.post('/api/dang-ky', async (req, res) => {
    const ten = String(req.body?.ten ?? '').trim(), mk = req.body?.matKhau, loi = xetTen(ten) || xetMatKhau(mk, ten); if (loi) throw new Loi(400, loi); taoTk(req.ip); if (admin.has(ten.toLowerCase())) { nhatKy('dang-ky', req, ten, 'tên nằm trong ADMIN_TK: phải tạo tài khoản trước rồi mới đặt biến này'); throw new Loi(409, 'Tên này đã có người dùng'); } const mat_khau = await bamMatKhau(mk);
    try {
      const { n, khoa } = await kho.giao(async (hoi) => { const { n, ma } = await ai(hoi, req); if (await tkCua(hoi, n.id)) throw new Loi(409, 'Máy này đang đăng nhập rồi'); await hoi('INSERT INTO tai_khoan (nguoi_choi, ten_dn, ten_khoa, mat_khau) VALUES ($1, $2, $3, $4)', [n.id, ten, ten.toLowerCase(), mat_khau]); return { n, khoa: await phienMoi(hoi, ma, n.id) }; });
      nhatKy('dang-ky', req, ten, 'được'); res.status(201).json({ khoa, luu: xem(n), tk: ten });
    } catch (e) { if (e.code === '23505') throw new Loi(409, 'Tên này đã có người dùng'); throw e; }
  });

  // đăng nhập. Máy đang có tiến trình kiểu khách thì phải nói rõ: gop true gộp vào tài khoản, false bỏ đi
  app.post('/api/dang-nhap', async (req, res) => {
    const ten = String(req.body?.ten ?? '').trim(), mk = req.body?.matKhau, k = ten.toLowerCase(), cap = `${k}|${req.ip}`; if (typeof mk !== 'string' || !mk || mk.length > 128 || xetTen(ten)) throw new Loi(401, SAI); dnMang(req.ip); saiCap.xet(cap); saiTen.xet(k);
    const t = (await kho.hoi('SELECT nguoi_choi, ten_dn, mat_khau, bi_khoa FROM tai_khoan WHERE ten_khoa = $1', [k])).rows[0]; if (!await dungMatKhau(mk, t?.mat_khau)) { saiCap.them(cap); saiTen.them(k); nhatKy('dang-nhap', req, ten, 'sai'); throw new Loi(401, SAI); } saiCap.xoa(cap); if (t.bi_khoa) { nhatKy('dang-nhap', req, ten, 'đang bị khoá'); throw new Loi(403, 'Tài khoản này đang bị khoá'); }
    const { n, khoa } = await kho.giao(async (hoi) => {
      const { n: b, ma } = await ai(hoi, req), a = b.id === t.nguoi_choi ? b : (await hoi(`SELECT ${COT} FROM nguoi_choi WHERE id = $1 FOR UPDATE`, [t.nguoi_choi])).rows.map(doc)[0]; if (!a) throw new Loi(401, SAI); if (a === b) return { n: a, khoa: await phienMoi(hoi, ma, a.id) };
      if (await tkCua(hoi, b.id)) return { n: a, khoa: await phienMoi(hoi, ma, a.id) }; // đổi từ tài khoản khác sang: không gộp gì
      if (coGi(b)) { if (typeof req.body.gop !== 'boolean') throw new Loi(409, 'Máy này đang có tiến trình chơi kiểu khách', { canChon: true, may: xem(b), taiKhoan: xem(a) }); if (req.body.gop) { nhap(a, b); await ghi(hoi, a); await hoi('UPDATE thao_tac SET nguoi_choi = $1 WHERE nguoi_choi = $2', [a.id, b.id]); } }
      const khoa = await phienMoi(hoi, ma, a.id); if (!(await hoi('SELECT 1 FROM thiet_bi WHERE nguoi_choi = $1 LIMIT 1', [b.id])).rows.length) await hoi('DELETE FROM nguoi_choi WHERE id = $1', [b.id]); else if (req.body.gop) { b.xu = 0; b.cap = b.cap.map(() => 0); await ghi(hoi, b); } return { n: a, khoa }; // khách còn máy khác đang chơi thì giữ lại, nhưng vàng đã gộp thì không nằm hai nơi
    }); nhatKy('dang-nhap', req, ten, 'được'); res.json({ khoa, luu: xem(n), tk: t.ten_dn });
  });

  app.post('/api/dang-xuat', async (req, res) => { const tk = await kho.giao(async (hoi) => { const { n, ma } = await ai(hoi, req), tk = await tkCua(hoi, n.id); if (!tk) throw new Loi(409, 'Máy này chưa đăng nhập'); await hoi('DELETE FROM thiet_bi WHERE ma_bam = $1', [ma]); return tk; }); nhatKy('dang-xuat', req, tk, 'được'); res.status(204).end(); });

  // đổi mật khẩu ở máy đang đăng nhập; mọi máy khác bị đăng xuất
  app.post('/api/doi-mat-khau', async (req, res) => {
    const mk = req.body?.matKhau, so = xetMatKhau(mk); if (so) throw new Loi(400, so); const h = createHash('sha256').update(req.headers.authorization || '').digest('hex'); saiCap.xet('doi|' + h); saiCap.them('doi|' + h); const cu = req.body?.matKhauCu; let cuDung = false; if (typeof cu === 'string' && cu && cu.length <= 128) { const r = (await kho.hoi('SELECT k.mat_khau FROM thiet_bi t JOIN tai_khoan k USING (nguoi_choi) WHERE t.ma_bam = $1', [bam((req.headers.authorization || '').slice(7))])).rows[0]; cuDung = await dungMatKhau(cu, r?.mat_khau); } const mat_khau = await bamMatKhau(mk);
    const { khoa, tk } = await kho.giao(async (hoi) => { const { n, ma } = await ai(hoi, req), tk = await tkCua(hoi, n.id); if (!tk) throw new Loi(409, 'Máy này chưa đăng nhập'); if (laAdmin(tk) && !cuDung) throw new Loi(403, 'Tài khoản quản trị phải nhập đúng mật khẩu cũ'); const loi = xetMatKhau(mk, tk); if (loi) throw new Loi(400, loi); await hoi('UPDATE tai_khoan SET mat_khau = $2, doi_luc = now() WHERE nguoi_choi = $1', [n.id, mat_khau]); await hoi('DELETE FROM thiet_bi WHERE nguoi_choi = $1 AND ma_bam <> $2', [n.id, ma]); await hoi('DELETE FROM ma_chuyen WHERE nguoi_choi = $1', [n.id]); return { khoa: await phienMoi(hoi, ma, n.id), tk }; });
    nhatKy('doi-mat-khau', req, tk, 'được'); res.json({ khoa });
  });

  ({ laAdmin } = ganQuanTri(app, { kho, ai, Loi, nhatKy, demSai, giu, admin }));

  app.delete('/api/nguoi-choi', async (req, res) => { await kho.giao(async (hoi) => { const { n } = await ai(hoi, req); await hoi('DELETE FROM nguoi_choi WHERE id = $1', [n.id]); }); res.status(204).end(); });

  app.use((req, res) => { res.status(404).json({ loi: 'Không có đường dẫn này' }); });
  app.use((e, req, res, next) => { // eslint-disable-line no-unused-vars
    const ma = e instanceof Loi ? e.ma : e.ban ? 503 : e.status >= 400 && e.status < 500 ? e.status : 500; if (ma === 500) console.error(req.method, req.path, e.message); res.status(ma).json({ loi: ma === 500 ? 'Máy chủ gặp lỗi, thử lại sau' : e instanceof Loi || e.ban ? e.message : 'Dữ liệu gửi lên không đúng khuôn', ...(e instanceof Loi ? e.them : null) });
  });
  return app;
}
/** Dọn sổ thao tác cũ (quá 30 ngày thì không máy nào còn gửi lại nữa) và phiên đăng nhập bỏ không quá 90 ngày. */
export const donDep = async (kho) => { await kho.hoi(`DELETE FROM thao_tac WHERE luc < now() - interval '30 days'`); await kho.hoi(`DELETE FROM thiet_bi t USING tai_khoan k WHERE k.nguoi_choi = t.nguoi_choi AND t.dung_luc < now() - interval '90 days'`); };
