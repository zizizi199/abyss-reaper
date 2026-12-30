// Giao diện bằng HTML đặt trên sân: ít chữ, chỉ hiện thứ cần nhìn.
import { CHIEU, ENEMIES, HEROES, MON, TT, O_TT, O_VK, STATS, TRUM_DOT, WAVES, WEAPONS, WEAPON_MAX, ghepVoi } from '../sim/data.js';
import { HIEM, HIEM_MAU, THANH_VAT, dongDo } from '../sim/thanhvat.js';
import { SLOT } from '../gfx/view.js';
import { banTep } from '../ban.js';

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
/** Tạo phần tử: el('div.lop', { thuộc tính }, ...con). */
export function el(tag, props = {}, ...kids) {
  const [t, ...cls] = tag.split('.'), e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) if (k === 'style') for (const [a, b] of Object.entries(v)) e.style.setProperty(a, b); else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e) e[k] = v; else e.setAttribute(k, v);
  e.append(...kids.filter((x) => x !== null && x !== undefined)); return e;
}
export const art = (n) => import.meta.env.BASE_URL + banTep(`art/${n}.webp`);
/** Tải sẵn mọi hình nhỏ dùng trong trận và giữ trong bộ nhớ, để thẻ hiện ra là có hình ngay. */
const giu = [];
export function taiHinh() { const L = ['binhmau', ...TT.map((t) => t.hinh), ...MON.map((m, i) => m && 'mon' + i), ...WEAPONS.map((_, i) => 'v' + i), ...STATS.map((_, i) => 's' + i), ...THANH_VAT.map((_, i) => 'r' + i)].filter(Boolean); for (const n of L) { const g = new Image(); g.src = art(n); giu.push(g); } }
// mạng chập chờn: hình nào hỏng thì tải lại, tối đa năm lần, mỗi lần đợi lâu hơn
addEventListener('error', (e) => { const g = e.target; if (!(g instanceof HTMLImageElement) || !g.src.includes('/art/')) return; const n = (g._lai || 0) + 1; if (n > 5) return; g._lai = n; const goc = g._goc ||= g.src; setTimeout(() => { g.src = `${goc}${goc.includes('?') ? '&' : '?'}lai=${n}`; }, 400 * n); }, true);

