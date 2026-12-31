// Những thứ quản trị viên chỉnh được mà không cần sửa mã. Một danh mục dùng chung cho trang game, API và máy chủ phòng:
// API dùng để kiểm giá trị gửi lên, trang quản trị dùng để vẽ ô nhập, luật chơi dùng để áp vào số liệu.
// Bản lưu chỉ ghi những mục KHÁC mặc định, nên khi mã đổi số gốc thì các mục chưa chỉnh vẫn theo số mới.
import { CH, CHIEU, DAT, ENEMIES, GHEP, HEROES, KHU, NHANH, STATS, SUC, WEAPONS } from './data.js';
import { THANH_VAT } from './thanhvat.js';

const MUC = new Map(), GOC = (o) => structuredClone(o);
/** ap(v): đưa giá trị vào luật chơi. pt: phần trăm so với số gốc. */
const so = (id, nhom, ten, goc, min, max, buoc, dv, ap, them) => MUC.set(id, { id, nhom, ten, kieu: 'so', goc, min, max, buoc, dv, ap, ...them }), pt = (id, nhom, ten, ap, them = {}) => so(id, nhom, ten, 100, 20, 400, 5, '%', (v) => ap(v / 100), them);
const chu = (id, nhom, ten, o, k, dai, them) => { const goc = o[k]; MUC.set(id, { id, nhom, ten, kieu: 'chu', goc, dai, ap: (v) => { o[k] = v; }, ...them }); };

// ---- chung ----
const C = (id, ten, k, them) => pt('chung.' + id, 'chung', ten, (v) => { CH[k] = v; }, them), S = (id, ten, goc, min, max, buoc, dv, ap, them) => so('chung.' + id, 'chung', ten, goc, min, max, buoc, dv, ap, them);
C('quaiMau', 'Máu quái', 'quaiMau', { mo: 'Mọi quái thường', khoi: 'Độ khó' }); C('quaiDon', 'Sát thương quái', 'quaiDon', { khoi: 'Độ khó' }); C('quaiChay', 'Tốc độ quái', 'quaiChay', { min: 50, max: 200, khoi: 'Độ khó' }); C('ra', 'Tốc độ sinh quái', 'ra', { min: 30, max: 250, khoi: 'Độ khó' }); C('dong', 'Số quái tối đa cùng lúc', 'dong', { min: 30, max: 150, mo: 'Trên 100% máy yếu có thể giật', khoi: 'Độ khó' });
C('trumMau', 'Máu trùm', 'trumMau', { khoi: 'Độ khó' }); C('trumDon', 'Sát thương trùm', 'trumDon', { khoi: 'Độ khó' }); const DON = DAT.dmg; pt('chung.hiemDon', 'chung', 'Sát thương hiểm họa map', (v) => { DAT.dmg = DON * v; }, { mo: 'Khe lửa, phím đàn, tay chết đuối', khoi: 'Độ khó' }); S('lut', 'Lội nước bị chậm', Math.round((1 - DAT.lut) * 100), 0, 60, 1, '%', (v) => { DAT.lut = 1 - v / 100; }, { mo: 'Map 2, lúc triều dâng', khoi: 'Độ khó' });
C('nguoiMau', 'Máu người chơi', 'nguoiMau', { khoi: 'Người chơi' }); C('nguoiDon', 'Sát thương người chơi', 'nguoiDon', { khoi: 'Người chơi' }); S('timRoi', 'Quái rơi tim', CH.timRoi * 100, 0, 20, 0.5, '%', (v) => { CH.timRoi = v / 100; }, { khoi: 'Người chơi' }); S('timHoi', 'Tim hồi máu', CH.timHoi * 100, 2, 60, 1, '%', (v) => { CH.timHoi = v / 100; }, { mo: 'Phần máu tối đa', khoi: 'Người chơi' }); S('hoiKhu', 'Sang map mới hồi máu', CH.hoiKhu * 100, 0, 100, 5, '%', (v) => { CH.hoiKhu = v / 100; }, { khoi: 'Người chơi' });
C('xu', 'Xu Cổ nhận được', 'xu', { min: 0, max: 500, khoi: 'Phần thưởng' }); C('kn', 'Kinh nghiệm', 'kn', { min: 30, max: 300, khoi: 'Phần thưởng' }); C('hon', 'Hồn nhận được', 'hon', { min: 0, max: 500, mo: 'Tính cho cả chơi một mình lẫn chơi đội', khoi: 'Phần thưởng' }); C('cho', 'Giá ở Chợ', 'cho', { min: 20, max: 400, khoi: 'Phần thưởng' }); S('ghepDau', 'Cơ hội ra thẻ huyền thoại', GHEP.dau * 100, 5, 100, 5, '%', (v) => { GHEP.dau = v / 100; }, { mo: 'Mỗi lần chọn thẻ, khi đã đủ điều kiện ghép', khoi: 'Phần thưởng' }); S('ghepTruot', 'Mỗi lần trượt cộng thêm', GHEP.truot * 100, 0, 50, 1, '%', (v) => { GHEP.truot = v / 100; }, { khoi: 'Phần thưởng' });
S('chonThe', 'Thời gian chọn nâng cấp', CH.chonThe, 5, 60, 1, 'giây', (v) => { CH.chonThe = v; }, { mo: 'Hết giờ thì máy chọn ngẫu nhiên giúp', khoi: 'Chơi đội' }); S('chonVat', 'Thời gian chọn thánh vật của trùm', CH.chonVat, 5, 60, 1, 'giây', (v) => { CH.chonVat = v; }, { khoi: 'Chơi đội' }); S('gioCho', 'Thời gian ở Chợ', CH.gioCho, 10, 180, 5, 'giây', (v) => { CH.gioCho = v; }, { khoi: 'Chơi đội' });
S('giuCho', 'Giữ chỗ khi mất kết nối', CH.giuCho, 30, 600, 10, 'giây', (v) => { CH.giuCho = v; }, { mo: 'Trong thời gian này vào lại được trận đang đánh', khoi: 'Chơi đội' });
for (const n of [2, 3, 4]) S('hon' + n, `Hồn mỗi người khi có ${n} người`, Math.round(CH['hon' + n] * 100), 10, 200, 5, '%', (v) => { CH['hon' + n] = v / 100; }, { mo: n === 2 ? 'So với chơi một mình. Đông người thì quái ra nhiều hơn nên phải giảm phần mỗi người' : undefined, khoi: 'Chơi đội' });
MUC.set('chung.thongBao', { id: 'chung.thongBao', nhom: 'chung', ten: 'Thông báo ở màn đầu', kieu: 'chu', goc: '', dai: 140, rong: true, khoi: 'Thông báo', mo: 'Để trống là không hiện', ap: (v) => { CH.thongBao = v; } });

