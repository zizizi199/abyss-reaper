// Hai màn ngoài trận: Điện Thờ (nâng vĩnh viễn bằng Xu Cổ) và Sổ tay (những gì đã gặp).
import { CHIEU, ENEMIES, HEROES, KHU, STATS, TRUM_DOT, WAVES, WEAPONS, khuCua } from '../sim/data.js';
import { HIEM, HIEM_MAU, THANH_VAT, THO } from '../sim/thanhvat.js';
import { daMo } from '../mokhoa.js';
import { art, dong, el } from './hud.js';
import { vachMo } from './menu.js';

export const xu = (n) => el('span.xu', { title: 'Xu Cổ' }, el('i'), String(n));
export function man(ten, phai, than, dong_) {
  const e = el('div.man', { role: 'dialog', 'aria-label': ten }, el('div.dau_', {}, el('h2', {}, ten), phai, el('button.vuong', { 'aria-label': 'Đóng', onclick: dong_ }, '✕')), than);
  e.addEventListener('keydown', (k) => { if (k.key === 'Escape') dong_(); }); return e;
}

/** Điện Thờ. */
export function dienTho(root, luu, sound, xong) {
  const so = xu(luu.xu), luoi = el('div.tho'), rut = el('button.nho'), dong_ = () => { sound.play('click'); e.remove(); xong(); }; let hoi = false;
  const ve = () => {
    so.lastChild.textContent = luu.xu; const tieu = luu.daTieu(); rut.hidden = !tieu; rut.textContent = hoi ? `Bấm lần nữa để lấy lại ${tieu} Xu Cổ` : 'Lấy lại hết Xu Cổ';
    luoi.replaceChildren(...THO.map((t, i) => {
      const c = luu.cap[i], g = luu.gia(i), du = g !== null && g <= luu.xu;
      return el('button.o' + (g === null ? '.dinh' : du ? '' : '.dat'), { 'aria-label': `${t.name}, cấp ${c} trên ${t.max}`, onclick: () => { hoi = false; sound.play(luu.mua(i) ? 'mua' : 'khong'); ve(); luoi.children[i].focus({ preventScroll: true }); } },
        el('img', { src: art('t' + i), alt: '' }), el('div', {}, el('b', {}, t.name), el('small', {}, t.chu(t.buoc * Math.max(1, Math.min(t.max, g === null ? c : c + 1)))), el('span.nac', {}, ...Array.from({ length: t.max }, (_, k) => el('i' + (k < c ? '.co' : ''))))), g === null ? el('em', {}, 'Đủ cấp') : xu(g));
    }));
  };
  rut.addEventListener('click', () => { if (!hoi) { hoi = true; ve(); return; } hoi = false; luu.rut(); sound.play('mua'); ve(); });
  const e = man('Điện Thờ', so, el('div.cuon', {}, el('p.mo_', {}, 'Nhặt Xu Cổ trong trận, dâng ở đây. Những gì đã nâng thì còn mãi.'), luoi, rut), dong_); ve(); root.append(e); e.querySelector('.vuong').focus({ preventScroll: true }); return e;
}

