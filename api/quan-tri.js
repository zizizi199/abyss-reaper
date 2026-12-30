// Trang quản trị. Ai là quản trị viên do biến ADMIN_TK trên Render quyết định (tên đăng nhập, cách nhau bằng dấu phẩy), không nằm trong mã hay cơ sở dữ liệu,
// nên chiếm được cơ sở dữ liệu hay một tài khoản thường cũng không tự phong quyền được. Vào trang phải nhập lại mật khẩu, bỏ không 15 phút là khoá.
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { apCauHinh, locCauHinh } from '../src/sim/cauhinh.js';
import { sachTen } from './luat.js';
import { bamMatKhau, dungMatKhau } from './mat-khau.js';

const bam = (s) => createHash('sha256').update(s).digest('hex'), PHUT = 60_000, NGHI = 15 * PHUT, TOI_DA = 8 * 60 * PHUT, UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, CHU = 'abcdefghjkmnpqrstuvwxyz23456789';
export const docAdmin = (s = process.env.ADMIN_TK || '') => new Set(s.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean));

/** Giữ bản cấu hình đang có hiệu lực trong bộ nhớ. */
export function giuCauHinh(kho) {
  const c = { v: 0, ch: {} }; c.nap = async () => { const r = (await kho.hoi('SELECT ban, du_lieu FROM cau_hinh ORDER BY ban DESC LIMIT 1')).rows[0]; c.v = r?.ban || 0; c.ch = apCauHinh(r?.du_lieu || {}); c.san = true; return c; };
  c.lay = async () => (c.san ? c : (c.dang ||= c.nap().finally(() => { c.dang = null; }))); return c;
}