/** Hình trên nút chiêu, mỗi nhân vật một hình vẽ bằng nét. */
const NET_CHIEU = [
  'M24 6c3 8 11 11 11 21a11 11 0 0 1-22 0c0-5 3-7 5-11 1 4 3 5 4 5 1-5 0-10 2-15z',
  'M24 24m-4 0a4 4 0 1 1 8 0a8 8 0 1 1-16 0a12 12 0 1 1 24 0a16 16 0 0 1-32 0',
  'M8 34l8-22 8 22 8-22 8 22M6 38h36',
  'M24 8a13 13 0 0 0-8 23v7h16v-7A13 13 0 0 0 24 8zM18 22h3M27 22h3M22 38v-5M26 38v-5',
  'M24 24m-9 0a9 9 0 1 1 18 0a9 9 0 1 1-18 0M24 5v6M24 37v6M5 24h6M37 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4',
  'M12 42L30 8M30 8c10 1 13 9 11 17-3-6-9-8-15-8',
];
/** Tác dụng của thánh vật, mỗi dòng một ý; dòng xấu tô đỏ. */
export const dong = (i, vk) => { const L = vk && THANH_VAT[i].hop?.filter((w) => vk[w]); return el('span.dong', {}, ...dongDo(i).map(([t, tot]) => el('span' + (tot ? '' : '.xau'), {}, t)), L ? el('span.hop' + (L.length ? '' : '.xau'), {}, L.length ? 'Hợp với ' : 'Chưa có vũ khí hợp', ...L.map((w) => el('img', { src: art('v' + w), alt: WEAPONS[w].name, title: WEAPONS[w].name }))) : null); };
export class Hud {
  constructor(root, sound) {
    this.root = root; this.sound = sound; const bar = () => { const u = el('u'), i = el('i'), b = el('b'); return { box: el('div.thanh', {}, u, i, b), u, i, b }; };
    this.hp = bar(); this.boss = bar(); this.xp = el('i'); this.lv = el('div.cap'); this.dot = el('div.dot'); this.gio = el('div.gio'); this.team = el('div.doi'); this.kho = el('div.kho'); this.tthai = el('div.tthai'); this.ttO = TT.map((t) => { const o = el('div.tt_' + (t.xau ? '.xau' : ''), { hidden: true, style: { '--m': t.mau } }, el('span.anh', {}, el('img', { src: art(t.hinh), alt: '' })), el('b', {}, t.ten)); this.tthai.append(o); return o; }); this.bao = el('div.bao', { role: 'status' }); this.dau = el('div.dau'); this.bossName = el('b');
    this.trum = el('div.trum', { hidden: true }, this.bossName, this.boss.box); this.hon = el('b'); this.oHon = el('div.hon', { title: 'Hồn, tiêu ở Chợ' }, el('i'), this.hon); this.pause = el('button.vuong', { title: 'Tạm dừng', 'aria-label': 'Tạm dừng', onclick: () => this.onPause?.() }, 'II');
    this.stick = el('div.can', { hidden: true }, el('i')); this.hinhChieu = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.hinhChieu.setAttribute('viewBox', '0 0 48 48'); this.hinhChieu.append(document.createElementNS('http://www.w3.org/2000/svg', 'path')); this.chieu = el('button.chieu', { 'aria-label': 'Chiêu đặc biệt', onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); this.onChieu?.(); } }, this.hinhChieu, el('kbd', {}, 'Space'));
    this.game = el('div', { hidden: true, style: { inset: '0' } }, this.dau, el('div.mau', {}, this.hp.box, el('div.kn', {}, this.xp), this.lv), el('div.giua', {}, this.dot, this.gio), this.trum, el('div.phai', {}, this.pause, this.oHon), this.team, this.kho, this.tthai, this.chieu, this.stick); for (const c of this.game.children) c.style.position = 'absolute';
    root.append(el('div.xa'), this.game, this.bao); this.hurtA = 0;
  }
  say(text, color = '', phu = '') { this.bao.replaceChildren(text, phu ? el('small', {}, phu) : ''); this.bao.classList.toggle('lau', !!phu); this.bao.style.color = color; this.bao.classList.remove('hien'); void this.bao.offsetWidth; this.bao.classList.add('hien'); }
  hurt() { this.hurtA = 0.85; }
  set(node, key, v, fn) { if (node['_' + key] !== v) { node['_' + key] = v; fn(v); } }

  update(dt, S) {
    const s = S.last, me = s?.players.find((p) => p.slot === S.slot); this.hurtA = Math.max(0, this.hurtA - dt * 2.4); if (!me) return; this.me = me;
    const low = me.hp / me.maxHp < 0.3 && !me.down ? 0.28 + 0.14 * Math.sin(performance.now() / 170) : 0; this.dau.style.opacity = Math.max(this.hurtA, low).toFixed(2);
    this.set(this.hp.b, 't', `${me.hp} / ${me.maxHp}`, (v) => { this.hp.b.textContent = v; const k = `scaleX(${me.hp / me.maxHp})`; this.hp.i.style.transform = k; this.hp.u.style.transform = k; });
    this.set(this.xp, 'k', s.xp.toFixed(3), (v) => { this.xp.style.transform = `scaleX(${v})`; }); this.set(this.lv, 'v', s.level, (v) => { this.lv.textContent = `Cấp ${v}`; });
    this.set(this.dot, 'w', s.phase === 0 ? '' : `Đợt ${s.wave} / ${WAVES}`, (v) => { this.dot.textContent = v; }); this.set(this.gio, 't', s.phase === 0 || s.phase > 2 || TRUM_DOT[s.wave] !== undefined ? '' : s.phase === 1 ? String(Math.ceil(s.left)) : this.gio._t ?? '', (v) => { this.gio.textContent = v; });
    this.ttO.forEach((o, i) => { const co = me.tt >> i & 1; this.set(o, 'co', co, (v) => { o.hidden = !v; o.con = TT[i].dai; }); if (co && TT[i].dai) { if (s.phase === 1) o.con = Math.max(0, o.con - dt); this.set(o, 'k', Math.round(o.con / TT[i].dai * 50), (v) => o.style.setProperty('--k', v * 2 + '%')); } });
    this.set(this.hon, 't', me.hon, (v) => { this.hon.textContent = v; });
    const b = s.enemies.find((e) => ENEMIES[e.type].boss); this.trum.hidden = !b; if (b) this.set(this.bossName, 't', ENEMIES[b.type].name, (v) => { this.bossName.textContent = v; }); if (b) this.set(this.boss.i, 'k', b.hp, (v) => { const k = `scaleX(${v})`; this.boss.i.style.transform = k; this.boss.u.style.transform = k; });
    this.set(this.kho, 'w', me.weapons.join() + '|' + me.stats.join(), () => this.oTrang(me));
    this.set(this.chieu, 'nv', me.hero, (v) => { this.chieu.style.setProperty('--m', HEROES[v].color); this.chieu.title = `${CHIEU[v].ten}: ${CHIEU[v].mo}`; this.hinhChieu.firstChild.setAttribute('d', NET_CHIEU[v]); });
    this.set(this.chieu, 'nl', Math.round(me.nl * 100), (v) => { this.chieu.style.setProperty('--k', v + '%'); }); this.set(this.chieu, 'day', me.nl >= 0.999 && !me.down ? 1 : me.dangChieu ? 2 : 0, (v) => { this.chieu.classList.toggle('day', v === 1); this.chieu.classList.toggle('dang', v === 2); });
    const mates = s.players.filter((p) => p.slot !== S.slot); this.set(this.team, 'k', mates.map((p) => [p.slot, p.hp, p.maxHp, p.down, p.online, S.names.get(p.slot)]).join('|'), () => this.team.replaceChildren(...mates.map((p) => el('div', { style: { '--c': SLOT[p.slot], opacity: p.online ? 1 : 0.5 } }, `${S.names.get(p.slot) || '…'}${!p.online ? ' · mất mạng' : p.down ? ' · gục' : ''}`, el('span', {}, el('i', { style: { transform: `scaleX(${p.hp / p.maxHp})` } }))))));
  }

  /** Sáu ô vũ khí ở trên, sáu ô thuộc tính ở dưới, giữ thứ tự nhặt được; huyền thoại nằm vào ô của nguyên liệu đầu tiên. */
  oTrang(me) {
    if (me.weapons.reduce((a, b) => a + b, 0) <= 1) { this.oV = []; this.oS = []; } this.oV ||= []; this.oS ||= [];
    me.weapons.forEach((v, i) => { if (!v || this.oV.includes(i)) return; const w = WEAPONS[i], k = w.leg ? this.oV.findIndex((q) => q === w.a || q === w.b) : -1; if (k >= 0) this.oV[k] = i; else this.oV.push(i); }); this.oV = this.oV.filter((i) => me.weapons[i]);
    me.stats.forEach((v, i) => { if (v && !this.oS.includes(i)) this.oS.push(i); }); this.oS = this.oS.filter((i) => me.stats[i]);
    const o = (L, n, bac, ds, chu) => el('div.hang', {}, ...Array.from({ length: n }, (_, k) => { const i = L[k]; if (i === undefined) return el('div.o_.trong'); const d = ds[i], v = bac[i]; return el('div.o_' + (d.leg ? '.leg' : ''), { title: `${d.name}: ${d.desc}` }, el('img', { src: art(chu + i), alt: d.name }), el('b' + (v >= WEAPON_MAX ? '.dinh' : ''), {}, ROMAN[v])); }));
    this.kho.replaceChildren(o(this.oV, O_VK, me.weapons, WEAPONS, 'v'), o(this.oS, O_TT, me.stats, STATS, 's'));
  }

  /** Dòng gợi ý ghép: món này đi với món nào, đã có hay chưa. */
  goiY(c) {
    const m = this.me, icon = (k, i, co) => { const D = (k === 'v' ? WEAPONS : STATS)[i]; return el('img' + (co ? '' : '.thieu'), { src: art(k + i), alt: D.name, title: D.name }); };
    if (c.ghep) { const w = WEAPONS[c.w], s = STATS.findIndex((x) => x.id === w.can); return el('span.ghep', {}, icon('v', w.a, 1), '+', icon('v', w.b, 1), '+', icon('s', s, 1)); }
    if (c.w !== undefined && !WEAPONS[c.w].leg) { const g = ghepVoi(c.w); return el('span.ghep', {}, 'Ghép', icon('v', g.ban, m?.weapons[g.ban]), '+', icon('s', g.can, m?.stats[g.can]), '→', icon('v', g.k, 1)); }
    if (c.s !== undefined) { const k = WEAPONS.findIndex((w) => w.leg && w.can === STATS[c.s].id), w = WEAPONS[k]; if (w) return el('span.ghep', {}, 'Ghép', icon('v', w.a, m?.weapons[w.a]), '+', icon('v', w.b, m?.weapons[w.b]), '→', icon('v', k, 1)); } return null;
  }
  cards(list, pick, doi = null) {
    this.the?.remove(); this.the = null; if (!list) return; const vat = list[0]?.r !== undefined;
    const la = list.map((c, i) => {
      const nhan = () => { this.sound.play('pick'); pick(i); }; if (vat) { const d = THANH_VAT[c.r]; return el('button.la.tv', { style: { '--m': HIEM_MAU[d.bac] }, onclick: nhan }, el('span.loai', {}, 'Thánh vật'), el('img', { src: art('r' + c.r), alt: '' }), el('b', {}, d.name), dong(c.r, this.me?.weapons), el('em', { style: { color: HIEM_MAU[d.bac] } }, HIEM[d.bac])); }
      const w = c.w !== undefined, d = w ? WEAPONS[c.w] : STATS[c.s]; return el('button.la' + (c.ghep || d.leg ? '.leg' : w ? '.vk' : '.tt'), { style: { '--m': w ? d.color : '#8f7fb0' }, onclick: nhan }, el('span.loai', {}, c.ghep || d.leg ? 'Vũ khí huyền thoại' : w ? 'Vũ khí' : 'Thuộc tính'), el('img', { src: art((w ? 'v' : 's') + (w ? c.w : c.s)), alt: '' }), el('b', {}, d.name), el('small', {}, d.desc), this.goiY(c), el('em', {}, c.ghep ? 'Ghép' : c.lv === 1 ? 'Mới' : `Bậc ${ROMAN[c.lv - 1]} → ${ROMAN[c.lv]}`));
    }), ten = vat ? 'Chọn thánh vật' : 'Lên cấp';
    this.the = el('div.the' + (vat ? '.vat' : ''), { role: 'dialog', 'aria-label': ten }, el('h2', {}, ten), vat ? el('p.giai', {}, 'Báu vật trùm để lại. Có tác dụng ngay, giữ hết ván, không chiếm ô vũ khí hay thuộc tính.') : null, el('div.bo', {}, ...la), vat ? null : el('div.nuts', {}, el('button.nut', { onclick: () => { this.sound.play('click'); this.moCongThuc(); } }, 'Công thức ghép'), doi?.con > 0 ? el('button.nut.doi_', { onclick: () => { this.sound.play('click'); doi.goi(); } }, `Đổi thẻ (còn ${doi.con})`) : null)); this.the.style.pointerEvents = 'auto'; this.root.append(this.the);
  }
  /** Chợ giữa hai đợt: sáu món, trả bằng hồn. */
  choHang(c, g) {
    const cu = this.hang; this.hang?.remove(); this.hang = null; if (!c) { this.waiting(false); return; } if (c.xong) { this.waiting(true); return; }
    const me = this.me, mon = c.hang.map((h, i) => {
      const V = h.k === 'do' ? THANH_VAT[h.i] : null, v = h.k === 'mai' ? me?.weapons[h.i] || 1 : 0, het = h.mua || (h.k === 'mau' && c.day), dat = c.hon < h.gia, mua = v && h.mua ? v - 1 : v;
      return el('button.mon' + (h.mua ? '.roi' : dat || het ? '.dat' : ''), { style: { '--m': V ? HIEM_MAU[V.bac] : h.k === 'mau' ? '#e0304a' : WEAPONS[h.i].color }, onclick: () => { if (h.mua) return; this.sound.play(dat || het ? 'khong' : 'mua'); if (!dat && !het) g.mua(i); } },
        el('img', { src: art(V ? 'r' + h.i : h.k === 'mau' ? 'binhmau' : 'v' + h.i), alt: '' }), el('b', {}, el('span.nhan_' + (V ? '.tv' : h.k === 'mau' ? '.hm' : '.vk'), {}, V ? 'Thánh vật' : h.k === 'mau' ? 'Hồi máu' : 'Vũ khí'), V ? V.name : h.k === 'mau' ? 'Bình Máu' : WEAPONS[h.i].name), V ? dong(h.i, me?.weapons) : el('span.dong', {}, el('span', {}, h.k === 'mau' ? 'Hồi 40% máu' : `Nâng bậc ${ROMAN[mua]} → ${ROMAN[mua + 1]}`)), el('em', {}, h.mua ? 'Đã mua' : het ? 'Máu đang đầy' : el('i'), h.mua || het ? null : String(h.gia)));
    });
    this.hang = el('div.the.cho' + (cu ? '.yen' : ''), { role: 'dialog', 'aria-label': 'Chợ' }, el('div.dau_', {}, el('h2', {}, 'Chợ Vực Thẳm'), el('div.hon', {}, el('i'), el('b', {}, String(c.hon)))), el('div.quay', {}, ...mon), this.doDaCo(me?.rel), el('div.hai', {}, el('button.nut', { disabled: c.hon < c.doi, onclick: () => { this.sound.play('click'); g.doi(); } }, 'Đổi hàng ', el('span.gia', {}, el('i'), String(c.doi))), el('button.nut.chinh', { onclick: () => { this.sound.play('click'); g.xong(); } }, 'Đi tiếp')));
    this.hang.style.pointerEvents = 'auto'; this.root.append(this.hang);
  }
  /** Hàng thánh vật đang mang. */
  doDaCo(rel) { const L = (rel || []).map((n, i) => (n ? el('span', { title: `${THANH_VAT[i].name}: ${dongDo(i).map((x) => x[0]).join(', ')}` }, el('img', { src: art('r' + i), alt: THANH_VAT[i].name }), n > 1 ? el('b', {}, '×' + n) : null) : null)).filter(Boolean); return L.length ? el('div.do', {}, el('em', {}, 'Thánh vật đang có'), ...L) : null; }
  /** Tấm nhỏ báo thánh vật vừa nhận. */
  nhat(i) { this.nhat_?.remove(); const d = THANH_VAT[i]; this.nhat_ = el('div.nhat', { role: 'status', style: { '--m': HIEM_MAU[d.bac] }, onanimationend: (e) => e.currentTarget.remove() }, el('img', { src: art('r' + i), alt: '' }), el('div', {}, el('span', {}, 'Thánh vật'), el('b', {}, d.name), dong(i))); this.root.append(this.nhat_); }
  /** Báo vừa mở khoá nhân vật. */
  moNv(i) { const h = HEROES[i], e = el('div.nhat.nvmoi', { role: 'status', style: { '--m': h.color, 'margin-top': `${this.root.querySelectorAll('.nvmoi').length * 86}px` }, onanimationend: (k) => k.currentTarget.remove() }, el('img', { src: art('mat-' + h.id), alt: '' }), el('div', {}, el('span', {}, 'Đã mở nhân vật'), el('b', {}, h.name))); this.root.append(e); }
  /** Mở bảng công thức đè lên thẻ đang chọn, bấm đâu cũng đóng. */
  moCongThuc() { const d = el('div.ctmo', { role: 'dialog', 'aria-label': 'Công thức ghép', onclick: () => { this.sound.play('click'); d.remove(); } }, el('h2', {}, 'Công thức ghép'), this.congThuc(), el('button.nut.chinh', {}, 'Quay lại')); this.the?.append(d); }
  /** Bảng công thức ghép, hiện khi tạm dừng. */
  congThuc() {
    return el('div.ct', {}, ...WEAPONS.map((w, i) => {
      if (!w.leg) return null; const o = [['v', w.a, WEAPONS], ['v', w.b, WEAPONS], ['s', STATS.findIndex((x) => x.id === w.can), STATS]].flatMap(([k, n, D], q) => { const v = (k === 'v' ? this.me?.weapons : this.me?.stats)?.[n] || 0, du = !this.me || (k === 'v' ? v >= WEAPON_MAX : v > 0) || this.me.weapons[i]; return [q ? '+' : null, el('span' + (this.me && du ? '.du' : ''), { title: D[n].name }, el('img', { src: art(k + n), alt: D[n].name }))]; });
      return el('div', {}, ...o, '→', el('span.leg', { title: w.name }, el('img', { src: art('v' + i), alt: '' })), el('b', { style: { color: w.color } }, w.name));
    }).filter(Boolean), el('p', {}, 'Hai vũ khí lên bậc V và có thuộc tính đi kèm thì ghép được'));
  }
  waiting(on) { if (on && !this.the && !this.hang && !this.cho) { this.cho = el('div.bao', {}, 'Đợi đồng đội chọn'); this.cho.style.opacity = 1; this.cho.style.fontSize = '34px'; this.root.append(this.cho); } else if (!on && this.cho) { this.cho.remove(); this.cho = null; } }

  /** Màn che giữa trận: tạm dừng, thua, thắng. */
  sheet(title, color, lines, buttons, extra = null) { this.tam?.remove(); this.tam = el('div.tam', { role: 'dialog', 'aria-label': title }, el('h2', { style: { color } }, title), ...lines.map((t) => el('p', {}, t)), extra, ...buttons.map(([t, fn, main]) => el('button.nut' + (main ? '.chinh' : ''), { onclick: () => { this.sound.play('click'); fn(); } }, t))); this.tam.style.pointerEvents = 'auto'; this.root.append(this.tam); }
  closeSheet() { this.tam?.remove(); this.tam = null; }
  volumes() { return el('div', {}, ...[['Nhạc', 'music'], ['Hiệu ứng', 'sfx']].map(([t, k]) => el('label', {}, el('span', {}, t), el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: this.sound.vol[k], oninput: (e) => this.sound.volume(k, +e.target.value) }))), el('label', {}, el('span', {}, 'Độ nét'), el('input', { type: 'range', min: 0, max: 3, step: 1, value: this.net?.doc() ?? 3, onchange: (e) => this.net?.ghi(+e.target.value) })), this.hn?.nut()); }
  /** Chiêu của nhân vật đang chơi, hiện khi tạm dừng. */
  moTaChieu(nv) { return el('p.mota', { style: { '--m': HEROES[nv].color } }, el('b', {}, CHIEU[nv].ten), ` · ${CHIEU[nv].mo}`); }

  /** Phòng chờ: mã phòng, bốn ghế, nút bắt đầu của chủ phòng. */
  lobby(S, m, start, leave) {
    this.phong?.remove(); this.phong = null; if (!m) return; const link = `${location.origin}/?phong=${S.code}`;
    const copy = el('button.nut', { onclick: async () => { try { await navigator.clipboard.writeText(link); copy.textContent = 'Đã chép'; } catch { copy.textContent = link; } } }, 'Chép đường dẫn mời'), host = m.host === S.slot;
    this.phong = el('div.phong', {}, el('p', {}, 'Mã phòng'), el('div.so', {}, S.code), el('div.ghe', {}, ...[0, 1, 2, 3].map((i) => { const p = m.list.find((q) => q.slot === i); return p ? el('span', { style: { '--c': SLOT[i] } }, p.name + (i === S.slot ? ' (bạn)' : '')) : el('span.trong', { style: { '--c': '#4a3d62' } }, 'trống'); })), copy, host ? el('button.nut.chinh', { onclick: () => { this.sound.play('click'); start(); } }, 'Bắt đầu') : el('p', {}, 'Đợi chủ phòng bắt đầu'), el('button', { style: { 'text-decoration': 'underline', 'min-height': '40px' }, onclick: leave }, 'Rời phòng'));
    this.root.append(this.phong);
  }
}
