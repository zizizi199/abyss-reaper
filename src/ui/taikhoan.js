// Tài khoản: nút ở góc phải màn đầu, và màn đăng nhập, tạo tài khoản, xem thông tin.
import { HEROES } from '../sim/data.js';
import { cacNvMo } from '../mokhoa.js';
import { man, xu } from './dien.js';
import { el } from './hud.js';

const nghin = (n) => n.toLocaleString('vi-VN'), hinhNguoi = () => { const e = el('i.nguoi'); e.setAttribute('aria-hidden', 'true'); return e; };

/** Nút góc phải: khách thấy "Đăng nhập", đã đăng nhập thì thấy tên và vàng. */
export function nutTaiKhoan(luu, may, mo) {
  const chu = el('span'), vang = xu(0), e = el('button.tk', { onclick: mo }, hinhNguoi(), chu, vang);
  e.moi = () => { chu.textContent = may.tk || 'Đăng nhập'; vang.hidden = !may.tk; vang.lastChild.textContent = nghin(luu.xu); e.setAttribute('aria-label', may.tk ? `Tài khoản ${may.tk}, ${luu.xu} Xu Cổ` : 'Đăng nhập'); }; e.moi(); return e;
}

/** Màn tài khoản. xong: gọi khi đóng. moQt: mở trang quản trị (chỉ hiện nút khi máy chủ nói người này là quản trị viên). */
export function taiKhoan(root, luu, may, sound, xong, moQt = null) {
  const than = el('div.cuon.tk_'), dong_ = () => { sound.play('click'); e.remove(); xong(); }, bao = el('p.loi', { role: 'alert' }); let ban = false, dangKy = false;
  /** Chạy một việc với máy chủ: khoá nút, báo chờ, báo lỗi. */
  const lam = async (fn, cho = 'Đang gọi máy chủ…') => {
    if (ban) return; ban = true; sound.play('click'); const nut = [...than.querySelectorAll('button, input')]; nut.forEach((n) => { n.disabled = true; }); bao.className = 'loi cho_'; bao.textContent = cho; const lau = setTimeout(() => { bao.textContent = 'Máy chủ đang thức dậy, có khi mất một phút…'; }, 4000);
    try { await fn(); } catch (x) { bao.className = 'loi'; bao.textContent = x.name === 'TypeError' || x.name === 'TimeoutError' ? 'Không gọi được máy chủ, kiểm tra mạng rồi thử lại' : x.message; } finally { clearTimeout(lau); ban = false; nut.forEach((n) => { n.disabled = false; }); }
  };
  const o = (chu, loai, tu, them = {}) => { const i = el('input.o', { type: loai, autocomplete: tu, autocapitalize: 'none', spellcheck: false, maxLength: loai === 'password' ? 128 : 20, ...them }); return [i, el('label', {}, chu, i)]; };
  const matKhau = (chu, tu) => { const [i, l] = o(chu, 'password', tu), xem = el('button.xemmk', { type: 'button', onclick: () => { const h = i.type === 'password'; i.type = h ? 'text' : 'password'; xem.textContent = h ? 'Ẩn' : 'Hiện'; i.focus(); } }, 'Hiện'); l.append(xem); return [i, l]; };
  const loi = (t) => { bao.className = 'loi'; bao.textContent = t; sound.play('khong'); };
  const thanhCong = (t) => { sound.play('mua'); ve(); bao.className = 'loi tot'; bao.textContent = t; };

  function khach() {
    const [ten, lTen] = o('Tên đăng nhập', 'text', 'username'), [mk, lMk] = matKhau('Mật khẩu', dangKy ? 'new-password' : 'current-password'), [mk2, lMk2] = matKhau('Nhập lại mật khẩu', 'new-password');
    const gui = (gop) => lam(async () => {
      const t = ten.value.trim(); try { if (dangKy) await may.dangKyTk(t, mk.value); else await may.dangNhap(t, mk.value, gop); } catch (x) { if (x.than?.canChon) { hoiGop(x.than, (g) => gui(g)); return; } throw x; }
      thanhCong(dangKy ? 'Đã tạo tài khoản. Vàng và tiến trình giờ đi theo bạn.' : `Chào ${may.tk}!`);
    });
    const nop = (k) => { k.preventDefault(); const t = ten.value.trim(); if (!/^[A-Za-z0-9_.]{3,20}$/.test(t)) { loi(dangKy ? 'Tên có 3 tới 20 ký tự: chữ không dấu, số, dấu chấm, gạch dưới' : 'Tên đăng nhập chưa đúng'); ten.focus(); return; } if (dangKy && [...mk.value].length < 8) { loi('Mật khẩu phải có ít nhất 8 ký tự'); mk.focus(); return; } if (!mk.value) { loi('Nhập mật khẩu'); mk.focus(); return; } if (dangKy && mk.value !== mk2.value) { loi('Hai lần nhập mật khẩu chưa giống nhau'); mk2.focus(); return; } gui(); };
    const the = (k, chu) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(dangKy === k), onclick: () => { if (dangKy === k || ban) return; sound.play('click'); dangKy = k; bao.textContent = ''; ve(); } }, chu);
    than.replaceChildren(...[el('div.tab', { role: 'tablist' }, the(false, 'Đăng nhập'), the(true, 'Tạo tài khoản')), may.het && !dangKy ? el('p.mo_', {}, `Phiên của ${may.het} đã hết, đăng nhập lại để chơi tiếp.`) : dangKy ? el('p.mo_', {}, `Tiến trình trên máy này${luu.xu ? `, gồm ${nghin(luu.xu)} Xu Cổ,` : ''} sẽ thuộc về tài khoản mới.`) : null, el('form', { onsubmit: nop, noValidate: true }, lTen, lMk, dangKy ? lMk2 : null, dangKy ? el('p.mo_', {}, 'Nhớ kỹ mật khẩu: quên thì không lấy lại được, chỉ đổi được ở máy còn đăng nhập.') : null, el('button.nut.chinh', { type: 'submit' }, dangKy ? 'Tạo tài khoản' : 'Đăng nhập')), bao].filter(Boolean)); if (may.het && !dangKy) ten.value = may.het; if (!matchMedia('(pointer: coarse)').matches) (ten.value ? mk : ten).focus({ preventScroll: true });
  }
  /** Máy đang có vàng kiểu khách, tài khoản cũng đã có tiến trình. */
  function hoiGop(c, chon) {
    const the = (ten, l) => el('div.ben', {}, el('b', {}, ten), xu(nghin(l.xu)), el('span', {}, l.xa ? `Xa nhất đợt ${l.xa}` : 'Chưa chơi ván nào'));
    than.replaceChildren(el('h3', {}, 'Máy này đang có tiến trình riêng'), el('div.haiben', {}, the('Trên máy này', c.may), the('Trong tài khoản', c.taiKhoan)), el('button.nut.chinh', { onclick: () => chon(true) }, 'Gộp vào tài khoản'), el('button.nut', { onclick: () => chon(false) }, 'Bỏ phần trên máy này'), el('button.nho', { onclick: () => { sound.play('click'); bao.textContent = ''; ve(); } }, 'Khoan, chưa đăng nhập'), bao); bao.textContent = '';
  }
  function hoSo() {
    const dong = (a, b) => el('div', {}, el('dt', {}, a), el('dd', {}, b)); let chac = false; const ra = el('button.nut', { onclick: () => { if (!chac) { chac = true; sound.play('click'); ra.textContent = 'Bấm lần nữa để đăng xuất'; return; } lam(async () => { await may.dangXuat(); thanhCong('Đã đăng xuất. Tiến trình vẫn nằm trong tài khoản.'); }, 'Đang cất nốt tiến trình…'); } }, 'Đăng xuất');
    const [cu, lCu] = matKhau('Mật khẩu đang dùng', 'current-password'), [mk, lMk] = matKhau('Mật khẩu mới', 'new-password'), khung = el('form', { hidden: true, noValidate: true, onsubmit: (k) => { k.preventDefault(); if ([...mk.value].length < 8) { loi('Mật khẩu phải có ít nhất 8 ký tự'); mk.focus(); return; } lam(async () => { await may.doiMatKhau(mk.value, cu.value); thanhCong('Đã đổi mật khẩu. Các máy khác phải đăng nhập lại.'); }); } }, el('input', { type: 'text', autocomplete: 'username', value: may.tk, hidden: true }), may.qt ? lCu : null, lMk, el('button.nut.chinh', { type: 'submit' }, 'Lưu mật khẩu mới')), doi = el('button.nut', { onclick: () => { sound.play('click'); khung.hidden = !khung.hidden; if (!khung.hidden) (may.qt ? cu : mk).focus(); } }, 'Đổi mật khẩu');
    than.replaceChildren(el('h3', {}, may.tk), el('dl', {}, dong('Xu Cổ', xu(nghin(luu.xu))), dong('Xa nhất', luu.xa ? `Đợt ${luu.xa}` : 'Chưa có'), dong('Số ván', nghin(luu.van)), dong('Phá đảo', `${luu.thang} lần`), dong('Quái đã hạ', nghin(luu.ha)), dong('Nhân vật', `${cacNvMo(luu).length}/${HEROES.length}`)), el('p.mo_', {}, luu.doi.length ? 'Còn phần chưa gửi lên máy chủ, sẽ tự gửi khi có mạng.' : 'Đã lưu trên máy chủ. Đăng nhập ở máy khác là chơi tiếp được.'), ...(may.qt && moQt ? [el('button.nut.chinh', { onclick: () => { sound.play('click'); e.remove(); moQt(); } }, 'Quản trị')] : []), el('div.hai', {}, doi, ra), khung, bao);
  }
  const ve = () => { bao.textContent = ''; bao.className = 'loi'; if (may.tk) hoSo(); else khach(); };
  const e = man('Tài khoản', el('span'), than, dong_); root.append(e); ve(); if (may.tk || matchMedia('(pointer: coarse)').matches) e.querySelector('.vuong').focus({ preventScroll: true }); return e;
}
