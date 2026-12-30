// Kiểm và áp dụng thao tác của người chơi. Giá và cấp tối đa lấy thẳng từ luật chơi, nên không lệch với game.
import { CH, ENEMIES, LOI, WAVES, WEAPONS } from '../src/sim/data.js';
import { THANH_VAT, THO, giaTho, sachTho } from '../src/sim/thanhvat.js';

export const HAN_DAU = 3000, HAN_TOI_DA = 20_000, HAN_MOI_GIAY = 3; // ván thắng trọn cho khoảng 1.650 xu trong nửa giờ; có Bàn Tay Vàng và Lời Nguyền V thì gần 4.800, tức chừng 2,7 xu mỗi giây
export const TOI_DA_THAO_TAC = 60;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const so = (v, max) => Math.max(0, Math.min(max, Math.floor(+v) || 0)), ds = (L, n) => [...new Set((Array.isArray(L) ? L.slice(0, 64) : []).filter((i) => Number.isInteger(i) && i >= 0 && i < n))];
const gop = (a, b, n) => ds([...a, ...b], n).sort((x, y) => x - y);
export const sachTen = (s) => [...String(s ?? '').replace(/[\p{C}<>]/gu, '').trim()].slice(0, 14).join('');
export const daTieu = (cap) => cap.reduce((t, c, i) => { for (let k = 0; k < c; k++) t += giaTho(i, k); return t; }, 0);

/** Đọc danh sách thao tác gửi lên; sai khuôn thì trả về null. */
export function docThaoTac(L) {
  if (!Array.isArray(L) || L.length > TOI_DA_THAO_TAC) return null; const kq = [];
  for (const o of L) {
    if (!o || typeof o !== 'object' || !UUID.test(o.id)) return null;
    if (o.loai === 'gop') kq.push({ id: o.id, loai: 'gop', xu: so(o.xu, HAN_TOI_DA * 5), quai: ds(o.quai, ENEMIES.length), vk: ds(o.vk, WEAPONS.length), do: ds(o.do, THANH_VAT.length), van: so(o.van, 50), thang: so(o.thang, 50), xa: so(o.xa, WAVES), ha: so(o.ha, 200_000), loi: so(o.loi, LOI.length - 1) });
    else if (o.loai === 'mua' && Number.isInteger(o.i) && o.i >= 0 && o.i < THO.length) kq.push({ id: o.id, loai: 'mua', i: o.i });
    else if (o.loai === 'rut') kq.push({ id: o.id, loai: 'rut' });
    else return null;
  } return kq;
}

/** n: dòng trong bảng nguoi_choi. Sửa thẳng vào n. */
export function apDung(n, o, gio = Date.now()) {
  if (o.loai === 'gop') {
    const h = Math.max(1, CH.xu); n.han_muc = Math.min(HAN_TOI_DA * h, n.han_muc + Math.max(0, gio - n.han_luc) / 1000 * HAN_MOI_GIAY * h); /* quản trị viên tăng Xu Cổ thì hạn mức nới theo */ n.han_luc = gio; const x = Math.min(o.xu, Math.floor(n.han_muc)); n.han_muc -= x; n.xu = Math.min(9_999_999, n.xu + x);
    n.quai = gop(n.quai, o.quai, ENEMIES.length); n.vk = gop(n.vk, o.vk, WEAPONS.length); n.thanh_vat = gop(n.thanh_vat, o.do, THANH_VAT.length); n.so_van += o.van; n.so_thang += Math.min(o.thang, o.van); n.so_ha += o.ha; n.xa_nhat = Math.max(n.xa_nhat, o.xa); n.bac_loi = Math.max(n.bac_loi, Math.min(o.loi, n.so_thang)); // mỗi bậc phải đổi bằng một lần phá đảo
  } else if (o.loai === 'mua') { const c = n.cap[o.i], g = c < THO[o.i].max ? giaTho(o.i, c) : Infinity; if (g <= n.xu) { n.xu -= g; n.cap[o.i]++; } }
  else if (o.loai === 'rut') { n.xu += daTieu(n.cap); n.cap = n.cap.map(() => 0); }
}

/** Tiến trình có sẵn trên máy trước khi có máy chủ: nhận vào một lần, có trần. */
export function banDau(L) {
  const cap = sachTho(L?.cap); let xu = so(L?.xu, HAN_TOI_DA); if (daTieu(cap) + xu > HAN_TOI_DA) { cap.fill(0); xu = Math.min(xu, 5000); }
  return { cap, xu, quai: ds(L?.quai, ENEMIES.length), vk: ds(L?.vk, WEAPONS.length), thanh_vat: ds(L?.do, THANH_VAT.length), so_van: so(L?.van, 9999), xa_nhat: so(L?.xa, WAVES), so_thang: so(L?.thang, 9999), so_ha: so(L?.ha, 5_000_000), bac_loi: Math.min(so(L?.loi, LOI.length - 1), so(L?.thang, 9999)) };
}
/** Gộp người chơi b vào a khi nối hai máy: xu và xu đã dâng của b về túi a. */
export function nhap(a, b) {
  a.xu = Math.min(9_999_999, a.xu + b.xu + daTieu(b.cap)); a.quai = gop(a.quai, b.quai, ENEMIES.length); a.vk = gop(a.vk, b.vk, WEAPONS.length); a.thanh_vat = gop(a.thanh_vat, b.thanh_vat, THANH_VAT.length); a.so_van += b.so_van; a.so_thang += b.so_thang; a.so_ha += b.so_ha; a.xa_nhat = Math.max(a.xa_nhat, b.xa_nhat); a.bac_loi = Math.max(a.bac_loi, b.bac_loi);
}
export const doc = (r) => ({ ...r, cap: sachTho(r.cap), so_ha: Number(r.so_ha), han_muc: Number(r.han_muc), han_luc: new Date(r.han_luc).getTime() });
export const xem = (n) => ({ ten: n.ten, xu: n.xu, cap: n.cap, quai: n.quai, vk: n.vk, do: n.thanh_vat, van: n.so_van, xa: n.xa_nhat, thang: n.so_thang, ha: n.so_ha, loi: n.bac_loi });
/** Người chơi này đã có gì đáng giữ chưa. */
export const coGi = (n) => n.xu > 0 || daTieu(n.cap) > 0 || n.so_van > 0 || n.so_ha > 0 || n.xa_nhat > 0;
