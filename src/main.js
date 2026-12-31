// Khởi động: tải tranh, mở đầu, vòng lặp khung hình.
import { Sound } from './audio/audio.js';
import { SLOT, View } from './gfx/view.js';
import { LocalSession, OnlineSession, dangCuu, phongCu, quenPhong } from './net/session.js';
import { ENEMIES, HEROES, KHU, LA_MA, MON, STATS, TRUM_DOT, WEAPONS, khuCua } from './sim/data.js';
import { buildMap } from './sim/map.js';
import { Luu, SoVan } from './luu.js';
import { CauHinhMay } from './cauhinhmay.js';
import { MayLuu } from './mayluu.js';
import { apCauHinh } from './sim/cauhinh.js';
import { daMo } from './mokhoa.js';
import { chuyenMay, dienTho, soTay } from './ui/dien.js';
import { chanCuChi } from './ui/cham.js';
import { Controls } from './ui/controls.js';
import { Hud, art, el, taiHinh } from './ui/hud.js';
import { HieuNang } from './ui/hieunang.js';
import { nutTaiKhoan, taiKhoan } from './ui/taikhoan.js';
import { canhNen, chonLoi, chonNhanVat, logo, menuChinh } from './ui/menu.js';

const root = document.getElementById('ui'), canvas = document.getElementById('san'), base = import.meta.env.BASE_URL, ask = new URLSearchParams(location.search);
const store = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } } };
const bacLoi = { bac: +store.get('loi') || 0, luu: (k) => store.set('loi', k) }; // bậc Lời Nguyền đang chọn; khai báo sớm vì mở bằng đường dẫn mời là vào thẳng màn chơi cùng bạn
const tam = { get: (k) => { try { return sessionStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } } };
const luu = new Luu(store), sound = new Sound(), hud = new Hud(root, sound), controls = new Controls(canvas, hud);
chanCuChi(canvas); const toi = el('div.toi'), chuyen = el('div.chuyen'); let toiCu = false; const den = el('div.den', { hidden: true }), denAnh = el('i'); den.append(denAnh); root.prepend(toi, den); root.append(chuyen); // màn tối của nguyệt thực, màn đen khi sang khu
let view = null, S = null, over = false, menu = null, van = null, thuDot = false; // thuDot: ván mở bằng ?dot= để thử, không tính vào thành tích
const hn = new HieuNang(root, store); hud.hn = hn;
const may = MayLuu.mo(luu, store); // đồng bộ với máy chủ, hoặc null nếu bản này không nối máy chủ
const cauHinh = may && new CauHinhMay(store, may, () => !S, () => menu?.moi?.()); let sauThu = null; // sauThu: đang chơi thử bản nháp của trang quản trị, chơi xong mở lại trang đó
for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, () => sound.wake()); // iPhone chỉ cho bật lại tiếng ở lúc nhấc ngón tay

const press = (fn) => () => { sound.play('click'); fn(); }, nvCu = () => { const i = +store.get('nv') || 0; return HEROES[i] && daMo(luu, i) ? i : 0; };

const fill = el('i'), boot = el('div.mo.mo1', {}, el('div.khung', {}, logo(), el('div.tai', { role: 'progressbar', 'aria-label': 'Đang tải' }, fill))); canhNen(true); root.append(boot); let cheNen = true; // cảnh nền che kín sân: khỏi vẽ 3D phía sau
try {
  await Promise.all([document.fonts.load('700 40px "Grenze Gotisch"', '0123 Đợt'), document.fonts.load('600 18px Grenze', 'Đợt')]);
  const v = new View(canvas, sound, store); hud.net = { doc: () => 3 - v.muc, ghi: (k) => v.dat(3 - k), hu: () => v.damHu, datHu: (k) => v.datHu(k) }; await v.tai(base, (k) => { fill.style.width = `${k * 88}%`; }); v.arena(sanCho(), 20261227); v.taiMon(art); fill.style.width = '94%'; await v.lamNong(); view = v; boot.remove(); if (__ONLINE__ && ask.get('phong')) { const cu = phongCu(); if (cu?.c === ask.get('phong').toUpperCase() && tam.get('phong-' + cu.c)) vaoPhongCu(cu); else chonCungBan(); } else home(); v.taiSau(); taiHinh();
} catch (e) { boot.firstChild.append(el('p.loi', {}, `${e.message}. Tải lại trang để thử lại.`)); throw e; }

