// Thứ giữ lại giữa các ván: Xu Cổ, cấp Điện Thờ, những gì đã gặp, thành tích. Cất trong trình duyệt trước, máy chủ (mayluu.js) đồng bộ sau,
// nên mất mạng vẫn chơi bình thường. Mọi thay đổi đều ghi thành thao tác để gửi lại được mà không cộng trùng.
import { ENEMIES, LOI, WEAPONS } from './sim/data.js';
import { THANH_VAT, THO, giaTho, sachTho } from './sim/thanhvat.js';
import { cacNvMo } from './mokhoa.js';

const maMoi = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16)); // http trong mạng nhà không có randomUUID
const KHOA = 'abyss-luu', DOI = 'abyss-doi', so = (v) => Math.max(0, Math.min(9999999, Math.floor(+v) || 0)), ds = (L, n) => new Set((Array.isArray(L) ? L : []).filter((i) => Number.isInteger(i) && i >= 0 && i < n));

export class Luu {
  constructor(kho) {
    this.kho = kho; this.onDoi = () => {}; let o = {}; try { o = JSON.parse(kho.get(KHOA) || '{}') || {}; } catch { /* bản lưu hỏng thì làm lại từ đầu */ }
    this.xu = so(o.xu); this.cap = sachTho(o.cap); this.quai = ds(o.quai, ENEMIES.length); this.vk = ds(o.vk, WEAPONS.length); this.do = ds(o.do, THANH_VAT.length); this.van = so(o.van); this.xa = so(o.xa); this.thang = so(o.thang); this.ha = so(o.ha); this.loi = Math.min(LOI.length - 1, so(o.loi)); // bậc Lời Nguyền cao nhất đã mở
    let c = []; try { c = JSON.parse(kho.get(DOI) || '[]'); } catch { /* bỏ hàng đợi hỏng */ } this.doi = Array.isArray(c) ? c : []; // thao tác chưa gửi được lên máy chủ
  }
  /** Ghi thêm một thao tác. Nhặt nhạnh trong trận thì dồn vào một gói cho tới lúc gửi. */
  viec(loai, o = {}) {
    const c = this.doi.at(-1); if (loai === 'gop' && c?.loai === 'gop' && !c.gui) { for (const [k, v] of Object.entries(o)) c[k] = Array.isArray(v) ? [...new Set([...(c[k] || []), ...v])] : k === 'xa' || k === 'loi' ? Math.max(c[k] || 0, v) : (c[k] || 0) + v; } else this.doi.push({ id: maMoi(), loai, ...o }); this.onDoi(loai);
  }
  /** Nhận bản đúng từ máy chủ rồi áp lại những thao tác còn đợi. */
  nhan(l) {
    this.xu = so(l.xu); this.cap = sachTho(l.cap); this.quai = ds(l.quai, ENEMIES.length); this.vk = ds(l.vk, WEAPONS.length); this.do = ds(l.do, THANH_VAT.length); this.van = so(l.van); this.xa = so(l.xa); this.thang = so(l.thang); this.ha = so(l.ha); const loi = Math.min(LOI.length - 1, so(l.loi)), cu = this.loi; this.loi = Math.max(cu, loi);
    for (const o of this.doi) { if (o.loai === 'gop') { this.xu += o.xu || 0; for (const k of ['quai', 'vk', 'do']) for (const i of o[k] || []) this[k].add(i); this.van += o.van || 0; this.thang += o.thang || 0; this.ha += o.ha || 0; this.xa = Math.max(this.xa, o.xa || 0); } else if (o.loai === 'mua') { const g = this.gia(o.i); if (g !== null && g <= this.xu) { this.xu -= g; this.cap[o.i]++; } } else if (o.loai === 'rut') { this.xu += this.daTieu(); this.cap = this.cap.map(() => 0); } }
    if (l.loi !== undefined && cu > loi && !this.doi.some((o) => o.loi >= cu)) this.viec('gop', { loi: cu }); // bậc mở lúc máy chủ chưa biết lưu: gửi bù
    this.ghi();
  }
  /** Thay hẳn bằng một tiến trình khác (đăng nhập, đăng xuất): bỏ hết thứ đang có trên máy, giữ lại các thao tác doi nếu có. */
  thay(l = {}, doi = []) { this.doi = doi; this.loi = 0; this.nhan(l); }
  goi() { return { xu: this.xu, cap: this.cap, quai: [...this.quai], vk: [...this.vk], do: [...this.do], van: this.van, xa: this.xa, thang: this.thang, ha: this.ha, loi: this.loi }; }
  /** Bậc Lời Nguyền cao nhất chọn được: phá đảo một lần là có bậc I. */
  get bacLoi() { return Math.max(this.loi, this.thang > 0 ? 1 : 0); }
  /** Vừa phá đảo ở bậc k. Trả về bậc mới mở, hoặc 0. */
  thangLoi(k) { const cu = this.bacLoi, moi = Math.min(LOI.length - 1, Math.min(cu, k) + 1); if (moi <= this.loi) return 0; this.loi = moi; this.ghi(); return moi; }
  ghi() { this.kho.set(KHOA, JSON.stringify(this.goi())); this.kho.set(DOI, JSON.stringify(this.doi)); }
  gia(i) { return this.cap[i] >= THO[i].max ? null : giaTho(i, this.cap[i]); }
  mua(i) { const g = this.gia(i); if (g === null || g > this.xu) return false; this.xu -= g; this.cap[i]++; this.viec('mua', { i }); this.ghi(); return true; }
  /** Xu đã bỏ vào Điện Thờ. */
  daTieu() { return this.cap.reduce((t, c, i) => { for (let k = 0; k < c; k++) t += giaTho(i, k); return t; }, 0); }
  rut() { this.xu += this.daTieu(); this.cap = this.cap.map(() => 0); this.viec('rut'); this.ghi(); }
  /** Ghi nhận thứ vừa gặp. loai: quai, vk, do. */
  gap(loai, i) { if (this[loai].has(i)) return; this[loai].add(i); this.viec('gop', { [loai]: [i] }); this.ghi(); }
  them(n) { this.xu += n; this.viec('gop', { xu: n }); this.ghi(); }
}

