// Màn đầu và màn chọn nhân vật. Nhân vật 3D đứng phía sau do view.js vẽ; ở đây chỉ có chữ và nút.
import { CH, CHIEU, HEROES, WEAPONS, LA_MA, LOI } from '../sim/data.js';
import { MO_KHOA, cacNvMo, daMo, tienDo } from '../mokhoa.js';
import { art, el } from './hud.js';

const nghin = (n) => n.toLocaleString('vi-VN');
/** Logo có hai bố cục: một dòng cho màn ngang, hai dòng cho màn dọc. */
export const logo = () => el('picture.logo', {}, el('source', { media: '(orientation: portrait)', srcset: art('logo-doc') }), el('img', { src: art('logo-ngang'), alt: 'Abyss Reaper' }));
const nen = document.getElementById('nen');
/** Bật tắt cảnh vực thẳm phía sau màn đầu. Tàn lửa bay lên từ khe vực. */
export function canhNen(bat) {
  nen.classList.toggle('tat', !bat); const t = nen.lastElementChild; if (!t.childElementCount) for (let i = 0; i < 22; i++) t.append(el('i', { style: { left: `${(i * 61.8) % 100}%`, '--c': `${0.55 + (i * 37 % 10) / 9}`, '--x': `${(i * 53 % 21) - 10}vw`, 'animation-duration': `${9 + (i * 29 % 9)}s`, 'animation-delay': `${-(i * 47 % 170) / 10}s` } }));
}
/** Phím bấm của một màn: chỉ nghe khi màn đó đang ở trên cùng. */
function nghePhim(root, e, viec) {
  const f = (k) => { if (!e.isConnected) { removeEventListener('keydown', f); return; } if (e.hidden || root.querySelector('.man, .tam') || (k.target.tagName === 'INPUT' && k.key !== 'Escape')) return; if (viec[k.key]) { k.preventDefault(); viec[k.key](); } };
  addEventListener('keydown', f);
}

/** Vạch tiến độ của một nhân vật còn khoá. */
export function vachMo(luu, i) { const [a, b] = tienDo(luu, i); return el('div.mokhoa', {}, el('span', {}, MO_KHOA[i].chu), el('div', {}, el('i', { style: { width: `${a / b * 100}%` } })), el('small', {}, `${nghin(a)} / ${nghin(b)}`)); }

/** Màn đầu. muc: [chữ, việc, phần phụ, nút chính?]. goc: nút ở góc phải (tài khoản), nếu có. */
export function menuChinh(root, luu, muc, goc = null) {
  const nut = muc.filter(Boolean).map(([t, fn, phu, chinh]) => el('button' + (chinh ? '.dau1' : ''), { onclick: fn }, el('span.chu', {}, t, phu || null))), kl = el('p.kyluc'), tb = el('p.thongbao', { role: 'status' });
  const e = el('div.mo.menu', {}, el('div.cot', {}, logo(), el('nav', { 'aria-label': 'Màn đầu' }, ...nut), kl), goc, tb);
  e.moi = () => { goc?.moi(); tb.textContent = CH.thongBao; tb.hidden = !CH.thongBao; kl.textContent = luu.xa ? `Xa nhất đợt ${luu.xa} · ${nghin(luu.ha)} quái đã hạ · ${cacNvMo(luu).length}/${HEROES.length} nhân vật${luu.thang ? ` · ${luu.thang} lần phá đảo` : ''}` : ''; };
  const di = (d) => { const i = nut.indexOf(document.activeElement); nut[(i < 0 ? 0 : i + d + nut.length) % nut.length].focus({ preventScroll: true }); };
  nghePhim(root, e, { ArrowDown: () => di(1), ArrowUp: () => di(-1) }); e.moi(); root.append(e); nut[0].focus({ preventScroll: true }); return e;
}