/** Lời kể ngắn về quái và trùm: nói luôn cách nó đánh. */
const KE = [
  'Rình nhặt đồ của người chết. Lao vào cào rồi lùi ra.', 'Bay qua mọi vật cản, yếu nhưng đi thành đàn.', 'Đứng xa niệm chú, bắn cầu tím. Giết nó trước.', 'Giáo dài, giáp dày. Vệt đỏ trên đất là chỗ nó sắp đâm.', 'Chuông của nó gióng lên khi một thế giới tắt. Vòng âm luôn hở một khe để lách qua.', 'Nằm xuống rồi vẫn phải đứng dậy đánh tiếp.',
  'Ai đó đã khâu một linh hồn vào trong. Chạy rất nhanh.', 'Tiếng khóc của nó làm quái quanh đó lành lại.', 'Thắp nến cho kẻ sắp chết. Bị hạ thì để lại vũng lửa.', 'Đá nặng, đấm sập đất quanh mình.', 'Vẫn tìm cái đầu bị chém mất. Vung kiếm rộng.', 'Lướt xuyên tường tới gặt những ai đứng yên.',
  'Kẻ chôn cả một nghìn ngôi mộ, rồi gọi họ dậy.', 'Trồi lên từ đáy nước đen. Neo xích của nó kéo người lại gần.', 'Không có mặt, không có bóng, vì nó chính là bóng. Biến mất rồi hiện ra sau lưng.', 'Coi giữ lò lửa dưới đáy vực. Vòng lửa khép dần, đừng để bị dồn ra mép.',
  'Trăng đỏ mọc khi bà ta mỉm cười. Lúc nguyệt thực, chỉ vòng sáng là an toàn.', 'Mỗi phím đàn là một mạng người. Dãy phím sáng lên là sắp có cột âm.', 'Chủ nhân của vực. Đánh gục nó mới chỉ là một nửa.', 'Hình hài thật, sinh ra từ xác của chính mình.',
  'Đi thành bầy. Giết một con là cả bầy nổi điên, chạy nhanh hẳn lên.', 'Nhả lưới xuống sàn, giẫm vào là đi chậm. Lại gần thì nó đâm bằng tám mũi kim.', 'Lặn xuống đất rồi trồi lên ngay dưới chân. Thấy vòng đỏ thì bước ra, bị chộp là đứng chôn chân.', 'Mặt kính dội tên và cầu bay ngược lại. Vòng ra sau lưng, hoặc chém thẳng vào nó.', 'Chạy tới sát người rồi nổ tung. Hạ sớm từ xa.', 'Ngọn lửa còn nhớ mình từng là ai. Lơ lửng tới gần rồi bổ xuống.', 'Hai chị em chung một tấm vải liệm. Gục xuống thì tách thành hai ngọn đèn.',
];
const LA = '??', dotCua = (i) => Object.keys(TRUM_DOT).find((w) => TRUM_DOT[w] === i) || (i === 19 ? WAVES : 0);