// ---- từng món ----
const SUC0 = GOC(SUC);
WEAPONS.forEach((w, i) => { const t = { i, dong: w.name }; pt(`vk.${i}.suc`, 'vk', 'Sát thương', (v) => { SUC[i][0] = SUC0[i][0] * v; SUC[i][1] = SUC0[i][1] * v; }, t); pt(`vk.${i}.nhanh`, 'vk', 'Tốc đánh', (v) => { NHANH[i] = v; }, { ...t, min: 30, max: 250 }); chu(`vk.${i}.ten`, 'ten', 'Tên', w, 'name', 30, { ...t, khoi: 'Vũ khí' }); chu(`vk.${i}.mo`, 'ten', 'Mô tả', w, 'desc', 120, { ...t, khoi: 'Vũ khí', rong: true }); });
HEROES.forEach((h, i) => { const g = { hp: h.hp, speed: h.speed, power: h.power || 1, nap: CHIEU[i].nap, dai: CHIEU[i].dai }, t = { i, dong: h.name }; so(`nv.${i}.mau`, 'nv', 'Máu', g.hp, 10, 300, 1, '', (v) => { h.hp = v; }, t); pt(`nv.${i}.don`, 'nv', 'Sát thương', (v) => { h.power = g.power * v; }, t); pt(`nv.${i}.chay`, 'nv', 'Tốc chạy', (v) => { h.speed = g.speed * v; }, { ...t, min: 50, max: 140 }); so(`nv.${i}.nap`, 'nv', 'Chiêu nạp', g.nap, 5, 180, 1, 'giây', (v) => { CHIEU[i].nap = v; }, t); so(`nv.${i}.dai`, 'nv', 'Chiêu kéo dài', g.dai, 0.5, 10, 0.1, 'giây', (v) => { CHIEU[i].dai = v; }, t);
  chu(`nv.${i}.ten`, 'ten', 'Tên', h, 'name', 20, { ...t, khoi: 'Nhân vật' }); chu(`nv.${i}.truyen`, 'ten', 'Giới thiệu', h, 'truyen', 200, { ...t, khoi: 'Nhân vật', rong: true }); chu(`nv.${i}.chieu`, 'ten', 'Tên chiêu', CHIEU[i], 'ten', 30, { ...t, khoi: 'Nhân vật' }); chu(`nv.${i}.chieuMo`, 'ten', 'Mô tả chiêu', CHIEU[i], 'mo', 120, { ...t, khoi: 'Nhân vật', rong: true }); });