/** Màn chọn nhân vật. canh: phần bên phải khi chơi cùng bạn; không có thì nhân vật đứng giữa. */
/** Ô chọn Lời Nguyền. Chưa phá đảo thì chỉ báo cách mở. dang: { bac } để nơi gọi đọc lại. */
export function chonLoi(luu, dang, nghe) {
  const max = luu.bacLoi; if (!max) return el('div.loi_.kin', {}, el('b', {}, 'Lời Nguyền'), el('span', {}, 'Phá đảo để mở'));
  dang.bac = Math.max(0, Math.min(max, dang.bac || 0)); const b = el('b'), mo = el('span'), lui = el('button', { 'aria-label': 'Giảm bậc', onclick: () => doi(-1) }, '‹'), toi = el('button', { 'aria-label': 'Tăng bậc', onclick: () => doi(1) }, '›');
  const ve = () => { const k = dang.bac; b.textContent = k ? `Lời Nguyền ${LA_MA[k]}` : 'Không lời nguyền'; mo.textContent = k ? `${LOI[k].mo}${k > 1 ? ', cộng các bậc trước' : ''}. Xu Cổ +${LOI[k].xu * 100}%` : 'Phá đảo ở bậc cao nhất để mở bậc kế'; lui.disabled = k <= 0; toi.disabled = k >= max; }, doi = (d) => { nghe(); dang.bac = Math.max(0, Math.min(max, dang.bac + d)); dang.luu?.(dang.bac); ve(); };
  ve(); return el('div.loi_', { role: 'group', 'aria-label': 'Lời Nguyền' }, lui, el('div', {}, b, mo), toi);
}
export function chonNhanVat(root, luu, view, { dau, canh, di, ve, nghe, luuChon, loi }) {
  const ten = el('h2'), dong = el('p'), vk = el('img', { alt: '' }), kho = el('div.giu'), nut = canh ? null : el('button.nut.chinh', { onclick: () => di() }, 'Vào trận'), lui = el('button.nut', { onclick: () => ve() }, 'Quay lại'); let dang = 0;
  const the = HEROES.map((h, i) => { const mo = daMo(luu, i); return el('button.nv' + (mo ? '' : '.kin'), { style: { '--m': mo ? h.color : '#8d7da6' }, 'aria-label': mo ? h.name : `Chưa mở. ${MO_KHOA[i].chu}`, onclick: () => { nghe(); chon(i); } }, mo ? el('img', { src: art('mat-' + h.id), alt: '' }) : '??'); });
  const chon = (i) => {
    dang = i; const h = HEROES[i], mo = daMo(luu, i); view.chon = i; view.kin = !mo; if (mo) luuChon(i); the.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
    ten.textContent = mo ? h.name : '??'; ten.style.color = mo ? h.color : '#8d7da6'; dong.textContent = mo ? h.truyen : ''; vk.hidden = !mo; if (mo) { vk.src = art('v' + h.weapon); vk.title = WEAPONS[h.weapon].name; }
    kho.replaceChildren(...(mo ? [el('p.chieu_', { style: { '--m': h.color } }, el('small', {}, 'Đặc tính'), el('b', {}, h.dac[0]), ` · ${h.dac[1]}`), el('p.chieu_', { style: { '--m': h.color } }, el('small', {}, 'Chiêu'), el('b', {}, CHIEU[i].ten), ` · ${CHIEU[i].mo}`)] : [vachMo(luu, i)])); if (nut) { nut.disabled = !mo; nut.textContent = mo ? 'Vào trận' : 'Chưa mở'; } canh?.khoa(!mo);
  };
  const hang = el('div.day', {}, ...the), e = el('div.mo.chon' + (canh ? '.doi2' : ''), {}, el('h1', {}, dau), el('div.xem', {}, el('div.ten', {}, vk, el('div', {}, ten, dong, kho)), hang, canh ? null : chonLoi(luu, loi, nghe), canh ? null : el('div.hai', {}, lui, nut)), canh ? el('div.khung', {}, canh, lui) : null);
  const qua = (d) => { nghe(); chon((dang + d + HEROES.length) % HEROES.length); the[dang].focus({ preventScroll: true }); };
  nghePhim(root, e, { ArrowRight: () => qua(1), ArrowLeft: () => qua(-1), Escape: ve, ...(canh ? {} : { Enter: () => { if (document.activeElement === lui) ve(); else if (daMo(luu, dang)) di(); } }) });
  root.append(e); chon(daMo(luu, view.chon || 0) ? view.chon || 0 : 0); the[dang].focus({ preventScroll: true }); return e;
}