export function soTay(root, luu, sound, xong) {
  const trum = ENEMIES.map((_, i) => i).filter((i) => ENEMIES[i].boss).sort((a, b) => dotCua(a) - dotCua(b) || a - b), quai = ENEMIES.map((_, i) => i).filter((i) => !ENEMIES[i].boss);
  const vk = (leg) => WEAPONS.map((_, i) => i).filter((i) => !!WEAPONS[i].leg === leg), q = (i) => ({ hinh: 'q' + i, ten: ENEMIES[i].name, thay: luu.quai.has(i), mau: ENEMIES[i].boss ? '#ff8a5a' : '#8f7fb0', chu: () => [el('p', {}, KE[i]), dotCua(i) ? el('em', {}, `Đợt ${dotCua(i)} · ${KHU[khuCua(+dotCua(i))].ten}`) : null] });
  const v = (i) => { const w = WEAPONS[i]; return { hinh: 'v' + i, ten: w.name, thay: luu.vk.has(i), mau: w.color, chu: () => [el('p', {}, w.desc), w.v5 ? el('p.v5', {}, 'Bậc V: ' + w.v5) : null, w.leg ? el('span.ghep', {}, el('img', { src: art('v' + w.a), alt: WEAPONS[w.a].name }), '+', el('img', { src: art('v' + w.b), alt: WEAPONS[w.b].name }), '+', el('img', { src: art('s' + STATS.findIndex((x) => x.id === w.can)), alt: '' })) : null] }; };
  const TAB = [['Quái', quai.map(q)], ['Trùm', trum.map(q)], ['Vũ khí', vk(false).map(v)], ['Huyền thoại', vk(true).map(v)], ['Thánh vật', THANH_VAT.map((d, i) => ({ hinh: 'r' + i, ten: d.name, thay: luu.do.has(i), mau: HIEM_MAU[d.bac], chu: () => [dong(i), el('em', { style: { color: HIEM_MAU[d.bac] } }, HIEM[d.bac])] }))], ['Nhân vật', HEROES.map((h, i) => ({ hinh: 'mat-' + h.id, ten: h.name, thay: daMo(luu, i), khoa: () => vachMo(luu, i), mau: h.color, chu: () => [el('p', {}, h.truyen), el('p', {}, el('b', {}, h.dac[0] + ': '), h.dac[1] + '.'), el('p', {}, el('b', {}, CHIEU[i].ten + ': '), CHIEU[i].mo + '.')] }))]];
  const the = el('div.tab', { role: 'tablist' }), luoi = el('div.luoi_'), xem = el('div.xem_'), dem = el('span.dem'), dong_ = () => { sound.play('click'); e.remove(); xong(); };
  const chon = (m, b) => { luoi.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); xem.style.setProperty('--m', m.thay ? m.mau : '#6b5690'); xem.replaceChildren(m.thay ? el('img' + (/^[qm]/.test(m.hinh) ? '' : '.nho_'), { src: art(m.hinh), alt: '' }) : el('div.la_', {}, '??'), el('div', {}, el('h3', {}, m.thay ? m.ten : LA), ...(m.thay ? m.chu().filter(Boolean) : [m.khoa ? m.khoa() : el('p', {}, 'Chưa gặp.')]))); };
  const mo = (k) => {
    const [, L] = TAB[k]; [...the.children].forEach((b, j) => b.setAttribute('aria-selected', j === k)); dem.textContent = `${L.filter((m) => m.thay).length} / ${L.length}`;
    const B = L.map((m) => { const b = el('button.muc' + (m.thay ? '' : '.kin'), { style: { '--m': m.mau }, 'aria-label': m.thay ? m.ten : 'Chưa mở', onclick: () => { sound.play('click'); chon(m, b); } }, m.thay ? el('img' + (m.hinh[0] === 'q' ? '.nua' : m.hinh[0] === 'm' ? '.day_' : ''), { src: art(m.hinh), alt: '', loading: 'lazy' }) : '??'); return b; }); luoi.replaceChildren(...B); const d = Math.max(0, L.findIndex((m) => m.thay)); chon(L[d], B[d]);
  };
  TAB.forEach(([t], k) => the.append(el('button', { role: 'tab', onclick: () => { sound.play('click'); mo(k); } }, t)));
  const e = man('Sổ Tay', dem, el('div.than', {}, the, xem, luoi, el('p.mo_', {}, luu.van ? `${luu.van} lần xuống vực · xa nhất đợt ${luu.xa} · thắng ${luu.thang} · hạ ${luu.ha} quái` : 'Trang nào chưa gặp thì còn để trống.')), dong_); mo(0); root.append(e); e.querySelector('.vuong').focus({ preventScroll: true }); return e;
}

/** Chuyển máy: tạo mã ở máy này, nhập ở máy kia, hai bên chung một tiến trình. */
export function chuyenMay(root, may, sound, xong) {
  const ma = el('div.so_', {}, '········'), noi = el('p.mo_', {}, 'Lấy mã ở máy đang có tiến trình, rồi nhập vào máy mới. Mã dùng một lần.'), nhap = el('input.o.ma', { maxLength: 9, placeholder: 'MÃ 8 KÝ TỰ', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': 'Mã chuyển máy' }), bao = el('p.loi', { role: 'alert' }), dong_ = () => { sound.play('click'); e.remove(); xong(); };
  const lam = (nut, fn) => async () => { sound.play('click'); nut.disabled = true; bao.textContent = 'Đang gọi máy chủ, có khi mất một phút…'; try { bao.textContent = await fn(); } catch (x) { bao.textContent = x.message; } nut.disabled = false; };
  const lay = el('button.nut', {}, 'Lấy mã'), nhan = el('button.nut.chinh', {}, 'Nhập mã'); lay.addEventListener('click', lam(lay, async () => { const m = await may.layMa(); ma.textContent = `${m.ma.slice(0, 4)} ${m.ma.slice(4)}`; return `Mã sống ${m.phut} phút.`; })); nhan.addEventListener('click', lam(nhan, async () => { await may.nhanMa(nhap.value); sound.play('mua'); return `Đã nối hai máy. Bạn có ${may.luu.xu} Xu Cổ.`; }));
  const e = man('Chuyển Máy', el('span'), el('div.cuon.chuyenm', {}, noi, ma, lay, nhap, nhan, bao), dong_); root.append(e); e.querySelector('.vuong').focus({ preventScroll: true }); return e;
}
