// Thánh vật nhặt trong ván, món nâng vĩnh viễn ở Điện Thờ, giá cả ở Chợ.
// Chỉ số cộng dồn: dmg sát thương, rate tốc đánh, hp máu, armor giáp, speed tốc chạy, crit chí mạng, critx sát thương chí mạng, area tầm đánh, reach tầm nhặt,
// greed hồn nhặt được, luck may mắn, dodge né, regen máu mỗi giây, proj số đạn, chain số lần sét nảy, minion lính xương, dur thời gian hiệu ứng, slow cơ hội làm chậm, boom cơ hội nổ lan.
import { CH } from './data.js';

export const HIEM = ['Thường', 'Hiếm', 'Sử thi', 'Huyền thoại'];
export const HIEM_MAU = ['#c9c4d6', '#5fa8ff', '#c06bff', '#ffcc4d'];
/** hop: chỉ có tác dụng với những vũ khí này; người chơi không cầm món nào trong đó thì thánh vật không hiện ra. */
export const THANH_VAT = [
  { name: 'Nhẫn Xương Cũ', m: { armor: 3, speed: -0.03 }, gia: 18, bac: 0 },
  { name: 'Sừng Quỷ', m: { dmg: 0.12, armor: -2 }, gia: 24, bac: 0 },
  { name: 'Bùa Hộ Mệnh', m: { luck: 10, hp: 10 }, gia: 24, bac: 0 },
  { name: 'Đèn Lồng Ma', m: { reach: 0.5, dodge: 0.03 }, gia: 22, bac: 0 },
  { name: 'Giày Lông Quạ', m: { speed: 0.08 }, gia: 24, bac: 0 },
  { name: 'Huy Hiệu Huyết', m: { giet: 1, hp: -5 }, gia: 28, bac: 1 },
  { name: 'Lọ Đựng Hồn', m: { greed: 0.2 }, gia: 30, bac: 1 },
  { name: 'Mặt Nạ Gã Hề', m: { rate: 0.15, dmg: -0.05 }, gia: 26, bac: 1 },
  { name: 'Trái Tim Băng', m: { slow: 0.12, speed: -0.03 }, gia: 30, bac: 1 },
  { name: 'Vòng Thiết Ngục', m: { area: 0.14, speed: -0.03 }, gia: 34, bac: 1 },
  { name: 'Tim Sắt', m: { hp: 25, regen: 0.3 }, gia: 32, bac: 1 },
  { name: 'Đồng Hồ Ngược', m: { dur: 0.2, rate: 0.05 }, gia: 34, bac: 1, hop: [6, 8, 10, 12, 16, 17] },
  { name: 'Đá Hư Không', m: { proj: 1, rate: -0.08 }, gia: 55, bac: 2, mot: true, them: 'Vũ khí cận chiến đánh thêm một đòn vọng' },
  { name: 'Ngọc Sấm', m: { chain: 1, slow: 0.05 }, gia: 40, bac: 2, hop: [3, 9, 17] },
  { name: 'Khế Ước Quỷ', m: { dmg: 0.3, regen: -0.5 }, gia: 55, bac: 2 },
  { name: 'Lõi Hỗn Mang', m: { boom: 0.1 }, gia: 48, bac: 2 },
  { name: 'Sáo Xương', m: { minion: 1 }, gia: 45, bac: 2 },
  { name: 'Dao Đao Phủ', m: { crit: 0.08, critx: 0.25 }, gia: 42, bac: 2 },
  { name: 'Gương Nguyền', m: { armor: 1, phan: 1 }, gia: 45, bac: 2, mot: true },
  { name: 'Thiên Thạch Hút Hồn', m: { hut: 1 }, gia: 40, bac: 2, mot: true },
  { name: 'Lông Phượng Tro', m: { phuong: 1 }, gia: 80, bac: 3, mot: true },
  { name: 'Vương Miện Vực Thẳm', m: { dmg: 0.15, rate: 0.1, hp: 15, armor: 2 }, gia: 110, bac: 3 },
];
const CHU = {
  dmg: ['% sát thương', 100], rate: ['% tốc đánh', 100], hp: [' máu tối đa', 1], armor: [' giáp', 1], speed: ['% tốc chạy', 100], crit: ['% chí mạng', 100], critx: ['% sát thương chí mạng', 100], area: ['% tầm đánh', 100], reach: ['% tầm nhặt', 100],
  greed: ['% hồn nhặt được', 100], luck: [' may mắn', 1], dodge: ['% né đòn', 100], regen: [' máu mỗi giây', 1], proj: [' viên đạn', 1], chain: [' lần sét nảy', 1], dur: ['% thời gian hiệu ứng', 100],
};
const RIENG = { minion: '+1 lính xương (tối đa ba), xương sống lâu hơn', giet: 'Hạ 10 quái hồi 4 máu', slow: (v) => `${Math.round(v * 100)}% đòn đánh làm chậm quái`, boom: '10% đòn đánh nổ lan một nửa sát thương', phan: 'Bị đánh thì dội sát thương lại kẻ địch', hut: 'Mỗi 10 giây hút hết hồn trên sân', phuong: 'Đứng dậy một lần với nửa máu' };
const so = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
/** Các dòng tác dụng của một thánh vật: [chữ, tốt hay xấu]. */
export const dongDo = (i) => Object.entries(THANH_VAT[i].m).map(([k, v]) => { const r = RIENG[k]; if (r) return [typeof r === 'function' ? r(v) : r, true]; const [t, n] = CHU[k]; return [`${v > 0 ? '+' : '−'}${so(Math.abs(v * n))}${t}`, v > 0]; }).flatMap((d, k) => (k === 0 && THANH_VAT[i].them ? [d, [THANH_VAT[i].them, true]] : [d]));

