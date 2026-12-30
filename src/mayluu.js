// Đồng bộ tiến trình với API trên Render. Gói miễn phí của Render ngủ sau 15 phút, lần gọi đầu có thể mất cả phút:
// vì vậy game không bao giờ đợi máy chủ, cứ chơi bằng bản lưu trong máy rồi gửi sau.
const KHOA = 'abyss-khoa', TK = 'abyss-tk', CHO = 'abyss-cho', GOI = 50, HEN = [5, 20, 60, 180, 600];

export class MayLuu {
  static mo(luu, kho) { let u = import.meta.env?.VITE_API_URL || ''; if (!u) return null; if (!/^https?:/.test(u)) u = 'https://' + u; return new MayLuu(luu, kho, u.replace(/\/$/, '')); }
  constructor(luu, kho, goc, mang = (...a) => fetch(...a)) {
    this.luu = luu; this.kho = kho; this.goc = goc; this.mang = mang; this.khoa = kho.get(KHOA); this.tk = kho.get(TK); /* tên đăng nhập, rỗng là khách */ this.onVe = () => {}; this.onChv = () => {}; this.qt = false; /* máy chủ nói đây là quản trị viên */ this.ban = null; this.lan = 0; this.ten = undefined; for (const o of luu.doi) delete o.gui;
    luu.onDoi = (loai) => { if (loai !== 'gop') this.hen(2); }; // mua bán ở Điện Thờ: gửi ngay; nhặt trong trận: đợi hết ván
    globalThis.addEventListener?.('pagehide', () => this.gapGap()); globalThis.addEventListener?.('online', () => this.gui()); globalThis.document?.addEventListener('visibilitychange', () => { if (document.hidden) this.gapGap(); });
  }
  tenMoi(t) { t = (t || '').trim(); if (t !== (this.kho.get('abyss-ten') || '')) this.ten = t; }
  async goi(cach, duong, than, them = {}) {
    const r = await this.mang(this.goc + '/api/' + duong, { method: cach, headers: { 'Content-Type': 'application/json', ...(this.khoa ? { Authorization: 'Bearer ' + this.khoa } : {}), ...them.dau }, body: than && JSON.stringify(than), signal: AbortSignal.timeout?.(90_000), ...them, dau: undefined }); let o = null; try { o = await r.json(); } catch { /* không có thân */ }
    if (!r.ok) throw Object.assign(new Error(o?.loi || 'Máy chủ chưa sẵn sàng'), { ma: r.status, than: o }); return o;
  }
  hen(giay) { clearTimeout(this.cho); this.cho = setTimeout(() => this.gui(), giay * 1000); }
  /** Gửi mọi thao tác đang đợi. Gọi chồng thì dùng chung một lượt. */
  gui() { return (this.ban ||= this.chay().finally(() => { this.ban = null; })); }
  async chay() {
    clearTimeout(this.cho); const l = this.luu;
    try {
      if (!this.khoa) await this.dangKy();
      do {
        const L = l.doi.slice(0, GOI); for (const o of L) o.gui = true; const ten = this.ten, kq = await this.goi('POST', 'dong-bo', { thaoTac: L.map(({ gui, ...o }) => o), ...(ten === undefined ? {} : { ten }) }); // eslint-disable-line no-unused-vars
        const id = new Set(L.map((o) => o.id)); l.doi = l.doi.filter((o) => !id.has(o.id)); if (ten !== undefined) { this.kho.set('abyss-ten', ten); if (this.ten === ten) this.ten = undefined; } l.nhan(kq.luu); if (kq.tk !== undefined) this.datTk(kq.tk); this.qt = !!kq.qt; if (kq.chv !== undefined) this.onChv(kq.chv);
      } while (l.doi.length >= GOI); this.lan = 0; this.onVe(); return true;
    } catch (e) {
      if (e.ma === 401 && this.tk) { this.hetPhien(); return false; }
      if (e.ma === 401) { this.khoa = ''; this.kho.set(KHOA, ''); } // máy chủ không còn nhận ra máy này: lần sau đăng ký lại bằng bản trong máy
      if (e.ma === 400) { l.doi = l.doi.filter((o) => !o.gui); l.ghi(); } // gói hỏng thì bỏ, kẻo kẹt mãi
      this.loi = e; this.hen(HEN[Math.min(this.lan++, HEN.length - 1)]); return false;
    }
  }
  /** Lần đầu: tạo người chơi, mang theo bản lưu trong máy (đã gồm mọi thao tác đang đợi). */
  async dangKy() { const l = this.luu, doi = l.doi.map((o) => o.id), goi = l.goi(); for (const o of l.doi) o.gui = true; const kq = await this.goi('POST', 'nguoi-choi', { ten: this.ten ?? this.kho.get('abyss-ten') ?? '', luu: goi }); this.khoa = kq.khoa; this.kho.set(KHOA, kq.khoa); l.doi = l.doi.filter((o) => !doi.includes(o.id)); l.nhan(kq.luu); }
  /** Trang sắp đóng: gửi vội, không đợi trả lời. Lần mở sau gửi lại cùng mã thao tác nên không cộng trùng. */
  gapGap() { if (!this.khoa || !this.luu.doi.length || this.ban) return; const L = this.luu.doi.slice(0, GOI); for (const o of L) o.gui = true; this.luu.ghi(); this.goi('POST', 'dong-bo', { thaoTac: L.map(({ gui, ...o }) => o) }, { keepalive: true, signal: undefined }).catch(() => {}); } // eslint-disable-line no-unused-vars
  async chac() { if (this.ban) await this.ban; if (!await this.gui()) throw this.loi; }
  async layMa() { await this.chac(); return this.goi('POST', 'ma-chuyen', {}); }
  async nhanMa(ma) { await this.chac(); const kq = await this.goi('POST', 'nhan-ma', { ma }); this.luu.nhan(kq.luu); if (kq.tk !== undefined) this.datTk(kq.tk); this.onVe(); }