/** Theo dõi một phiên chơi: xu, số quái hạ và đợt xa nhất được cất dần trong lúc chơi, nên tắt trang giữa chừng cũng không mất. Vào lại phòng cũ thì không cộng trùng. */
export class SoVan {
  /** onMo(i): vừa mở khoá nhân vật thứ i. */
  constructor(luu, S, tam, onMo = () => {}) { this.luu = luu; this.S = S; this.tam = tam; this.onMo = onMo; this.khoa = S.code ? `gop-${S.code}-${S.slot ?? 0}` : ''; this.gop = this.khoa ? so(tam.get(this.khoa)) : 0; this.haCu = this.khoa ? so(tam.get(this.khoa + '-ha')) : 0; this.kiem = 0; this.vk = ''; this.rel = ''; this.dot = 0; this.het = !!this.khoa && so(tam.get(this.khoa + '-het')) === 1; this.co = cacNvMo(luu); this.moi_ = []; }
  /** Gọi khi ván bắt đầu lại từ đợt 1. */
  moi() { this.gop = 0; this.haCu = 0; this.kiem = 0; this.dot = 0; this.het = false; this.moi_ = []; if (this.khoa) { this.tam.set(this.khoa, '0'); this.tam.set(this.khoa + '-ha', '0'); this.tam.set(this.khoa + '-het', '0'); } }
  xem(me, s) {
    if (!me) return; if (me.xu < this.gop || (s && s.kills < this.haCu)) this.moi(); if (me.xu > this.gop) { const n = me.xu - this.gop; this.gop = me.xu; this.kiem += n; if (this.khoa) this.tam.set(this.khoa, String(me.xu)); this.luu.them(n); }
    const v = me.weapons.join(); if (v !== this.vk) { this.vk = v; me.weapons.forEach((n, i) => n && this.luu.gap('vk', i)); } const r = me.rel.join(); if (r !== this.rel) { this.rel = r; me.rel.forEach((n, i) => n && this.luu.gap('do', i)); this.xetMo(); }
    if (s && s.phase !== 0 && s.wave !== this.dot) { this.dot = s.wave; this.chot(s); }
  }
  /** Cất số quái hạ và đợt xa nhất tính tới lúc này. */
  chot(s) {
    if (!s || this.het || s.phase === 0) return; const l = this.luu, n = Math.max(0, s.kills - this.haCu), o = {}; if (n) { this.haCu = s.kills; if (this.khoa) this.tam.set(this.khoa + '-ha', String(s.kills)); l.ha += n; o.ha = n; } if (s.wave > l.xa) { l.xa = s.wave; o.xa = s.wave; }
    if (n || o.xa) { l.viec('gop', o); l.ghi(); this.xetMo(); }
  }
  xetMo() { const L = cacNvMo(this.luu); for (const i of L) if (!this.co.includes(i)) { this.moi_.push(i); this.onMo(i); } this.co = L; }
  ket(s) { if (this.het) return; this.chot(s); this.het = true; if (this.khoa) this.tam.set(this.khoa + '-het', '1'); const l = this.luu, thang = s.phase === 5 ? 1 : 0; this.loiMoi = thang ? l.thangLoi(this.S.loi || 0) : 0; l.van++; l.thang += thang; l.viec('gop', { van: 1, thang, ...(this.loiMoi ? { loi: this.loiMoi } : {}) }); l.ghi(); this.xetMo(); }
}
