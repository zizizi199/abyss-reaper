// Dựng cảnh từ trạng thái phiên chơi: nhân vật, quái, trùm, vật phẩm, đạn, hiệu ứng, máy quay.
import * as THREE from 'three';
import { buildArena } from './arena.js';
import { Kho } from './dam.js';
import { TAM, dienNguoi, dienQuai, dienXac, raDon, sai } from './diendo.js';
import { Vet } from './vet.js';
import { DoVat } from './vatthe.js';
import { F, Numbers, Particles, Quads } from './fx.js';
import { M, Phep } from './phep.js';
import { LinhVat2 } from './linhvat2.js';
import { LinhVat } from './linhvat.js';
import { QuyVuong } from './quyvuong.js';
import { Nuoc } from './nuoc.js';
import { CHUA, PITCH, RIGHT, TOWARD, YAW, time } from './toon.js';
import { VANH_LUA, bayNhanh, DANG_SK, E, ENEMIES, EV, HEROES, LUA_XA, MON, ST, VONG_VE, V_TEN, TAM_CHUONG } from '../sim/data.js';
import { angDiff } from '../sim/physics.js';
import { dangCuu } from '../net/session.js';

const C = (h) => new THREE.Color(h), TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, cl = (t) => Math.min(1, Math.max(0, t)), out = (t) => 1 - (1 - cl(t)) ** 3, sm = (t) => { t = cl(t); return t * t * (3 - 2 * t); };
export const SLOT = ['#ff9a4a', '#5ad8ff', '#c08aff', '#8ef06a'];
const COL = { fire: C('#ff8a2a'), ember: C('#ffb347'), white: C('#ffffff'), soul: C('#6ff5cf'), blood: C('#e0243c'), red: C('#ff3a3a'), void: C('#a35cff'), magenta: C('#ff4ad8'), ice: C('#a8ecff'), bolt: C('#ffe86a'), dust: C('#8a80ac'), dark: C('#2a2140'), gold: C('#ffc85a'), heal: C('#7dff9a'), lava: C('#ff6a1a'), slot: SLOT.map(C) };
// tên hình, số con tối đa, công thức phát sáng (c: màu gốc, sa: độ rực, m: độ sáng)
const LUA = 'smoothstep(.45, .75, sa) * step(c.b, .25) * step(.8, c.r) * step(.25, c.g) * 1.1', NGOC = 'smoothstep(.12, .3, c.g - c.r) * step(.5, c.g) * 1.3', MAT = 'step(.8, c.r) * step(.7, c.g) * step(c.b, .45) * .9';
export const LOAI = [...HEROES.map((h) => [h.id, 4, h.id === 'khongten' ? NGOC : h.id === 'aldric' ? LUA : '']), ['yeutinh', 120, 'step(.92, c.r) * step(.78, c.g) * step(c.b, .2) * .9'], ['doi', 120, MAT], ['tusi', 120, 'smoothstep(.4, .6, c.r - c.g) * step(.35, c.b) * step(.8, c.r)'], ['linhcanh', 120, MAT], ['quychuong', 3, LUA], ['linhxuong', 120, NGOC], ['denlong', 120, LUA], ['chuot', 120, 'step(.6, c.r) * step(.6, c.g) * step(c.b, .42) * .7']];
/** Tải ngầm sau khi màn đầu đã hiện: quái và trùm của các khu sau. */
export const LOAI_SAU = [['nhen', 120, 'smoothstep(.12, .3, c.g - c.r) * step(.35, c.g) * 1.2'], ['bantay', 40, 'smoothstep(.12, .3, c.b - c.g) * step(.45, c.b) * 1.2'], ['bo', 40, LUA], ['songsinh', 40, NGOC], ['guong', 16, 'step(.62, c.b) * step(c.r + .03, c.b) * step(.6, c.g) * .3'], ['daohuyet', 3, ''], ['thangat', 120, 'smoothstep(.25, .5, c.b - c.g) * step(.92, c.b) * 1.1'], ['nutu', 40, ''], ['chetchim', 3, NGOC], ['phuthuy', 3, 'step(.85, c.r) * step(c.g, .3) * step(c.b, .3) * .5'], ['bupbe', 120, 'step(.7, c.r) * step(c.g, .25) * step(.45, c.b) * 1.3'], ['thapnen', 120, LUA], ['tuongda', 120, ''], ['caibong', 3, 'smoothstep(.2, .45, c.b - c.g) * step(.6, c.b) * 1.2'], ['phongcam', 3, LUA], ['khongdau', 120, 'smoothstep(.2, .4, c.b - c.r) * step(.6, c.b) * 1.2'], ['kegaclo', 3, LUA], ['chuate', 3, LUA], ['chuate2', 3, LUA]];
const TEN = { [E.YEUTINH]: 'yeutinh', [E.DOI]: 'doi', [E.TUSI]: 'tusi', [E.LINH]: 'linhcanh', [E.CHUONG]: 'quychuong', [E.XUONG]: 'linhxuong', [E.BUPBE]: 'bupbe', [E.NUTU]: 'nutu', [E.THAPNEN]: 'thapnen', [E.TUONGDA]: 'tuongda', [E.KHONGDAU]: 'khongdau', [E.THANGAT]: 'thangat', [E.DAOHUYET]: 'daohuyet', [E.CHETCHIM]: 'chetchim', [E.CAIBONG]: 'caibong', [E.KEGACLO]: 'kegaclo', [E.PHUTHUY]: 'phuthuy', [E.PHONGCAM]: 'phongcam', [E.CHUATE]: 'chuate', [E.CHUATE2]: 'chuate2', [E.CHUOT]: 'chuot', [E.NHEN]: 'nhen', [E.BANTAY]: 'bantay', [E.GUONG]: 'guong', [E.BO]: 'bo', [E.DENLONG]: 'denlong', [E.SONGSINH]: 'songsinh' }, VUKHI = [COL.fire, COL.ice, COL.void, COL.bolt, COL.blood, COL.gold, COL.heal, COL.soul], VET = { kael: COL.fire, khongten: COL.soul, aldric: COL.gold };
// bộ tô mũi nhọn pha thêm 35% trắng, nên màu gốc phải âm mới ra đỏ hẳn
const DO_TRUM = new THREE.Color().setRGB(0.95, -0.42, -0.5);
const MAU_TRUM = { [E.CHUONG]: COL.lava, [E.DAOHUYET]: COL.ember, [E.CHETCHIM]: COL.soul, [E.PHUTHUY]: COL.blood, [E.CAIBONG]: COL.void, [E.PHONGCAM]: COL.gold, [E.KEGACLO]: COL.lava, [E.CHUATE]: COL.magenta, [E.CHUATE2]: COL.lava };
const SLOTC = COL.slot, SHADE = [C('#b8cf5a'), C('#b04048'), C('#8a4a94'), C('#6a86b8'), C('#ff8a3a'), C('#d8cbb4'), C('#b0455a'), C('#5a5896'), C('#e8c888'), C('#6f7d92'), C('#4d9a72'), C('#6440a4'), C('#8a6a4a'), C('#3e8a86'), C('#8a5ad8'), C('#a3492e'), C('#c0243c'), C('#d09a3e'), C('#97283f'), C('#ff7a2a'), C('#6a5a48'), C('#c9b890'), C('#8d8992'), C('#a9c4c8'), C('#b98a44'), C('#ffa040'), C('#8a8a92')];
const MAU_MON = MON.map((m) => m && C(m.mau));
const MAU_DAN = [COL.magenta, COL.lava, COL.soul, COL.blood, COL.gold, COL.ice], CHIEU_MAU = [COL.fire, COL.void, COL.blood, COL.soul, COL.gold, COL.soul];

/** Hỏi tên card hình bằng một khung vẽ tí hon, trước khi mở khung vẽ chính. */
function tenCard() { try { const g = document.createElement('canvas').getContext('webgl2'), d = g.getExtension('WEBGL_debug_renderer_info'), t = String(d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''); g.getExtension('WEBGL_lose_context')?.loseContext(); return t; } catch { return ''; } }