export function ganQuanTri(app, { kho, ai, Loi, nhatKy, demSai, giu, admin }) {
  const phien = new Map(), sai = demSai(5, 15 * PHUT), laAdmin = (t) => !!t && admin.has(t.toLowerCase());
  /** Đúng máy, đúng người, còn hạn. */
  const qt = async (req) => {
    const p = phien.get(bam(String(req.headers['x-quan-tri'] || ''))), nay = Date.now(); if (!p || p.may !== bam(req.headers.authorization || '') || nay - p.dung > NGHI || nay - p.mo > TOI_DA) throw new Loi(403, 'Phiên quản trị đã hết, nhập lại mật khẩu', { moLai: true });
    const r = (await kho.hoi('SELECT k.ten_dn FROM thiet_bi t JOIN tai_khoan k USING (nguoi_choi) WHERE t.ma_bam = $1 AND NOT k.bi_khoa', [createHash('sha256').update((req.headers.authorization || '').slice(7)).digest()])).rows[0]; if (!laAdmin(r?.ten_dn) || r.ten_dn !== p.ten) throw new Loi(403, 'Tài khoản này không có quyền quản trị'); p.dung = nay; return p.ten;
  };
  const ghiNk = (hoi, nguoi, viec, doiTuong = '', chiTiet = '') => hoi('INSERT INTO nhat_ky_qt (nguoi, viec, doi_tuong, chi_tiet) VALUES ($1, $2, $3, $4)', [nguoi, viec, String(doiTuong).slice(0, 80), String(chiTiet).slice(0, 400)]);

  app.get('/api/cau-hinh', async (req, res) => { const c = await giu.lay(); res.json({ v: c.v, ch: c.ch }); });

  app.post('/api/quan-tri/mo', async (req, res) => {
    const mk = req.body?.matKhau, t = await kho.giao(async (hoi) => { const { n } = await ai(hoi, req); return (await hoi('SELECT ten_dn, mat_khau FROM tai_khoan WHERE nguoi_choi = $1', [n.id])).rows[0]; }); if (!laAdmin(t?.ten_dn)) throw new Loi(403, 'Tài khoản này không có quyền quản trị');
    const k = t.ten_dn.toLowerCase(); sai.xet(k); if (typeof mk !== 'string' || !mk || mk.length > 128 || !await dungMatKhau(mk, t.mat_khau)) { sai.them(k); nhatKy('mo-quan-tri', req, t.ten_dn, 'sai'); throw new Loi(401, 'Sai mật khẩu', { saiMk: true }); } sai.xoa(k);
    const ma = randomBytes(32).toString('base64url'), nay = Date.now(); for (const [q, p] of phien) if (nay - p.dung > NGHI) phien.delete(q); phien.set(bam(ma), { ten: t.ten_dn, may: bam(req.headers.authorization), mo: nay, dung: nay }); nhatKy('mo-quan-tri', req, t.ten_dn, 'được'); await ghiNk(kho.hoi, t.ten_dn, 'Mở trang quản trị'); res.json({ ma });
  });

  // ---- cấu hình ----
  app.get('/api/quan-tri/cau-hinh', async (req, res) => { await qt(req); const c = await giu.nap(), L = (await kho.hoi('SELECT ban, ghi_chu, nguoi, luc, du_lieu FROM cau_hinh ORDER BY ban DESC LIMIT 30')).rows; res.json({ v: c.v, ch: c.ch, lichSu: L.map((r) => ({ v: r.ban, ghiChu: r.ghi_chu, nguoi: r.nguoi, luc: r.luc, ch: locCauHinh(r.du_lieu) })) }); });
  app.post('/api/quan-tri/cau-hinh', async (req, res) => {
    const nguoi = await qt(req), ch = locCauHinh(req.body?.ch), ghi = [...String(req.body?.ghiChu ?? '').replace(/[\p{C}<>]/gu, ' ').trim()].slice(0, 120).join('');
    await kho.giao(async (hoi) => {
      await hoi('LOCK TABLE cau_hinh IN SHARE ROW EXCLUSIVE MODE'); const cu = (await hoi('SELECT ban, du_lieu FROM cau_hinh ORDER BY ban DESC LIMIT 1')).rows[0]; if ((cu?.ban || 0) !== req.body?.v) throw new Loi(409, 'Có người vừa lưu bản khác. Tải lại trang quản trị rồi chỉnh tiếp', { cuRoi: true });
      const a = locCauHinh(cu?.du_lieu), doi = [...new Set([...Object.keys(a), ...Object.keys(ch)])].filter((k) => a[k] !== ch[k]); if (!doi.length) throw new Loi(400, 'Không có gì thay đổi');
      await hoi('INSERT INTO cau_hinh (du_lieu, ghi_chu, nguoi) VALUES ($1, $2, $3)', [JSON.stringify(ch), ghi, nguoi]); await hoi('DELETE FROM cau_hinh WHERE ban <= (SELECT max(ban) FROM cau_hinh) - 200'); await ghiNk(hoi, nguoi, 'Lưu cấu hình', `${doi.length} mục`, doi.slice(0, 12).map((k) => `${k}: ${a[k] ?? 'mặc định'} → ${ch[k] ?? 'mặc định'}`).join('; '));
    }); const c = await giu.nap(); res.json({ v: c.v, ch: c.ch });
  });

  // ---- người chơi ----
  app.get('/api/quan-tri/tong-quan', async (req, res) => {
    await qt(req); const a = (await kho.hoi(`SELECT count(*)::int AS nguoi, count(*) FILTER (WHERE sua_luc > now() - interval '1 day')::int AS ngay, count(*) FILTER (WHERE sua_luc > now() - interval '7 days')::int AS tuan, coalesce(sum(so_van), 0)::int AS van, coalesce(sum(so_thang), 0)::int AS thang, coalesce(sum(xu), 0)::bigint::text AS xu FROM nguoi_choi`)).rows[0], tk = (await kho.hoi('SELECT count(*)::int AS n FROM tai_khoan')).rows[0].n;
    const xa = (await kho.hoi('SELECT xa_nhat AS dot, count(*)::int AS n FROM nguoi_choi WHERE xa_nhat > 0 GROUP BY 1 ORDER BY 1')).rows, nk = (await kho.hoi('SELECT luc, nguoi, viec, doi_tuong, chi_tiet FROM nhat_ky_qt ORDER BY id DESC LIMIT 40')).rows; res.json({ ...a, xu: Number(a.xu), taiKhoan: tk, xa, nhatKy: nk });
  });
  app.get('/api/quan-tri/nguoi', async (req, res) => {
    await qt(req); const t = String(req.query.tim ?? '').trim().slice(0, 40), like = `%${t.replace(/[\\%_]/g, '\\$&')}%`;
    const L = (await kho.hoi(`SELECT n.id, k.ten_dn, k.bi_khoa, n.ten, n.xu, n.xa_nhat, n.so_van, n.so_thang, n.sua_luc, n.tao_luc FROM nguoi_choi n LEFT JOIN tai_khoan k ON k.nguoi_choi = n.id WHERE $1 = '' OR k.ten_dn ILIKE $2 OR n.ten ILIKE $2 ORDER BY (k.ten_dn IS NULL), n.sua_luc DESC LIMIT 40`, [t, like])).rows; res.json({ nguoi: L.map((r) => ({ ...r, admin: laAdmin(r.ten_dn) })) });
  });
  app.post('/api/quan-tri/nguoi/:id', async (req, res) => {
    const nguoi = await qt(req), id = req.params.id, { viec } = req.body || {}; if (!UUID.test(id)) throw new Loi(400, 'Không rõ người chơi nào'); const tam = viec === 'mat-khau' ? Array.from({ length: 12 }, () => CHU[randomInt(CHU.length)]).join('') : '', h = tam && await bamMatKhau(tam);
    const kq = await kho.giao(async (hoi) => {
      const n = (await hoi('SELECT id, ten, xu FROM nguoi_choi WHERE id = $1 FOR UPDATE', [id])).rows[0], k = (await hoi('SELECT ten_dn, bi_khoa FROM tai_khoan WHERE nguoi_choi = $1', [id])).rows[0]; if (!n) throw new Loi(404, 'Người chơi này không còn'); const goi = k?.ten_dn || `Khách ${sachTen(n.ten) || id.slice(0, 8)}`;
      if (viec === 'xu') { const x = Math.trunc(Number(req.body.so)); if (!Number.isFinite(x) || !x || Math.abs(x) > 1_000_000) throw new Loi(400, 'Số Xu Cổ phải khác 0 và không quá 1.000.000'); const moi = Math.max(0, Math.min(9_999_999, n.xu + x)); await hoi('UPDATE nguoi_choi SET xu = $2, sua_luc = now() WHERE id = $1', [id, moi]); await ghiNk(hoi, nguoi, x > 0 ? 'Tặng Xu Cổ' : 'Trừ Xu Cổ', goi, `${n.xu} → ${moi}`); return { xu: moi }; }
      if (!k) throw new Loi(409, 'Khách chưa có tài khoản nên không làm việc này được'); if (laAdmin(k.ten_dn)) throw new Loi(403, 'Không làm việc này với tài khoản quản trị được');
      if (viec === 'khoa') { const v = req.body.khoa === true; await hoi('UPDATE tai_khoan SET bi_khoa = $2 WHERE nguoi_choi = $1', [id, v]); if (v) await hoi('DELETE FROM thiet_bi WHERE nguoi_choi = $1', [id]); await ghiNk(hoi, nguoi, v ? 'Khoá tài khoản' : 'Mở khoá tài khoản', goi); return { bi_khoa: v }; }
      if (viec === 'mat-khau') { await hoi('UPDATE tai_khoan SET mat_khau = $2, doi_luc = now() WHERE nguoi_choi = $1', [id, h]); await hoi('DELETE FROM thiet_bi WHERE nguoi_choi = $1', [id]); await hoi('DELETE FROM ma_chuyen WHERE nguoi_choi = $1', [id]); await ghiNk(hoi, nguoi, 'Đặt lại mật khẩu', goi); return { matKhau: tam }; }
      throw new Loi(400, 'Không rõ việc cần làm');
    }); res.json(kq);
  });
  return { laAdmin };
}
