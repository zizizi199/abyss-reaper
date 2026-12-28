// Khởi động: tải tranh, mở đầu, vòng lặp khung hình.
import { Sound } from './audio/audio.js';
import { View } from './gfx/view.js';
import { LocalSession, OnlineSession } from './net/session.js';
import { ENEMIES, HEROES, KHU, TRUM_DOT, WEAPONS, khuCua } from './sim/data.js';
import { buildMap } from './sim/map.js';
import { Luu, SoVan } from './luu.js';
import { MayLuu } from './mayluu.js';
import { chuyenMay, dienTho, soTay } from './ui/dien.js';
import { Controls } from './ui/controls.js';
import { Hud, el } from './ui/hud.js';

const root = document.getElementById('ui'), canvas = document.getElementById('san'), base = import.meta.env.BASE_URL, ask = new URLSearchParams(location.search);
const store = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } } };
const tam = { get: (k) => { try { return sessionStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } } };
const luu = new Luu(store), sound = new Sound(), hud = new Hud(root, sound), controls = new Controls(canvas, hud);
const toi = el('div.toi'), chuyen = el('div.chuyen'); let toiCu = false; root.prepend(toi); root.append(chuyen); // màn tối của nguyệt thực, màn đen khi sang khu
let view = null, S = null, over = false, menu = null, van = null;
const may = MayLuu.mo(luu, store); // đồng bộ với máy chủ, hoặc null nếu bản này không nối máy chủ
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => sound.wake());

const fill = el('i'), boot = el('div.mo', {}, el('div.khung', {}, el('img.logo', { src: base + 'art/logo.webp', alt: 'Abyss Reaper' }), el('div.tai', {}, fill))); root.append(boot);
try {
  await Promise.all([document.fonts.load('700 40px "Grenze Gotisch"', '0123 Đợt'), document.fonts.load('600 18px Grenze', 'Đợt')]);
  const v = new View(canvas, sound, store); hud.net = { doc: () => 3 - v.muc, ghi: (k) => v.dat(3 - k) }; await v.tai(base, (k) => { fill.style.width = `${k * 88}%`; }); v.arena(sanCho(), 20261227); fill.style.width = '94%'; await v.lamNong(); view = v; boot.remove(); home(); v.taiSau();
} catch (e) { boot.firstChild.append(el('p.loi', {}, `${e.message}. Tải lại trang để thử lại.`)); throw e; }

