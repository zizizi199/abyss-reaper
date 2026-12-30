// Trang quản trị trong game. Chỉ tải khi quản trị viên mở, người chơi thường không phải tải tệp này.
// Mọi chỉnh sửa nằm trong bản nháp cho tới khi bấm Lưu; quyền do máy chủ kiểm, trang này chỉ là chỗ nhập.
import { HEROES, WEAPONS } from '../sim/data.js';
import { CAC_MUC, locCauHinh, locMuc } from '../sim/cauhinh.js';
import { man, xu } from './dien.js';
import { art, el } from './hud.js';

const MUC = new Map(CAC_MUC.map((m) => [m.id, m])), nghin = (n) => Number(n).toLocaleString('vi-VN'), gio = (s) => new Date(s).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const TAB = [['tong', 'Tổng quan'], ['chung', 'Cân bằng'], ['vk', 'Vũ khí'], ['nv', 'Nhân vật'], ['quai', 'Quái'], ['ten', 'Tên gọi'], ['nguoi', 'Người chơi'], ['cu', 'Lịch sử']], HINH = { 'Vũ khí': 'v', 'Thuộc tính': 's', 'Thánh vật': 'r', Quái: 'q', 'Trùm': 'q' };
const hinhCua = (m) => (m.nhom === 'nv' || m.khoi === 'Nhân vật' ? 'mat-' + HEROES[m.i].id : m.nhom === 'vk' ? 'v' + m.i : m.nhom === 'quai' ? 'q' + m.i : HINH[m.khoi] ? HINH[m.khoi] + m.i : null);
let ma = ''; // mã phiên quản trị, chỉ nằm trong bộ nhớ: tải lại trang là phải nhập mật khẩu lại