function sanCho() { return buildMap(20261227).filter((o) => Math.hypot(o.x, o.z) > 9); } // màn chọn: quanh nhân vật để trống, không có cột che
/** Về lại sân màn đầu, dọn mọi thứ của ván cũ. */
function donVan() {
  if (!S) return; van?.chot(S.last); view.arena(sanCho(), 20261227); S.close(); S = null; over = false; van = null; thuDot = false; chuyen.classList.remove('hien'); hud.game.hidden = true; hud.me = null; hud.cards(null); hud.choHang(null); hud.waiting(false); hud.demNguoc(0); hud.matMang(0); hud.closeSheet(); hud.lobby(); view.reset(); view.framed = false; cauHinh?.veNgoai(); may?.gui();
}
/** Đổi giữa các màn ngoài trận. */
function thayMan(nen = false) { cheNen = nen; canhNen(nen); donVan(); sound.mood = 'menu'; menu?.remove(); menu = null; root.querySelectorAll('.man').forEach((e) => e.remove()); hud.closeSheet(); }
/** Màn đầu. */
function home() {
  thayMan(true); view.chon = nvCu(); view.kin = false; view.giua = false; const xuMenu = el('b', {}, String(luu.xu)), lai = () => { xuMenu.textContent = luu.xu; menu?.moi?.(); }; if (may) { may.onVe = lai; may.tenMoi(store.get('ten')); may.gui(); }
  const tam_ = (ten, extra, nut = []) => { menu.hidden = true; hud.sheet(ten, '#ffc85a', [], [...nut, ['Quay lại', () => { hud.closeSheet(); menu.hidden = false; menu.querySelector('nav button').focus({ preventScroll: true }); }, true]], extra); };
  const cu = __ONLINE__ && phongCu();
  menu = menuChinh(root, luu, [
    cu ? [`Vào lại phòng ${cu.c}`, press(() => vaoPhongCu(cu))] : null, ['Bắt đầu', press(chonMotMinh), null, true], __ONLINE__ ? ['Chơi cùng bạn', press(() => chonCungBan())] : null,
    ['Điện Thờ', press(() => dienTho(root, luu, sound, lai)), el('span.xu', {}, el('i'), xuMenu)], ['Sổ tay', press(() => soTay(root, luu, sound, () => {}))],
    ['Cách chơi', press(() => tam_('Cách chơi', el('div.cach', {}, el('p', {}, el('b', {}, 'Đi: '), 'W A S D, phím mũi tên, hoặc kéo ngón tay trên màn hình. Vũ khí tự đánh.'), el('p', {}, el('b', {}, 'Chiêu: '), 'Space, chuột phải, hoặc nút tròn khi vòng đã đầy.'), el('p', {}, el('b', {}, 'Nến xanh: '), 'chạm vào hoặc đánh vỡ để lấy đồ.'), el('div.mon_', {}, ...MON.map((m, i) => m && el('div', { style: { '--m': m.mau } }, el('img', { src: art('mon' + i), alt: '' }), el('b', {}, m.ten), el('span', {}, m.mo)))), hud.congThuc())))],
    ['Cài đặt', press(() => tam_('Cài đặt', hud.volumes(), [['Đo hiệu năng', doMuot], ...(may ? [['Chuyển máy', () => chuyenMay(root, may, sound, lai)]] : [])]))],
  ], may && nutTaiKhoan(luu, may, press(() => taiKhoan(root, luu, may, sound, () => { view.chon = nvCu(); lai(); }, moQuanTri))));
  const q = sauThu; sauThu = null; q?.();
}
/** Trang quản trị: tải riêng khi cần. Chơi thử dùng bản nháp ngay trên máy này, không tính thành tích. */
async function moQuanTri() {
  if (!__ONLINE__) return; const { quanTri } = await import('./ui/quantri.js');
  quanTri(root, { may, ch: cauHinh, sound, tam, xong: () => menu?.moi?.(), choiThu: (ch, { dot, nv, vk, bac }) => { thayMan(); apCauHinh(ch); thuDot = true; sauThu = moQuanTri; const s = new LocalSession(HEROES[nv].name, { wave: dot, hero: nv, tho: luu.cap }); if (vk !== null) { const p = s.game.players.get(0); p.weapons = p.weapons.map((_, i) => (i === vk ? bac : 0)); } else s.game.players.get(0).weapons[HEROES[nv].weapon] = bac; play(s); hud.say('Chơi thử', '#ffc85a'); } });
}
/** Chọn nhân vật rồi vào thẳng ván một mình. */
function chonMotMinh() { thayMan(); view.giua = true; const dot = +ask.get('dot') || 0; menu = chonNhanVat(root, luu, view, { dau: 'Chọn nhân vật', loi: bacLoi, nghe: () => sound.play('click'), luuChon: (i) => store.set('nv', i), ve: press(home), di: press(() => { thuDot = dot > 0; play(new LocalSession(store.get('ten') || HEROES[view.chon].name, { wave: dot, hero: view.chon, tho: luu.cap, loi: luu.bacLoi ? bacLoi.bac : 0 })); }) }); }
/** Trở lại phòng đang chơi dở sau khi tải lại trang hoặc lỡ tắt trang. */
async function vaoPhongCu(cu) {
  menu?.querySelectorAll('button').forEach((b) => { b.disabled = true; }); const s = new OnlineSession();
  try { await s.join(cu.c, cu.n, cu.h, luu.cap, 0, cu.t); play(s); } catch (e) { quenPhong(); chonCungBan(e.message); }
}
/** Chọn nhân vật, rồi tạo phòng hoặc nhập mã. */
function chonCungBan(why = '') {
  thayMan(); view.giua = false; const name = el('input.o', { maxLength: 14, value: store.get('ten') || (may?.tk || '').slice(0, 14), placeholder: 'Tên', autocomplete: 'off', 'aria-label': 'Tên của bạn' }), code = el('input.o.ma', { maxLength: 5, value: (ask.get('phong') || '').toUpperCase(), placeholder: 'MÃ', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': 'Mã phòng' }), err = el('div.loi', { role: 'alert' }, why);
  const vao = async (c) => {
    if (!daMo(luu, view.chon)) return; if (c !== null && c.length !== 5) { err.textContent = 'Mã phòng có 5 ký tự'; code.focus(); return; } const nay = menu, b = nay.querySelectorAll('button'); b.forEach((x) => { x.disabled = true; }); err.textContent = 'Đang kết nối…'; const ten = name.value.trim(); store.set('ten', ten); may?.tenMoi(ten);
    try { const s = new OnlineSession(); await s.join(c, ten || HEROES[view.chon].name, view.chon, luu.cap, luu.bacLoi ? bacLoi.bac : 0); play(s); } catch (e) { err.textContent = e.message; b.forEach((x) => { x.disabled = false; }); }
  };
  const tao = el('button.nut.chinh', { onclick: press(() => vao(null)) }, 'Tạo phòng'), nhap = el('button.nut', { onclick: press(() => vao(code.value.trim().toUpperCase())) }, 'Vào phòng'), canh = el('div.canh', {}, el('label', {}, 'Tên của bạn', name), chonLoi(luu, bacLoi, () => sound.play('click')), tao, el('div.hai', {}, code, nhap), err); canh.khoa = (k) => { tao.disabled = nhap.disabled = k; };
  code.addEventListener('keydown', (e) => { if (e.key === 'Enter') vao(code.value.trim().toUpperCase()); });
  menu = chonNhanVat(root, luu, view, { dau: 'Chơi cùng bạn', canh, nghe: () => sound.play('click'), luuChon: (i) => store.set('nv', i), ve: press(() => { if (ask.has('phong')) { ask.delete('phong'); history.replaceState(null, '', location.pathname); } home(); }) });
}

/** Đang trong ván: đánh, chọn thẻ, giữa hai đợt, trong Chợ. */
const dangDanh = (ph) => ph === 1 || ph === 2 || ph === 3 || ph === 6;
/** lai: cùng ván đó, vừa nối lại sau khi mất kết nối. */
function play(s, lai = false) {
  if (lai) { hud.cards(null); hud.choHang(null); hud.waiting(false); hud.demNguoc(0); hud.matMang(0); chuyen.classList.remove('hien'); }
  cheNen = false; canhNen(false); menu?.remove(); menu = null; hud.closeSheet(); S = s; view.kin = false; controls.layPhim(); over = false; hud.game.hidden = false; view.arena(s.obstacles, s.seed, s.khu); view.framed = false;
  for (const [id, kind, x, z] of s.drops || []) view.drops.set(id, { x, z, kind, t: 1, seed: id });
  for (const [id, x, z, dac] of s.ruong || []) view.ruong.set(id, { x, z, dac, t: 1, mo: -1, cham: true }); if (s.cong) view.cong = { khu: s.cong[0], x: s.cong[1], z: s.cong[2], t: 3 };
  if (!lai && s.code) try { for (const k of Object.keys(localStorage)) if (k.startsWith('gop-') && !k.startsWith('gop-' + s.code)) localStorage.removeItem(k); } catch { /* trình duyệt chặn lưu trữ */ }
  if (!lai) van = phepDo || thuDot ? null : new SoVan(luu, s, s.code ? store : tam, (i) => { sound.play('level'); hud.moNv(i); }); const minh = () => s.last?.players.find((p) => p.slot === s.slot);
  s.onCho = (c) => { hud.me = minh() || hud.me; hud.choHang(c, { mua: (i) => s.mua(i), doi: () => s.doiCho(), xong: () => s.xongCho() }); };
  for (const i of s.nen || []) view.nen.set(i, 1); view.onMon = (k) => hud.say(MON[k].ten, MON[k].mau); const baoKhung = () => { if (S === s) s.datKhung(...view.thayDuoc); else removeEventListener('resize', baoKhung); }; baoKhung(); addEventListener('resize', baoKhung);
  view.onDo = (i) => { if (!hud.hang) hud.nhat(i); }; view.onQua = () => setTimeout(() => { if (S === s) chuyen.classList.add('hien'); }, 580); view.onThay = (i) => { if (van) luu.gap('quai', i); };
  s.onEvents = (e, snap) => view.events(e, s, snap); s.onCards = (c, sau) => { const cu = !c && sau && hud.the?.bo, m = cu && sau.players.find((p) => p.slot === s.slot), x = m && cu.find((q) => (q.w !== undefined ? m.weapons[q.w] >= q.lv : q.s !== undefined && m.stats[q.s] >= q.lv)); if (x) hud.say((x.w !== undefined ? WEAPONS[x.w] : STATS[x.s]).name, '#ffc85a', 'Hết giờ, máy chọn giúp', true); hud.cards(c, (i) => s.pick(i), { con: minh()?.doi || 0, goi: () => s.doiThe() }); }; view.onHurt = () => hud.hurt(); view.onFuse = (i) => hud.say(WEAPONS[Math.round(i)].name, WEAPONS[Math.round(i)].color);
  view.onWave = (n) => {
    over = false; hud.closeSheet(); hud.lobby(); if (n === 1) { view.foes.clear(); view.drops.clear(); view.nen.clear(); view.shots.clear(); view.ruong.clear(); if (view.khu) doiKhu(0); }
    const T = TRUM_DOT[n], dau = n > 1 && khuCua(n) !== khuCua(n - 1); hud.say(T !== undefined ? ENEMIES[T].name : dau ? KHU[khuCua(n)].ten : `Đợt ${n}`, T !== undefined ? '#ff9a6a' : dau ? '#ffc85a' : '', dau && T === undefined ? KHU[khuCua(n)].hiem : ''); sound.mood = T !== undefined ? 'boss' : 'fight';
  };
  const doiKhu = (k) => { view.khu = k; view.arena(s.obstacles, s.seed, k); view.framed = false; chuyen.classList.remove('hien'); };
  view.khu = s.khu; view.onKhu = doiKhu; view.onHoa = () => hud.say(ENEMIES[19].name, '#ff7a2a'); view.onLoe = () => hud.hurt();
  view.onClear = () => view.shots.clear();
  if (s.kind === 'online') {
    history.replaceState(null, '', `/?phong=${s.code}`); let last = null;
    if (s.dot) sound.mood = TRUM_DOT[s.dot] !== undefined ? 'boss' : 'fight';
    s.onLai = () => { if (S !== s) return; play(s, true); hud.say('Đã vào lại', '#9be8b0', '', true); };
    s.onRoster = (m) => { baoBan(s, last, m); last = m; if ((s.last ? s.last.phase : s.pha || 0) === 0 && !over && !s.ket) hud.lobby(s, m, () => s.start(), leave); if (over) ending(); };
    s.onTam = (info) => hienTam(info);
    s.onKet = () => { if (over && hud.tam) ending(); };
    if (s.roster) s.onRoster({ host: s.host, list: s.roster });
    if (s.tamInfo) hienTam(s.tamInfo);
    s.onClose = (vi) => chonCungBan(vi || 'Mất kết nối với phòng');
  }
  hud.pause.hidden = false;
}
/** Đèn tắt ở Nhà Hát: một tấm đen rất rộng có lỗ sáng, dời theo người chơi (chỉ dời và đổi độ mờ nên nhẹ máy). */
let demCu = 0; function dem_() { const c = S && view?.den_ > 0 ? view.cho(S.slot) : null, k = c ? Math.min(1, view.den_ * 1.6) : 0; demCu += (k - demCu) * 0.12; if (demCu < 0.01) { if (!den.hidden) den.hidden = true; return; } den.hidden = false; den.style.opacity = demCu.toFixed(3); if (c) denAnh.style.transform = `translate(${c[0].toFixed(1)}px, ${c[1].toFixed(1)}px) scale(${(c[2] / 60).toFixed(3)})`; }
/** Tên người chơi trên đầu, chỉ khi trong trận có từ hai người. */
const tenDau = el('div.tendau', { hidden: true }), nhan_ = new Map(); hud.root.prepend(tenDau);
function veTen() {
  const L = S?.last?.players, co = !!view && !cheNen && L?.length > 1 && dangDanh(S.last.phase); if (tenDau.hidden === co) tenDau.hidden = !co; if (!co) return;
  const cuu = dangCuu(S.last); for (const [k, e] of nhan_) if (!L.some((p) => p.slot === k)) { e.remove(); nhan_.delete(k); }
  for (const p of L) {
    let e = nhan_.get(p.slot); if (!e) { e = el('div', { style: { '--c': SLOT[p.slot] } }, el('small', {}), el('u', {}, el('i')), el('span')); nhan_.set(p.slot, e); tenDau.append(e); } const [tt, thanh, ten] = e.children, t = (S.names.get(p.slot) || '') + (p.slot === S.slot ? '' : ` · Cấp ${S.last.level}`), c = view.dau(p.slot); if (ten.textContent !== t) ten.textContent = t;
    const dang = cuu.has(p.slot), chu = !p.down || S.last.phase !== 1 || p.daCuu ? '' : dang ? 'Đang hồi sinh' : 'Cần cứu'; if (tt.textContent !== chu) { tt.textContent = chu; tt.className = dang ? 'dang' : ''; } thanh.hidden = !dang; if (dang) thanh.firstChild.style.transform = `scaleX(${p.revive.toFixed(3)})`;
    ten.hidden = !!view.hero(p.slot)?.quy; e.hidden = !c; if (c) e.style.transform = `translate(${c[0].toFixed(1)}px, ${c[1].toFixed(1)}px) translate(-50%, -100%)`; e.style.opacity = p.online ? 1 : 0.5;
  }
}
/** Báo khi đồng đội mất kết nối, vào lại, hoặc rời phòng giữa trận. */
function baoBan(s, cu, moi) {
  if (!cu || !dangDanh(s.last?.phase)) return;
  for (const p of cu.list) { if (p.slot === s.slot) continue; const q = moi.list.find((x) => x.slot === p.slot); if (!q) hud.say(p.name, '#ff9a8a', 'Đã rời phòng', true); else if (p.on && !q.on) hud.say(p.name, '#ff9a8a', 'Mất kết nối, đang chờ vào lại', true); else if (!p.on && q.on) hud.say(p.name, '#9be8b0', 'Đã vào lại', true); }
}
const leave = () => { if (S?.kind === 'online') history.replaceState(null, '', '/'); ask.delete('phong'); home(); };

const minhLa = () => S?.last?.players.find((p) => p.slot === S.slot);
/** Hiện hoặc ẩn bảng Tạm dừng / đếm ngược 2 giây khi chơi đội. */
function hienTam(info) {
  if (!S || S.kind !== 'online') return;
  if (!info) { hud.demNguoc(0); if (!over) hud.closeSheet(); return; }
  if (info.den) { hud.closeSheet(); hud.demNguoc(info.den - performance.now()); return; }
  hud.demNguoc(0);
  if (info.cho) { hud.sheet('Đợi đồng đội', '', [`${info.by} mất kết nối, trận tạm dừng để chờ vào lại`], [['Rời phòng', leave]]); return; }
  hud.sheet('Tạm dừng', '', [`${info.by} đã tạm dừng`, `Phòng ${S.code} · trễ ${S.ping} ms`, ...(S.loi ? [`Lời Nguyền ${LA_MA[S.loi]}`] : [])], [['Chơi tiếp', () => S?.datTam(false), true], ['Rời phòng', leave]], el('div', {}, hud.moTaChieu(minhLa()?.hero || 0), hud.doDaCo(minhLa()?.rel), hud.congThuc(), hud.volumes()));
}
function pause() {
  if (!S?.last || over || hud.the || hud.hang || hud.phong) return;
  if (S.kind === 'online') {
    if (S.tamInfo) { if (!S.tamInfo.den) S.datTam(false); return; }
    if (S.last.phase !== 1 && S.last.phase !== 3) return;
    S.datTam(true); return;
  }
  if (hud.tam) { hud.closeSheet(); S.paused = false; return; }
  if (S.last.phase !== 1 && S.last.phase !== 3) return;
  S.paused = true; hud.sheet('Tạm dừng', '', [...(S.loi ? [`Lời Nguyền ${LA_MA[S.loi]}`] : [])], [['Chơi tiếp', () => { hud.closeSheet(); if (S) S.paused = false; }, true], ['Về màn đầu', leave]], el('div', {}, hud.moTaChieu(minhLa()?.hero || 0), hud.doDaCo(minhLa()?.rel), hud.congThuc(), hud.volumes()));
}
hud.onChieu = () => controls.bam(); hud.onPause = controls.onPause = pause; controls.onDigit = (i) => hud.the?.querySelectorAll('.la')[i]?.click();

/** Đo hiệu năng: hai cảnh nặng nhất, một người (64 quái) rồi bốn người (112 quái, đủ sáu huyền thoại), mỗi cảnh 7 giây. */
let phepDo = null;
const CANH = [[1, 64, 'Một người'], [4, 112, 'Bốn người']];
function doMuot() {
  const s = new LocalSession('Đo', { wave: 26, hero: 0, seed: 7 }); thuDot = true; play(s); hud.say('Đang đo', '#ffc85a'); phepDo = { s, c: -1, t: 99, kq: [] };
}
function vaoCanh(q) {
  q.c++; q.t = -1.8; q.d = []; q.js = []; const g = q.s.game, [n] = CANH[q.c]; g.left = 1e9; for (let i = 1; i < n; i++) g.addPlayer(i, 'Bạn ' + i, [0, 1, 4, 5][i]); const L = [[8, 9, 11, 16, 17], [9, 22, 3], [8, 23, 5], [10, 17, 22]];
  for (const p of g.players.values()) { p.weapons = p.weapons.map((_, i) => (L[p.slot].includes(i) ? WEAPONS[i].leg ? 2 : 3 : 0)); p.H = { ...p.H, power: 0.02, reap: false }; g.tinhDo(p); }
}
function buocDo(raw, js) {
  const q = phepDo, g = q.s.game; if (S !== q.s) { phepDo = null; return; } if (raw > 1 || document.hidden) { q.t = Math.min(q.t, -1.2); q.d = []; q.js = []; return; } // trang bị che giữa chừng: đo lại cảnh này, không tính khoảng đứng hình
  if (q.t > 7) { if (q.c >= 0) q.kq.push([q.d, q.js, view.tamGiac, view.luotVe]); if (q.c + 1 < CANH.length) vaoCanh(q); else { ketDo(q); return; } }
  q.t += raw; g.xp = -1e9; g.pending = 0; for (const p of g.players.values()) { p.hp = p.maxHp; if (p.nl >= 1 && p.slot === 0) q.s.input.nut = 1; if (p.slot) p.last = { mx: Math.sin(q.t * 0.7 + p.slot), mz: Math.cos(q.t * 0.7 + p.slot) }; } q.s.input = { ...q.s.input, mx: Math.sin(q.t * 0.7), mz: Math.cos(q.t * 0.7) }; while (g.enemies.length < CANH[q.c][1]) g.pack(4); if (q.t > 0) { q.d.push(raw); q.js.push(js); }
}
function ketDo(q) {
  phepDo = null; const gl = view.r.getDrawingBufferSize(view.size.value.clone()), dong = (ten, f) => [ten, ...q.kq.map(f)], gia = (d, k) => [...d].sort((a, b) => a - b)[Math.min(d.length - 1, (d.length * k) | 0)], tong = (d) => d.reduce((a, b) => a + b, 0);
  const B = [['', ...CANH.map((c) => c[2])], dong('Trung bình', ([d]) => `${Math.round(d.length / tong(d))} FPS`), dong('Lúc nặng nhất', ([d]) => `${Math.round(1 / gia(d, 0.99))} FPS`), dong('Khung lâu nhất', ([d]) => `${Math.round(gia(d, 1) * 1000)} ms`), dong('Xử lý mỗi khung', ([, j]) => `${(tong(j) / j.length).toFixed(1)} ms`), dong('Tam giác', ([, , t]) => `${Math.round(t / 1000)} nghìn`), dong('Lượt vẽ', ([, , , l]) => String(l))];
  const may_ = `Độ nét ${gl.x}×${gl.y}, nấc ${4 - view.muc}/4 · ${(view.gpu.match(/^ANGLE \([^,]+, (?:ANGLE Metal Renderer: )?([^,(]+)/)?.[1] || view.gpu).trim().slice(0, 46) || 'không rõ card'}`; window.ketQuaDo = { B, may_ };
  q.s.paused = true; over = true; const chep = el('button.nut', { onclick: async () => { try { await navigator.clipboard.writeText([...B.map((x) => x.join('\t')), may_].join('\n')); chep.textContent = 'Đã chép'; } catch { chep.textContent = 'Chụp màn hình giúp nhé'; } } }, 'Chép kết quả');
  hud.sheet('Hiệu năng', '#ffc85a', [], [['Về màn đầu', leave, true]], el('div.do_', {}, el('table', {}, ...B.map((h, i) => el('tr', {}, ...h.map((x) => el(i ? 'td' : 'th', {}, x))))), el('p', {}, may_), chep));
}

function ending() {
  const s = S?.last; if (!s) return;
  const win = s.phase === 5, can = S.kind === 'local' || S.host === S.slot;
  const data = S.kind === 'local' ? S.thongKe() : S.ket || { wave: s.wave, level: s.level, time: Math.round(s.time || 0), kills: s.kills, win, loi: S.loi || 0, players: s.players.map((p) => ({ slot: p.slot, name: S.names.get(p.slot) || '…', hero: p.hero, kills: 0, xu: p.xu, tong: 0, trum: 0, chiu: 0, hoi: 0, guc: 0, cuu: 0, chieu: 0, khac: 0, vk: [] })) };
  hud.bangKet(data, { slot: S.slot, van, loiMoi: van?.loiMoi ? `Đã mở Lời Nguyền ${LA_MA[van.loiMoi]}` : '', can, online: S.kind === 'online', lai: () => { hud.closeSheet(); over = false; view.reset(); S.start(); }, roi: leave });
}

let jsCu = 0, then = performance.now(), deu = 1 / 60, no = 0;
function frame(now) {
  requestAnimationFrame(frame); const now_ = performance.now(), that = Math.max(0, (now - then) / 1000), raw = Math.min(0.1, that); then = now;
  // màn hình vẽ đều nhưng mốc giờ trình duyệt báo hay lệch vài mili giây: dùng nhịp đều, phần lệch trả dần
  let dt = raw; if (raw < 0.05) { deu += (raw - deu) * 0.08; no += raw - deu; const tra = Math.max(-deu * 0.12, Math.min(deu * 0.12, no)); no -= tra; dt = deu + tra; } else no = 0;
  if (S) {
    if (phepDo) buocDo(that, jsCu); else if (S.paused || hud.the || hud.hang) S.input = { mx: 0, mz: 0 }; else controls.read(S.input); if (!S) return; S.update(dt); if (!S) return;
    hud.matMang(S.mat && performance.now() - S.mat.tu > 500 ? Math.max(1, Math.ceil((S.mat.han - performance.now()) / 1000)) : 0, leave);
    if (S.tamInfo?.den) hud.demNguoc(S.tamInfo.den - performance.now());
    hud.update(dt, S); van?.xem(minhLa(), S.last); if (S.last?.phase !== 6) hud.waiting(S.kind === 'online' && S.last?.phase === 2 && !hud.the);
    const ph = S.last?.phase; if (hud.phong && (dangDanh(ph) || ph === 4 || ph === 5)) hud.lobby(); if ((ph === 4 || ph === 5) && !over) { over = true; const mine = S; hud.lobby(); hud.cards(null); hud.choHang(null); hud.demNguoc(0); van?.ket(S.last); may?.gui(); sound.mood = 'menu'; if (ph === 5) sound.play('win'); setTimeout(() => { if (S === mine && over) ending(); }, S.ket && S.kind === 'online' && S.snaps.length <= 2 ? 120 : ph === 5 ? 2600 : 1300); }
  }
  if (!cheNen) view?.draw(dt, S); jsCu = performance.now() - now_; hn.dem(that, jsCu, S, view || {}); const t = !!(S && view?.toi > 0); if (t !== toiCu) { toiCu = t; toi.classList.toggle('hien', t); } dem_(); veTen();
}
requestAnimationFrame(frame);
// Mất bàn phím (bấm ra ngoài khung, cửa sổ khác giành lấy): dừng và nói rõ, bấm vào sân là chơi tiếp
const nhac = el('button.nhac', { hidden: true, onclick: () => tro() }, 'Bấm để chơi tiếp'); root.append(nhac);
function tro() { nhac.hidden = true; controls.layPhim(); if (S?.kind === 'local' && !hud.tam) S.paused = false; }
addEventListener('blur', () => setTimeout(() => { if (document.hasFocus() || !S?.last || over || hud.tam || matchMedia('(pointer: coarse)').matches) return; nhac.hidden = false; if (S.kind === 'local') S.paused = true; }, 120));
addEventListener('keydown', (e) => { if (!nhac.hidden) tro(); if (e.key === 'Escape' && !S && hud.tam && !root.querySelector('.man')) hud.tam.querySelector('.nut.chinh')?.click(); });
for (const e of ['pointerdown', 'pointermove']) addEventListener(e, () => { if (e === 'pointerdown' && !nhac.hidden) { tro(); return; } if (nhac.hidden && !document.hasFocus()) controls.layPhim(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden && S?.kind === 'local' && !S.paused && !over && !hud.the && !hud.hang && !hud.tam) pause(); });
if (import.meta.env.DEV) Object.defineProperty(window, 'thu', { get: () => ({ S, view, hud, sound, luu }) });