/** Nhân vật còn khoá: chỉ hiện bóng đen có viền. */
const KIN = { r: 0.045, g: 0.025, b: 0.075, chop: 0.985, vien: 0x7a62a3 };
const V3 = new THREE.Vector3(), V2 = new THREE.Vector2();
export class View {
  constructor(canvas, sound, nho = null) {
    this.sound = sound; this.nho = nho; const cham = matchMedia('(pointer: coarse)').matches; this.damHu = +nho?.get('hieuung') || (cham ? 0.5 : 0.65); this.coSo = cham ? 0.85 : 1; const cu = nho?.get('net') || '', tich = /Intel|UHD|Iris|Vega \d+ Graphics|Radeon\(TM\) Graphics|SwiftShader|llvmpipe/i.test(tenCard()), khu = !tich && !/^[23]$/.test(cu); // card tích hợp: khử răng cưa ngốn gần nửa thời gian vẽ, nên bỏ; máy khác lần trước đuối thì cũng bỏ, đổi lấy nhiều điểm ảnh hơn
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: khu, stencil: true, powerPreference: 'high-performance', alpha: false }); r.setClearColor('#0d0818'); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = true; r.sortObjects = true;
    const g = r.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'), ten = String(d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''); this.gpu = ten; this.yeu = /Intel|UHD|Iris|Mali|Adreno|PowerVR|Vega \d+ Graphics|Radeon\(TM\) Graphics|SwiftShader|llvmpipe/i.test(ten);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 120); this.scene = new THREE.Scene(); this.size = { value: new THREE.Vector2(1, 1) };
    this.q = new Quads(); this.low = new Quads(700); this.low.mesh.renderOrder = -4; this.low.mesh.material.depthTest = true; this.nguy = new Quads(420); this.nguy.mesh.renderOrder = 10; this.nguy.mesh.material.depthTest = false; this.scene.add(this.nguy.mesh); this.parts = new Particles(); this.num = new Numbers(); this.num.toiDa = cham ? 16 : 28; this.vet = new Vet(); this.scene.add(this.low.mesh, this.q.mesh, this.num.mesh, this.vet.mesh); this.phep = new Phep(this.scene, this.parts); this.quy = new QuyVuong(this.scene, this.phep, this.vet, this.size); this.linh = new LinhVat(this.scene, this.phep, this.vet, this.size); this.linh2 = this.phep.hinh = new LinhVat2(this.scene, this.phep, this.vet, this.size); this.phep.nhe = this.yeu; this.nuoc = new Nuoc(this.scene); this.phep.rung = (k) => { this.shake = Math.max(this.shake, k); }; this.phep.lop = (k, x, z, r, c, a, g) => this.low.put(k, x, 0.06, z, r, c, a, { flat: 1, rot: g, op: 0.5 }); this.phep.lop2 = (x, y, z, r, c, a) => this.q.put(F.ORB, x, y, z, r, c, a); this.phep.tieng = (n, v) => this.sound.play(n, v);
    this.eye = new THREE.Vector3(); this.look = new THREE.Vector3(); this.do = new DoVat(this.scene, this.size); this.shake = 0; this.muc = khu || tich ? +cu || 0 : +cu - 1; this.dts = []; this.xa = 1; this.reset(); addEventListener('resize', () => this.resize());
  }
  async tai(base, bao) { this.kho = new Kho(base, [...LOAI, ...LOAI_SAU].map((l) => l[2])); this.kho.uni.uView = this.size; await this.kho.tai(LOAI, bao); this.loai = this.kho.loai; for (const l of Object.values(this.loai)) this.scene.add(l.group); this.resize(); }
  /** Tải ngầm từng loài một, làm nóng ngay để lúc xuất hiện không khựng. */
  async taiMon(duong) { const tai = new THREE.TextureLoader(), lay = async (n) => { for (let i = 0; i < 4; i++) { try { return await tai.loadAsync(duong(n) + (i ? `${duong(n).includes('?') ? '&' : '?'}lai=${i}` : '')); } catch { await new Promise((ok) => setTimeout(ok, 600 * (i + 1))); } } return null; }; this.tranhMon = await Promise.all([...MON.map((m, i) => (m ? lay('mon' + i) : null))]); for (const t of this.tranhMon) if (t) this.r.initTexture(t); }
  async taiSau() { for (const L of LOAI_SAU) { try { await this.kho.tai([L]); } catch { await new Promise((ok) => setTimeout(ok, 3000)); try { await this.kho.tai([L]); } catch { continue; } } const l = this.loai[L[0]]; this.scene.add(l.group); l.begin(); const k = l.tao(); k.y = -30; k.tinh(0); l.dat(k, {}); l.end(); for (const ten of ['di', 'chay', 'di_linh']) sai(l, ten); this.r.initTexture(l.map); await this.r.compileAsync(l.group, this.cam, this.scene); l.begin(); l.end(); await new Promise((ok) => setTimeout(ok, 60)); } this.du = true; }
  /** Biên dịch trước mọi bộ tô và đưa hình lên card, để vào trận không bị khựng ở con quái đầu tiên. */
  async lamNong() { this.do.lamNong(); this.quy.lamNong(); this.linh.lamNong(); this.linh2.lamNong(); for (const r of [...this.do.kho.flat(), ...Object.values(this.do.congs)]) r.visible = true; for (const l of Object.values(this.loai)) { l.begin(); const k = l.tao(); k.y = -30; k.tinh(0); l.dat(k, {}); l.end(); for (const ten of ['di', 'chay', 'di_linh', 'chay_nhanh']) sai(l, ten); } this.q.begin(); this.q.end(); await this.r.compileAsync(this.scene, this.cam); this.r.render(this.scene, this.cam); this.do.bat(); this.do.xong(); }
  reset() { this.bo = null; this.vet?.xoa(); this.phep?.xoa(); this.linh?.xoa(); this.quas = new Map(); this.rongs = new Map(); this.ruong = new Map(); this.cong = null; this.foes = new Map(); this.heroes = new Map(); this.corpses = []; this.shots = new Map(); this.bolts = new Map(); this.drops = new Map(); this.nen = new Map(); this.ngung = 0; for (const m of this.hinhMon || []) m.visible = false; this.temp = []; this.toi = 0; this.den_ = 0; this.nuoc?.xoa(); this.parts.list.length = 0; this.num.list.length = 0; }
  arena(obstacles, seed, khu = 0) {
    if (this.stage) { this.scene.remove(this.stage); this.stage.userData.bake.dispose(); this.stage.traverse((o) => { o.geometry?.dispose(); if (o.material) { for (const u of Object.values(o.material.uniforms || {})) u.value?.isTexture && u.value.dispose(); o.material.dispose(); } }); }
    this.stage = buildArena(obstacles, seed, this.size, this.r, khu); this.scene.add(this.stage); this.reset();
  }
  resize() {
    const w = innerWidth, h = innerHeight, want = Math.min(devicePixelRatio || 1, 2), cap = (this.yeu ? 2.3e6 : 4.2e6) * [1, 0.78, 0.6, 0.45][this.muc], dpr = Math.min(want, Math.sqrt(cap / (w * h)));
    this.r.setPixelRatio(Math.max(0.6, dpr)); this.r.setSize(w, h, false); this.tall = Math.max(11, Math.min(19, (11.6 + 2.6 * Math.min(1, Math.max(0, (Math.min(w, h) - 420) / 380))) * Math.max(1, 0.86 * h / w * 1.25))); this.khung(); this.size.value.set(w / 2, h / 2); if (this.kho) this.kho.uni.uInk.value = Math.max(1, Math.min(1.7, h / 640));
  }
  /** Chỗ người chơi đứng trên màn hình (điểm ảnh) và số điểm ảnh một mét, cho màn đèn tắt. */
  cho(slot) { const h = this.hero(slot); if (!h) return null; V3.set(h.x, 0.8, h.z).project(this.cam); return [(V3.x + 1) / 2 * innerWidth, (1 - V3.y) / 2 * innerHeight, innerHeight / this.span]; }
  /** Điểm ngay trên đầu một người chơi, tính bằng điểm ảnh trên màn hình; null nếu ra ngoài khung hình. */
  dau(slot) { const h = this.hero(slot), l = h && this.loai[h.ten]; if (!l) return null; V3.set(h.x, h.down ? 1.45 : l.head.cao * TAM * (h.quy ? 0.72 : 1) + (h.dongQ > 0.03 ? 0.75 : 0.3), h.z).project(this.cam); return Math.abs(V3.x) > 1.05 || Math.abs(V3.y) > 1.05 ? null : [(V3.x + 1) / 2 * innerWidth, (1 - V3.y) / 2 * innerHeight]; }
  khung() { const t = this.tall * this.xa, w = t * innerWidth / innerHeight; this.span = t; Object.assign(this.cam, { left: -w / 2, right: w / 2, top: t / 2, bottom: -t / 2 }); this.cam.updateProjectionMatrix(); }
  /** Nửa bề ngang và nửa bề sâu của phần sân đang nhìn thấy, mét. */
  get thayDuoc() { return [this.tall * innerWidth / innerHeight / 2, this.tall / 2 / Math.sin(PITCH)]; }
  /** Máy không theo kịp: giảm bớt số điểm ảnh từng nấc nhỏ. Lấy trung vị để một lần khựng lẻ không làm mờ hình. */
  watch(dt) { if (dt > 0.3 || document.hidden) return; const d = this.dts; d.push(dt); if (d.length < 90) return; const m = [...d].sort((a, b) => a - b)[45]; d.length = 0; this.fps = 1 / m; if (this.thoi) return; if (this.truoc) { const t = this.truoc; if (++t.n < 2) return; this.truoc = null; if (m > t.m * 0.93) { this.dat(t.muc); this.thoi = true; return; } } // hạ nét mà không nhanh hơn: màn hình vốn vẽ chậm, trả lại độ nét
    this.cham = m > 1 / 48 ? (this.cham || 0) + 1 : 0; if (this.cham >= 2 && this.muc < 3) { this.truoc = { m, muc: this.muc, n: 0 }; this.dat(this.muc + 1); } }
  /** Mức nét 0 (cao nhất) tới 3; nhớ lại cho lần chơi sau. */
  dat(m) { this.muc = m; this.cham = 0; this.nho?.set('net', String(m)); this.resize(); }

  // ---------------------------------------------------------------- sự kiện
  hero(slot) { return this.heroes.get(slot); }
  events(list, S) {
    for (const [t, a, x, z, b, c, d] of list) switch (t) {
      case EV.SWING: { const h = this.hero(a); if (!h) break; h.aim = b; raDon(h, h.ten, c === 4 ? 3 : c === 5 ? 1 : c); h.vetT = 0.42; const ph = this.phep; if (c < 2) ph.chem(h, b, d, c); else if (c === 5) { ph.chemLua(h, b, d); if (a === S.slot) this.shake = Math.max(this.shake, 0.2); } else if (c === 3) ph.hai(h, b, d); else if (c === 4) ph.daiKiem(h, b, d); this.sound.play(c === 5 || c === 4 ? 'chemto' : c === 3 ? 'hai' : 'swing', a === S.slot ? 1 : 0.4); break; }
      case EV.CAST: { const h = this.hero(a); if (h) { h.aim = b; raDon(h, h.ten, 10); } break; }
      case EV.CALL: if (b) this.phep.honNo(x, z, b); else this.phep.goi(x, z); break;
      case EV.ROI: if (a === 2) this.phep.bua(x, z, b, c); else this.phep.thanhKiem(x, z, b, c); break;
      case EV.DONG: { const id = a; this.phep.dong(() => { const f = this.foes.get(id); return f && { x: f.x, z: f.z, beo: ENEMIES[f.type].r / 0.42 }; }, b); this.sound.play('bang', 0.5); break; }
      case EV.CHAY: { const id = a; this.phep.chay(() => this.foes.get(id), b); break; }
      case EV.BANG: this.phep.bangNo(null, x, z, b); this.sound.play('bang', 1); break;
      case EV.GAT: this.phep.gat(x, z, b, c); break;
      case EV.MAT: { const h = this.hero(a); if (!h) break; const k = Math.floor(c / 20 + 0.001), L = c - k * 20; if (c < 1) this.sound.play('mat', a === S.slot ? 1 : 0.4); else if (a === S.slot) this.shake = Math.max(this.shake, 0.14); this.linh.chieuMat(h, b, k, c < 1 ? 0 : L, d); break; }
      case EV.KHIEN: { const h = this.hero(a); if (!h) break; h.khien = Object.assign(h.khien || { m: 0, gam: 0 }, { n: b, quy: c > 0.5 }); if (d < -0.5) { h.khien.huc = 1; this.phep.huc(x, z); } if (d > 0.5) { h.khien.gam = 1; this.pha = { x, z, r: c > 0.5 ? 4.5 : 3.1, t: time.value }; if (c < 0.5) this.linh.vo(h, 2.6); this.sound.play(c > 0.5 ? 'gam' : 'khien', a === S.slot ? 1 : 0.5); } break; }
      case EV.DAM: { const h = this.hero(a); if (h?.khien) this.quy.danh(h, x, z, c, d); this.phep.dam(x, z, b, c, d); break; }
      case EV.TRONG: { const h = this.hero(a); if (h) this.linh.danhTrong(h, c > 0.5); } this.phep.trong(x, z, b, c > 0.5); this.sound.play('trong', c > 0.5 ? 1 : 0.7); if (a === S.slot) this.shake = Math.max(this.shake, c > 0.5 ? 0.35 : 0.14); break;
      case EV.BENH: { const i = a; this.phep.benh(() => this.foes.get(i), d, Math.hypot(x - b, z - c) > 0.3 ? { x, z } : null, [...this.heroes.values()].some((h) => Math.hypot(h.x - x, h.z - z) < 0.7)); this.sound.play('benh', 0.4); break; }
      case EV.DAULAU: { const n = Math.floor(d / 10 + 0.001); this.linh.nay(a, x, z, b, c, d - n * 10, n); break; }
      case EV.RONG: { let o = this.rongs.get(a); if (!o) { this.rongs.set(a, o = { x, z, a: b, t: 0, co: d }); this.phep.rongDat(x, z, d); this.sound.play('rong', 1); } o.dx = x; o.dz = z; o.da = b; o.con = Math.min(c, 0.3); o.het = c < 0.12; break; }
      case EV.BAYQUA: { const o = this.quas.get(a) || { x, z, t: 0 }; Object.assign(o, { dx: x, dz: z, r: b, con: Math.min(c, 0.5) }); this.quas.set(a, o); if (!o.keu) { o.keu = 1; this.sound.play('qua_', 1); } break; }
      case EV.HURT_E: {
        const f = this.foes.get(a); if (f) { f.flash = 1; f.gv += (Math.sin(f.id * 7 + this.simTime * 9) > 0 ? 1 : -1) * (ENEMIES[f.type].boss ? 1.6 : 6.5); }
        const y = f && ENEMIES[f.type].boss ? 2 : 0.95; if (!this.deMinh(x, y + 0.7, z, S)) this.num.don(a, x, y + 0.7, z, Math.max(1, Math.round(b * 100)), c, c ? COL.gold : COL.white, (c ? 0.27 : 0.19) * this.coSo); this.sound.play('hit', c ? 1 : 0.7);
        for (let i = 0; i < 4; i++) this.parts.add({ kind: F.SPARK, x, y: y - 0.2, z, vx: (Math.random() - 0.5) * 7, vz: (Math.random() - 0.5) * 7, vy: Math.random() * 3, g: 8, size: 0.09, col: COL.ember, life: 0.26, stretch: 3 });
        this.temp.push({ k: 'star', x, z, y: y - 0.1, t: 0, life: 0.13, size: c ? 0.75 : 0.48 }); break;
      }
      case EV.KILL: {
        const f = this.foes.get(a); this.foes.delete(a); if (!f) break; this.sound.play('kill'); const big = !!ENEMIES[f.type].boss;
        this.corpses.push({ ...f, x, z, y: f.y || 0, vx: Math.max(-9, Math.min(9, b)) * 0.8, vz: Math.max(-9, Math.min(9, c)) * 0.8, vy: big ? 0 : 2.2, t: 0, life: big ? 3 : 1.15, spin: Math.sign(b * RIGHT.x + c * RIGHT.z) || 1 });
        this.parts.burst(big ? 46 : 7, { kind: F.PUFF, x, y: 0.8, z, col: SHADE[f.type] || COL.dust, size: big ? 0.5 : 0.24, grow: 0.35, life: big ? 1.4 : 0.6, g: -0.6, drag: 3, op: 1 }, big ? 5 : 2.2, 1.6); this.parts.burst(big ? 60 : 8, { x, y: 0.9, z, col: COL.ember, size: 0.08, life: 0.7, g: 3, stretch: 1.8 }, big ? 9 : 4.5, 4); if (big) this.shake = 1; break;
      }
      case EV.HURT_P: { const h = this.hero(a); if (h) { h.flash = 1; h.giat = 1; } this.num.add(x, 2.3, z, b < 1 ? 1 : Math.round(b), COL.red, 0.27); this.parts.burst(9, { kind: F.SPARK, x, y: 1.1, z, col: COL.blood, size: 0.11, life: 0.5, g: 12, op: 1, stretch: 1.5 }, 4, 3.5); if (a === S.slot) { this.shake = Math.max(this.shake, 0.4); this.onHurt?.(); } this.sound.play('hurt', a === S.slot ? 1 : 0.4); break; }
      case EV.DROP: this.drops.set(a, { x, z, kind: b, t: 0, y: 0, seed: a }); break;
      case EV.NEN: { if (b) { this.nen.set(a, 0); break; } this.nen.delete(a); this.sound.play('vo'); this.parts.burst(16, { x, y: 0.6, z, col: COL.soul, size: 0.12, life: 0.6, g: 5, stretch: 2 }, 4.5, 4); this.parts.burst(7, { kind: F.SHARD, x, y: 0.3, z, col: COL.dust, size: 0.12, life: 0.8, g: 14, op: 1, spin: 9 }, 3, 4); this.temp.push({ k: 'shock', x, z, r: 1.3, t: 0, life: 0.3, col: COL.soul }); break; }
      case EV.MON: { const k = Math.round(b), m = MAU_MON[k]; if (a === S.slot) this.onMon?.(k); this.temp.push({ k: 'pillar', slot: a, t: 0, life: 0.7, col: m });
        if (k === 2) { this.sound.play('qua', 0.7); for (const r of [13, 9, 5]) this.temp.push({ k: 'hut', slot: a, r, t: -(13 - r) * 0.03, life: 0.5, col: m }); }
        else if (k === 3) { this.sound.play('bell', 1.6); this.shake = 1; this.temp.push({ k: 'shock', x, z, r: 17, t: 0, life: 0.75, col: m }, { k: 'shock', x, z, r: 11, t: -0.12, life: 0.6, col: COL.white }, { k: 'loe', x, z, r: 14, t: 0, life: 0.45, col: m }); }
        else if (k === 4) { this.sound.play('ngung'); this.ngung = c; this.ngungDai = c; this.temp.push({ k: 'shock', x, z, r: 15, t: 0, life: 0.8, col: m }); }
        else if (k === 5) { this.sound.play('chieu'); const h = this.hero(a); if (h) h.lua = c; } break; }
      case EV.TAKE: { const p = this.drops.get(a); if (p) { p.to = Math.round(b); p.v = 4; } break; }
      case EV.SHOT: this.shots.set(a, { x, z, vx: b, vz: c, kind: Math.round(d), t: 0 }); this.sound.play('shot', d < 0.5 ? 1 : 0.6); break;
      case EV.SHOT_END: { const s = this.shots.get(a); if (s) { this.shots.delete(a); const P = this.pha; if (P && time.value - P.t < 0.2 && Math.hypot(s.x - P.x, s.z - P.z) < P.r) this.phep.voDan(s.x, s.z, MAU_DAN[s.kind] || COL.lava); this.parts.burst(4, { x: s.x, y: 0.9, z: s.z, col: MAU_DAN[s.kind] || COL.lava, size: 0.09, life: 0.3, g: 3 }, 3, 2); } break; }
      case EV.BOLT: { const P = S.last?.players?.find((q) => q.slot === c), f = bayNhanh(P?.nhip || 1), A = P?.tam || 1; this.bolts.set(a, { x, z, a: b, t: 0, slot: c, kind: d, f, A, vong: VONG_VE * A / f }); } this.sound.play(d ? 'shot' : 'bolt', d ? 0.5 : 0.8); break;
      case EV.BOLT_END: { this.bolts.delete(a); const m = b === 1 || b === 9 || b === 10 ? COL.blood : b === 8 ? COL.fire : b === 4 || b === 7 ? COL.ice : b === 5 ? COL.bolt : COL.void; this.parts.burst(b === 7 ? 2 : 5, { x, y: 1, z, col: m, size: 0.1, life: 0.3, g: 2, stretch: 2 }, 3.4, 2); if (b === 4) { this.phep.them(0.3, (u) => this.phep.cao.put(2, x, 0.95, z, 0.9 * out(u), M.bang, 1, { q: u, w: 0.5, op: 0 })); this.sound.play('bang', 0.35); } else if (!b) this.phep.them(0.28, (u) => this.phep.cao.put(11, x, 1, z, 0.95 * (1 - out(u) * 0.8), M.toi, 1, { q: 0.4 + u * 0.5, w: 3, seed: -1, op: 0.4 })); break; }
      case EV.BURST: this.temp.push({ k: 'shock', x, z, r: b * 0.8, t: 0, life: 0.26, col: COL.void }); break;
      case EV.ZAP: this.phep.set(x, z, b, c, a); if (!a) this.sound.play('zap'); break;
      case EV.RING: if (a === 9999) { this.sound.play('organ', 1); break; } this.temp.push({ k: 'ring', x, z, r: 1, v: b, max: c, g: d, t: 0, life: (c - 1) / b }); this.sound.play('bell'); this.shake = Math.max(this.shake, 0.3); break;
      case EV.KHE: this.temp.push({ k: 'khe', x, z, a: b, cho: c, t: 0, life: c + (d || 3) * 0.42 + 0.35 }); this.sound.play('warn'); break;
      case EV.WARN: this.temp.push({ k: 'warn', x, z, r: b, t: 0, life: c }); this.sound.play('warn'); break;
      case EV.LINE: this.temp.push({ k: 'line', x, z, a: b, len: c, w: a / 100 || 1.4, t: 0, life: d }); this.sound.play('warn'); break;
      case EV.SLAM: this.shake = Math.max(this.shake, a ? 0.2 : 0.6); this.sound.play('slam', a ? 0.4 : 1); if (a) { this.temp.push({ k: 'shock', x, z, r: b, t: 0, life: 0.35 }); this.parts.burst(7, { kind: F.PUFF, x, y: 0.2, z, col: COL.dust, size: 0.25, grow: 0.5, life: 0.6, g: -0.4, drag: 3.5, op: 1 }, b * 2, 1); break; } this.temp.push({ k: 'shock', x, z, r: b, t: 0, life: 0.45 }); this.parts.burst(24, { kind: F.PUFF, x, y: 0.2, z, col: COL.dust, size: 0.4, grow: 0.7, life: 0.8, g: -0.4, drag: 3.5, op: 1 }, b * 2.4, 1); this.parts.burst(14, { kind: F.SHARD, x, y: 0.2, z, col: COL.dust, size: 0.16, life: 0.9, g: 14, op: 1, spin: 9 }, b * 2, 7); break;
      case EV.ZONE: if (d === 2) this.phep.datThanh(x, z, b, c); else this.phep.vung(x, z, b, c, d === 1); if (!d) this.sound.play('lua', 1); break;
      case EV.SPIKE: this.phep.gai(x, z, b, c); break;
      case EV.METEOR: this.phep.thach(x, z, b, c, (this.luotThach = (this.luotThach || 0) + 1) % 2 === 0); break;
      case EV.FUSE: this.sound.play('win'); { const h = this.hero(a); if (h) this.phep.ghep(h); } this.parts.burst(26, { x, y: 0.4, z, col: COL.gold, size: 0.12, life: 0.9, g: 2, stretch: 2 }, 6, 5); this.shake = Math.max(this.shake, 0.5); if (a === S.slot) this.onFuse?.(b); break;
      case EV.CHIEU: { const h = this.hero(a), nv = Math.round(b), m = CHIEU_MAU[nv]; if (h) { h.aim = h.yaw; raDon(h, h.ten, nv === 0 || nv === 4 ? 2 : nv === 5 ? 3 : 10); h.vetT = 0.5; } this.sound.play('chieu', a === S.slot ? 1 : 0.5); this.phep.them(0.4, (u) => this.phep.dat(2, x, z, 1.9 * out(u), m, 1, { q: u, w: 0.5, op: 0.1 })); const ph = this.phep;
        if (h) { if (nv === 0) ph.kaelThu(h, c, d); else if (nv === 2) ph.trang(h, c, d); else if (nv === 3) ph.goiHon(x, z, c, d); else if (nv === 4) ph.vongThanh(x, z, c, d); else if (nv === 5) ph.gioGat(h, c, d); } if (a === S.slot) this.shake = Math.max(this.shake, 0.25); break; }
      case EV.CHIEU_NO: { const nv = Math.round(b), ph = this.phep; if (nv === 101) { ph.gieng(x, z, c, d || 1.8); break; } if (nv === 0) ph.kaelNo(x, z, c); else if (nv === 1) ph.giengNo(x, z, c); else if (nv === 3) ph.theMang(x, z, c); else if (nv === 5) { const h = this.hero(a); if (h) { ph.nhatGat(h, c); raDon(h, h.ten, 3); h.vetT = 0.4; } this.sound.play('hai', 1); } this.shake = Math.max(this.shake, (a === S.slot ? 1 : 0.5) * (nv === 0 ? 0.85 : 0.6)); this.sound.play('slam', 0.9); break; }
      case EV.DAU: { const id = a; this.phep.dauMoi(() => this.foes.get(id), b); break; }
      case EV.TEN_MAU: this.phep.tenMau(x, z, b); break;
      case EV.TIA: this.temp.push({ k: 'tia', x, z, a: b, len: c, w: a / 100, t: 0, life: 0.38 }); this.shake = Math.max(this.shake, 0.22); this.sound.play('zap', 0.8); break;
      case EV.HO: this.temp.push({ k: 'ho', x, z, r: b, kind: a, cho: d, t: 0, life: c, seed: x * 7 + z * 3 }); break;
      case EV.AN: if (a) { this.toi = 0; this.shake = 0.9; this.sound.play('slam'); this.temp.push({ k: 'shock', x, z, r: 16, t: 0, life: 0.7, col: COL.blood }); this.onLoe?.(); } else { this.toi = c; this.temp.push({ k: 'an', x, z, r: b, t: 0, life: c }); this.sound.play('warn'); } break;
      case EV.LO: this.temp.push({ k: 'lo', x, z, r: b, cho: d, t: 0, life: c }); this.sound.play('roar'); break;
      case EV.KEO: this.temp.push({ k: 'xich', x, z, a: b, len: c, t: 0, life: 0.45 }); this.sound.play('swing'); break;
      case EV.HOA: this.shake = 1; this.sound.play('roar'); this.temp.push({ k: 'shock', x, z, r: 9, t: 0, life: 1.1, col: COL.lava }, { k: 'shock', x, z, r: 6, t: -0.35, life: 0.9, col: COL.blood }); this.parts.burst(60, { x, y: 0.6, z, col: COL.lava, size: 0.16, life: 1.3, g: 1, stretch: 2 }, 8, 7); this.shots.clear(); this.onHoa?.(); break;
      case EV.BLOCK: { const h = this.hero(a); if (h) { this.temp.push({ k: 'star', x: h.x, z: h.z, y: 1.1, t: 0, life: 0.2, size: 1 }); this.parts.burst(8, { x: h.x, y: 1, z: h.z, col: COL.ember, size: 0.1, life: 0.35, g: 5, stretch: 3 }, 6, 3); this.sound.play('hit', 1); } break; }
      case EV.KHU: this.onKhu?.(a); break;
      case EV.RUONG: this.ruong.set(a, { x, z, dac: b, t: 0, mo: -1 }); break;
      case EV.RUONG_MO: { const r = this.ruong.get(a); if (r) r.mo = 0; this.sound.play('ruong', b ? 1 : 0.8); break; }
      case EV.CONG: this.cong = { khu: Math.min(3, Math.max(1, a)), x, z, t: 0 }; this.sound.play('cong'); break;
      case EV.QUA: this.sound.play('qua'); if (this.cong) this.cong.qua = 0; this.temp.push({ k: 'shock', x, z, r: 3.4, t: 0, life: 0.6, col: this.cong ? this.do.cong(this.cong.khu).userData.mau : COL.void }); this.onQua?.(); break;
      case EV.DO: this.temp.push({ k: 'pillar', slot: a, t: 0, life: 0.8, col: COL.gold }); this.parts.burst(12, { x, y: 1.4, z, col: COL.gold, size: 0.09, life: 0.6, g: 4 }, 2.4, 3); this.sound.play('take', 1); if (a === S.slot) this.onDo?.(Math.round(b)); break;
      case EV.XAC: this.phep.noXac(x, z, b); break;
      case EV.V5: {
        if (a === 1) { const h = this.hero(Math.round(c)); if (h) { h.vanhBung = b; h.vanhMax = b; } this.phep.v5(1, x, z, 3.6); }
        else this.phep.v5(a, x, z, b, c);
        break;
      }
      case EV.PHAN: { const f = this.foes.get(a); if (f) f.flash = 0.6; this.temp.push({ k: 'star', x, z, y: 1.05, t: 0, life: 0.22, size: 0.95 }); this.parts.burst(8, { x, y: 1.05, z, col: COL.ice, size: 0.09, life: 0.4, g: 3, stretch: 2.4 }, 5, 3); this.sound.play('zap', 0.5); break; }
      case EV.HON: this.num.add(x, 2.3, z, '+' + Math.round(b), COL.soul, 0.24); this.parts.burst(10, { x, y: 1, z, col: COL.soul, size: 0.1, life: 0.6, g: 2 }, 2.6, 3); this.sound.play('take', 1); break;
      case EV.LEVEL: this.sound.play('level'); for (const h of this.heroes.values()) this.temp.push({ k: 'pillar', slot: h.slot, t: 0, life: 0.9 }); break;
      case EV.HEAL: { this.num.add(x, 2.2, z, '+' + Math.round(b), COL.heal, 0.22); this.sound.play('heal'); break; }
      case EV.DOWN: this.sound.play('down'); break;
      case EV.REVIVE: this.sound.play('heal'); this.temp.push({ k: 'pillar', slot: a, t: 0, life: 0.9 }); break;
      case EV.BOSS: this.sound.play('roar'); this.shake = 0.8; this.onBoss?.(a); break;
      case EV.WAVE: this.sound.play('wave'); this.cong = null; this.onWave?.(a); break;
      case EV.TRIEU: if (!a) this.sound.play('trieu'); this.nuoc.bao(a, x, z, b, c, d); break;
      case EV.DENTAT: this.den_ = b; this.sound.play('warn'); break;
      case EV.CLEAR: this.nuoc.rut(); this.den_ = Math.min(this.den_, 0.3); this.onClear?.(a); break;
    }
  }

  // ---------------------------------------------------------------- mỗi khung hình
  draw(dt, S) {
    time.value += dt; this.watch(dt); if (S?.last) this.xaMuon = 1; if (Math.abs((this.xaMuon || 1) - this.xa) > 0.002) { this.xa += ((this.xaMuon || 1) - this.xa) * (1 - Math.exp(-dt * 3.2)); this.khung(); } const T = time.value, { q, low } = this; q.begin(); low.begin(); this.nguy.begin(); this.phep.begin(); this.quy.begin(); this.linh.begin(); this.linh2.begin(); this.vet.begin(dt); for (const c of Object.values(this.loai)) c.begin();
    if (S?.last) {
      const { a, b, k } = S.frame(), frozen = S.last.phase === 2 || S.last.phase === 6 || S.paused, st = frozen ? 0 : dt; this.simTime = mix(a.time, b.time, k);
      this.den = []; this.people(S, a, b, k, st, dt); this.bo = null; this.enemies(a, b, k, st); this.things(st, S); this.doVat(st, S); this.nuoc.buoc(st, T, this.phep); this.den_ = Math.max(0, this.den_ - st); this.effects(st); this.phep.ve(st);
      const me = this.hero(S.slot); if (me) { this.lx = mix(this.lx || 0, me.vx || 0, 1 - Math.exp(-dt * 3)); this.lz = mix(this.lz || 0, me.vz || 0, 1 - Math.exp(-dt * 3)); this.look.x = me.x + this.lx * 0.14; this.look.z = me.z + this.lz * 0.14; if (!this.framed) { this.eye.copy(this.look); this.framed = true; } }
    } else { this.do.bat(); this.do.xong(); this.trinhDien(dt, T); }
    if (this.stage) {
      for (const [i, w] of this.stage.userData.wicks.entries()) q.put(F.FLAME, w[0], w[1] + 0.12, w[2], 0.15, COL.fire, 1, { seed: i * 3.1, op: 0.6 });
      if (Math.random() < dt * 5) for (const p of this.stage.userData.pools) if (Math.random() < 0.3) this.parts.add({ x: p.x + (Math.random() - 0.5) * p.hw * 2, y: 0, z: p.z + (Math.random() - 0.5) * p.hd * 2, vy: 1.2, g: -0.5, life: 1.8, size: 0.05, col: p.kind === 'fire' ? COL.lava : COL.soul, drag: 0 });
      const near = this.stage.userData.near; let i = 0; for (const h of this.heroes.values()) if (i < 4) near[i++].set(h.x, h.z, 1, 0); for (; i < 4; i++) near[i].z = 0;
    }
    if (this.toi > 0) this.toi = Math.max(0, this.toi - dt); this.parts.step(dt, q); this.num.step(dt); q.end(); low.end(); this.nguy.end(); this.phep.end(); this.quy.end(); this.linh.end(); this.linh2.end(); this.vet.end(); for (const c of Object.values(this.loai)) c.end();
    this.eye.lerp(this.look, 1 - Math.exp(-dt * 14)); this.shake = Math.max(0, this.shake - dt * 2.2); const j = this.shake ** 2 * 0.4, ex = this.eye.x + Math.sin(T * 71) * j, ez = this.eye.z + Math.cos(T * 83) * j, D = 50;
    const gp = S?.last ? 1 : Math.min(1, Math.max(0, (this.xa - 0.3) / 0.6)), P = 0.23 + (PITCH - 0.23) * gp; this.cam.position.set(ex + Math.sin(YAW) * Math.cos(P) * D, 0.8 + Math.sin(P) * D, ez + Math.cos(YAW) * Math.cos(P) * D); // màn chọn: hạ máy quay nhìn ngang người
    this.cam.lookAt(ex, 0.8, ez); this.kho.uni.uInk.value = Math.max(1, Math.min(1.9, innerHeight / 560)) * (1 + 0.75 * (1 - gp)) * Math.min(1.5, this.r.getPixelRatio()); // nét mực theo cỡ nhân vật trên màn hình
    this.chuaCho(S); this.r.render(this.scene, this.cam); this.tamGiac = this.r.info.render.triangles; this.luotVe = this.r.info.render.calls;
  }

  /** Dời khoảng trống theo nhân vật của mình, và đặt độ đậm chung của hiệu ứng. */
  chuaCho(S) {
    const h = S?.last && this.hero(S.slot), m = CHUA.uMe.value, B = S?.last && this.bo, n = CHUA.uBo.value; n.set(-1e5, -1e5, 1, 1);
    if (B) { const g = this.r.getDrawingBufferSize(V2); this.cam.updateMatrixWorld(); V3.set(B.x, B.H * 0.5, B.z).project(this.cam); n.set((V3.x + 1) / 2 * g.x, (V3.y + 1) / 2 * g.y, g.y / this.span * B.H * 0.72, 0.28); }
    if (!h) { m.set(-1e5, -1e5, 1, 1); CHUA.uDam.value = 1; return; }
    const g = this.r.getDrawingBufferSize(V2); this.cam.updateMatrixWorld(); V3.set(h.x, 0.85, h.z).project(this.cam); m.set((V3.x + 1) / 2 * g.x, (V3.y + 1) / 2 * g.y, g.y / this.span * 1.75, 0.16); CHUA.uDam.value = this.damHu * [1, 0.88, 0.8, 0.74][Math.min(3, this.heroes.size - 1)] || 1;
  }
  /** Chữ đặt ở đây có đè lên người của mình trên màn hình không. */
  deMinh(x, y, z, S) { const h = this.hero(S.slot); if (!h) return false; const dx = x - h.x, dz = z - h.z, cao = y * Math.cos(PITCH) - (dx * TOWARD.x + dz * TOWARD.z) * Math.sin(PITCH); return Math.abs(dx * RIGHT.x + dz * RIGHT.z) < 0.85 && cao > -0.9 && cao < 2.2; }
  /** Độ đậm hiệu ứng 0,2 tới 1. Chưa chỉnh lần nào thì điện thoại để nhạt hơn vì màn hình nhỏ. */
  datHu(k) { this.damHu = Math.max(0.2, Math.min(1, k)); this.nho?.set('hieuung', String(this.damHu)); }

  /** Ánh sáng quanh một điểm: gộp nến và hồ gần đó thành một màu và một hướng. */
  soi(x, z, o) { const L = this.stage?.userData.den; o[0] = o[1] = o[2] = o[3] = o[4] = 0; if (!L) return o; for (const l of L) { const dx = l.x - x, dz = l.z - z, d = Math.hypot(dx, dz), k = 1 - d / (l.r * 1.25); if (k <= 0) continue; const w = k * k * (l.s * 2.3); o[0] += l.c.r * w; o[1] += l.c.g * w; o[2] += l.c.b * w; o[3] += dx / (d + 0.3) * w; o[4] += dz / (d + 0.3) * w; } const m = Math.hypot(o[3], o[4]) || 1; o[3] /= m; o[4] /= m; return o; }

  /** Màn đầu: nhân vật đang chọn đứng giữa sân, thỉnh thoảng múa một đòn. */
  trinhDien(dt, T) {
    this.simTime = T; const ten = HEROES[this.chon || 0].id, l = this.loai[ten]; l.net(true); let h = this.mau; if (!h || h.ten !== ten) h = this.mau = { slot: 0, ten, roi: l.tao(), yaw: YAW + 0.35, cho: 1.6, side: 0, den: new Float32Array(5) };
    h.cho -= dt; if (h.cho < 0) { h.cho = 3.4; h.aim = YAW + 0.35; h.side ^= 1; raDon(h, ten, ten === 'aldric' ? 2 : ten === 'khongten' ? 3 : ten === 'kael' ? h.side : 10); h.vetT = 0.42; }
    dienNguoi(h, { x: 0, z: 0, vx: 0, vz: 0, face: YAW + 0.35, down: false }, l, dt, T); l.dat(h.roi, this.kin ? KIN : { sang: 1.1, den: this.soi(0, 0, h.den) }); if (!this.kin) this.luoi(h, l, dt); this.low.put(F.AURA, 0, 0.04, 0, 0.62, SLOTC[0], 0.8, { flat: 1, op: 0.3 });
    const ngang = innerWidth > innerHeight; this.xaMuon = ngang ? (this.giua ? 0.33 : 0.27) : 0.4; const w = this.span * innerWidth / innerHeight; this.look.set(0, 0, 0).addScaledVector(RIGHT, ngang && !this.giua ? w * 0.22 : 0).addScaledVector(TOWARD, ngang ? this.span * (this.giua ? 0.62 : 0.12) : this.span * 0.5); this.eye.lerp(this.look, 1 - Math.exp(-dt * 6));
  }
  /** Vệt sáng bám đúng đường đi của lưỡi vũ khí. */
  luoi(h, l, dt) { h.vetT = Math.max(0, (h.vetT || 0) - dt); const v = l.head.vukhi.vukhi; if (!v || !VET[h.ten]) return; const a = h.roi.diem(v.xuong, ...v.mui), b = h.roi.diem(v.xuong, ...v.nam.map((n, i) => n + (v.mui[i] - n) * 0.45)); this.vet.them(h.slot, a, b, VET[h.ten], h.vetT > 0 && h.roi.tren ? 1 : 0); }

  people(S, a, b, k, dt, real) {
    const seen = new Set(), { low, q } = this, cuu = this.cuu = dangCuu(b);
    for (const pb of b.players) {
      const pa = a.players.find((p) => p.slot === pb.slot) || pb, mine = pb.slot === S.slot, p = mine && S.me ? { ...pb, ...S.self() } : { ...pb, x: mix(pa.x, pb.x, k), z: mix(pa.z, pb.z, k), vx: mix(pa.vx, pb.vx, k), vz: mix(pa.vz, pb.vz, k) }; seen.add(pb.slot);
      const ten = (HEROES[pb.hero] || HEROES[0]).id, l = this.loai[ten]; l.net(false); let h = this.heroes.get(pb.slot); if (!h || h.ten !== ten) this.heroes.set(pb.slot, h = { slot: pb.slot, ten, roi: l.tao(), yaw: p.face, aim: p.face, flash: 0, dust: 0, den: new Float32Array(5) });
      Object.assign(h, { x: p.x, z: p.z, vx: p.vx, vz: p.vz, hp: p.hp, maxHp: p.maxHp, tt: pb.tt, down: p.down, daCuu: pb.daCuu, online: p.online }); const sp = Math.hypot(p.vx, p.vz), run = sp > 0.7 && !p.down; h.flash = Math.max(0, h.flash - dt * 6);
      p.cuu = null; if (!p.down) for (const [k, L] of cuu) if (L.includes(pb.slot)) { const N = this.hero(k)?.roi.pos; if (!N) continue; const nx = N[6], nz = N[8], a = Math.hypot(nx - p.x, nz - p.z) > 0.25 ? Math.atan2(nx - p.x, nz - p.z) : h.yaw; p.cuu = { a, x: nx - Math.sin(a) * 0.62, z: nz - Math.cos(a) * 0.62 }; break; }
      dienNguoi(h, p, l, dt, time.value); if (cuu.has(pb.slot)) this.anhCuu(h, pb.revive, dt); const blink = p.safe && !p.down ? 0.8 + 0.2 * Math.sin(time.value * 40) : 1; const o = h.o ||= {}; Object.assign(o, { ma: SLOTC[pb.slot].getHex(THREE.LinearSRGBColorSpace), sang: 1.1 * (p.online ? blink : 0.5), r: 1, g: 0.35, b: 0.3, chop: h.flash * 0.75, vien: 0x160f20, den: this.soi(p.x, p.z, h.den) }); if (h.tt || h.ttM) this.phep.trangThai(h, pb.tt, o, dt, time.value); l.dat(h.roi, o); this.luoi(h, l, dt);
      if (run) { h.dust -= dt; if (h.dust <= 0) { h.dust = 0.19; this.parts.add({ kind: F.PUFF, x: p.x, y: 0.06, z: p.z, vx: -p.vx * 0.12, vz: -p.vz * 0.12, vy: 0.35, g: -0.2, size: 0.08, grow: 0.28, life: 0.4, col: COL.dust, op: 1, alpha: 0.5 }); } }
      if (h.lua > 0) { // luồng lửa rồng: lõi sáng dài, lửa cuộn toả rộng dần ra xa
        h.lua -= dt; h.luaT = Math.min(1, (h.luaT || 0) + dt * 3.5); const a0 = h.luaA = h.luaA === undefined ? p.face : h.luaA + angDiff(h.luaA, p.face) * Math.min(1, dt * 12), k = h.luaT * Math.min(1, h.lua * 4), sx = Math.sin(a0), sz = Math.cos(a0), L = LUA_XA * k, ph = this.phep;
        for (let n = Math.floor(dt * 80 + Math.random()); n > 0; n--) { const a = a0 + (Math.random() - 0.5) * 0.5, v = (15 + Math.random() * 5) * k; this.parts.add({ kind: F.FLAME, x: p.x + sx * 0.6, y: 0.85 + Math.random() * 0.25, z: p.z + sz * 0.6, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: 0.5, g: -0.4, drag: 1.1, life: 0.72, size: 0.24, grow: 1.35, col: COL.fire, op: 0.6 }); }
        for (const [d, w, l, c, y] of [[0.52, 1.75, 1, COL.lava, 0.8], [0.5, 1.25, 0.95, M.lua, 0.92], [0.46, 0.7, 0.86, M.set, 1.02]]) for (const g of [0, 1]) ph.cao.put(14, p.x + sx * (0.35 + L * d), y, p.z + sz * (0.35 + L * d), w * k, c, 0.9, { flat: 1, rot: a0 + Math.PI + (g ? 0.09 : -0.09), len: L * l / 2 / (w * k + 0.01), seed: w * 3 + g * 4.1, op: 0.45 });
        for (let i = 1; i <= 4; i++) { const d = L * (0.3 + i * 0.17), f = Math.floor(time.value * 11 + i * 0.4), b = ((f * 7 + i * 5) % 9) / 9 - 0.5; ph.dung(14, p.x + sx * d + sz * b * d * 0.6, 0.25, p.z + sz * d - sx * b * d * 0.6, 0.3 + d * 0.035, 1.6, M.lua, 0.85 * k, { seed: f * 1.3 + i, q: 0.1 }); } for (let i = 1; i <= 3; i++) low.put(F.GLOW, p.x + sx * L * i / 3.2, 0.05, p.z + sz * L * i / 3.2, 1 + L * i * 0.13, COL.lava, 0.6 * k, { flat: 1, op: 0 });
        h.tiengLua = (h.tiengLua || 0) - dt; if (h.tiengLua < 0) { h.tiengLua = 0.16; this.sound.play('lua', mine ? 1 : 0.4); }
      } else h.luaT = 0, h.luaA = undefined;
      // vòng dưới chân, vòng cứu đồng đội, băng luân
      if (mine && !p.down) { let n = 0; for (const f of this.foes.values()) if (!f.ally && Math.hypot(f.x - p.x, f.z - p.z) < 3.4) n++; h.dongQ = mix(h.dongQ || 0, cl((n - 3) / 6), 1 - Math.exp(-real * 5)); const d = h.dongQ; if (d > 0.03) { this.nguy.put(F.RING, p.x, 0.05, p.z, 0.66, SLOTC[p.slot], 0.95 * d, { flat: 1, w: 0.16, op: 0.7 }); this.nguy.put(F.MUI, p.x, 2.5 + Math.sin(time.value * 5) * 0.07, p.z, 0.27, SLOTC[p.slot], d, { rot: Math.PI, op: 1 }); } } // giữa đám đông: vòng chân và mũi tên trên đầu luôn nằm trên cùng
      low.put(F.AURA, p.x, 0.04, p.z, 0.58, SLOTC[p.slot], p.online ? (p.down && pb.daCuu ? 0.35 : 0.85) : 0.3, { flat: 1, op: 0.3, w: p.down && !pb.daCuu ? Math.max(0.002, pb.revive) : 0 });
      if (p.down && !pb.daCuu && p.online) low.put(F.RING, p.x, 0.055, p.z, 1.7, COL.heal, 0.55 + 0.25 * Math.sin(time.value * 5), { flat: 1, w: 0.09, op: 0.3 });
      if (h.vanhBung > 0) h.vanhBung = Math.max(0, h.vanhBung - dt);
      const bao = pb.weapons[9], v = pb.weapons[1], tam = pb.tam || 1, bung = v >= 5 && !bao && h.vanhBung > 0 ? 1 + 0.5 * Math.sin((1 - h.vanhBung / (h.vanhMax || 1.8)) * Math.PI) : 1;
      if ((v || bao) && !p.down) { const n = (bao ? 6 + bao : 1 + v) + (pb.rel?.[12] || 0), R = (bao ? 2.7 + bao * 0.1 : 2.05 + v * 0.08) * tam * bung, a0 = this.simTime * (bao ? 3.3 : 2.7) * (pb.nhip || 1); if (bao) this.linh2.bao(h, n, R, a0, time.value); else this.phep.vanh(h, n, R, a0, time.value); }
      if (h.khien) { const o = h.khien, co = pb.weapons[18] || pb.weapons[22]; o.quy = !!pb.weapons[22]; o.m = Math.max(0, Math.min(1, o.m + (co && !p.down ? dt * 3 : -dt * 4))); o.gam = Math.max(0, o.gam - dt * 1.8); if (!co && !o.m) h.khien = null; else if (o.quy) this.quy.ve(h, o, time.value, dt, p.face, p.slot); else this.linh.khien(h, o, time.value, dt); }
      if (pb.weapons[11]) { const m = h.mat ||= { a: p.face, mo: 0, gam: 0, T: [] }; if (!p.down) this.linh.mat(h, m, p.face, time.value, dt); if (m.T.some((t) => t?.con > 0) && (m.keu = (m.keu || 0) - dt) < 0) { m.keu = 0.12; this.sound.play('tia', mine ? 1 : 0.4); } } else h.mat = null;
      if (pb.weapons[2] && !p.down) q.put(F.ORB, p.x - RIGHT.x * 0.45, 1.95 + Math.sin(time.value * 2.4) * 0.08, p.z - RIGHT.z * 0.45, 0.17, COL.void, 0.9, {});
    }
    for (const s of this.heroes.keys()) if (!seen.has(s)) this.heroes.delete(s); void real;
  }

  /** Ánh sáng chữa lành trên người đang được cứu: sáng dần theo tiến độ, hạt sáng bay lên. */
  anhCuu(h, k, dt) {
    const x = h.roi.pos[6], z = h.roi.pos[8], T = time.value, nh = 0.75 + 0.25 * Math.sin(T * 7); this.low.put(F.GLOW, x, 0.05, z, 1.5 + 0.5 * k, COL.heal, (0.35 + 0.45 * k) * nh, { flat: 1, op: 0 }); this.q.put(F.GLOW, x, 0.35, z, 0.55 + 0.35 * k, COL.heal, (0.45 + 0.4 * k) * nh, { op: 0 });
    if (Math.random() < dt * (10 + 22 * k)) this.parts.add({ x: x + (Math.random() - 0.5) * 1.1, y: 0.15, z: z + (Math.random() - 0.5) * 1.1, vy: 1.3 + Math.random(), g: -0.4, drag: 0.4, life: 0.9, size: 0.08, col: COL.heal });
  }
  /** Có nằm trong khung hình không (kèm lề): con ở ngoài thì khỏi gửi cho card vẽ. */
  thay(x, z, le) { const dx = x - this.eye.x, dz = z - this.eye.z; return Math.abs(dx * RIGHT.x + dz * RIGHT.z) < this.cam.right + le && Math.abs(dx * TOWARD.x + dz * TOWARD.z) * Math.sin(PITCH) < this.cam.top + le + 1; }
  enemies(a, b, k, dt) {
    const pa = this.pa ||= new Map(), seen = new Set(), { low, q } = this, T = time.value; pa.clear(); for (const e of a.enemies) pa.set(e.id, e);
    for (const eb of b.enemies) {
      const ea = pa.get(eb.id) || eb, x = mix(ea.x, eb.x, k), z = mix(ea.z, eb.z, k), face = ea.face + angDiff(ea.face, eb.face) * k, same = ea.state === eb.state && eb.k >= ea.k, t = same ? mix(ea.k, eb.k, k) : eb.k, st = eb.state, type = eb.type, D = ENEMIES[type], l = this.loai[TEN[type]]; seen.add(eb.id);
      if (eb.ally) { // quân của người chơi có hình riêng, không dùng chung mẫu với quái
        let f = this.foes.get(eb.id); if (!f) this.foes.set(eb.id, f = { id: eb.id, type, ally: true, flash: 0, hp: 1, gv: 0 }); f.x = x; f.z = z; f.state = st; const gd = st === ST.RISE ? 'moc' : st === ST.HIT ? 'danh' : ''; if (this.thay(x, z, 3)) this.linh2[type === E.THANGAT ? 'than' : 'binh'](f, x, z, face, gd, t, T, dt); continue;
      }
      if (!l) continue; const K = D.kieu;
      let f = this.foes.get(eb.id); if (!f) { f = { id: eb.id, type, roi: l.tao(type === E.DOI ? 'chu_t' : 'dung'), yaw: face, flash: 0, g: 0, gv: 0, x, z, v: 0, co: D.boss ? 1 : 0.95 + (eb.id * 37 % 11) * 0.01, den: new Float32Array(5), ds: eb.id % 6 }; f.roi.nen.u = (eb.id * 0.37) % 1; this.foes.set(eb.id, f); this.onThay?.(type); }
      const v = dt > 0 ? Math.hypot(x - f.x, z - f.z) / Math.max(dt, 0.001) : 0; f.v = mix(f.v, Math.min(v, 14), 1 - Math.exp(-dt * 12)); f.x = x; f.z = z; f.hp = eb.hp; f.state = st; f.flash = Math.max(0, f.flash - dt * 7);
      const im = this.ngung > 0 && !D.boss, y = f.y = dienQuai(f, eb, t, x, z, face, im ? 0 : dt, im ? 0 : T, l), o = f.o ||= {}; Object.assign(o, { sang: 1.08, r: 1, g: 1, b: 1, chop: f.flash * 0.7, vien: 0x160f20 }); if (--f.ds < 0) { f.ds = 6; this.soi(x, z, f.den); } o.den = f.den; const h = l.head.cao * TAM * (f.co || 1);
      if (D.boss) this.trum(f, eb, t, o, dt);
      else if (st === ST.RISE) { if (Math.random() < dt * 14) this.parts.add({ kind: F.PUFF, x: x + (Math.random() - 0.5) * 0.7, y: 0.05, z: z + (Math.random() - 0.5) * 0.7, vy: 0.8, g: 0, size: 0.16, grow: 0.35, life: 0.5, col: COL.dark, op: 1 }); low.put(F.GLOW, x, 0.04, z, 0.85, COL.void, 0.7 * (1 - t), { flat: 1, op: 0 }); }
      else if (st === ST.WIND) { const e = out(t * 1.4); o.g = 0.2; o.b = 0.15; o.chop = Math.max(o.chop, 0.4 * e * (0.7 + 0.3 * Math.sin(T * 30)));
        if (K === 'no') { o.g = 0.35; o.b = 0.1; o.chop = Math.max(o.chop, (0.15 + 0.5 * t) * (0.5 + 0.5 * Math.sin(T * (14 + 40 * t)))); q.put(F.GLOW, x, 0.9, z, 1.3 + t, COL.lava, 0.35 + 0.5 * t, { op: 0 }); if (Math.random() < dt * 30) this.parts.add({ x: x + (Math.random() - 0.5), y: 1, z: z + (Math.random() - 0.5), vy: 3, g: 1, life: 0.6, size: 0.1, col: COL.lava }); }
        else if (K === 'dao') { o.g = o.b = 1; o.chop = f.flash * 0.7; if (Math.random() < dt * 45) this.parts.add({ kind: F.PUFF, x: x + (Math.random() - 0.5) * 1.4, y: 0.08, z: z + (Math.random() - 0.5) * 1.4, vy: 1.1 + t, g: 0.6, size: 0.2, grow: 0.5, life: 0.55, col: COL.dust, op: 1 }); }
        else if (type === E.GUONG) q.put(F.ORB, x + Math.sin(face) * 0.45, y + h * 0.55, z + Math.cos(face) * 0.45, 0.12 + 0.3 * e, COL.ice, 1);
        else if (K === 'luoi') q.put(F.ORB, x + Math.sin(face) * 0.75, y + h * 0.62, z + Math.cos(face) * 0.75, 0.08 + 0.2 * e, COL.white, 0.9);
        else if (K === 'phep' || K === 'tho') { const hp = f.roi.diem(13, ...l.khung.J.subarray(39, 42)); q.put(F.ORB, hp[0], hp[1] + 0.1, hp[2], 0.1 + 0.26 * e, K === 'tho' ? COL.soul : COL.magenta, 1); } else if (type === E.LINH) low.put(F.LINE, x + Math.sin(face) * 1.6, 0.05, z + Math.cos(face) * 1.6, 0.55, COL.red, 0.8, { flat: 1, rot: face, len: 2.6, q: t }); }
      else if (st === ST.HIT) { if (K === 'luoi' && !f.did) { this.temp.push({ k: 'nho', x: x + Math.sin(face) * 0.7, z: z + Math.cos(face) * 0.7, a: face, t: 0, life: 0.4 }); this.sound.play('shot', 0.6); } if (K === 'dao' && !f.did) this.parts.burst(12, { kind: F.PUFF, x, y: 0.15, z, col: COL.dust, size: 0.26, grow: 0.6, life: 0.7, g: 1, op: 1 }, 2.6, 3.4); if (type === E.LINH && !f.did) { f.did = true; this.temp.push({ k: 'thrust', x, z, a: face, t: 0, life: 0.24 }); this.sound.play('swing', 0.7); } if (K === 'luoi' || K === 'dao') f.did = true; if ((K === 'cao' || K === 'chem') && !f.did) { f.did = true; this.temp.push({ k: 'cao', x, z, y: y + (type === E.DOI ? 0 : type === E.CHUOT ? 0.35 : type === E.DENLONG ? 0.25 : 0.75), a: face, t: 0, life: 0.2, s: eb.id & 1 }); } }
      if (st !== ST.HIT) f.did = false; if (type === E.XUONG || type === E.LINH || type === E.KHONGDAU) { const v = l.head.vukhi.vukhi, on = st === ST.HIT; if (v && (on || f.vetO)) { this.vet.them('q' + eb.id, f.roi.diem(v.xuong, ...v.mui), f.roi.diem(v.xuong, ...v.nam.map((n, i) => n + (v.mui[i] - n) * 0.5)), COL.ice, on ? 0.8 : 0); f.vetO = on; } }
      if (type === E.DENLONG || type === E.BO) low.put(F.GLOW, x, 0.04, z, type === E.BO ? 1.5 : 1.15, COL.fire, 0.42 + 0.08 * Math.sin(T * 7 + eb.id), { flat: 1, op: 0 }); if (type === E.CHUOT && eb.skill === 1) { o.r = 1; o.g = 0.25; o.b = 0.15; o.chop = Math.max(o.chop, 0.28 + 0.12 * Math.sin(T * 18)); }
      if (eb.tt & 1 && !im) { o.r = 0.45; o.g = 0.8; o.b = 1; o.chop = Math.max(o.chop, 0.3); } if (eb.tt & 4 && !D.boss && !im && Math.random() < dt * 9) this.parts.add({ kind: F.STAR, x: x + (Math.random() - 0.5) * 0.6, y: y + h + 0.1, z: z + (Math.random() - 0.5) * 0.6, vy: 0.3, g: 0, life: 0.4, size: 0.11, col: COL.gold });
      if (im) { const k = 0.5 * Math.min(1, this.ngung * 2.5); o.r = 0.62; o.g = 0.9; o.b = 1; o.chop = Math.max(o.chop, k); o.vien = 0x4a86b0; }
      if (!this.thay(x, z, D.boss ? 5 : 2)) continue; l.dat(f.roi, o); if (!D.boss && eb.hp < 0.995 && st !== ST.RISE) this.bar(x, y + h + (type === E.DOI ? 0.15 : 0.22), z, eb.hp, D.mass > 3 ? 0.42 : 0.3);
    }
    for (const [id, f] of this.foes) if (!seen.has(id) && !pa.has(id)) { this.foes.delete(id); if (f.ally) this.parts.burst(8, { x: f.x, y: 0.7, z: f.z, col: COL.soul, size: 0.09, life: 0.6, g: -1 }, 1.4, 1.6); }
    // xác ngã theo lực đánh, tan thành tro
    this.corpses = this.corpses.filter((c) => (c.t += dt) < c.life); if (this.corpses.length > 26) this.corpses.splice(0, this.corpses.length - 26);
    for (const c of this.corpses) { const u = c.t / c.life, fr = Math.exp(-3.4 * dt); c.vx *= fr; c.vz *= fr; c.vy -= 13 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y = Math.max(0, c.y + c.vy * dt); if (c.y === 0 && c.vy < 0) c.vy *= -0.25; dienXac(c, dt); if (this.loai[TEN[c.type]]) this.loai[TEN[c.type]].dat(c.roi, { tan: Math.max(0.001, sm((u - 0.3) / 0.7)), chop: Math.max(0, 0.7 - u * 6), r: 1, g: 0.9, b: 0.8, sang: 1.05, den: c.den }); }
  }
  bar(x, y, z, k, w) { this.q.put(F.BAR, x, y, z, w, COL.blood, 1, { len: 0.14, q: k }); }
  fireDist(x, z) { let m = 99; if (this.stage) for (const p of this.stage.userData.pools) if (p.kind === 'fire') m = Math.min(m, Math.hypot(p.x - x, p.z - z)); return m; }

  /** Hiệu ứng đi kèm các chiêu của trùm: ửng đỏ lúc lấy đà, quả cầu niệm trên đầu, khói lúc trồi lên. */
  trum(f, e, t, o, dt) {
    const s = e.skill, D = DANG_SK[s], T = time.value, H = (this.loai[TEN[e.type]].head.cao || 2.5) * 1.08, m = MAU_TRUM[e.type] || COL.lava, red = (k) => { o.g = 0.25; o.b = 0.1; o.chop = Math.max(o.chop, k * (0.75 + 0.25 * Math.sin(T * 34))); };
    if (e.hp < 0.5) { o.sang = 1.15 + 0.12 * Math.sin(T * 9); if (Math.random() < dt * 22) this.parts.add({ x: f.x + (Math.random() - 0.5) * 1.4, y: 0.8 + Math.random() * 1.8, z: f.z + (Math.random() - 0.5) * 0.6, vy: 2, g: -1, life: 0.7, size: 0.08, col: m }); }
    if (e.state === ST.RISE) { this.shake = Math.max(this.shake, 0.3); if (Math.random() < dt * 40) this.parts.add({ kind: F.PUFF, x: f.x + (Math.random() - 0.5) * 2.2, y: 0.1, z: f.z + (Math.random() - 0.5) * 2.2, vy: 1.5, g: 0, size: 0.32, grow: 0.65, life: 0.8, col: e.type === E.CAIBONG ? COL.void : e.type === E.CHETCHIM ? COL.soul : COL.dust, op: 1 }); }
    else if (e.state === ST.WIND) { const k = out(t * 1.3); red(0.4 * k); if (D === 'ran' || D === 'giang' || D === 'phep') this.q.put(F.ORB, f.x, H + 0.35, f.z, 0.2 + 0.45 * k, m, 1); }
    else if (e.state === ST.HIT && (D === 'ran' || D === 'giang')) { red(0.15); this.q.put(F.GLOW, f.x, H * 0.75, f.z, 2.3, m, 0.42 + 0.15 * Math.sin(T * 30), { op: 0 }); }
    this.low.put(F.AURA, f.x, 0.045, f.z, ENEMIES[e.type].r + 0.35, m, 0.5, { flat: 1, op: 0.3 });
    // trùm luôn nổi rõ giữa rừng hiệu ứng: viền sáng quanh người, vòng chân và mũi nhọn trên đầu nằm trên mọi hiệu ứng
    this.bo = { x: f.x, z: f.z, H }; o.vien = Math.sin(T * 6) > 0 ? 0xff4a2a : 0xff7a3a; const r = ENEMIES[e.type].r + 0.45;
    this.nguy.put(F.RING, f.x, 0.05, f.z, r, COL.red, 0.85, { flat: 1, w: 0.12 / r, op: 0.6 }); for (const i of [0, 1]) this.nguy.put(F.MUI, f.x, H + 0.8 + i * 0.5 + Math.sin(T * 5) * 0.1, f.z, 0.58 - i * 0.12, DO_TRUM, 1, { rot: Math.PI, op: 1 });
  }

  things(dt, S) {
    const { q, low } = this; let nm = 0; this.ngung = Math.max(0, this.ngung - dt); for (const m of this.hinhMon || []) m.visible = false;
    for (const [i, t] of this.nen) this.nenXanh(i, t + dt, dt);
    for (const [id, p] of this.drops) {
      p.t += dt; if (p.to !== undefined) { const h = this.hero(p.to); if (!h) { this.drops.delete(id); continue; } p.v += 60 * dt; const dx = h.x - p.x, dz = h.z - p.z, l = Math.hypot(dx, dz), s = p.v * dt + 0.02; if (l < s + 0.3) { this.drops.delete(id); this.sound.play('take', p.to === S.slot ? 1 : 0.3); continue; } p.x += dx / l * s; p.z += dz / l * s; }
      const hop = Math.min(1, p.t / 0.4), y = 0.32 + Math.sin(hop * Math.PI) * 0.8 + Math.sin(this.simTime * 4 + p.seed) * 0.05; low.put(F.GLOW, p.x, 0.03, p.z, 0.2, COL.dark, 0.7, { flat: 1 }); if (p.kind > 1) { const m = MAU_MON[p.kind], g = this.layMon(p.kind, nm++), nh = 0.12 * Math.sin(this.simTime * 3.4 + p.seed); g.position.set(p.x, y + 0.3 + nh, p.z); g.scale.setScalar(0.58); low.put(F.GLOW, p.x, 0.04, p.z, 0.6, m, 0.6, { flat: 1, op: 0 }); q.put(F.GLOW, p.x, y + 0.3 + nh, p.z, 0.52, m, 0.55, { op: 0 }); if (Math.random() < dt * 6) this.parts.add({ kind: F.STAR, x: p.x + (Math.random() - 0.5) * 0.5, y: 0.4 + Math.random() * 0.5, z: p.z + (Math.random() - 0.5) * 0.5, vy: 0.7, g: 0, life: 0.5, size: 0.08, col: m }); continue; } q.put(p.kind ? F.HEART : F.GEM, p.x, y, p.z, p.kind ? 0.24 : 0.23, p.kind ? COL.blood : COL.soul, 1, { seed: p.seed });
    }
    for (const [id, s] of this.shots) {
      s.t += dt; s.x += s.vx * dt; s.z += s.vz * dt; if (s.t > 5.5) { this.shots.delete(id); continue; }
      let trung = false; for (const h of this.heroes.values()) if (!h.down && Math.hypot(h.x - s.x, h.z - s.z) < 0.58) { trung = true; break; }
      const c = MAU_DAN[s.kind] || COL.lava;
      if (trung) { this.shots.delete(id); this.parts.burst(4, { x: s.x, y: 0.9, z: s.z, col: c, size: 0.09, life: 0.3, g: 3 }, 3, 2); continue; }
      low.put(F.GLOW, s.x, 0.04, s.z, 0.55, c, 0.5, { flat: 1, op: 0 }); this.nguy.put(F.ORB, s.x, 0.9, s.z, 0.46, c, 1); if (Math.random() < dt * 14) this.parts.add({ x: s.x, y: 0.9, z: s.z, size: 0.1, life: 0.3, g: 0, col: c });
    }
    for (const [id, b] of this.bolts) {
      b.t += dt; if (b.t > 2.6) { this.bolts.delete(id); continue; }
      if (b.kind) { // tên và mảnh bay thẳng; lông quạ bay đi rồi quay về, tính y như luật chơi
        let v = V_TEN[b.kind] * b.f; if (b.kind === 5) { if (b.t < b.vong) v *= 1 - b.t / b.vong * 0.85; else { const h = this.hero(b.slot); if (h) { b.a = Math.atan2(h.x - b.x, h.z - b.z); v = Math.min(20, 3 + (b.t - b.vong) * 34) * b.f; if (Math.hypot(h.x - b.x, h.z - b.z) < 0.5) { this.bolts.delete(id); continue; } } } }
        b.x += Math.sin(b.a) * v * dt; b.z += Math.cos(b.a) * v * dt;
      } else {
        let t = null, bd = 9 * b.A; for (const f of this.foes.values()) { const d = Math.hypot(f.x - b.x, f.z - b.z); if (!f.ally && d < bd && f.state !== ST.RISE) { bd = d; t = f; } } if (t) b.a += Math.max(-7 * dt, Math.min(7 * dt, angDiff(b.a, Math.atan2(t.x - b.x, t.z - b.z)))); b.x += Math.sin(b.a) * 9 * b.f * dt; b.z += Math.cos(b.a) * 9 * b.f * dt; if (Math.random() < dt * 40) this.parts.add({ kind: F.GLOW, x: b.x, y: 1, z: b.z, size: 0.2, life: 0.3, g: 0, col: COL.void });
      }
      this.phep.dan(b, time.value);
    }
    this.linh.stepLau(time.value, dt); this.linh.stepTuong(time.value, dt); this.linh.stepTrong(time.value, dt); this.linh2.step(time.value, dt);
    for (const [id, o] of this.rongs) { // rồng xương: đầu bám theo máy chủ, thân đi đúng vệt đầu đã qua
      o.t += dt; o.con -= dt; const k = 1 - Math.exp(-dt * 16), v = 9.5 * dt; if (o.con > 0) { o.dx += Math.sin(o.da) * v; o.dz += Math.cos(o.da) * v; } o.x += (o.dx - o.x) * k; o.z += (o.dz - o.z) * k; if (Math.hypot(o.x - (o.px ?? o.x), o.z - (o.pz ?? o.z)) > 0.1) o.a = Math.atan2(o.x - o.px, o.z - o.pz); if (o.px === undefined || Math.hypot(o.x - o.px, o.z - o.pz) > 0.1) { o.px = o.x; o.pz = o.z; }
      if (o.con <= 0) { o.dx = o.x + Math.sin(o.da) * 0.6; o.dz = o.z + Math.cos(o.da) * 0.6; o.tan = (o.tan ?? 1) - dt * 1.35; if (o.tan <= 0) { this.rongs.delete(id); continue; } } else o.tan = 1; this.linh.rong(o, time.value, dt); // hết giờ thì vút lên trời rồi tan
    }
    for (const [id, o] of this.quas) { o.t += dt; o.con -= dt; if (o.con <= -0.25) { this.quas.delete(id); continue; } const k = 1 - Math.exp(-dt * 9); o.x += (o.dx - o.x) * k; o.z += (o.dz - o.z) * k; this.linh2.bayQua(o, time.value, Math.min(1, o.t * 4, (o.con + 0.25) * 4)); }
  }

  /** Bốn món hiếm: tranh nhỏ luôn quay mặt về máy quay, dùng lại từ kho. */
  layMon(k, i) { const L = this.hinhMon ||= []; let g = L[i]; if (!g) { g = L[i] = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); g.renderOrder = 7; this.scene.add(g); } const t = this.tranhMon?.[k]; if (t && g.material.map !== t) { g.material.map = t; g.material.needsUpdate = true; } g.visible = !!t; return g; }
  /** Nến đang cháy lửa xanh: đập vỡ được. */
  nenXanh(i, t, dt) {
    this.nen.set(i, t); const o = this.stage?.userData.nen?.[i]; if (!o) return; const k = out(t * 2.5), T = time.value;
    this.q.put(F.FLAME, o.x, 0.95, o.z, 0.5 * k, COL.soul, 1, { seed: i * 5.3, op: 0.6, w: 1 }); this.q.put(F.GLOW, o.x, 0.8, o.z, 1.1 * k, COL.soul, 0.45 + 0.1 * Math.sin(T * 5 + i), { op: 0 });
    this.low.put(F.GLOW, o.x, 0.04, o.z, 1.9 * k, COL.soul, 0.55, { flat: 1, op: 0 }); this.low.put(F.RING, o.x, 0.05, o.z, 0.78 * k, COL.soul, 0.7 + 0.25 * Math.sin(T * 4 + i), { flat: 1, w: 0.12, op: 0.2 });
    if (Math.random() < dt * 5) this.parts.add({ x: o.x + (Math.random() - 0.5) * 0.4, y: 0.9, z: o.z + (Math.random() - 0.5) * 0.4, vy: 1.3, g: -0.4, drag: 0.4, life: 0.9, size: 0.07, col: COL.soul });
  }
  /** Rương rơi xuống rồi mở nắp, cổng trồi lên khỏi đất, và mũi tên chỉ đường tới chúng. */
  doVat(dt, S) {
    const { q, low } = this, T = time.value, me = this.hero(S.slot); this.do.bat(); let dich = null;
    for (const [id, r] of this.ruong) {
      r.t += dt; if (r.mo >= 0) { r.mo += dt; if (r.mo > (r.dac ? 9 : 5)) { this.ruong.delete(id); continue; } } const g = this.do.lay(r.dac ? 1 : 0), u = g.userData, roi = Math.min(1, r.t / 0.42), con = r.mo > 0 ? 1 - sm((r.mo - (r.dac ? 8.3 : 4.3)) / 0.7) : 1;
      if (roi >= 1 && !r.cham) { r.cham = true; this.sound.play('slam', r.dac ? 0.8 : 0.45); this.shake = Math.max(this.shake, r.dac ? 0.45 : 0.18); this.parts.burst(12, { kind: F.PUFF, x: r.x, y: 0.12, z: r.z, col: COL.dust, size: 0.24, grow: 0.5, life: 0.6, g: -0.3, drag: 3.5, op: 1 }, 3, 0.8); }
      const nay = r.cham ? Math.exp(-(r.t - 0.42) * 9) * Math.sin((r.t - 0.42) * 26) * 0.16 : 0, lac = r.mo < 0 && r.cham ? Math.max(0, Math.sin(T * 2.4 + id)) ** 12 * Math.sin(T * 46) * 0.045 : 0; g.position.set(r.x, (1 - roi * roi) * 7 + Math.max(0, nay), r.z); g.scale.set(con * (1 - nay), con * (1 + nay), con * (1 - nay)); g.rotation.z = lac; if (con < 0.02) g.visible = false;
      const m = r.mo < 0 ? 0 : r.mo; u.nap.rotation.x = -1.95 * (m <= 0 ? 0 : m < 0.14 ? -0.06 * m / 0.14 : cl(1 - Math.exp(-(m - 0.14) * 11) * Math.cos((m - 0.14) * 15)));
      const c = r.dac ? COL.gold : COL.ember; low.put(F.GLOW, r.x, 0.04, r.z, r.dac ? 1.9 : 1.4, c, (0.5 + 0.2 * Math.sin(T * 3)) * con * roi, { flat: 1, op: 0 });
      if (r.mo < 0) { if (r.dac && r.cham) { q.put(F.GLOW, r.x, 1.9, r.z, 0.55, COL.gold, 0.35 + 0.1 * Math.sin(T * 4), { op: 0, len: 4 }); dich = r; } if (Math.random() < dt * 5) this.parts.add({ kind: F.STAR, x: r.x + (Math.random() - 0.5), y: 0.4 + Math.random() * 0.6, z: r.z + (Math.random() - 0.5) * 0.6, vy: 0.6, g: 0, life: 0.6, size: 0.12, col: COL.gold }); }
      else if (r.mo > 0.16 && r.mo < 1.7) { const k = Math.min(1, (r.mo - 0.16) * 6) * (1 - sm((r.mo - 1) / 0.7)); q.put(F.GLOW, r.x, 1.5, r.z, 0.85, c, 0.9 * k, { op: 0, len: 3.2 }); if (Math.random() < dt * 70) this.parts.add({ x: r.x + (Math.random() - 0.5) * 0.7, y: 0.6, z: r.z + (Math.random() - 0.5) * 0.4, vx: (Math.random() - 0.5) * 3, vz: (Math.random() - 0.5) * 3, vy: 4 + Math.random() * 3, g: 9, life: 0.9, size: 0.1, col: Math.random() < 0.7 ? COL.gold : r.dac ? COL.blood : COL.soul, stretch: 1.5 }); }
    }
    const c = this.cong; if (c) {
      c.t += dt; const g = this.do.cong(c.khu), len = sm(c.t / 1.5), u = g.userData, rung = c.t < 1.5 ? Math.sin(T * 60) * 0.03 : 0; g.position.set(c.x + rung, -4 * (1 - len), c.z + rung); g.visible = true; if (c.t < 1.5) { this.shake = Math.max(this.shake, 0.28); if (Math.random() < dt * 60) this.parts.add({ kind: F.PUFF, x: c.x + RIGHT.x * (Math.random() - 0.5) * 3.6, y: 0.1, z: c.z + RIGHT.z * (Math.random() - 0.5) * 3.6, vy: 1.3, g: 0, size: 0.26, grow: 0.6, life: 0.7, col: COL.dust, op: 1 }); }
      const mo = sm((c.t - 1.35) / 0.7); u.mat.material.uniforms.uMo.value = mo; if (c.qua !== undefined) c.qua += dt; low.put(F.GLOW, c.x, 0.05, c.z, 3.2 + (c.qua || 0) * 3, u.mau, 0.75 * mo, { flat: 1, op: 0 }); q.put(F.GLOW, c.x + TOWARD.x * 0.4, 1.5, c.z + TOWARD.z * 0.4, 1.7 + (c.qua || 0) * 5, u.mau, (0.22 + 0.06 * Math.sin(T * 3)) * mo + (c.qua || 0), { op: 0, len: 1.2 });
      if (mo > 0.5 && Math.random() < dt * 14) { const a = (Math.random() - 0.5) * 2.4; this.parts.add({ x: c.x + RIGHT.x * a + TOWARD.x * 1.6, y: 0.2 + Math.random() * 1.6, z: c.z + RIGHT.z * a + TOWARD.z * 1.6, vx: -RIGHT.x * a - TOWARD.x * 1.8, vz: -RIGHT.z * a - TOWARD.z * 1.8, vy: 0.4, g: 0, drag: 0, life: 0.8, size: 0.08, col: u.sang }); }
      if (mo > 0.5) dich = c;
    }
    if (dich && me && !me.down) { const dx = dich.x - me.x, dz = dich.z - me.z, d = Math.hypot(dx, dz); if (d > 2.6) { const a = Math.atan2(dx, dz), n = 1.15 + 0.12 * Math.sin(T * 6), m = c ? this.do.cong(c.khu).userData.mau : COL.gold; low.put(F.MUI, me.x + Math.sin(a) * n, 0.07, me.z + Math.cos(a) * n, 0.42, m, 1, { flat: 1, rot: a, op: 0.6 }); } }
    if (this.bo && me && !me.down) { const dx = this.bo.x - me.x, dz = this.bo.z - me.z; if (Math.hypot(dx, dz) > 4) { const a = Math.atan2(dx, dz), n = 1.75 + 0.16 * Math.sin(T * 6); for (const i of [0, 1]) this.nguy.put(F.MUI, me.x + Math.sin(a) * (n + i * 0.55), 0.08, me.z + Math.cos(a) * (n + i * 0.55), 0.62 + i * 0.12, DO_TRUM, 1, { flat: 1, rot: a, op: 1 }); } } // chỉ về phía trùm
    if (me && !me.down) for (const h of this.heroes.values()) if (h.slot !== S.slot && h.down && !h.daCuu && h.online) { const dx = h.x - me.x, dz = h.z - me.z, d = Math.hypot(dx, dz); if (d > 1.7) { const a = Math.atan2(dx, dz), n = 1.28 + 0.14 * Math.sin(T * 7); low.put(F.MUI, me.x + Math.sin(a) * n, 0.075, me.z + Math.cos(a) * n, 0.46, COL.heal, 1, { flat: 1, rot: a, op: 0.7 }); } }
    this.do.xong();
  }

  effects(dt) {
    const { q, low } = this; this.temp = this.temp.filter((e) => (e.t += dt) < e.life);
    for (const e of this.temp) {
      const u = cl(e.t / e.life); if (e.t < 0) continue;
      if (e.k === 'hut') { const h = this.hero(e.slot); if (h) low.put(F.RING, h.x, 0.06, h.z, Math.max(0.3, e.r * (1 - out(u))), e.col, 0.8 * (1 - u), { flat: 1, w: 0.1, op: 0 }); }
      else if (e.k === 'thrust') q.put(F.SPARK, e.x + Math.sin(e.a) * (1.2 + 1.4 * out(u)), 1.0, e.z + Math.cos(e.a) * (1.2 + 1.4 * out(u)), 0.3 * (1 - u), COL.ice, 1, { flat: 1, rot: e.a, len: 5, op: 0.3 });
      else if (e.k === 'cao') q.put(F.SLASH, e.x + Math.sin(e.a) * 0.25, e.y, e.z + Math.cos(e.a) * 0.25, 1.05, COL.white, 0.6, { flat: 1, rot: e.a, w: 0.9, q: u, op: 0.3, len: 1, seed: e.s ? -1 : 1 });
      else if (e.k === 'star') q.put(F.STAR, e.x, e.y, e.z, e.size * (0.6 + 0.6 * u), COL.ember, 1 - u, { rot: e.x * 9, op: 0.2 });
      else if (e.k === 'ring') { const r = e.r + e.v * e.t; this.nguy.put(F.RING, e.x, 0.06, e.z, r + 0.42, COL.fire, 0.45 * (1 - u ** 5), { flat: 1, w: 0.5 / (r + 0.42), op: 0.3, seed: e.g + 10 }); low.put(F.RING, e.x, 0.06, e.z, r + 0.42, COL.fire, 1 - u ** 5, { flat: 1, w: 0.84 / (r + 0.42), op: 0.35, seed: e.g + 10 }); q.put(F.RING, e.x, 0.5, e.z, r + 0.15, COL.fire, 0.35 * (1 - u), { flat: 1, w: 0.3 / r, op: 0, seed: e.g + 10 }); }
      else if (e.k === 'khe') this.nguy.put(F.QUAT, e.x, 0.05, e.z, TAM_CHUONG, COL.red, 0.3 * Math.min(1, e.t * 8, (e.life - e.t) * 4), { flat: 1, w: 0.13, q: 0, op: 0.4, seed: e.a + 10 }), low.put(F.QUAT, e.x, 0.05, e.z, TAM_CHUONG, COL.red, 0.95 * Math.min(1, e.t * 8, (e.life - e.t) * 4), { flat: 1, w: 0.13, q: Math.min(1, e.t / e.cho), op: 0.4, seed: e.a + 10 });
      else if (e.k === 'warn') { if (!e.col) this.nguy.put(F.RING, e.x, 0.05, e.z, e.r, COL.red, 0.75, { flat: 1, w: 0.07, op: 0.6 }); low.put(F.CIRCLE, e.x, 0.05, e.z, e.r, e.col || COL.red, e.col ? 0.45 : 0.95, { flat: 1, q: u, op: 0.4 }); }
      else if (e.k === 'line') { this.nguy.put(F.LINE, e.x + Math.sin(e.a) * e.len / 2, 0.05, e.z + Math.cos(e.a) * e.len / 2, e.w, COL.red, 0.32, { flat: 1, rot: e.a, len: e.len / 2 / e.w, q: 0, op: 0.4 }); low.put(F.LINE, e.x + Math.sin(e.a) * e.len / 2, 0.05, e.z + Math.cos(e.a) * e.len / 2, e.w, COL.red, 0.9, { flat: 1, rot: e.a, len: e.len / 2 / e.w, q: u, op: 0.4 }); }
      else if (e.k === 'tia') { const mx = e.x + Math.sin(e.a) * e.len / 2, mz = e.z + Math.cos(e.a) * e.len / 2, k = 1 - u; low.put(F.LINE, mx, 0.06, mz, e.w, COL.ember, k, { flat: 1, rot: e.a, len: e.len / 2 / e.w, q: 1, op: 0.2 }); q.put(F.SPARK, mx, 0.5, mz, e.w * 0.45 * k + 0.02, COL.ember, 0.55 * k, { flat: 1, rot: e.a, len: e.len / 2 / (e.w * 0.45 * k + 0.02), op: 0 }); }
      else if (e.k === 'ho' && e.kind === 4) { const on = cl((e.t - e.cho * 0.5) / (e.cho * 0.5 + 0.12)), mo = Math.min(1, (e.life - e.t) * 2.5); low.put(F.TO, e.x, 0.055, e.z, e.r * (0.25 + 0.75 * out(on)), COL.white, 0.6 * mo, { flat: 1, rot: e.seed, op: 0.45 }); }
      else if (e.k === 'nho') { const d = 5.5 * out(u), h = 0.7 + 1.3 * Math.sin(u * Math.PI) - 0.6 * u; q.put(F.ORB, e.x + Math.sin(e.a) * d, h, e.z + Math.cos(e.a) * d, 0.26, COL.white, 1 - u * 0.4); }
      else if (e.k === 'ho') { const on = e.t > e.cho, mo = on ? Math.min(1, (e.t - e.cho) * 6, (e.life - e.t) * 3) : 1, c = e.kind === 3 ? COL.void : COL.lava; if (!on) { low.put(F.CIRCLE, e.x, 0.05, e.z, e.r, COL.red, 0.8, { flat: 1, q: e.t / e.cho, op: 0.4 }); continue; } low.put(F.CIRCLE, e.x, 0.045, e.z, e.r, c, 0.6 * mo, { flat: 1, q: 1, op: e.kind === 3 ? 0.75 : 0.35 }); for (const L of [low, this.nguy]) L.put(F.RING, e.x, 0.05, e.z, e.r, COL.red, (L === low ? 0.9 : 0.55) * mo, { flat: 1, w: 0.08, op: 0.4 }); for (let i = 0; i < 5; i++) { const a = i * 2.4 + e.seed, d = e.r * (0.25 + 0.6 * ((i * 0.37) % 1)); if (e.kind === 3) q.put(F.GLOW, e.x + Math.sin(a) * d, 0.3 + ((e.t * 0.7 + i * 0.2) % 1) * 0.8, e.z + Math.cos(a) * d, 0.22, COL.void, mo * 0.8, { op: 0 }); else q.put(F.FLAME, e.x + Math.sin(a) * d, 0.24, e.z + Math.cos(a) * d, 0.3 * mo, COL.fire, 1, { seed: e.seed + i * 3.1, op: 0.6 }); } }
      else if (e.k === 'an') { const nh = 0.75 + 0.25 * Math.sin(e.t * 7); low.put(F.CIRCLE, e.x, 0.06, e.z, e.r, COL.white, 1, { flat: 1, q: 1, op: 0.3 }); low.put(F.RING, e.x, 0.07, e.z, e.r, COL.ice, 1, { flat: 1, w: 0.14, op: 0 }); low.put(F.GLOW, e.x, 0.07, e.z, e.r * 1.5, COL.ice, nh, { flat: 1, op: 0 }); q.put(F.GLOW, e.x, 1.6, e.z, 1.2, COL.ice, 0.6 * nh, { op: 0, len: 2.4 }); }
      else if (e.k === 'lo') { // vành lửa: chỉ dải đang cháy mới bỏng, trong và ngoài đều đứng được
        const on = e.t > e.cho, mo = Math.min(1, (e.life - e.t) * 2), R = e.r, D = VANH_LUA, k = on ? 1 : cl(e.t / e.cho) * 0.5; low.put(F.RING, e.x, 0.05, e.z, R + D, on ? COL.lava : COL.red, (on ? 0.95 : 0.55) * mo, { flat: 1, w: D / (R + D), op: 0.35 });
        for (const r of [R, R + D]) this.nguy.put(F.RING, e.x, 0.05, e.z, r, COL.red, 0.6 * mo, { flat: 1, w: 0.08 / r, op: 0.4 }); for (let i = 0; i < 51; i++) { const a = i / 51 * TAU + (i % 3) * 0.04, d = R + D * (0.2 + (i % 3) * 0.3); q.put(F.FLAME, e.x + Math.sin(a) * d, 0.45 * k, e.z + Math.cos(a) * d, 0.55 * k * mo, COL.fire, 1, { seed: i * 3.1, op: 0.55 }); }
      }
      else if (e.k === 'xich') { const L = e.len * Math.sin(Math.min(1, u * 1.15) * Math.PI); for (let i = 0; i < 15; i++) { const d = L * (i + 1) / 15; q.put(F.SHARD, e.x + Math.sin(e.a) * d, 1.1, e.z + Math.cos(e.a) * d, i === 14 ? 0.42 : 0.2, i === 14 ? COL.lava : COL.dust, 1, { flat: 1, rot: e.a + (i % 2) * 1.57 }); } }
      else if (e.k === 'loe') q.put(F.GLOW, e.x, 0.8, e.z, e.r * (0.6 + 0.5 * u), e.col, 0.9 * (1 - u), { op: 0 });
      else if (e.k === 'shock') low.put(F.RING, e.x, 0.06, e.z, e.r * (0.5 + out(u) * 0.9), e.col || COL.ember, 1 - u, { flat: 1, w: 0.35 * (1 - u) + 0.03, op: 0.3 });
      else if (e.k === 'pillar') { const h = this.hero(e.slot); if (h) { const pc = e.col || COL.soul; low.put(F.RING, h.x, 0.06, h.z, 0.4 + out(u) * 1.7, pc, 1 - u, { flat: 1, w: 0.16, op: 0 }); q.put(F.GLOW, h.x, 1.2, h.z, 1.3, pc, 0.7 * (1 - u), { len: 2, op: 0 }); if (Math.random() < 0.5) this.parts.add({ x: h.x + (Math.random() - 0.5), y: 0.2, z: h.z + (Math.random() - 0.5), vy: 4, g: 1, life: 0.6, size: 0.09, col: pc }); } }
    }
  }
}