function sanCho() { return buildMap(20261227).filter((o) => Math.hypot(o.x, o.z) > 9); } // màn chọn: quanh nhân vật để trống, không có cột che
function home(why = '') {
  if (S && view) view.arena(sanCho(), 20261227);
  S?.close(); S = null; over = false; chuyen.classList.remove('hien'); hud.game.hidden = true; hud.cards(null); hud.choHang(null); hud.waiting(false); hud.closeSheet(); hud.lobby(); view.reset(); view.framed = false; sound.mood = 'menu'; menu?.remove();
  const name = el('input.o', { maxLength: 14, value: store.get('ten'), placeholder: 'Tên', autocomplete: 'off', 'aria-label': 'Tên của bạn' }), code = el('input.o.ma', { maxLength: 5, value: (ask.get('phong') || '').toUpperCase(), placeholder: 'MÃ', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': 'Mã phòng' }), err = el('div.loi', { role: 'alert' }, why);
  const xuMenu = el('b', {}, String(luu.xu)); if (may) { may.onVe = () => { xuMenu.textContent = luu.xu; }; may.tenMoi(store.get('ten')); may.gui(); } root.querySelectorAll('.man').forEach((e) => e.remove()); van = null;
  const nv = () => view.chon, who = () => { const n = name.value.trim() || HEROES[view.chon].name; store.set('ten', name.value.trim()); return n; };
  const go = async (c) => { if (c !== null && c.length !== 5) { err.textContent = 'Mã phòng có 5 ký tự'; code.focus(); return; } const b = menu.querySelectorAll('button'); b.forEach((x) => { x.disabled = true; }); err.textContent = 'Đang kết nối…'; try { const s = new OnlineSession(); await s.join(c, who(), nv(), luu.cap); play(s); } catch (e) { err.textContent = e.message; b.forEach((x) => { x.disabled = false; }); } };
  const press = (fn) => () => { sound.play('click'); fn(); };
  const the = HEROES.map((h, i) => el('button.nv', { style: { '--m': h.color }, 'aria-label': h.name, onclick: () => { sound.play('click'); chon(i); } }, el('img', { src: `${base}art/mat-${h.id}.webp`, alt: '' }))), ten = el('h2'), dong = el('p'), vk = el('img', { alt: '' }), chon = (i) => { view.chon = i; store.set('nv', i); const h = HEROES[i]; the.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); ten.textContent = h.name; ten.style.color = h.color; dong.textContent = h.truyen; vk.src = `${base}art/v${h.weapon}.webp`; vk.title = WEAPONS[h.weapon].name; };
  chon(Math.min(HEROES.length - 1, Math.max(0, +store.get('nv') || 0))); menu = el('div.mo.chon', {}, el('div.xem', {}, el('div.ten', {}, vk, el('div', {}, ten, dong)), el('div.day', {}, ...the)), el('div.khung', {}, el('img.logo', { src: base + 'art/logo.webp', alt: 'Abyss Reaper' }), el('button.nut.chinh', { onclick: press(() => play(new LocalSession(who(), { wave: +ask.get('dot') || 0, hero: nv(), tho: luu.cap }))) }, 'Chơi một mình'),
    el('div.hai.phu', {}, el('button.nut', { onclick: press(() => dienTho(root, luu, sound, () => { xuMenu.textContent = luu.xu; })) }, 'Điện Thờ', el('span.xu', {}, el('i'), xuMenu)), el('button.nut', { onclick: press(() => soTay(root, luu, sound, () => {})) }, 'Sổ tay')),
    __ONLINE__ ? el('label', {}, 'Tên của bạn', name) : null, __ONLINE__ ? el('button.nut', { onclick: press(() => go(null)) }, 'Tạo phòng cho bạn bè') : null, __ONLINE__ ? el('div.hai', {}, code, el('button.nut', { onclick: press(() => go(code.value.trim().toUpperCase())) }, 'Vào phòng')) : null, el('div.nhos', {}, el('button.nho', { onclick: press(doMuot) }, 'Đo độ mượt'), may ? el('button.nho', { onclick: press(() => chuyenMay(root, may, sound, () => { xuMenu.textContent = luu.xu; })) }, 'Chuyển máy') : null), err));
  code.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(code.value.trim().toUpperCase()); }); root.append(menu);
}

/** Đang trong ván: đánh, chọn thẻ, giữa hai đợt, trong Chợ. */
const dangDanh = (ph) => ph === 1 || ph === 2 || ph === 3 || ph === 6;
function play(s) {
  menu.remove(); S = s; controls.layPhim(); over = false; hud.game.hidden = false; view.arena(s.obstacles, s.seed, s.khu); view.framed = false;
  for (const [id, kind, x, z] of s.drops || []) view.drops.set(id, { x, z, kind, t: 1, seed: id });
  for (const [id, x, z, dac] of s.ruong || []) view.ruong.set(id, { x, z, dac, t: 1, mo: -1, cham: true }); if (s.cong) view.cong = { khu: s.cong[0], x: s.cong[1], z: s.cong[2], t: 3 };
  van = new SoVan(luu, s, tam); const minh = () => s.last?.players.find((p) => p.slot === s.slot);
  s.onCho = (c) => { hud.me = minh() || hud.me; hud.choHang(c, { mua: (i) => s.mua(i), doi: () => s.doiCho(), xong: () => s.xongCho() }); };
  view.onDo = (i) => { if (!hud.hang) hud.nhat(i); }; view.onQua = () => setTimeout(() => { if (S === s) chuyen.classList.add('hien'); }, 330); view.onThay = (i) => { if (!phepDo) luu.gap('quai', i); };
  s.onEvents = (e, snap) => view.events(e, s, snap); s.onCards = (c) => { hud.cards(c, (i) => s.pick(i), { con: minh()?.doi || 0, goi: () => s.doiThe() }); }; view.onHurt = () => hud.hurt(); view.onFuse = (i) => hud.say(WEAPONS[Math.round(i)].name, WEAPONS[Math.round(i)].color);
  view.onWave = (n) => {
    over = false; hud.closeSheet(); hud.lobby(); if (n === 1) { view.foes.clear(); view.drops.clear(); view.shots.clear(); view.ruong.clear(); if (view.khu) doiKhu(0); }
    const T = TRUM_DOT[n], dau = n > 1 && khuCua(n) !== khuCua(n - 1); hud.say(T !== undefined ? ENEMIES[T].name : dau ? KHU[khuCua(n)].ten : `Đợt ${n}`, T !== undefined ? '#ff9a6a' : dau ? '#ffc85a' : ''); sound.mood = T !== undefined ? 'boss' : 'fight';
  };
  const doiKhu = (k) => { view.khu = k; view.arena(s.obstacles, s.seed, k); view.framed = false; chuyen.classList.remove('hien'); };
  view.khu = s.khu; view.onKhu = doiKhu; view.onHoa = () => hud.say(ENEMIES[19].name, '#ff7a2a'); view.onLoe = () => hud.hurt();
  view.onClear = () => view.shots.clear();
  if (s.kind === 'online') { history.replaceState(null, '', `/?phong=${s.code}`); let last = null; s.onRoster = (m) => { last = m; if (!dangDanh(s.last?.phase) && !over) hud.lobby(s, m, () => s.start(), leave); if (over) ending(); }; if (s.roster) s.onRoster({ host: s.host, list: s.roster }); s.onClose = () => home('Mất kết nối với phòng'); void last; }
  hud.pause.hidden = false;
}
const leave = () => { if (S?.kind === 'online') history.replaceState(null, '', '/'); ask.delete('phong'); home(); };