  // ---- tài khoản ----
  datTk(t) { t ||= ''; if (!t) this.qt = false; if (t !== this.tk) { this.tk = t; this.kho.set(TK, t); } }
  datKhoa(k) { this.khoa = k; this.kho.set(KHOA, k); }
  /** Phiên không còn dùng được (đổi mật khẩu ở máy khác, bỏ quá lâu). Thao tác chưa gửi thì cất riêng, đăng nhập lại đúng tên sẽ gửi tiếp. */
  hetPhien() { const doi = this.luu.doi; if (doi.length) this.kho.set(CHO, JSON.stringify({ tk: this.tk.toLowerCase(), doi })); this.het = this.tk; this.datKhoa(''); this.datTk(''); this.luu.thay(); this.onVe(); }
  layCho(tk) { try { const c = JSON.parse(this.kho.get(CHO) || 'null'); if (c?.tk === tk.toLowerCase() && Array.isArray(c.doi)) { this.kho.set(CHO, ''); return c.doi; } } catch { /* bản cất hỏng thì thôi */ } return []; }
  async dangKyTk(ten, matKhau) { await this.chac(); const kq = await this.goi('POST', 'dang-ky', { ten, matKhau }); this.datKhoa(kq.khoa); this.datTk(kq.tk); this.het = ''; this.luu.nhan(kq.luu); this.onVe(); }
  /** gop: undefined hỏi trước (lỗi có than.canChon khi máy đang có tiến trình kiểu khách), true gộp vào tài khoản, false bỏ phần trên máy. */
  async dangNhap(ten, matKhau, gop) { await this.chac(); const kq = await this.goi('POST', 'dang-nhap', { ten, matKhau, ...(gop === undefined ? {} : { gop }) }); this.datKhoa(kq.khoa); this.datTk(kq.tk); this.het = ''; this.luu.thay(kq.luu, this.layCho(kq.tk)); this.luu.ghi(); this.onVe(); await this.gui(); /* hỏi luôn quyền quản trị và bản cấu hình */ }
  /** Gửi hết phần còn đợi rồi mới xoá trên máy, nên không mất vàng vừa nhặt. */
  async dangXuat() { await this.chac(); if (this.tk) await this.goi('POST', 'dang-xuat', {}); this.datKhoa(''); this.datTk(''); this.luu.thay(); this.onVe(); }
  async doiMatKhau(matKhau, matKhauCu) { await this.chac(); this.datKhoa((await this.goi('POST', 'doi-mat-khau', { matKhau, ...(matKhauCu ? { matKhauCu } : {}) })).khoa); }
}