/** Điện Thờ: mua bằng Xu Cổ, giữ mãi. Giá mỗi cấp nhân 1,32. */
export const THO = [
  { id: 'mau', name: 'Tim Đá', max: 10, gia: 40, buoc: 0.02, chu: (v) => `+${so(v * 100)}% máu tối đa` },
  { id: 'manh', name: 'Lưỡi Tế', max: 10, gia: 50, buoc: 0.02, chu: (v) => `+${so(v * 100)}% sát thương` },
  { id: 'nhanh', name: 'Nhịp Trống Trận', max: 8, gia: 55, buoc: 0.02, m: 'rate', chu: (v) => `+${so(v * 100)}% tốc đánh` },
  { id: 'da', name: 'Da Sắt', max: 5, gia: 65, buoc: 0.6, m: 'armor', chu: (v) => `+${so(v)} giáp` },
  { id: 'hoi', name: 'Máu Đặc', max: 5, gia: 55, buoc: 0.1, m: 'regen', chu: (v) => `+${so(v)} máu mỗi giây` },
  { id: 'chan', name: 'Gót Quạ', max: 5, gia: 55, buoc: 0.02, m: 'speed', chu: (v) => `+${so(v * 100)}% tốc chạy` },
  { id: 'mat', name: 'Mắt Tử Thần', max: 6, gia: 65, buoc: 0.01, m: 'crit', chu: (v) => `+${so(v * 100)}% chí mạng` },
  { id: 'tay', name: 'Tay Dài', max: 5, gia: 30, buoc: 0.12, m: 'reach', chu: (v) => `+${so(v * 100)}% tầm nhặt` },
  { id: 'van', name: 'Vận Đen Của Kẻ Khác', max: 5, gia: 50, buoc: 5, m: 'luck', chu: (v) => `+${so(v)} may mắn` },
  { id: 'tui', name: 'Của Hồi Môn', max: 5, gia: 40, buoc: 10, chu: (v) => `Vào trận có sẵn ${so(v)} hồn` },
  { id: 'vang', name: 'Bàn Tay Vàng', max: 5, gia: 70, buoc: 0.08, chu: (v) => `+${so(v * 100)}% Xu Cổ nhận được` },
  { id: 'mach', name: 'Mạch Ma Lực', max: 5, gia: 65, buoc: 0.05, chu: (v) => `Chiêu nạp nhanh hơn ${so(v * 100)}%` },
  { id: 'so', name: 'Bẻ Số', max: 2, gia: 145, buoc: 1, chu: (v) => `Đổi thẻ ${so(v)} lần mỗi ván` },
  { id: 'to', name: 'Vũ Khí Tổ Truyền', max: 1, gia: 560, buoc: 1, chu: () => 'Vũ khí đầu tiên ở bậc II' },
  { id: 'hut', name: 'Chết Hụt', max: 1, gia: 1280, buoc: 1, chu: () => 'Mỗi ván đứng dậy một lần với 40% máu' },
];
export const giaTho = (i, lv) => Math.round(THO[i].gia * 1.32 ** lv);
/** Dọn bảng cấp Điện Thờ gửi từ nơi khác: đúng số món, không quá cấp tối đa. */
export const sachTho = (L) => THO.map((t, i) => Math.max(0, Math.min(t.max, (L?.[i] | 0) || 0)));
export const tho = (L, id) => { const i = THO.findIndex((t) => t.id === id); return (L?.[i] || 0) * THO[i].buoc; };