const quai = [];
ENEMIES.forEach((e, i) => { const g = { hp: e.hp, dmg: e.dmg, speed: e.speed }, k = { mau: 1, don: 1, chay: 1 }, t = { i, dong: e.name, trum: !!e.boss }; quai.push(() => { e.hp = g.hp * k.mau * (e.boss ? CH.trumMau : CH.quaiMau); e.dmg = g.dmg * k.don * (e.boss ? CH.trumDon : CH.quaiDon); e.speed = g.speed * k.chay * (e.boss ? 1 : CH.quaiChay); }); pt(`quai.${i}.mau`, 'quai', 'Máu', (v) => { k.mau = v; }, t); pt(`quai.${i}.don`, 'quai', 'Sát thương', (v) => { k.don = v; }, t); pt(`quai.${i}.chay`, 'quai', 'Tốc độ', (v) => { k.chay = v; }, { ...t, min: 40, max: 200 }); chu(`quai.${i}.ten`, 'ten', 'Tên', e, 'name', 30, { ...t, khoi: e.boss ? 'Trùm' : 'Quái' }); });
STATS.forEach((x, i) => chu(`tt.${i}.ten`, 'ten', 'Tên', x, 'name', 30, { i, dong: x.name, khoi: 'Thuộc tính' })); THANH_VAT.forEach((x, i) => chu(`tv.${i}.ten`, 'ten', 'Tên', x, 'name', 30, { i, dong: x.name, khoi: 'Thánh vật' })); KHU.forEach((x, i) => chu(`khu.${i}.ten`, 'ten', 'Tên', x, 'ten', 30, { i, dong: x.ten, khoi: 'Map' }));

export const CAC_MUC = [...MUC.values()];
const sachChu = (s, dai) => [...String(s).replace(/[\p{C}<>]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, dai).join('');
/** Giá trị hợp lệ của một mục, hoặc undefined nếu bằng mặc định hay không dùng được. */
export function locMuc(m, v) {
  if (m.kieu === 'so') { if (typeof v !== 'number' || !Number.isFinite(v)) return undefined; const x = +(Math.round(Math.max(m.min, Math.min(m.max, v)) / m.buoc) * m.buoc).toFixed(2); return Math.abs(x - m.goc) < 1e-9 ? undefined : Math.max(m.min, Math.min(m.max, x)); }
  if (typeof v !== 'string') return undefined; const x = sachChu(v, m.dai); return x === m.goc || (!x && m.goc) ? undefined : x;
}
/** Bỏ mục lạ, gọt về khoảng cho phép, chỉ giữ thứ khác mặc định. */
export function locCauHinh(o) { const kq = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const m of CAC_MUC) if (Object.hasOwn(o, m.id)) { const v = locMuc(m, o[m.id]); if (v !== undefined) kq[m.id] = v; } return kq; }
/** Áp cả bản cấu hình: mục nào không có trong o thì về mặc định, nên gọi bao nhiêu lần cũng ra cùng kết quả. */
export function apCauHinh(o) { const s = locCauHinh(o); for (const m of CAC_MUC) m.ap(s[m.id] ?? m.goc); for (const f of quai) f(); return s; }
