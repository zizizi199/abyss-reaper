// Vẽ cả đám nhân vật cùng loại trong một lượt: lưới có xương, ma trận xương nằm trong kết cấu, thêm viền mực và bóng đổ.
import * as THREE from 'three';
import { banTep } from '../ban.js';
import { DongTac, KEO, Khung, Roi } from './xuong.js';
import { LIGHT, PITCH, YAW, time } from './toon.js';

const MAU = /* glsl */`
  #define KEO ${KEO.toFixed(3)}
  in vec3 position; in vec3 normal, outn; in vec2 uv; in vec4 bi, bw; in vec4 iA, iB, iC, iD; uniform sampler2D uBone; uniform mat4 viewMatrix, projectionMatrix; uniform float uQ; out vec2 vT; out vec3 vN, vP, vR; out vec4 vA, vB, vC, vD;
  mat4x3 xuong(int b, int r) { b *= 3; vec4 x = texelFetch(uBone, ivec2(b, r), 0), y = texelFetch(uBone, ivec2(b + 1, r), 0), z = texelFetch(uBone, ivec2(b + 2, r), 0); return mat4x3(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z, x.w, y.w, z.w); }
  mat4x3 da() { int r = int(iA.x + .5); mat4x3 m = xuong(int(bi.x), r); if (bw.x > .995) return m; m = m * bw.x + xuong(int(bi.y), r) * bw.y; if (bw.z > .004) m += xuong(int(bi.z), r) * bw.z; if (bw.w > .004) m += xuong(int(bi.w), r) * bw.w; return m; } // phần lớn đỉnh chỉ theo một hai xương: bớt tra ảnh
`;
const VE = `precision highp float; ${MAU} void main(){ mat4x3 m = da(); vec3 p = position * uQ; vR = p; vP = m * vec4(p, 1.); vP.y *= KEO; vN = m * vec4(normal, 0.); vT = uv; vA = iA; vB = iB; vC = iC; vD = iD; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
/** Mọi loài dùng chung một bộ tô: phần phát sáng của từng loài chọn bằng số uSang, để không phải biên dịch gần trăm bộ. */
const taoFE = (S) => `precision highp float; uniform int uSang; float sang(vec3 c, float sa, float m) { ${S.map((x, i) => `if (uSang == ${i + 1}) return ${x};`).join(' ')} return 0.; }
  uniform sampler2D uMap; uniform vec3 uL, uEye; uniform float uTime; in vec2 vT; in vec3 vN, vP, vR; in vec4 vA, vB, vC, vD; out vec4 o;
  float h(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
  // iA: hàng xương, tan biến, độ trong, sáng | iB: màu chớp + mức | iC: màu ánh sáng quanh + mức | iD: hướng ánh sáng x z, màu viền, _
  void main(){ vec4 t = texture(uMap, vT);
    #ifdef CAT
    if (t.a < .5) discard;
    #endif
    if (vA.z < .995) { vec2 q = floor(mod(gl_FragCoord.xy, 4.)); float b = mod(q.x * 5. + q.y * 7. + q.x * q.y * 3., 16.) / 16.; if (b >= vA.z) discard; }
    float g = 1.; if (vA.y > 0.) { g = n3(vR * 9. + vA.x) * .75 + .25 * (vR.y * .5) - vA.y * 1.25 + .12; if (g < 0.) discard; }
    // Ba cấp sáng tối có ranh giới cứng: màu gốc, bóng (ngả tím hoặc nâu đỏ), điểm sáng. Kênh alpha của ảnh cho biết chất liệu.
    vec3 n = normalize(vN); bool sau = !gl_FrontFacing; if (sau) n = -n; float w = t.a, da_ = step(.78, w) * step(w, .92), kim = step(.56, w) * step(w, .74), toc = step(w, .5); vec3 c = t.rgb; float l = dot(n, uL), e = fwidth(l) * .9 + .012, k = smoothstep(.10 - e, .10 + e, l), f = 1. - max(0., dot(n, uEye));
    float am = max(0., c.r - c.b); vec3 bong = mix(mix(vec3(.66, .63, .92), vec3(.72, .57, .78), smoothstep(.08, .45, am)), vec3(.74, .58, .66), da_); if (sau) { k = 0.; bong *= vec3(.62, .58, .72); }
    vec3 s = c * mix(bong, vec3(1.06, 1.04, 1.), k); vec3 hv = normalize(uL + uEye); float sp = dot(n, hv), es = fwidth(sp) + .006;
    float hl = kim * (smoothstep(.93 - es, .93 + es, sp) + .32 * smoothstep(.70 - es, .70 + es, sp) * (1. - smoothstep(.76 - es, .76 + es, sp))) + toc * .42 * smoothstep(.965 - es, .965 + es, sp) + (1. - kim) * (1. - toc) * .22 * smoothstep(.955 - es, .955 + es, sp); if (!sau) s = mix(s, min(c * 1.10 + vec3(.26, .24, .22) * (.4 + .6 * kim), vec3(1.)), hl * k);
    s = mix(s, s * vec3(.62, .50, .60), kim * (1. - k) * smoothstep(-.35 + e, -.35 - e, l)); s *= vA.w; s += (c * .9 + .04) * vC.rgb * vC.a * smoothstep(.25 - e, .45 + e, dot(n, vec3(vD.x, .35, vD.y)));
    if (!sau) s += (c * .55 + .10) * vec3(.46, .44, .92) * smoothstep(.70, .74, f) * smoothstep(.12, -.02, l) * .75; // viền sáng tím phía khuất
    if (uSang > 0) { float m = max(c.r, max(c.g, c.b)), sa = m - min(c.r, min(c.g, c.b)); s += c * sang(c, sa, m) * (1.0 + .25 * sin(uTime * 5.)); }
    s = mix(s, vB.rgb, vB.a); if (vA.y > 0.) s = mix(s, vec3(1., .5, .12) * 1.5, smoothstep(.1, .0, g)); o = vec4(s, 1.); }`;
const VI = `precision highp float; ${MAU} uniform vec2 uView; uniform float uInk; void main(){ mat4x3 m = da(); vec3 p = position * uQ; vR = p; vT = uv; vA = iA; vD = iD; vP = m * vec4(p, 1.); vP.y *= KEO; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); vec2 e = (viewMatrix * vec4(m * vec4(outn, 0.), 0.)).xy; float d = 1. + .45 * smoothstep(.2, -.8, e.y / max(length(e), 1e-3)) - .30 * smoothstep(.2, .9, e.y / max(length(e), 1e-3)); gl_Position.xy += e / max(length(e), .35) * uInk * d / uView; gl_Position.z += .0011; }`;
const FI = `precision highp float; uniform sampler2D uMap; uniform float uTime; in vec2 vT; in vec3 vR; in vec4 vA, vD; out vec4 o;
  float h(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); } float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
  void main(){
    #ifdef CAT
    if (texture(uMap, vT).a < .5) discard;
    #endif
    if (vA.z < .995) discard; if (vA.y > 0. && n3(vR * 9. + vA.x) * .75 + .25 * (vR.y * .5) - vA.y * 1.25 + .12 < 0.) discard; int c = int(vD.z + .5); o = vec4(vec3(float(c >> 16), float((c >> 8) & 255), float(c & 255)) / 255., 1.); }`;
const VB = `precision highp float; ${MAU} uniform vec3 uL; void main(){ mat4x3 m = da(); vec3 w = m * vec4(position * uQ, 1.); w.y *= KEO; float y = max(0., w.y); w.xz -= uL.xz / uL.y * y * .62; w.y = .02; vA = iA; vT = uv; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const FB = 'precision highp float; uniform sampler2D uMap; in vec2 vT; in vec4 vA; out vec4 o; void main(){ if (vA.y > .35 || vA.z < .5) discard;\n#ifdef CAT\nif (texture(uMap, vT).a < .5) discard;\n#endif\no = vec4(.02, .0, .06, .46); }';

/** Bóng nhìn xuyên của người chơi: màu theo ghế, chỉ hiện ở chỗ bị che. */
const FX = 'precision highp float; uniform sampler2D uMap; in vec2 vT; in vec4 vA, vB, vC, vD; out vec4 o; void main(){ if (vA.y > .1) discard;\n#ifdef CAT\nif (texture(uMap, vT).a < .5) discard;\n#endif\nint c = int(vD.w + .5); o = vec4(vec3(float(c >> 16), float((c >> 8) & 255), float(c & 255)) / 255. * (.72 + .28 * step(1., mod(gl_FragCoord.y * .5, 2.))), 1.); }';

export class Loai {
  /** Một loại nhân vật: hình, chất liệu, chỗ chứa ma trận xương cho tối đa max con. */
  constructor(head, geo, map, dt, uni, max, sang, thua, mong, nhe, FE) {
    this.head = head; this.map = map; this.khung = new Khung(head, dt); this.dt = dt; this.max = max; this.n = 0; const W = head.xuong * 3; this.A = new Float32Array(W * max * 4); this.tex = new THREE.DataTexture(this.A, W, max, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; this.W = W;
    const g = this.geo = geo, at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.iA = at('iA'); this.iB = at('iB'); this.iC = at('iC'); this.iD = at('iD'); g.instanceCount = 0;
    const defines = {}; if (head.cat) defines.CAT = 1; const u = { ...uni, uSang: { value: sang }, uBone: { value: this.tex }, uMap: { value: map }, uQ: { value: head.q } }, M = (o) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, defines, ...o }), side = head.cat || head.haimat ? THREE.DoubleSide : THREE.FrontSide;
    this.group = new THREE.Group(); const g2 = this.geo2 = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'uv', 'bi', 'bw', 'iA']) g2.setAttribute(n, g.attributes[n]); g2.setIndex(new THREE.BufferAttribute(thua, 1)); g2.instanceCount = 0; const add = (m, order, gg = g) => { const x = new THREE.Mesh(gg, m); x.frustumCulled = false; x.renderOrder = order; this.group.add(x); return x; };
    // người chơi vẽ sau quái: phần bị quái hay cột che thì hiện bóng màu
    add(M({ vertexShader: VB, fragmentShader: FB, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }), -5, g2); const nguoi = max === 4; if (nguoi) add(M({ vertexShader: VE, fragmentShader: FX, side, depthFunc: THREE.GreaterDepth, depthWrite: false }), 1.5); add(M({ vertexShader: VE, fragmentShader: FE, side }), nguoi ? 1.6 : 0); const g3 = this.geo3 = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'outn', 'uv', 'bi', 'bw', 'iA', 'iD']) g3.setAttribute(n, g.attributes[n]); g3.instanceCount = 0;
    const I = (a) => new THREE.BufferAttribute(a, 1); this.day = [g.index, mong ? I(mong) : g.index, I(thua)]; this.nhe = nhe ? nhe.map(I) : this.day; this.net(false); this.vien = add(M({ vertexShader: VI, fragmentShader: FI, side: THREE.BackSide }), nguoi ? 1.7 : 1, g3);
  }
  /** Lưới đầy đủ (màn chọn nhân vật) hay lưới nhẹ (trong trận). */
  net(day) { if (this.dayDu === day) return; this.dayDu = day; const [a, b, c] = day ? this.day : this.nhe; this.geo.setIndex(a); this.geo3.setIndex(b); this.geo2.setIndex(c); }
  begin() { this.n = 0; }
  /** Đưa một con vào khung hình này. o: tan, trong, sang, chop[4], den[6], vien */
  dat(roi, o) {
    const i = this.n; if (i >= this.max) return; this.n++; roi.ghi(this.A, i * this.W * 4); const j = i * 4, { array: a } = this.iA, { array: b } = this.iB, { array: c } = this.iC, { array: d } = this.iD; a[j] = i; a[j + 1] = o.tan || 0; a[j + 2] = o.trong ?? 1; a[j + 3] = o.sang ?? 1; b[j] = o.r ?? 1; b[j + 1] = o.g ?? 1; b[j + 2] = o.b ?? 1; b[j + 3] = o.chop || 0; const l = o.den; c[j] = l ? l[0] : 0; c[j + 1] = l ? l[1] : 0; c[j + 2] = l ? l[2] : 0; c[j + 3] = l ? 1 : 0; d[j] = l ? l[3] : 0; d[j + 1] = l ? l[4] : 0; d[j + 2] = o.vien ?? 0x160f20; d[j + 3] = o.ma ?? 0xff9a4a;
  }
  end() { this.geo.instanceCount = this.geo2.instanceCount = this.geo3.instanceCount = this.n; this.group.visible = this.n > 0; if (!this.n) return; this.tex.clearUpdateRanges(); if (this.n < this.max / 2) for (let i = 0; i < this.n; i++) this.tex.addUpdateRange(i * this.W * 4, this.W * 4); this.tex.needsUpdate = true; for (const a of [this.iA, this.iB, this.iC, this.iD]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } }
  tao(dau) { return new Roi(this.khung, this.dt, dau); }
}

