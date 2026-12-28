// Khoá nhân vật: lần đầu chỉ có Kael, năm người còn lại phải tự mở. Điều kiện tính thẳng từ thành tích đã lưu
// nên không cần cất thêm gì, và chuyển máy hay đồng bộ với máy chủ là tự đúng.
import { HEROES } from './sim/data.js';

/** Thứ tự như HEROES. so(l): [đang có, cần có]. */
export const MO_KHOA = [
  null,
  { chu: 'Sống qua đợt 5', so: (l) => [l.xa - 1, 5] },
  { chu: 'Hạ tổng cộng 3.000 quái', so: (l) => [l.ha, 3000] },
  { chu: 'Sống qua đợt 15', so: (l) => [l.xa - 1, 15] },
  { chu: 'Nhặt đủ 15 thánh vật khác nhau', so: (l) => [l.do.size, 15] },
  { chu: 'Phá đảo một lần', so: (l) => [l.thang, 1] },
];
export const tienDo = (l, i) => { if (!MO_KHOA[i]) return [1, 1]; const [a, b] = MO_KHOA[i].so(l); return [Math.max(0, Math.min(a, b)), b]; };
export const daMo = (l, i) => { const [a, b] = tienDo(l, i); return a >= b; };
export const cacNvMo = (l) => HEROES.map((_, i) => i).filter((i) => daMo(l, i));