/** Tổng chỉ số từ thánh vật và Điện Thờ. */
export function tongDo(rel, L) {
  const o = { dmg: 0, rate: 0, hp: 0, armor: 0, speed: 0, crit: 0, critx: 0, area: 0, reach: 0, greed: 0, luck: 0, dodge: 0, regen: 0, proj: 0, chain: 0, minion: 0, dur: 0, slow: 0, boom: 0, giet: 0, phan: 0, hut: 0, phuong: 0 };
  rel.forEach((n, i) => { if (n) for (const [k, v] of Object.entries(THANH_VAT[i].m)) o[k] += v * n; }); THO.forEach((t, i) => { if (t.m && L?.[i]) o[t.m] += t.buoc * L[i]; });
  o.dodge = Math.min(0.4, o.dodge); o.slow = Math.min(0.6, o.slow); o.boom = Math.min(0.5, o.boom); return o;
}

/** Chợ mở trước mỗi trùm, thêm một lần sớm ở đợt 2. Rương thường rơi giữa các đợt này. */
export const DOT_CHO = [2, 4, 7, 11, 14, 18, 22, 26, 29], DOT_RUONG = [3, 6, 10, 13, 17, 21, 25, 28];
export const giaCho = (w) => (1 + (w - 1) * 0.19) * CH.cho;
/** Bốc một thánh vật: đợt càng sâu và càng may thì càng dễ ra đồ hiếm. toi: độ hiếm thấp nhất. */
export function bocDo(R, w, luck, co, toi = 0, bo = [], vk = null) {
  const k = w + luck * 0.25, tl = [Math.max(12, 70 - k * 2), 28 + k * 0.4, 4 + k * 0.9, 0.4 + k * 0.22].map((v, b) => (b < toi ? 0 : v)); let q = R() * tl.reduce((a, b) => a + b, 0), b = 0; while (b < 3 && q >= tl[b]) q -= tl[b++];
  const con = (b) => THANH_VAT.map((_, i) => i).filter((i) => THANH_VAT[i].bac === b && !bo.includes(i) && !(THANH_VAT[i].mot && co[i]) && (!vk || !THANH_VAT[i].hop || THANH_VAT[i].hop.some((w) => vk[w]))); let L = con(b); for (let d = 1; !L.length && d < 4; d++) L = [...con(b - d), ...con(b + d)]; return L[(R() * L.length) | 0];
}