const minhLa = () => S?.last?.players.find((p) => p.slot === S.slot);
function pause() {
  if (!S?.last || over || hud.the || hud.hang) return; if (hud.tam) { hud.closeSheet(); S.paused = false; return; } if (hud.phong) return;
  if (S.kind === 'local') S.paused = true; hud.sheet(S.kind === 'local' ? 'Tạm dừng' : 'Tuỳ chọn', '', S.kind === 'online' ? [`Phòng ${S.code} · trễ ${S.ping} ms`] : [], [['Chơi tiếp', () => { hud.closeSheet(); if (S) S.paused = false; }, true], [S.kind === 'online' ? 'Rời phòng' : 'Về màn đầu', leave]], el('div', {}, hud.moTaChieu(minhLa()?.hero || 0), hud.doDaCo(minhLa()?.rel), hud.congThuc(), hud.volumes()));
}
hud.onChieu = () => controls.bam(); hud.onPause = controls.onPause = pause; controls.onDigit = (i) => hud.the?.querySelectorAll('.la')[i]?.click();

/** Đo độ mượt: 12 giây cảnh nặng nhất (64 quái, nhiều vũ khí), rồi báo số khung hình thật của máy này. */
let phepDo = null;
function doMuot() {
  const s = new LocalSession('Đo', { wave: 26, hero: 0, seed: 7 }), g = s.game, p = g.players.get(0); play(s); hud.say('Đang đo', '#ffc85a'); g.left = 1e9; p.weapons = p.weapons.map((_, i) => ([8, 9, 11, 16, 17].includes(i) ? 1 : 0)); p.H = { ...p.H, power: 0.02 };
  phepDo = { s, t: -2, d: [], net0: view.muc };
}
function buocDo(raw) {
  const q = phepDo, g = q.s.game, p = g.players.get(0); if (S !== q.s) { phepDo = null; return; } q.t += raw; p.hp = p.maxHp; g.xp = -1e9; g.pending = 0; q.s.input = { mx: Math.sin(q.t * 0.7), mz: Math.cos(q.t * 0.7) }; while (g.enemies.length < 64) g.pack(4); if (p.nl >= 1) q.s.input.nut = 1;
  if (q.t > 0) q.d.push(raw); if (q.t < 12) return; phepDo = null; const L = [...q.d].sort((a, b) => a - b), at = (k) => L[Math.min(L.length - 1, (L.length * k) | 0)], tong = L.reduce((a, b) => a + b, 0), gl = view.r.getDrawingBufferSize(view.size.value.clone());
  const kq = [['Trung bình', `${Math.round(L.length / tong)} khung/giây`], ['Lúc nặng nhất (1%)', `${Math.round(1 / at(0.99))} khung/giây`], ['Khung lâu nhất', `${Math.round(at(1) * 1000)} ms`], ['Khung trễ trên 33 ms', `${(L.filter((x) => x > 0.0334).length / L.length * 100).toFixed(1)}%`], ['Độ nét', `${gl.x}×${gl.y}, nấc ${4 - view.muc}/4`], ['Card hình', (view.gpu.match(/^ANGLE \([^,]+, (?:ANGLE Metal Renderer: )?([^,(]+)/)?.[1] || view.gpu).trim().slice(0, 46) || 'không rõ']]; window.ketQuaDo = kq;
  q.s.paused = true; over = true; const chep = el('button.nut', { onclick: async () => { try { await navigator.clipboard.writeText(kq.map((x) => x.join(': ')).join('\n')); chep.textContent = 'Đã chép'; } catch { chep.textContent = 'Chụp màn hình giúp nhé'; } } }, 'Chép kết quả');
  hud.sheet('Độ mượt', '#ffc85a', [], [['Về màn đầu', leave, true]], el('div.do_', {}, el('dl', {}, ...kq.flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)])), chep));
}