/** o: { may, ch (CauHinhMay), sound, tam (sessionStorage), choiThu(ch, chọn), xong } */
export function quanTri(root, { may, ch, sound, tam, choiThu, xong }) {
  let v = 0, goc = {}, nhap = {}, lichSu = [], tab = tam.get('abyss-qt-tab') || 'tong', loc = 'Vũ khí', luot = 0; const than = el('div.qt_than'), thanh = el('div.qt_thanh'), tabs = el('div.tab.qt_tab', { role: 'tablist' }), khung = el('div.qt_', {}, tabs, than, thanh);
  const dong_ = () => { sound.play('click'); e.remove(); xong(); }, e = man('Quản trị', el('span'), khung, dong_); root.append(e);
  const doi = () => [...new Set([...Object.keys(goc), ...Object.keys(nhap)])].filter((k) => goc[k] !== nhap[k]), cat = () => tam.set('abyss-nhap', JSON.stringify({ tk: may.tk, v, ch: nhap }));
  const goi = async (cach, duong, thanGui) => { try { return await may.goi(cach, 'quan-tri/' + duong, thanGui, { dau: { 'X-Quan-Tri': ma } }); } catch (x) { if (x.than?.moLai || x.ma === 401) { ma = ''; moKhoa(x.than?.moLai ? 'Bỏ không quá lâu nên đã khoá. Nhập lại mật khẩu, bản nháp vẫn còn.' : x.message); } throw x; } };
  const loiChu = (x) => (x.name === 'TypeError' || x.name === 'TimeoutError' ? 'Không gọi được máy chủ, thử lại sau' : x.message);
  /** Nút gọi máy chủ: khoá trong lúc chờ, lỗi hiện vào bao. */
  const nutGoi = (chu, fn, bao, loai = '') => { const n = el('button.nut' + loai, { onclick: async () => { sound.play('click'); n.disabled = true; bao.className = 'loi cho_'; bao.textContent = 'Đang gọi máy chủ…'; try { const t = await fn(); bao.className = 'loi tot'; bao.textContent = t || ''; } catch (x) { bao.className = 'loi'; bao.textContent = loiChu(x); } n.disabled = false; } }, chu); return n; };

  function moKhoa(nhac = '') {
    tabs.hidden = thanh.hidden = true; const mk = el('input.o', { type: 'password', autocomplete: 'current-password', maxLength: 128 }), bao = el('p.loi', { role: 'alert' }, nhac), f = el('form.tk_.qt_mo', { noValidate: true, onsubmit: async (k) => { k.preventDefault(); if (!mk.value) return; const n = f.querySelector('.nut'); n.disabled = true; bao.className = 'loi cho_'; bao.textContent = 'Đang gọi máy chủ…'; try { ma = (await may.goi('POST', 'quan-tri/mo', { matKhau: mk.value })).ma; sound.play('mua'); await tai(); } catch (x) { bao.className = 'loi'; bao.textContent = loiChu(x); n.disabled = false; mk.select(); } } }, el('p.mo_', {}, `Nhập lại mật khẩu của ${may.tk} để vào trang quản trị.`), el('label', {}, 'Mật khẩu', mk), el('button.nut.chinh', { type: 'submit' }, 'Mở'), bao);
    than.replaceChildren(f); mk.focus({ preventScroll: true });
  }
  async function tai() {
    const o = await goi('GET', 'cau-hinh'); v = o.v; goc = o.ch; lichSu = o.lichSu; ch.nhan(v, goc); let c = null; try { c = JSON.parse(tam.get('abyss-nhap') || 'null'); } catch { /* nháp hỏng thì bỏ */ } nhap = c?.v === v && c.tk === may.tk ? locCauHinh(c.ch) : { ...goc }; tabs.hidden = thanh.hidden = false; ve();
  }

  // ---- ô nhập ----
  const dat = (m, gt) => { const x = locMuc(m, gt); if (x === undefined) delete nhap[m.id]; else nhap[m.id] = x; cat(); veThanh(); return nhap[m.id] ?? m.goc; }, lay = (m) => nhap[m.id] ?? m.goc, danh = (o, m) => { o.classList.toggle('khac', nhap[m.id] !== undefined); o.classList.toggle('moi', nhap[m.id] !== goc[m.id]); };
  /** Ô số nhỏ, dùng trong bảng. */
  const oSo = (m, them) => { const i = el('input.o.qt_so', { type: 'number', inputMode: 'decimal', min: m.min, max: m.max, step: m.buoc, value: lay(m), 'aria-label': `${m.dong || ''} ${m.ten}`, title: `Mặc định ${m.goc}${m.dv}, từ ${m.min} tới ${m.max}` }), o = el('label.qt_o', {}, el('span', {}, m.ten), el('span.qt_n', {}, i, m.dv ? el('i', {}, m.dv) : null)); const ve_ = () => { i.value = lay(m); danh(o, m); them?.(); }; i.addEventListener('change', () => { dat(m, i.value === '' ? m.goc : +i.value); ve_(); }); danh(o, m); o.ve_ = ve_; return [o, i]; };
  /** Một dòng có thanh kéo. */
  const dongSo = (m) => { const keo = el('input', { type: 'range', min: m.min, max: m.max, step: m.buoc, value: lay(m), 'aria-label': m.ten, tabIndex: -1 }), ve0 = el('button.qt_ve', { 'aria-label': `Đưa ${m.ten} về mặc định`, title: `Về mặc định: ${m.goc}${m.dv}`, onclick: () => { dat(m, m.goc); o.ve_(); } }, '↺'), [o] = oSo(m, () => { keo.value = lay(m); ve0.disabled = nhap[m.id] === undefined; }), d = el('div.qt_dong', {}, el('div', {}, el('b', {}, m.ten), m.mo ? el('small', {}, m.mo) : null), keo, o, ve0); keo.addEventListener('input', () => { dat(m, +keo.value); o.ve_(); }); ve0.disabled = nhap[m.id] === undefined; return d; };
  const oChu = (m) => { const i = el(m.rong ? 'textarea.o' : 'input.o', { maxLength: m.dai, placeholder: m.goc, value: lay(m), 'aria-label': `${m.dong || ''} ${m.ten}`, rows: 2 }), o = el('label.qt_o.qt_chu', {}, el('span', {}, m.ten), i); i.value = lay(m); i.addEventListener('change', () => { i.value = dat(m, i.value); danh(o, m); }); danh(o, m); return o; };
  const nhomTheo = (L, f) => { const g = new Map(); for (const m of L) { const k = f(m); if (!g.has(k)) g.set(k, []); g.get(k).push(m); } return [...g]; }, theoMon = (L) => nhomTheo(L, (m) => `${m.khoi || ''}|${m.i}`).map(([, M]) => { const h = hinhCua(M[0]), t = MUC.get(`${M[0].nhom === 'ten' ? '' : M[0].nhom}.${M[0].i}.ten`); return el('div.qt_mon', {}, h ? el('img', { src: art(h), alt: '', loading: 'lazy' }) : el('span'), el('b', {}, t ? lay(t) : M[0].dong), el('div.qt_os', {}, ...M.map((m) => (m.kieu === 'chu' ? oChu(m) : oSo(m)[0])))); });
  const khoi = (ten, ...con) => el('section', {}, el('h3', {}, ten), ...con);

  const VE = {
    chung: () => nhomTheo(CAC_MUC.filter((m) => m.nhom === 'chung'), (m) => m.khoi).map(([k, M]) => khoi(k, ...M.map((m) => (m.kieu === 'so' ? dongSo(m) : el('div', {}, el('p.mo_', {}, m.mo), oChu(m)))))),
    vk: () => { const L = CAC_MUC.filter((m) => m.nhom === 'vk'); return [el('p.mo_', {}, '100% là như hiện nay, khi 24 vũ khí đang mạnh ngang nhau. Vũ khí có sát thương 120% là mạnh hơn mức đó 20%.'), khoi('Huyền thoại', ...theoMon(L.filter((m) => WEAPONS[m.i].leg))), khoi('Vũ khí thường', ...theoMon(L.filter((m) => !WEAPONS[m.i].leg)))]; },
    nv: () => [khoi('Sáu nhân vật', ...theoMon(CAC_MUC.filter((m) => m.nhom === 'nv')))],
    quai: () => { const L = CAC_MUC.filter((m) => m.nhom === 'quai'); return [el('p.mo_', {}, 'Nhân thêm với mức chung ở mục Cân bằng.'), khoi('Trùm', ...theoMon(L.filter((m) => m.trum))), khoi('Quái thường', ...theoMon(L.filter((m) => !m.trum)))]; },
    ten: () => { const L = CAC_MUC.filter((m) => m.nhom === 'ten'), K = [...new Set(L.map((m) => m.khoi))]; return [el('div.qt_loc', { role: 'group', 'aria-label': 'Loại' }, ...K.map((k) => el('button', { 'aria-pressed': String(k === loc), onclick: () => { sound.play('click'); loc = k; ve(); } }, k))), el('p.mo_', {}, 'Xoá trống là quay về tên gốc.'), khoi(loc, ...theoMon(L.filter((m) => m.khoi === loc)))]; },
    tong: async () => {
      const o = await goi('GET', 'tong-quan'), max = Math.max(1, ...o.xa.map((x) => x.n)), so = (n, t) => el('div.qt_the', {}, el('b', {}, nghin(n)), el('span', {}, t));
      return [el('div.qt_thes', {}, so(o.nguoi, 'người chơi'), so(o.taiKhoan, 'tài khoản'), so(o.ngay, 'chơi trong 24 giờ'), so(o.tuan, 'chơi trong 7 ngày'), so(o.van, 'ván đã chơi'), so(o.thang, 'lần phá đảo'), so(o.xu, 'Xu Cổ đang giữ')), khoi('Người chơi đi xa nhất tới đợt nào', o.xa.length ? el('div.qt_cot', {}, ...o.xa.map((x) => el('div', { title: `Đợt ${x.dot}: ${x.n} người` }, el('small', {}, String(x.n)), el('i', { style: { height: `${Math.max(4, x.n / max * 100)}px` } }), el('span', {}, String(x.dot))))) : el('p.mo_', {}, 'Chưa có ai chơi.')),
        khoi('Nhật ký quản trị', o.nhatKy.length ? el('div.qt_nk', {}, ...o.nhatKy.map((n) => el('div', {}, el('small', {}, `${gio(n.luc)} · ${n.nguoi}`), el('b', {}, `${n.viec}${n.doi_tuong ? ' · ' + n.doi_tuong : ''}`), n.chi_tiet ? el('span', {}, n.chi_tiet) : null))) : el('p.mo_', {}, 'Chưa có gì.'))];
    },
    nguoi: async () => {
      const tim = el('input.o', { type: 'search', placeholder: 'Tên đăng nhập hoặc tên hiện trong phòng', maxLength: 40, 'aria-label': 'Tìm người chơi' }), ds = el('div'), veDs = async () => { const n = ++luot, L = (await goi('GET', 'nguoi?tim=' + encodeURIComponent(tim.value.trim()))).nguoi; if (n !== luot) return; ds.replaceChildren(...(L.length ? L.map(theNguoi) : [el('p.mo_', {}, 'Không thấy ai.')])); };
      let hen = 0; tim.addEventListener('input', () => { clearTimeout(hen); hen = setTimeout(() => veDs().catch((x) => ds.replaceChildren(el('p.loi', {}, loiChu(x)))), 350); }); await veDs(); return [tim, ds];
    },
    cu: () => [el('p.mo_', {}, 'Dùng lại một bản cũ thì nó vào bản nháp, bấm Lưu mới có hiệu lực.'), el('div.hai', {}, el('button.nut', { onclick: () => { sound.play('click'); nhap = {}; cat(); veThanh(); tin('Bản nháp giờ là mặc định.'); } }, 'Về mặc định hết')), ...lichSu.map((b) => el('div.qt_ban', {}, el('div', {}, el('b', {}, `Bản ${b.v}${b.v === v ? ' · đang dùng' : ''}`), el('small', {}, `${gio(b.luc)} · ${b.nguoi} · ${Object.keys(b.ch).length} mục khác mặc định`), b.ghiChu ? el('span', {}, b.ghiChu) : null), b.v === v ? null : el('button.nut', { onclick: () => { sound.play('click'); nhap = { ...b.ch }; cat(); veThanh(); tin(`Đã đưa bản ${b.v} vào bản nháp.`); } }, 'Dùng lại'))), lichSu.length ? null : el('p.mo_', {}, 'Chưa lưu lần nào, game đang chạy theo mặc định.')],
  };
  function theNguoi(p) {
    const bao = el('p.loi', { role: 'status' }), vang = xu(nghin(p.xu)), so = el('input.o', { type: 'number', step: 1, placeholder: '+100 hoặc -100', 'aria-label': 'Số Xu Cổ thêm hoặc bớt' }), gui = (o) => goi('POST', `nguoi/${p.id}`, o); let hoi = '';
    const chac = (k, chu, nut, fn) => { const n = nutGoi(chu, async () => { if (hoi !== k) { hoi = k; n.textContent = 'Bấm lần nữa'; setTimeout(() => { if (hoi === k) hoi = ''; n.textContent = chu(); }, 4000); return ''; } hoi = ''; const t = await fn(); n.textContent = chu(); return t; }, bao); n.textContent = chu(); return n; };
    const khoa = () => (p.bi_khoa ? 'Mở khoá' : 'Khoá');
    return el('div.qt_nguoi', {}, el('div.qt_ai', {}, el('b', {}, p.ten_dn || `Khách ${p.ten || ''}`), p.admin ? el('em', {}, 'Quản trị') : p.bi_khoa ? el('em.xau', {}, 'Đang khoá') : null, vang), el('small', {}, `Xa nhất đợt ${p.xa_nhat} · ${nghin(p.so_van)} ván · ${p.so_thang} lần phá đảo · chơi gần nhất ${gio(p.sua_luc)}`),
      el('div.qt_viec', {}, so, nutGoi('Cộng Xu', async () => { const r = await gui({ viec: 'xu', so: Math.trunc(+so.value) }); vang.lastChild.textContent = nghin(r.xu); so.value = ''; sound.play('mua'); return 'Đã đổi số Xu Cổ.'; }, bao), ...(p.ten_dn && !p.admin ? [chac('mk', () => 'Đặt lại mật khẩu', 0, async () => { const r = await gui({ viec: 'mat-khau' }); return `Mật khẩu mới: ${r.matKhau} (chỉ hiện một lần, gửi cho người chơi rồi nhắc họ đổi)`; }), chac('khoa', khoa, 0, async () => { p.bi_khoa = (await gui({ viec: 'khoa', khoa: !p.bi_khoa })).bi_khoa; return p.bi_khoa ? 'Đã khoá, người này bị đăng xuất khỏi mọi máy.' : 'Đã mở khoá.'; })] : [])), bao);
  }

  // ---- thanh dưới: số thay đổi, chơi thử, lưu ----
  const bao = el('p.loi', { role: 'status' }), tin = (t, loai = '.tot') => { bao.className = 'loi' + (loai === '.tot' ? ' tot' : ''); bao.textContent = t; }; let che = '';
  function veThanh() {
    const n = doi().length, mo = (k) => () => { sound.play('click'); che = che === k ? '' : k; bao.textContent = ''; veThanh(); }; const con = [];
    if (che === 'luu' && n) { const ghi = el('input.o', { maxLength: 120, placeholder: 'Ghi chú cho lần lưu này (không bắt buộc)', 'aria-label': 'Ghi chú' }); con.push(el('div.qt_phu', {}, el('p.mo_', {}, 'Áp dụng cho mọi người chơi ở ván kế tiếp của họ.'), ghi, nutGoi(`Lưu ${n} thay đổi cho mọi người`, async () => { const r = await goi('POST', 'cau-hinh', { v, ch: nhap, ghiChu: ghi.value }); v = r.v; goc = r.ch; nhap = { ...goc }; cat(); ch.nhan(v, goc); che = ''; sound.play('mua'); lichSu = (await goi('GET', 'cau-hinh')).lichSu; ve(); setTimeout(() => tin('Đã lưu. Ai đang chơi dở thì ván sau mới đổi.')); return 'Đã lưu.'; }, bao, '.chinh'))); }
    if (che === 'thu') { const c = (t, i) => el('label.qt_o', {}, el('span', {}, t), i), chon = (L) => el('select.o', {}, ...L.map(([gt, t]) => el('option', { value: gt }, t))), dot = el('input.o', { type: 'number', min: 1, max: 30, value: tam.get('abyss-qt-dot') || 1 }), nv = chon(HEROES.map((h, i) => [i, h.name])), vk = chon([['', 'Vũ khí của nhân vật'], ...WEAPONS.map((w, i) => [i, w.name])]), bac = chon([1, 2, 3, 4, 5].map((b) => [b, `Bậc ${b}`])); con.push(el('div.qt_phu.qt_thu', {}, c('Từ đợt', dot), c('Nhân vật', nv), c('Vũ khí', vk), c('Bậc', bac), el('button.nut.chinh', { onclick: () => { sound.play('click'); const d = Math.max(1, Math.min(30, Math.trunc(+dot.value) || 1)); tam.set('abyss-qt-dot', String(d)); cat(); e.remove(); choiThu(nhap, { dot: d, nv: +nv.value, vk: vk.value === '' ? null : +vk.value, bac: +bac.value }); } }, 'Vào chơi'))); }
    thanh.replaceChildren(...con, bao, el('div.qt_nut', {}, el('span', {}, n ? `${n} thay đổi chưa lưu` : 'Chưa có thay đổi'), n ? el('button.nut', { onclick: () => { sound.play('click'); nhap = { ...goc }; cat(); che = ''; ve(); } }, 'Bỏ hết') : null, el('button.nut', { 'aria-expanded': String(che === 'thu'), onclick: mo('thu') }, 'Chơi thử'), n ? el('button.nut.chinh', { 'aria-expanded': String(che === 'luu'), onclick: mo('luu') }, 'Lưu') : null));
  }
  async function ve() {
    tabs.replaceChildren(...TAB.map(([k, t]) => el('button', { role: 'tab', 'aria-selected': String(k === tab), onclick: () => { if (k === tab) return; sound.play('click'); tab = k; tam.set('abyss-qt-tab', k); bao.textContent = ''; ve(); } }, t))); tabs.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); veThanh();
    const n = ++luot, r = VE[tab](); if (!(r instanceof Promise)) { than.replaceChildren(...r.filter(Boolean)); than.scrollTop = 0; return; } than.replaceChildren(el('p.mo_', {}, 'Đang tải…')); try { const L = await r; if (tab === 'nguoi' || n === luot) than.replaceChildren(...L.filter(Boolean)); } catch (x) { if (ma) than.replaceChildren(el('p.loi', {}, loiChu(x))); }
  }
  if (ma) { than.replaceChildren(el('p.mo_', {}, 'Đang tải…')); tabs.hidden = thanh.hidden = true; tai().catch((x) => { if (ma) than.replaceChildren(el('p.loi', {}, loiChu(x))); }); } else moKhoa(); return e;
}