export class Kho {
  /** sang: mọi công thức phát sáng sẽ dùng, biết trước để chỉ dựng một bộ tô. */
  constructor(base, sang) { this.base = base; this.loai = {}; this.sang = [...new Set(sang.filter(Boolean))]; this.FE = taoFE(this.sang); this.uni = { uL: { value: LIGHT }, uEye: { value: new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)) }, uTime: time, uView: { value: new THREE.Vector2(1, 1) }, uInk: { value: 1.6 } }; }
  async tai(list, bao = () => {}) {
    const get = async (n) => { const r = await fetch(this.base + banTep('nv/' + n)); if (!r.ok) throw new Error('Không tải được ' + n); return r; }; let xong = 0; const buoc = () => bao(++xong / (list.length * 2 + 1)); this.dt ||= new DongTac(await (await get('dong-tac.bin')).arrayBuffer()); buoc();
    await Promise.all(list.map(async ([ten, max, sang]) => {
      const [buf, img] = await Promise.all([get(ten + '.bin').then((r) => r.arrayBuffer()).then((b) => (buoc(), b)), get(ten + '.webp').then((r) => r.blob()).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then((b) => (buoc(), b))]);
      const map = new THREE.Texture(img); map.flipY = false; map.colorSpace = THREE.NoColorSpace; map.anisotropy = 4; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.needsUpdate = true;
      const l = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, l))), n = head.dinh, raw = buf.slice(4 + l, 4 + l + n * 28), g = new THREE.InstancedBufferGeometry(), I = (C, k, o, norm, T) => new THREE.InterleavedBufferAttribute(T, k, o, norm), i16 = new THREE.InterleavedBuffer(new Int16Array(raw), 14), i8 = new THREE.InterleavedBuffer(new Int8Array(raw), 28), u16 = new THREE.InterleavedBuffer(new Uint16Array(raw), 14), u8 = new THREE.InterleavedBuffer(new Uint8Array(raw), 28);
      g.setAttribute('position', I(0, 3, 0, false, i16)); g.setAttribute('normal', I(0, 3, 8, true, i8)); g.setAttribute('outn', I(0, 3, 12, true, i8)); g.setAttribute('uv', I(0, 2, 8, true, u16)); g.setAttribute('bi', I(0, 4, 20, false, u8)); g.setAttribute('bw', I(0, 4, 24, true, u8)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(4 + l + n * 28, 4 + l + n * 28 + head.chiso * 2)), 1));
      let i0 = 4 + l + n * 28 + head.chiso * 2; const lay = (c) => { const a = new Uint16Array(buf.slice(i0, i0 + c * 2)); i0 += c * 2; return a; }, bong = lay(head.bong), vien = head.vien ? lay(head.vien) : null, nhe = head.nhe ? [lay(head.nhe), lay(head.viennhe), head.bongnhe ? lay(head.bongnhe) : bong] : null;
      this.loai[ten] = new Loai(head, g, map, this.dt, this.uni, max, sang ? this.sang.indexOf(sang) + 1 : 0, bong, vien, nhe, this.FE);
    })); return this.loai;
  }
}