function ending() {
  const s = S.last, win = s.phase === 5, can = S.kind === 'local' || S.host === S.slot; hud.sheet(win ? 'Chiến thắng' : 'Gục ngã', win ? '#ffd27a' : '#ff6a5a', [`Đợt ${s.wave} · Cấp ${s.level} · Hạ ${s.kills} quái`, `Xu Cổ +${van?.kiem || 0}`, ...(can ? [] : ['Đợi chủ phòng chơi lại'])], [...(can ? [['Chơi lại', () => { hud.closeSheet(); over = false; view.reset(); S.start(); }, true]] : []), [S.kind === 'online' ? 'Rời phòng' : 'Về màn đầu', leave]]);
}

let then = performance.now(), deu = 1 / 60, no = 0;
function frame(now) {
  requestAnimationFrame(frame); const that = Math.max(0, (now - then) / 1000), raw = Math.min(0.1, that); then = now;
  // màn hình vẽ đều nhưng mốc giờ trình duyệt báo hay lệch vài mili giây: dùng nhịp đều, phần lệch trả dần
  let dt = raw; if (raw < 0.05) { deu += (raw - deu) * 0.08; no += raw - deu; const tra = Math.max(-deu * 0.12, Math.min(deu * 0.12, no)); no -= tra; dt = deu + tra; } else no = 0;
  if (S) {
    if (phepDo) buocDo(that); else if (S.paused || hud.the || hud.hang) S.input = { mx: 0, mz: 0 }; else controls.read(S.input); if (!S) return; S.update(dt); if (!S) return;
    hud.update(dt, S); if (!phepDo) van?.xem(minhLa()); if (S.last?.phase !== 6) hud.waiting(S.kind === 'online' && S.last?.phase === 2 && !hud.the);
    const ph = S.last?.phase; if (hud.phong && dangDanh(ph)) hud.lobby(); if ((ph === 4 || ph === 5) && !over) { over = true; const mine = S; hud.cards(null); hud.choHang(null); van?.ket(S.last); may?.gui(); sound.mood = 'menu'; if (ph === 5) sound.play('win'); setTimeout(() => { if (S === mine && over) ending(); }, ph === 5 ? 2600 : 1300); }
  }
  view?.draw(dt, S); const t = !!(S && view?.toi > 0); if (t !== toiCu) { toiCu = t; toi.classList.toggle('hien', t); }
}
requestAnimationFrame(frame);
// Mất bàn phím (bấm ra ngoài khung, cửa sổ khác giành lấy): dừng và nói rõ, bấm vào sân là chơi tiếp
const nhac = el('button.nhac', { hidden: true, onclick: () => tro() }, 'Bấm để chơi tiếp'); root.append(nhac);
function tro() { nhac.hidden = true; controls.layPhim(); if (S?.kind === 'local' && !hud.tam) S.paused = false; }
addEventListener('blur', () => setTimeout(() => { if (document.hasFocus() || !S?.last || over || hud.tam || matchMedia('(pointer: coarse)').matches) return; nhac.hidden = false; if (S.kind === 'local') S.paused = true; }, 120));
addEventListener('keydown', () => { if (!nhac.hidden) tro(); });
for (const e of ['pointerdown', 'pointermove']) addEventListener(e, () => { if (e === 'pointerdown' && !nhac.hidden) { tro(); return; } if (nhac.hidden && !document.hasFocus()) controls.layPhim(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden && S?.kind === 'local' && !S.paused && !over && !hud.the && !hud.hang && !hud.tam) pause(); });
if (import.meta.env.DEV) Object.defineProperty(window, 'thu', { get: () => ({ S, view, hud, sound, luu }) });
