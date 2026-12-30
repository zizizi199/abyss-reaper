// Mật khẩu: băm bằng scrypt có muối riêng từng người. Không bao giờ ghi mật khẩu ra nhật ký hay lưu bản rõ.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const N = 15, R = 8, P = 3, DAI = 32, TOI_DA_CHO = 40; // 2^15 × 8 × 128 = 32 MB mỗi lần băm
let dang = 0; const cho = [];
/** Mỗi lần băm tốn 32 MB: chỉ chạy hai lần cùng lúc để máy chủ nhỏ không hết bộ nhớ. */
async function toiLuot(fn) {
  if (dang >= 2) { if (cho.length >= TOI_DA_CHO) throw Object.assign(new Error('Máy chủ đang bận, thử lại sau ít phút'), { ban: true }); await new Promise((ok) => cho.push(ok)); } else dang++;
  try { return await fn(); } finally { const k = cho.shift(); if (k) k(); else dang--; }
}
const chay = (mk, muoi, n, r, p) => new Promise((ok, hong) => scrypt(mk.normalize('NFKC'), muoi, DAI, { N: 2 ** n, r, p, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? hong(e) : ok(k))));

export async function bamMatKhau(mk) { const muoi = randomBytes(16), k = await toiLuot(() => chay(mk, muoi, N, R, P)); return `scrypt$${N}$${R}$${P}$${muoi.toString('base64url')}$${k.toString('base64url')}`; }
const GIA = `scrypt$${N}$${R}$${P}$${randomBytes(16).toString('base64url')}$${randomBytes(DAI).toString('base64url')}`;
/** So mật khẩu. Tên không có thật thì vẫn băm một lần, để thời gian trả lời không lộ tên nào tồn tại. */
export async function dungMatKhau(mk, luu) { const [, n, r, p, muoi, bam] = (luu || GIA).split('$'), k = await toiLuot(() => chay(mk, Buffer.from(muoi, 'base64url'), +n, +r, +p)), dung = timingSafeEqual(k, Buffer.from(bam, 'base64url')); return dung && !!luu; }

const DE_DOAN = new Set(['12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', 'password', 'password1', 'matkhau1', 'matkhau123', 'qwertyui', 'qwerty123', 'iloveyou', 'abcd1234', 'abc12345', 'abyssreaper']);
/** Trả về câu báo lỗi, hoặc '' nếu dùng được. */
export const xetTen = (t) => (/^[A-Za-z0-9_.]{3,20}$/.test(t) ? '' : 'Tên đăng nhập có 3 tới 20 ký tự: chữ không dấu, số, dấu chấm, gạch dưới');
export const xetMatKhau = (mk, ten = '') => (typeof mk !== 'string' || [...mk].length < 8 ? 'Mật khẩu phải có ít nhất 8 ký tự' : mk.length > 128 ? 'Mật khẩu dài quá 128 ký tự' : DE_DOAN.has(mk.toLowerCase()) || mk.toLowerCase() === ten.toLowerCase() || /^(.)\1+$/.test(mk) ? 'Mật khẩu này dễ đoán quá, chọn mật khẩu khác' : '');
