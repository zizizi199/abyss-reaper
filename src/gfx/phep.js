// Hiệu ứng vũ khí và chiêu lớn. Mọi hình vẽ bằng công thức cộng một ảnh nhiễu dựng sẵn, gom vào hai lượt vẽ (sát đất và trên không).
// Cách dàn nhịp (báo trước, chạm, xung lực, tan ngược lên) tham khảo OpenVFX (giấy phép zlib, github.com/open-era/OpenVFX); toàn bộ mã và hình ở đây viết riêng.
import * as THREE from 'three';
import { F, Quads } from './fx.js';
import { CHUA, HASH_TOON, chua } from './toon.js';
import { rng } from '../sim/map.js';

export const K = { CHEM: 0, AN: 1, SONG: 2, NUT: 3, TIA: 4, COT: 5, KIEM: 6, BUA: 7, TINH: 8, GAI: 9, QUA: 10, XOAY: 11, MAT: 12, SET: 13, LUA: 14, NO: 15, LONG: 16, SAO: 17, TRANG: 18, KHIEN: 19, SUONG: 20 };

/** Ảnh nhiễu lặp liền mép 128×128: đỏ là mây, lục là gân, lam là ô vỡ. */
export function anhNhieu() {
  const S = 128, d = new Uint8Array(S * S * 4), R = rng(77), luoi = (n) => { const g = Float32Array.from({ length: n * n }, R); return (x, y) => { x *= n / S; y *= n / S; const i = x | 0, j = y | 0, f = x - i, h = y - j, a = f * f * (3 - 2 * f), b = h * h * (3 - 2 * h), v = (p, q) => g[(q % n) * n + (p % n)]; return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b; }; };
  const L = [4, 8, 16, 32].map(luoi), M = [5, 10, 20].map(luoi), C = Array.from({ length: 26 }, () => [R() * S, R() * S]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = (y * S + x) * 4; let m = 0, w = 0.5; for (const l of L) { m += l(x, y) * w; w *= 0.5; } let g = 0; w = 0.55; for (const l of M) { g += (1 - Math.abs(l(x, y) * 2 - 1)) * w; w *= 0.5; }
    let a = 1e9, b = 1e9; for (const [cx, cy] of C) { let dx = Math.abs(x - cx), dy = Math.abs(y - cy); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); const q = Math.hypot(dx, dy); if (q < a) { b = a; a = q; } else if (q < b) b = q; }
    d[o] = Math.min(255, Math.max(0, ((m / 0.94 - 0.5) * 1.5 + 0.5) * 255)); d[o + 1] = Math.min(255, g / 0.96 * 255); d[o + 2] = Math.min(255, (b - a) * 22); d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const TO = /* glsl */`precision highp float; ${HASH_TOON} uniform sampler2D uN; in vec2 vU; in vec4 vC, vA, vM; out vec4 o;
#define PI 3.14159265
vec3 N(vec2 p) { return texture(uN, p).rgb; }
float vach(float x, float w) { return smoothstep(w, w * .55, abs(x)); }
// ba nấc màu: tối, màu gốc, sáng trắng
vec3 nac(vec3 c, float k) { if (k < .5) return mix(c * .18, c, k * 2.); k = k * 2. - 1.; return mix(c + c * k * .4, vec3(1.), k * k * k * .6); }
void main() {
  int k = int(vA.x + .5); vec2 u = vU; float r = length(u), q = vA.w, w = vM.y, s = vM.w, op = vM.z, L = vA.z, a = 0., T = uTime; vec3 c = vC.rgb;
  if (k == 0) { // vệt chém: w nửa góc quét, s dấu chiều quét và hạt giống
    if (r > 1. || r < .2) discard; float d = s < 0. ? -1. : 1., t = atan(u.x, u.y) * d / w; if (abs(t) > 1.) discard; float e = 1. - pow(1. - min(1., q * 1.7), 3.), dau = mix(-1., 1.12, e), sau = dau - t; if (sau < 0.) discard; float duoi = mix(.7, 2.15, e), z = 1. - sau / duoi; if (z < 0.) discard;
    float day = .5 * pow(z, .7) * smoothstep(0., .10, sau) * (1. - .55 * q); vec3 n = N(vec2(t * w * .16 + s * .37, r * .5)), g = N(vec2(t * w * .05 + s, r * 2.6)); float x = (.985 - r) / max(day, .001); if (x < 0. || x > 1.35) discard;
    a = smoothstep(1.35, .55, x + (n.r - .5) * .9) * smoothstep(q * 1.35 - .42, q * 1.35 - .2, n.r + (1. - x) * .35 + z * .15); float soi = smoothstep(.5, .72, g.g) * smoothstep(1.2, .3, x);
    c = nac(c, clamp(1.05 - x * 1.05 + soi * .45, 0., 1.)); c = mix(c, mix(vC.rgb * 1.3 + .08, vec3(1.), .42), smoothstep(.13, .04, x)); a *= mix(1., .75 + .35 * soi, smoothstep(.2, .8, x));
  } else if (k == 1) { // vòng ấn: q vẽ dần rồi tắt, w số cạnh
    if (r > 1.) discard; float t = atan(u.x, u.y), ve = step(fract(t / 6.2832 + .5), min(1., q * 2.6)), z = 1. - smoothstep(.72, 1., q), a1 = t + T * .7, a2 = t - T * .45; float v = vach(r - .965, .016) + vach(r - .845, .010) + vach(r - .36, .012);
    float o1 = a1 / 6.2832 * 22., i = floor(o1), f = fract(o1) - .5; vec3 h = N(vec2(i * .137 + s, .31)); float y = (r - .905) / .045; v += step(abs(y), .8) * step(abs(f), .32) * step(.5, fract(h.r * 13. + floor(f * 5.) * .37 + floor(y * 2.) * .61)) * .9;
    float n = max(3., w), m = 6.2832 / n; for (int j = 0; j < 2; j++) { float b = a2 + float(j) * m * .5, g = cos(floor(.5 + b / m) * m - b) * r; v += vach(g - .845 * cos(m * .5), .011) * step(r, .85); }
    a = min(1., v) * ve * z; float nen = smoothstep(1., .2, r) * .16 * z * min(1., q * 5.); c = mix(c * 1.25, vec3(1.), min(1., v) * (.06 + .45 * smoothstep(.16, .04, abs(q - .42)))); a = max(a, nen);
  } else if (k == 2) { // sóng xung lực: q tiến độ, w bề dày
    if (r > 1.) discard; float t = atan(u.x, u.y) / 6.2832; vec3 n = N(vec2(t * 3., s)), m = N(vec2(t * 9., r * .55 - q * .3)); float mep = .84 + .14 * n.r, b = w * (1. - q * .75); a = smoothstep(mep, mep - .025, r) * smoothstep(mep - b, mep, r); float x = clamp((mep - r) / b, 0., 1.);
    a *= mix(1., smoothstep(.35, .6, m.g), x) * (1. - smoothstep(.45, 1., q)); c = nac(c, 1. - x * .95); c = mix(c, vec3(1.), smoothstep(.10, .01, x) * .55);
  } else if (k == 3) { // vết nứt trên nền: q từ nóng rực tới nguội tắt
    if (r > 1.) discard; float t = atan(u.x, u.y) / 6.2832; vec3 n = N(u * .33 + s), m = N(vec2(r * .5, s * 1.7)); float n0 = 8., b = t * n0 + (m.r - .5) * 1.5 + (n.r - .5) * .55, i = floor(b), f = abs(fract(b) - .5), len = .45 + .55 * fract(sin(i * 12.9 + s * 7.) * 437.), mo = min(1., q * 9.); len *= mo;
    float be = (.5 - f) * r * 6.2832 / n0, day = .052 * (1. - r / max(len, .01)) + .006, v = smoothstep(day, day * .35, be) * step(r, len), oo = smoothstep(.10, .02, n.b) * step(r, .42 * mo) * .8; v = max(v, oo); float nong = 1. - smoothstep(.12, .75, q), chay = smoothstep(.75 * mo, .1, r + (n.r - .5) * .5) * .55 * (1. - smoothstep(.65, 1., q));
    c = mix(vec3(.015, .008, .03), mix(c * 1.3, vec3(1.), .38 * nong * smoothstep(.5, 1., v)), v * nong); a = max(v * (1. - smoothstep(.7, 1., q)), chay); op = mix(1., .3, v * nong);
  } else if (k == 4) { // tia: dọc trục y, L tỉ lệ dài, q độ mở
    float y = (u.y + 1.) * .5 * L, bo = smoothstep(0., 1.1, y) * smoothstep(0., .8, L - y); vec3 n = N(vec2(u.x * .3 + s, y * .16 - T * 2.6)), m = N(vec2(u.x * .55, y * .30 - T * 4.1)); float x = abs(u.x) / max(.02, q * bo * (.72 + .42 * (n.r - .5)));
    float loi = smoothstep(.42, .28, x), vo = smoothstep(1., .72, x + (m.g - .5) * .7), hao = pow(max(0., 1. - abs(u.x)), 2.4) * q * bo * .6, nh = smoothstep(.75, 1., sin(y * 2.4 - T * 34.)) * vo; a = max(vo, hao); c = mix(c * .55, c, vo); c = mix(c, vec3(1.), max(loi, nh * .55 * smoothstep(.5, .75, m.r + .15)));
  } else if (k == 5) { // cột sáng đứng, tan từ dưới lên
    float y = u.y * .5 + .5, x = abs(u.x); vec3 n = N(vec2(u.x * .55 + s, y * .22 - T * .8)), m = N(vec2(u.x * 1.6 + s, y * .10 - T * 1.3)); float be = mix(1., .72, y); a = pow(max(0., 1. - x / be), 1.3) * (.45 + .75 * smoothstep(.42, .7, m.g)) * smoothstep(1., .55, y); a *= smoothstep(q * 1.6 - .55, q * 1.6 - .2, y + n.r * .4); c = mix(c, vec3(1.), smoothstep(.30, .0, x) * .5 * (1. - y * .7));
  } else if (k == 6) { // thánh kiếm mũi chúc xuống: q tan từ chuôi... lên
    float y = u.y, x = abs(u.x); float lw = .30 * smoothstep(-1., -.70, y) * step(y, .42), d = lw - x, g = max(abs(y - .47) - .05 * (1.2 - x), x - .62), h = max(x - .055, max(.5 - y, y - .86)), pm = length(vec2(u.x * .9, (y - .9) * L * .42)) - .11, v = step(0., d); float b = max(max(v, step(g, 0.)), max(step(h, 0.), step(pm, 0.))); vec3 n = N(vec2(u.x * .4, y * .35 - T * .3) + s);
    float canh = max(v * smoothstep(.055, .01, d), max(smoothstep(-.03, -.005, g) * step(g, 0.), 0.)), song = v * smoothstep(.05, .02, x); c = mix(nac(c, .44 + .26 * step(0., u.x)), vec3(1., .93, .72), max(canh * .9, song * .55)); float tan_ = smoothstep(q * 1.7 - .5, q * 1.7 - .25, (1. - (y * .5 + .5)) * .0 + (y * .5 + .5) + n.r * .45); a = b * tan_; float hao = exp(-6. * max(0., x - lw)) * smoothstep(-1., -.6, y) * smoothstep(.95, .3, y) * .5; if (b < .5) { a = hao * tan_; op = 0.; }
  } else if (k == 7) { // búa: đầu búa ở dưới
    float y = u.y, x = abs(u.x), dd = max(abs(y + .55) - .38, x - .86 + .10 * smoothstep(.2, .38, abs(y + .55))), cn = max(x - .10, max(-y - .3, y - .96)), b = max(step(dd, 0.), step(cn, 0.)); if (b < .5) { a = exp(-5. * max(0., dd)) * .35 * (1. - q); op = 0.; } else { float thap = max(vach(u.x, .05) * step(abs(y + .55), .26), vach(y + .55, .035) * step(x, .30)), vien = dd < 0. ? smoothstep(-.07, -.02, dd) : 0.; c = mix(nac(c, .34 + .24 * step(-.55, y) + .12 * step(0., u.x)), vec3(1., .93, .72), max(thap, vien) * .9); vec3 n = N(u * .4 + s); a = smoothstep(q * 1.4 - .3, q * 1.4, n.r + .1); }
  } else if (k == 8) { // tinh thể băng: q vỡ
    float y = u.y, x = u.x + .12 * sin(s * 9.) * (y + 1.) * .5, lw = .40 * min((1. - y) / 1.25, (y + 1.5) / .95); lw = min(lw, .40); float d = lw - abs(x); if (d < 0.) discard; float m = step(.12 * sin(s * 5.) + y * .10, x), n = N(u * .5 + s).b; c = nac(c, .30 + .26 * m + .10 * step(.1, y) + (n - .5) * .12); c = mix(c, vec3(.75, .95, 1.), max(smoothstep(.06, .015, d) * .85, smoothstep(.03, .0, abs(x - .12 * sin(s * 5.) - y * .10)) * .6)); a = .9 * step(q * 1.15, n + .12); c = mix(c, vec3(1.), smoothstep(.12, 0., n + .12 - q * 1.15) * step(.01, q));
  } else if (k == 9) { // gai máu
    float y = u.y * .5 + .5, cg = .32 * sin(s * 3.) * y * y, x = u.x - cg, lw = .46 * pow(max(0., 1. - y), .8) + .015, d = lw - abs(x); if (d < 0. || y > .995) discard; float g = N(vec2(x * .8 + s, y * .7)).g; c = nac(c, .30 + .34 * step(0., x) + .2 * smoothstep(.55, .8, g)); c = mix(c, mix(vC.rgb, vec3(1.), .75), smoothstep(.075, .02, d)); c = mix(c, vec3(.05, 0., .02), smoothstep(.35, .0, y) * .6); a = smoothstep(0., .1, y);
  } else if (k == 10) { // quạ: w nhịp vỗ cánh
    float x = abs(u.x), v = sin(w), ty = v * x * .75 - x * x * .25 * v, day = .34 * (1. - x * .75) * smoothstep(1., .85, x), dy = u.y - ty; float canh = step(dy, day * .35) * step(-day * (.75 + .5 * fract(x * 7.)), dy) * step(x, .98), than = step(length(vec2(u.x * 3.4, (u.y - .02) * 1.35)), .55), dau = step(length(u - vec2(0., .43)), .13); float b = max(canh, max(than, dau)); if (b < .5) discard;
    float mep = canh * smoothstep(day * .1, day * .35, dy); c = mix(vec3(.05, .008, .03), c * 1.3, max(mep, max(.10, smoothstep(.5, .3, dy + .1) * canh * .35))); c = mix(c, vec3(1., .85, .4), step(length(vec2(x - .06, u.y - .46)), .035)); a = 1.;
  } else if (k == 11) { // xoáy nằm trên đất: w số cánh tay, s chiều quay
    if (r > 1.) discard; float d = s < 0. ? -1. : 1., t = atan(u.x, u.y) * d / 6.2832; vec3 n = N(vec2(t + r * .9 - T * .55, r * .8 + T * .12)); float arm = abs(fract(t * w + r * 1.6 * w * .4 - T * 1.1) - .5) * 2.; a = smoothstep(.35, .95, arm + (n.r - .5) * .8) * smoothstep(1., .72, r) * smoothstep(.06, .4, r); a = max(a, .22 * smoothstep(1., .5, r)) * (1. - smoothstep(.75, 1., q)) * min(1., q * 10. + step(q, 0.)); c = mix(c * .35, mix(c, vec3(1.), .45), smoothstep(.6, 1., arm) * smoothstep(.95, .4, r));
  } else if (k == 12) { // con mắt: q độ mở mí, u.x nhìn lệch theo s
    float lid = .62 * q * (1. - u.x * u.x), d = lid - abs(u.y); if (r > 1.) discard; if (d < 0.) { a = exp(6. * d) * .55 * q; op = 0.; } else { float x = u.x - s * .22, R = length(vec2(x, u.y)), t = atan(u.y, x); vec3 n = N(vec2(t * .8, R * .5)); vec3 lt = mix(vec3(.95, .82, .80), vec3(.55, .05, .12), smoothstep(.45, 1., abs(u.x)) + .5 * smoothstep(.62, .75, n.g)); float ir = smoothstep(.46, .44, R); vec3 mi = nac(c, .25 + .6 * n.g * smoothstep(.1, .45, R)); mi = mix(mi, vec3(1., .85, .3), smoothstep(.22, .10, R)); lt = mix(lt, mi, ir); lt = mix(lt, vec3(.02, 0., .02), step(abs(x) * (1. + u.y * u.y * 6.), .075) * ir); lt = mix(vec3(.03, .0, .03), lt, smoothstep(.0, .09, d)); lt = mix(lt, vec3(1.), step(length(vec2(x + .14, u.y - .15)), .06)); c = lt; a = 1.; }
  } else if (k == 13) { // sét: nhảy hình 24 lần mỗi giây, có nhánh
    float y = u.y, b = floor(T * 24.) * .173 + s, m = 1. - y * y; vec3 n = N(vec2(y * L * .045 + b, b * 1.7)), g = N(vec2(y * L * .16 - b, b)); float x0 = ((n.r - .5) * 1.5 + (g.r - .5) * .55) * m, d = abs(u.x - x0), y1 = (y - fract(b * 3.1) * .8 + .2) * 2.2, nh = abs(u.x - x0 - y1 * .55 * sign(g.g - .5)) + step(y1, 0.) * 9. + step(1., y1) * 9.; float e = 1. - q; a = smoothstep(.17, .06, d) * step(.05, e) + smoothstep(.09, .03, nh) * .8 * e; float hao = exp(-d * 5.) * .5 * m; c = mix(c, vec3(1.), smoothstep(.11, .03, d)); a = max(a * smoothstep(1., .6, q + g.r * .4), hao * e); op *= step(.4, a);
  } else if (k == 14) { // lưỡi lửa lớn
    float y = u.y * .5 + .5; vec3 n = N(vec2(u.x * .28 + s, y * .34 - T * .85)), m = N(vec2(u.x * .5 - s, y * .55 - T * 1.35)); float lw = .72 * smoothstep(0., .16, y) * pow(max(0., 1. - y), .75), d = lw - abs(u.x + (n.r - .5) * .7 * y), v = d + (m.r - .5) * .42 * (.35 + y) - q * .5; a = smoothstep(.0, .05, v); c = mix(vC.rgb * vec3(.75, .42, .5), vC.rgb, smoothstep(.04, .14, v)); c = mix(c, mix(vC.rgb, vec3(1., .62, .12), .8), smoothstep(.16, .28, v)); c = mix(c, vec3(1., .85, .45), smoothstep(.30, .46, v)); op = .6;
  } else if (k == 15) { // nổ: cầu lửa nở ra rồi thành khói
    vec3 n = N(u * .30 + s + vec2(0., -q * .12)), m = N(u * .62 - s); float f = n.r * .65 + m.r * .35, R = r / (.35 + .62 * sqrt(q)); a = smoothstep(1.02, .92, R + (f - .5) * .75); float lo = smoothstep(q * 1.5 - .62, q * 1.5 - .42, f + (1. - R) * .10); a *= lo; float nong = clamp(1.25 - q * 1.9 - R * .55 + (f - .5) * 1.3, 0., 1.); c = nong > .62 ? mix(vC.rgb, vec3(1., .85, .5), (nong - .62) * 2.6) : nong > .25 ? mix(vC.rgb * vec3(.55, .3, .4), vC.rgb, (nong - .25) * 2.7) : mix(vec3(.07, .04, .09), vC.rgb * vec3(.55, .3, .4), nong * 4.); op = .92;
  } else if (k == 16) { // lông quạ
    float y = u.y, lw = .34 * pow(max(0., sin((y * .5 + .5) * PI)), .6) * step(y, .97), x = abs(u.x) ; float d = lw - x; if (d < 0. && x > .035) discard; float ria = step(.18, fract(y * 9. + x * 5.)); c = mix(vec3(.05, .03, .09), c, max(smoothstep(.09, .02, d), step(x, .035))); if (ria < .5 && x > .1) discard; a = 1.;
  } else if (k == 18) { // trăng máu: q độ hiện
    float R = r / .62; vec3 n = N(u * .42 + s), m = N(u * .95 - s); if (R < 1.) { float l = smoothstep(1.1, -.3, dot(u, vec2(.6, -.7)) / .62 + (n.r - .5) * .5), h = smoothstep(.10, .03, m.b) * .35 + step(.62, n.g) * .18; c = mix(vC.rgb * .28, vC.rgb * 1.15, floor(l * 3.) / 3.); c = mix(c, vC.rgb * .22, h); c = mix(c, mix(vC.rgb, vec3(1.), .55), smoothstep(.90, .985, R)); a = q; op = 1.; } else { float t = atan(u.y, u.x), g = N(vec2(t * .64, T * .10)).r; a = pow(max(0., 1. - (R - 1.) / .62), 2.6) * (.55 + .6 * smoothstep(.35, .7, g)) * q; op = 0.; }
  } else if (k == 19) { // khiên oan hồn: q vỡ dần
    float y = u.y, x = abs(u.x), hw = y > 0. ? .66 : .66 * pow(max(0., 1. + y / .94), .62), d = max(x - hw, y - .74 + .16 * x * x * 2.); vec3 n = N(u * .5 + s + vec2(0., -T * .25)); if (d > .035) { a = exp(-6. * d) * .65 * smoothstep(1., .75, r); op = 0.; } else {
      c = mix(vC.rgb * .22, vC.rgb * .75, .5 * n.r + .35 * (y * .5 + .5)); if (u.x < 0.) c *= .78; vec2 p = (u - vec2(0., .10)) / .50; float so = max(length((p - vec2(0., .20)) / vec2(.72, .66)) - 1., -9.), ham = max(abs(p.x) - .40, abs(p.y + .55) - .26); if (min(so, ham) < 0.) { c = mix(vC.rgb, vec3(1.), .55); vec2 m = vec2(abs(p.x) - .28, p.y - .10); if (length(m / vec2(.21, .20)) < 1. || (abs(p.x) * 1.6 + p.y + .16 < .12 && p.y > -.34 && p.y < -.06) || (p.y < -.44 && abs(fract(p.x * 4.2) - .5) > .40)) c = vC.rgb * .10; }
      c = mix(c, mix(vC.rgb, vec3(1.), .7), smoothstep(-.13, -.10, d)); if (d > -.045) c = vC.rgb * .16; a = .92 * step(q * 1.1, n.b + .06); op = .75; }
  } else if (k == 20) { // sương độc: q độ tan
    vec3 n = N(u * .34 + s + vec2(T * .045, -T * .03)), m = N(u * .78 - s * 1.7 - vec2(T * .06, T * .08)); float d = r + (n.r - .5) * .95 + (m.g - .5) * .40 + q * .75, v = n.g * .55 + m.r * .45; a = smoothstep(.98, .52, d) * .74; float b = smoothstep(.40, .44, v) * .5 + smoothstep(.54, .58, v) * .5; c = mix(vC.rgb * vec3(.10, .20, .12), mix(vC.rgb * vec3(.28, .42, .30), vC.rgb * vec3(.70, .82, .70), b), .35 + .65 * b); c += vC.rgb * .40 * smoothstep(.20, .0, abs(d - .74)); a *= .45 + .55 * b; op = .80;
  } else { // thiên thạch: đầu ở dưới, đuôi lửa phía trên
    vec2 p = vec2(u.x, (u.y + .62) * L * .5); float R = length(p); vec3 n = N(p * .35 + s); if (R < .5 + (n.b - .5) * .10) { float l = dot(normalize(p + .001), normalize(vec2(-.5, .8))); c = mix(vec3(.10, .05, .10), vC.rgb * .55, step(.1, l + (n.r - .5))); c = mix(c, mix(vC.rgb, vec3(1.), .55), smoothstep(.16, .05, n.b)); c = mix(c, vec3(1., .95, .8), smoothstep(.30, .52, R) * step(p.y, .1)); a = 1.; }
    else { float y = (u.y + .62) / 1.62; vec3 m = N(vec2(u.x * .35 + s, y * .7 - T * 2.4)); float lw = .66 * pow(max(0., 1. - max(0., y)), .8) * smoothstep(-.42, -.1, y), v = lw - abs(u.x + (m.r - .5) * .5 * y); a = smoothstep(0., .08, v + (m.g - .5) * .25); c = nac(vC.rgb, clamp(v * 2.4 + (1. - y) * .25, 0., 1.)); op = .4; }
  }
  a *= vC.a; if (a < .004) discard; o = vec4(srgb(c) * a, a * op);
}`;

const TAU = Math.PI * 2, cl = (t) => Math.min(1, Math.max(0, t)), ra = (t) => 1 - (1 - cl(t)) ** 3, vao = (t) => cl(t) ** 3, sm = (t) => { t = cl(t); return t * t * (3 - 2 * t); };
const mau = (h) => new THREE.Color(h);
export const M = { lua: mau('#ff7a1e'), bang: mau('#7fd8ff'), toi: mau('#9a4dff'), set: mau('#ffd93a'), mau: mau('#e8173f'), thanh: mau('#ffb936'), hon: mau('#45f0b8'), than: mau('#ff4a0a'), trang: mau('#ffffff'), dien: mau('#8fb4ff'), tim: mau('#c04dff'), doc: mau('#8fe83a'), lucdiep: mau('#2fd06a'), trong: mau('#ff6f5a'), oan: mau('#5fd2ff'), quy: mau('#7d66ff') };

const XUONG_VO = mau('#e9dfc8');
export class Phep {
  constructor(scene, parts) {
    const n = { uN: { value: anhNhieu() }, ...CHUA }, to = chua(TO); this.cao = new Quads(420, to, n); this.thap = new Quads(260, to, n); this.thap.mesh.renderOrder = -4; this.cao.mesh.renderOrder = 6; scene.add(this.cao.mesh, this.thap.mesh); this.parts = parts; this.list = [];
  }
  xoa() { this.list.length = 0; }
  begin() { this.cao.begin(); this.thap.begin(); }
  /** Thêm một hiệu ứng: ve(u, t) gọi mỗi khung hình, u chạy 0..1 trong life giây, bắt đầu sau cho giây. den: gọi một lần lúc bắt đầu. */
  them(life, ve, cho = 0, den = null) { if (this.list.length < 260) this.list.push({ life, ve, t: -cho, den }); }
  ve(dt) { let k = 0; for (const e of this.list) { e.t += dt; if (e.t >= e.life) continue; this.list[k++] = e; if (e.t < 0) continue; if (e.den) { e.den(); e.den = null; } e.ve(e.t / e.life, e.t, dt); } this.list.length = k; }
  end() { this.cao.end(); this.thap.end(); }
  /** Nằm trên đất. Máy yếu (nhe) bỏ các lớp xoáy mờ: rộng gần nửa màn hình mà khó thấy. */
  dat(k, x, z, r, c, a = 1, o = {}) { if (this.nhe && k === K.XOAY && a < 0.6) return; this.thap.put(k, x, o.y || 0.055, z, r, c, a, { flat: 1, op: 0.25, ...o }); }
  /** Đứng thẳng, chân chạm độ cao y. */
  dung(k, x, y, z, r, len, c, a = 1, o = {}) { this.cao.put(k, x, y + r * len * 0.86, z, r, c, a, { len, op: 0.3, ...o }); }
  tan(n, o, v, up) { this.parts.burst(n, o, v, up); }

  /** Lúc chạm đất của các đòn nặng: chớp, sóng, vết nứt, đá văng. */
  cham(x, z, r, c, { nut = 1, manh = 1 } = {}) {
    this.them(0.42, (u) => this.dat(K.SONG, x, z, r * (0.45 + 0.95 * ra(u)), c, 1, { q: u, w: 0.42, seed: x })); if (nut) this.them(1.5, (u) => this.dat(K.NUT, x, z, r * 1.05 * nut, c, 1, { q: u, seed: (x * 0.7 + z) % 7, op: 1 }));
    this.them(0.13, (u) => this.cao.put(K.NO, x, 0.7, z, r * 0.8, M.trang, 1 - u, { q: 0.05, op: 0 }));
    if (manh) this.tan(Math.round(12 * manh), { kind: F.SHARD, x, y: 0.2, z, col: DA, size: 0.15, life: 0.8, g: 15, op: 1, spin: 9 }, r * 2.1, 6.5); this.tan(8, { kind: F.PUFF, x, y: 0.15, z, col: BUI, size: 0.3, grow: 0.7, life: 0.65, g: -0.4, drag: 3.6, op: 1, alpha: 0.8 }, r * 2.2, 0.8); this.tan(12, { x, y: 0.3, z, col: c, size: 0.09, life: 0.6, g: 5, stretch: 2.5 }, r * 2.6, 5);
  }

  // ---------------------------------------------------------------- từng vũ khí. h: người đánh (có x, z, aim)
  chem(h, a, r, side) { this.them(0.26, (u) => this.cao.put(K.CHEM, h.x + Math.sin(a) * 0.2, 0.8, h.z + Math.cos(a) * 0.2, r * (0.95 + 0.08 * u), M.lua, 1, { flat: 1, rot: a, w: 1.3, q: u, op: 0.35, seed: (side ? -1 : 1) * (1 + (r * 7) % 1) })); }
  /** Nhát thứ ba của Kiếm Tro: vòng lửa rộng, đất cháy xém. */
  chemLua(h, a, r) {
    for (const [k, c, w, t] of [[1, M.than, 2.2, 0.42], [0.8, M.lua, 2, 0.34]]) this.them(t, (u) => this.cao.put(K.CHEM, h.x, 0.7 + (1 - k) * 0.8, h.z, r * k * (0.92 + 0.12 * u), c, 1, { flat: 1, rot: a, w, q: u, op: 0.35, seed: 1.7 * k }));
    for (let i = 0; i < 6; i++) { const b = a - 1.7 + i * 0.68, x = h.x + Math.sin(b) * r * 0.8, z = h.z + Math.cos(b) * r * 0.8; this.them(0.5, (u) => this.dung(K.LUA, x, 0, z, 0.42 * (1 - u * 0.4), 1.7, M.lua, 1, { q: u, seed: i * 1.3 }), 0.05 + i * 0.022); }
    this.tan(18, { x: h.x + Math.sin(a) * r * 0.5, y: 0.7, z: h.z + Math.cos(a) * r * 0.5, col: M.lua, size: 0.1, life: 0.6, g: 3, stretch: 2.6 }, r * 2.2, 3.5);
  }
  /** Quét trọn vòng: hái, đại kiếm, Tử Thần. */
  quet(h, a, r, c, c2, t = 0.38) {
    const s = h.phia = -(h.phia || 1); this.them(t, (u) => { const x = h.x, z = h.z; this.cao.put(K.CHEM, x, 0.75, z, r * (0.94 + 0.08 * u), c, 1, { flat: 1, rot: a, w: 3.1, q: u, op: 0.3, seed: s * 1.3 }); this.cao.put(K.CHEM, x, 0.95, z, r * 0.72, c2, 0.85, { flat: 1, rot: a + 0.5 * s, w: 3.1, q: cl(u * 1.1), op: 0.15, seed: s * 2.1 }); });
  }
  hai(h, a, r) { this.quet(h, a, r, M.hon, M.dien); this.them(0.45, (u) => this.dat(K.XOAY, h.x, h.z, r * (1.05 - 0.45 * u), M.hon, 0.7 * (1 - u), { q: 0.4, w: 3, seed: -1, op: 0.1 })); for (let i = 0; i < 9; i++) { const b = i / 9 * TAU; this.parts.add({ x: h.x + Math.sin(b) * r, y: 0.4, z: h.z + Math.cos(b) * r, vx: -Math.sin(b) * r * 2.6, vz: -Math.cos(b) * r * 2.6, g: 0, drag: 1, life: 0.34, size: 0.12, col: M.hon, stretch: 2.4 }); } }
  daiKiem(h, a, r) { this.quet(h, a, r, M.thanh, M.trang, 0.42); this.hinh?.quetKiem(h, a, r); this.them(0.5, (u) => this.dat(K.SONG, h.x, h.z, r * (0.5 + 0.9 * ra(u)), M.thanh, 0.8, { q: u, w: 0.3, seed: 2 }), 0.12); this.tan(14, { x: h.x, y: 0.8, z: h.z, col: M.thanh, size: 0.1, life: 0.6, g: 2, stretch: 2.4 }, r * 2.4, 3); }

  /** Búa thánh rơi xuống chỗ đông. */
  bua(x, z, r, cho) {
    this.them(cho + 0.35, (u, t) => this.dat(K.AN, x, z, r, M.thanh, t < cho ? 0.95 : 0.95 * (1 - (t - cho) / 0.35), { q: Math.min(0.6, t / cho * 0.6), w: 4, seed: 0.3 })); const roi = 0.17;
    this.them(roi + 0.3, (u, t) => { const k = cl(t / roi), y = (1 - vao(k)) * 6.5; this.dung(K.BUA, x, y, z, r * 0.52, 1.75, M.thanh, 1, { op: 1, q: cl((t - roi - 0.08) / 0.22), rot: (1 - k) * 0.35, seed: x }); if (k < 1) this.dung(K.COT, x, y + 0.8, z, r * 0.45, 3, M.thanh, 0.7, { op: 0 }); }, cho - roi);
    this.them(0.4, (u) => this.dung(K.COT, x, 0, z, r * 0.62 * (1 - 0.4 * u), 2.4, M.thanh, 0.85, { q: u, op: 0 }), cho, () => { this.cham(x, z, r, M.thanh); this.rung?.(0.34); });
  }
  /** Thánh kiếm khổng lồ của Đại Kiếm Phán Quyết. */
  thanhKiem(x, z, r, cho) {
    const roi = 0.13, S = r * 0.40; this.hinh?.giangKiem(x, z, r, cho); this.them(cho + 1.1, (u, t) => this.dat(K.AN, x, z, r * 1.12, M.thanh, 1, { q: t < cho ? t / cho * 0.5 : 0.5 + (t - cho) / 1.1 * 0.5, w: 3, seed: 1.1 }));
    this.them(0.3, (u) => { const k = Math.sin(u * Math.PI); this.cao.put(K.SONG, x, 7.4, z, 0.9 * k, M.trang, 0.0001 + k, { q: 0.1, w: 0.9, op: 0 }); this.cao.put(K.COT, x, 5.8, z, 0.5 * k, M.thanh, k, { len: 5, op: 0 }); }, Math.max(0, cho - 0.34));
    this.them(roi + 0.85, (u, t) => { const k = cl(t / roi), y = (1 - vao(k)) * 7 - 0.55 * ra((t - roi) * 9);  if (k < 1) this.dung(K.COT, x, y + 1.5, z, S * 1.1, 3.4, M.trang, 0.7, { op: 0 }); }, cho - roi);
    this.them(0.75, (u) => { this.dung(K.COT, x, 0, z, r * 0.6 * (1 - 0.5 * u), 2.6, M.thanh, 0.5, { q: u, op: 0 }); for (const g of [0, 1]) this.thap.put(K.TIA, x, 0.07, z, 0.42 * (1 - u), M.thanh, 1 - u, { flat: 1, rot: Math.PI / 4 + g * Math.PI / 2, len: r * 1.7 * (0.5 + 0.5 * ra(u * 3)) / 0.42, q: 0.8 * (1 - u), op: 0.1, seed: g }); }, cho, () => { this.cham(x, z, r * 1.15, M.thanh, { nut: 1.1, manh: 1.8 }); this.rung?.(0.75); this.tieng?.('bell', 0.7); });
    this.them(0.6, (u) => this.dat(K.SONG, x, z, r * (0.5 + 1.5 * ra(u)), M.trang, 0.7, { q: u, w: 0.22, seed: 5 }), cho + 0.07);
    for (let i = 0; i < 14; i++) { const b = i * 2.4, d = r * (0.2 + 0.8 * ((i * 0.37) % 1)); this.them(0.01, () => this.parts.add({ x: x + Math.sin(b) * d, y: 0.2, z: z + Math.cos(b) * d, vy: 2.2 + (i % 4) * 0.7, g: -0.6, drag: 0.5, life: 1.1, size: 0.1, col: M.thanh }), cho + 0.1 + i * 0.03); }
  }
  datThanh(x, z, r, life) { this.them(life, (u, t) => { const m = Math.min(1, t * 5, (life - t) * 3); this.dat(K.AN, x, z, r, M.thanh, 0.55 * m, { q: 0.6, w: 4, seed: 0.8, op: 0.1 }); if (Math.random() < 0.3) { const b = Math.random() * TAU, d = Math.random() * r; this.parts.add({ x: x + Math.sin(b) * d, y: 0.1, z: z + Math.cos(b) * d, vy: 1.8, g: 0, drag: 0.4, life: 0.8, size: 0.08, col: M.thanh }); } }); }

  /** Khối băng ôm lấy con quái, hết giờ thì vỡ. theo(): trả về con quái hoặc null. */
  dong(theo, s) { let x = 0, z = 0, co = 1; this.them(s + 0.22, (u, t) => { const f = theo(); if (f) { x = f.x; z = f.z; co = f.beo || 1; } else if (!x && !z) return; const k = ra(t * 8), v = cl((t - s) / 0.22); for (const [dx, h, g] of [[-0.3, 0.8, 0.4], [0.28, 0.95, 1.7], [0, 1.25, 2.9]]) this.dung(K.TINH, x + dx * co * 0.7, -0.05, z - dx * co * 0.7 + (g > 2 ? 0.1 : 0.25), 0.42 * co * k, 1.55 * h, M.bang, 0.8, { q: v, seed: g, op: 0.55 }); if (v > 0 && t - s < 0.03) this.tan(8, { kind: F.SHARD, x, y: 0.8, z, col: M.bang, size: 0.12, life: 0.5, g: 12, op: 0.8, spin: 8 }, 3.2, 3.5); }); }
  chay(theo, s) { this.them(s, (u, t) => { const f = theo(); if (!f) return; for (let i = 0; i < 2; i++) this.dung(K.LUA, f.x + (i ? 0.18 : -0.16), 0.1, f.z + (i ? -0.1 : 0.16), 0.34, 1.9, M.lua, 0.95, { q: Math.max(0, u - 0.75) * 3, seed: i * 2.2 + f.id * 0.3 }); void t; }); }
  /** Nổ băng cả vùng của Bão Từ Băng Giá. */
  bangNo(h, x, z, r) {
    this.them(0.55, (u) => { this.dat(K.SONG, x, z, r * (0.3 + 0.95 * ra(u)), M.bang, 1, { q: u, w: 0.5, seed: 3 }); this.cao.put(K.SONG, x, 0.7, z, r * (0.25 + 0.85 * ra(u)), M.trang, 0.6 * (1 - u), { flat: 1, q: u, w: 0.2, op: 0, seed: 4 }); }); this.them(1.6, (u) => this.dat(K.NUT, x, z, r, M.bang, 0.9, { q: 0.1 + u * 0.9, seed: 2.2, op: 0.5 }));
    this.hinh?.noBang(x, z, r);
    this.tan(26, { x, y: 0.6, z, col: M.bang, size: 0.1, life: 0.7, g: 1.5, stretch: 2 }, r * 2.4, 3); this.rung?.(0.4);
  }
  set(x, z, x2, z2, i, c = M.set, day = 0.55) { const dx = x2 - x, dz = z2 - z, l = Math.hypot(dx, dz) || 0.1, a = Math.atan2(dx, dz), s = Math.random() * 9; this.them(0.24, (u) => { this.cao.put(K.SET, (x + x2) / 2, 1, (z + z2) / 2, day, c, 1, { flat: 1, rot: a, len: l / day / 1.9, q: u, op: 0.4, seed: s }); this.dat(K.SONG, x2, z2, 0.9 * ra(u * 2), c, 0.8 * (1 - u), { q: u, w: 0.5, op: 0 }); }, i * 0.035); this.tan(5, { x: x2, y: 1, z: z2, col: c, size: 0.09, life: 0.3, g: 7, stretch: 3 }, 4.5, 3); }
  /** Gai máu trồi dọc mặt đất. */
  gai(x, z, r, cho) { const s = Math.abs(x * 3.7 + z) % 6; this.them(cho, (u) => this.dat(K.NUT, x, z, r, M.mau, 0.8, { q: u * 0.12, seed: s, op: 0.6 })); this.them(0.6, (u) => { const k = ra(u * 6) * (1 - sm((u - 0.6) / 0.4)); for (let i = 0; i < 3; i++) { const b = s + i * 2.1, d = i ? r * 0.42 : 0; this.dung(K.GAI, x + Math.sin(b) * d, -0.05, z + Math.cos(b) * d, r * (i ? 0.34 : 0.5), (i ? 1.5 : 1.95) * k + 0.02, M.mau, 1, { op: 1, rot: Math.sin(b) * (i ? 0.35 : 0.1), seed: s + i }); } this.dat(K.NUT, x, z, r, M.mau, 1 - u, { q: 0.12 + u * 0.7, seed: s, op: 0.8 }); }, cho, () => { this.tan(6, { x, y: 0.3, z, col: M.mau, size: 0.1, life: 0.5, g: 11, op: 0.8, stretch: 1.6 }, 2.6, 5); this.tieng?.('gai', 0.5); }); }
  /** Vũng lửa. */
  vung(x, z, r, life, bang) { const s = Math.abs(x * 7 + z * 3) % 9; this.them(life, (u, t) => { const m = Math.min(1, t * 7, (life - t) * 3); this.dat(K.NUT, x, z, r * 1.05, bang ? M.bang : M.lua, m, { q: 0.12, seed: s, op: 0.9 }); this.dat(K.XOAY, x, z, r, M.than, 0.5 * m, { q: 0.4, w: 2, seed: 1, op: 0.15 }); for (let i = 0; i < 6; i++) { const b = i * 2.4 + s, d = r * (0.15 + 0.68 * ((i * 0.37 + 0.2) % 1)), b2 = bang && i % 2; if (b2) this.dung(K.TINH, x + Math.sin(b) * d, -0.05, z + Math.cos(b) * d, 0.26 * m, 1.5, M.bang, 0.9, { seed: i, op: 0.6 }); else this.dung(K.LUA, x + Math.sin(b) * d, 0, z + Math.cos(b) * d, 0.44 * m, 1.75 + 0.3 * Math.sin(t * 5 + i), M.lua, 1, { seed: s + i }); } }); if (!bang) { this.them(0.3, (u) => this.cao.put(K.NO, x, 0.6, z, r * 1.1, M.lua, 1, { q: u * 0.9, seed: s })); this.tan(10, { kind: F.SHARD, x, y: 0.6, z, col: M.set, size: 0.09, life: 0.5, g: 12, op: 0.7, spin: 9 }, 3.4, 3.5); } }
  /** Thiên thạch băng hoặc lửa. */
  thach(x, z, r, cho, bang) {
    const c = bang ? M.bang : M.lua, bay = 0.46, s = Math.abs(x + z) % 5; this.hinh?.roiThach(x, z, r, cho, bang); this.them(cho, (u) => this.dat(K.AN, x, z, r, c, 0.8, { q: Math.min(0.62, u), w: bang ? 6 : 5, seed: s })); this.them(bay, (u) => { const h = 10 * (1 - u);  if (Math.random() < 0.8) this.parts.add({ kind: F.PUFF, x: x + h * 0.4, y: 1 + h, z, vy: 0.4, g: 0, size: 0.22, grow: 0.7, life: 0.45, col: BUI, op: 1, alpha: 0.6 }); }, Math.max(0, cho - bay));
    this.them(0.5, (u) => this.cao.put(K.NO, x, 0.75 + u * 0.5, z, r * 1.05, c, 1, { q: u, seed: s, op: bang ? 0.4 : 1 }), cho, () => { this.cham(x, z, r, c, { manh: 1.4 }); this.rung?.(0.36); this.tieng?.('slam', 0.45); });
  }
  /** Tử Thần vung hái. */
  gat(x, z, r, a) { const h = { x, z, phia: 1 }; this.quet(h, a, r, M.hon, M.tim, 0.5); this.them(0.42, (u) => this.cao.put(K.CHEM, x, 1.5, z, r * (0.8 + 0.35 * u), M.trang, 0.5, { flat: 1, rot: a + 2, w: 3.1, q: u, op: 0, seed: -2.3 }), 0.06); this.them(0.9, (u) => this.dat(K.XOAY, x, z, r * (1.1 - 0.3 * u), M.hon, 0.9 * (1 - u), { q: 0.4, w: 4, seed: -1, op: 0.35 })); this.them(0.55, (u) => this.dat(K.SONG, x, z, r * (0.5 + 0.8 * ra(u)), M.hon, 1, { q: u, w: 0.35, seed: 1 }), 0.05); this.tan(20, { x, y: 0.7, z, col: M.hon, size: 0.13, life: 0.9, g: -2, stretch: 1.4 }, r * 1.7, 2.5); this.rung?.(0.42); this.tieng?.('hai', 0.8); }
  goi(x, z) { this.them(0.9, (u) => this.dat(K.AN, x, z, 1.1, M.hon, 1, { q: u, w: 5, seed: x })); this.them(0.6, (u) => this.dung(K.COT, x, 0, z, 0.55, 2.3, M.hon, 0.8, { q: u, op: 0 }), 0.12); this.tan(8, { x, y: 0.1, z, col: M.hon, size: 0.1, life: 0.6, g: -2 }, 1.2, 2.2); }
  /** Xương hết hạn: tan thành một vụ nổ hồn. */
  honNo(x, z, r) { this.them(0.4, (u) => { this.dat(K.SONG, x, z, r * (0.3 + 0.9 * ra(u)), M.hon, 1, { q: u, w: 0.5, seed: x }); this.cao.put(K.NO, x, 0.6, z, r * 0.6, M.hon, 0.8, { q: u, seed: z, op: 0.1 }); }); this.tan(10, { x, y: 0.6, z, col: M.hon, size: 0.11, life: 0.6, g: -1.5, stretch: 1.6 }, r * 1.8, 2.5); this.tan(5, { kind: F.SHARD, x, y: 0.6, z, col: XG, size: 0.12, life: 0.7, g: 13, op: 1, spin: 8 }, 3, 4); }
  ghep(h) { for (const [r, w, t] of [[3.4, 3, 1.5], [2.1, 5, 1.3]]) this.them(t, (u) => this.dat(K.AN, h.x, h.z, r * (0.8 + 0.2 * ra(u * 3)), M.thanh, 1, { q: u, w, seed: w })); this.them(1.1, (u) => { this.dung(K.COT, h.x, 0, h.z, 1.5 * (1 - 0.3 * u), 3.2, M.thanh, 1, { q: u, op: 0 }); this.dung(K.COT, h.x, 0, h.z, 0.6, 7, M.trang, 0.9 * (1 - u), { q: u, op: 0 }); }, 0.2); for (const t of [0.25, 0.45]) this.them(0.7, (u) => this.dat(K.SONG, h.x, h.z, 6.5 * ra(u), t > 0.3 ? M.trang : M.thanh, 1, { q: u, w: 0.35, seed: t }), t); this.rung?.(0.7); }

  // ---------------------------------------------------------------- chiêu đặc biệt của sáu nhân vật
  /** Kael: thủ thế giữa lốc lửa, rồi nổ tung. */
  kaelThu(h, r, dai) { this.them(dai, (u, t) => { this.dat(K.AN, h.x, h.z, r * 0.62, M.lua, 1, { q: Math.min(0.6, t * 2), w: 3, seed: 1.2 }); this.dat(K.XOAY, h.x, h.z, r * (0.5 + 0.5 * u), M.than, 0.9, { q: 0.4, w: 4, seed: 1, op: 0.35 }); for (let i = 0; i < 3; i++) this.cao.put(K.CHEM, h.x, 0.35 + i * 0.6, h.z, 1.15 + i * 0.12, M.lua, 0.9, { flat: 1, rot: t * (11 - i * 2) + i * 2, w: 2.4, q: 0.36, op: 0.3, seed: 1 + i }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * 4, d = r * 0.42; this.dung(K.LUA, h.x + Math.sin(a) * d, 0, h.z + Math.cos(a) * d, 0.3 + 0.3 * u, 2, M.lua, 1, { seed: i }); } }); }
  kaelNo(x, z, r) {
    this.cham(x, z, r, M.lua, { nut: 1.1, manh: 2 }); this.them(0.7, (u) => this.cao.put(K.NO, x, 1.1, z, r * 0.95, M.lua, 1, { q: u, seed: 2, op: 1 })); this.them(0.55, (u) => { for (const [k, y, c] of [[1.1, 0.6, M.than], [0.85, 1.1, M.lua], [0.55, 1.6, M.set]]) this.cao.put(K.CHEM, x, y, z, r * k * (0.8 + 0.35 * u), c, 1, { flat: 1, rot: y * 3, w: 3.1, q: u, op: 0.3, seed: y }); });
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, d = r * (0.55 + 0.4 * (i % 2)); this.them(0.7, (u) => this.dung(K.LUA, x + Math.sin(a) * d, 0, z + Math.cos(a) * d, 0.75 * (1 - u * 0.5), 2.2, M.lua, 1, { q: u, seed: i * 1.1 }), 0.03 + (i % 2) * 0.07); } this.them(0.6, (u) => this.dung(K.COT, x, 0, z, r * 0.5, 3, M.lua, 1, { q: u, op: 0 })); this.tan(34, { x, y: 0.8, z, col: M.lua, size: 0.13, life: 0.9, g: 4, stretch: 2.6 }, r * 3, 6);
  }
  /** Seraphine: lỗ đen hút mọi thứ rồi sập lại. */
  gieng(x, z, r, dai) {
    this.them(dai, (u, t) => { const m = Math.min(1, t * 4); this.dat(K.XOAY, x, z, r * 1.15 * m, M.toi, 1, { q: 0.4, w: 3, seed: 1, op: 0.8 }); this.dat(K.XOAY, x, z, r * 0.7 * m, M.tim, 0.8, { q: 0.4, w: 5, seed: 1, op: 0.2 }); for (let i = 0; i < 3; i++) { const k = 1 - ((t * 1.1 + i / 3) % 1); this.dat(K.SONG, x, z, r * k + 0.1, M.tim, 1 - k, { q: 0.2, w: 0.25, seed: i, op: 0 }); } this.cao.put(K.SONG, x, 1.1, z, (0.95 + 0.4 * u) * m, M.tim, 1, { q: 0.06, w: 0.45, seed: t, op: 0.1 }); this.cao.put(K.XOAY, x, 1.1, z, (0.8 + 0.35 * u) * m, M.toi, 1, { q: 0.4, w: 2, seed: 1, op: 1 }); this.cao.put(K.CHEM, x, 1.1, z, (1.5 + 0.5 * u) * m, M.tim, 0.9, { flat: 1, rot: t * 9, w: 2.8, q: 0.36, op: 0.15, seed: 1 }); for (let i = 0; i < 2; i++) { const a = Math.random() * TAU; this.parts.add({ x: x + Math.sin(a) * r, y: 0.3 + Math.random(), z: z + Math.cos(a) * r, vx: -Math.sin(a) * r * 2.4, vz: -Math.cos(a) * r * 2.4, g: 0, drag: 0, life: 0.4, size: 0.12, col: M.tim, stretch: 2.4 }); } });
  }
  giengNo(x, z, r) { this.cham(x, z, r * 1.2, M.toi, { nut: 1.1, manh: 1 }); this.them(0.55, (u) => { this.cao.put(K.NO, x, 1, z, r * 1.15, M.tim, 1, { q: u, seed: 1, op: 0.35 }); this.dung(K.COT, x, 0, z, r * 0.55, 3, M.tim, 1, { q: u, op: 0 }); }); this.them(0.6, (u) => this.dat(K.SONG, x, z, r * 2 * ra(u), M.tim, 1, { q: u, w: 0.3, seed: 3 }), 0.05); this.tan(28, { x, y: 0.9, z, col: M.tim, size: 0.12, life: 0.8, g: 1, stretch: 2.4 }, r * 3.6, 4); }
  /** Vesna: trăng máu lên cao, tên trút xuống. */
  trang(h, r, dai) {
    this.them(dai + 0.6, (u, t) => { const m = Math.min(1, t * 2.6, (dai + 0.6 - t) * 2.2), y = 3 + 1.2 * ra(t * 1.4); this.cao.put(K.TRANG, h.x - 1.4, y, h.z - 1.4, 2.2, M.mau, 1, { q: m, seed: 0.7, op: 1 }); this.dat(K.AN, h.x, h.z, r * 0.5, M.mau, 0.75 * m, { q: 0.6, w: 7, seed: 2.6, op: 0.15 }); this.dat(K.XOAY, h.x, h.z, r * 0.62, M.mau, 0.35 * m, { q: 0.4, w: 2, seed: 1, op: 0.1 }); this.dung(K.COT, h.x, 0, h.z, 0.7, 3.4, M.mau, 0.5 * m, { q: 0, op: 0 }); if (Math.random() < 0.5) { const a = Math.random() * TAU, d = Math.random() * r * 0.6; this.parts.add({ x: h.x + Math.sin(a) * d, y: 0.2, z: h.z + Math.cos(a) * d, vy: 1.6, g: -0.4, drag: 0.4, life: 1, size: 0.08, col: M.mau }); } });
  }
  tenMau(x, z, r) {
    const s = Math.abs(x * 3 + z) % 5, g = 0.24, roi = 0.2; this.them(roi, (u) => { const y = (1 - u) * 7.5, dx = (1 - u) * -1.8; this.cao.put(K.TIA, x + dx * 1.2, y + 2.2, z + dx * 1.2, 0.42, M.mau, 1, { len: 5.5, rot: g + Math.PI, q: 0.9, op: 0.35, seed: s }); this.cao.put(K.GAI, x + dx, y + 0.6, z + dx, 0.34, M.trang, 1, { len: 2.8, rot: g + Math.PI, op: 1, seed: 0 }); this.dat(K.SONG, x, z, r * (1.1 - 0.5 * u), M.mau, u, { q: 0.05, w: 0.25, op: 0 }); });
    this.them(0.9, (u) => { this.dat(K.NUT, x, z, r * 1.15, M.mau, 1, { q: u, seed: s, op: 1 }); if (u < 0.45) this.dat(K.SONG, x, z, r * (0.4 + 0.9 * ra(u * 2.2)), M.mau, 1, { q: u * 2.2, w: 0.45, seed: s }); this.cao.put(K.TIA, x - 0.34, 1.15, z - 0.34, 0.11, M.mau, 1 - u, { len: 10, rot: g + Math.PI, q: 0.9, op: 0.6, seed: s }); }, roi, () => { this.tan(12, { x, y: 0.4, z, col: M.mau, size: 0.12, life: 0.55, g: 11, op: 0.8, stretch: 2 }, 4.5, 6); this.rung?.(0.17); this.tieng?.('gai', 1.2); });
    this.them(0.22, (u) => this.cao.put(K.NO, x, 0.6, z, r * 0.8, M.mau, 1, { q: 0.1 + u * 0.7, seed: s, op: 0.3 }), roi);
  }
  dauMoi(theo, s) { this.them(s, (u, t) => { const f = theo(); if (!f) return; const m = Math.min(1, t * 6, (s - t) * 4), k = 1 + 1.2 * (1 - ra(t * 5)); this.dat(K.AN, f.x, f.z, 0.72 * k, M.mau, m, { q: 0.6, w: 3, seed: 0.9, op: 0.1 }); }); }
  /** Bệ khô lúc triều dâng: vòng chữ cổ sáng và cột sáng để thấy từ xa. */
  beKho(L, m, t) { for (const [i, b] of L.entries()) if (b) { this.dat(K.AN, b.x, b.z, b.r * (1 + 0.5 * Math.max(0, 1 - t * 2.5)), M.thanh, m, { q: 0.6, w: 4, seed: 0.4 + i, op: 0.25 }); this.dung(K.COT, b.x, 0, b.z, b.r * 0.55, 3.2, M.thanh, 0.42 * m, { q: 0, op: 0, seed: i }); } }
  /** Morthis: từng bộ xương nổ thành cột hồn. */
  theMang(x, z, r) { this.cham(x, z, r, M.hon, { manh: 0.8 }); this.honNo(x, z, r * 1.1); this.them(0.7, (u) => this.dung(K.COT, x, 0, z, r * 0.5, 3.2, M.hon, 1, { q: u, op: 0 })); }
  goiHon(x, z, r, dai) { this.them(dai, (u, t) => { const m = Math.min(1, t * 4, (dai - t) * 3); this.dat(K.AN, x, z, r * 0.6, M.hon, 0.8 * m, { q: 0.6, w: 5, seed: 1.4, op: 0.1 }); this.dat(K.XOAY, x, z, r * 0.7, M.hon, 0.45 * m, { q: 0.4, w: 3, seed: -1, op: 0.05 }); }); }
  /** Aldric: vòng thánh dựng tường ánh sáng. */
  vongThanh(x, z, r, dai) { this.them(dai, (u, t) => { const m = Math.min(1, t * 6, (dai - t) * 3); this.dat(K.AN, x, z, r * 1.06, M.thanh, m, { q: 0.6, w: 4, seed: 0.2, op: 0.15 }); this.dat(K.AN, x, z, r * 0.6, M.thanh, 0.7 * m, { q: 0.6, w: 6, seed: 2.2, op: 0.05 }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.5; this.dung(K.COT, x + Math.sin(a) * r, 0, z + Math.cos(a) * r, 0.42, 2.1 + 0.25 * Math.sin(t * 5 + i), M.thanh, 0.75 * m, { q: 0, op: 0, seed: i } ); } this.cao.put(K.CHEM, x, 1.1, z, r * 1.05, M.thanh, 0.7 * m, { flat: 1, rot: t * 3, w: 2.6, q: 0.36, op: 0.05, seed: 1 }); }); this.bua(x, z, r * 0.9, 0.02); }
  /** Vô Danh: lưỡi hái khổng lồ quét cả vùng. */
  gioGat(h, r, dai) { // vòng hồn quay quanh chân suốt lúc gặt, hồn bị hút từ ngoài vào
    this.lanGat = 0; this.them(dai + 0.3, (u, t) => { const m = Math.min(1, t * 5, (dai + 0.3 - t) * 3); this.dat(K.XOAY, h.x, h.z, r * 1.05, M.hon, 0.8 * m, { q: 0.4, w: 5, seed: -1, op: 0.4 }); this.dat(K.AN, h.x, h.z, r * 0.42, M.hon, 0.9 * m, { q: 0.6, w: 5, seed: 1.4, op: 0.2 }); this.dung(K.COT, h.x, 0, h.z, 0.8, 3, M.hon, 0.5 * m, { q: 0, op: 0 });
      if (Math.random() < 0.6) { const a = Math.random() * TAU; this.parts.add({ x: h.x + Math.sin(a) * r, y: 0.4 + Math.random(), z: h.z + Math.cos(a) * r, vx: -Math.sin(a) * r * 2, vz: -Math.cos(a) * r * 2, g: -1, drag: 0, life: 0.45, size: 0.13, col: M.hon, stretch: 2.2 }); } });
  }
  /** Một nhát của Giờ Gặt: lưỡi hái xanh lướt trọn vòng, đảo chiều mỗi nhát, nhát thứ tư to và sáng nhất. */
  nhatGat(h, r) {
    const n = this.lanGat = (this.lanGat || 0) + 1, cuoi = n % 4 === 0, chieu = n % 2 ? 1 : -1, a = (h.yaw || 0) + n * 1.7;
    for (const [k, c, y, d, op] of [[1.05, M.hon, 0.6, 0, 0.35], [0.82, cuoi ? M.trang : M.dien, 1.1, 0.04, 0.35], [1.15, M.trang, 1.6, 0.08, 0]]) this.them(0.5, (u) => this.cao.put(K.CHEM, h.x, y, h.z, r * k * (0.88 + 0.16 * u), c, op ? 1 : 0.4, { flat: 1, rot: a + chieu * (y + u * 2.4), w: 3.1, q: u, op, seed: -chieu * (1 + y) }), d);
    this.them(0.45, (u) => this.dat(K.SONG, h.x, h.z, r * (0.35 + 0.8 * ra(u)), M.hon, 1, { q: u, w: cuoi ? 0.5 : 0.3, seed: n })); this.tan(cuoi ? 36 : 14, { x: h.x, y: 0.6, z: h.z, col: M.hon, size: 0.13, life: 0.9, g: -2, stretch: 1.5 }, r * 2, 3);
    if (cuoi) { this.them(1.4, (u) => this.dat(K.NUT, h.x, h.z, r * 0.85, M.hon, 0.8, { q: u, seed: 5.5, op: 0.8 })); this.them(0.6, (u) => { this.dung(K.COT, h.x, 0, h.z, r * 0.45, 3.2, M.hon, 1, { q: u, op: 0 }); this.cao.put(K.NO, h.x, 0.9, h.z, r * 0.8, M.hon, 1, { q: u, seed: 3, op: 0.25 }); }); }
  }

  // ---------------------------------------------------------------- thứ sống lâu, vẽ lại mỗi khung hình
  /** Vành Băng Luân. */
  vanh(h, n, R, goc, T) {
    for (let i = 0; i < n; i++) {
      const a = goc + i / n * TAU, x = h.x + Math.sin(a) * R, z = h.z + Math.cos(a) * R, y = 0.95 + Math.sin(T * 4 + i * 2) * 0.08; this.cao.put(K.TINH, x, y, z, 0.2, M.bang, 1, { len: 1.8, rot: T * 5 + i, op: 0.9, seed: i });
      this.cao.put(K.CHEM, h.x, y - 0.1, h.z, R + 0.16, M.bang, 0.55, { flat: 1, rot: a - 0.42, w: 0.45, q: 0.42, op: 0.05, seed: 1 }); if (Math.random() < 0.12) this.parts.add({ x, y, z, vy: 0.2, g: 0.6, life: 0.6, size: 0.06, col: M.bang });
    }
  }
  // ---------------------------------------------------------------- sáu vũ khí thêm ngày 30/12
  /** Đòn đao của Susano'o (hình vẽ ở quyvuong.js). tay: 0, 1 đòn thường, 2 đòn trả quanh người. */
  dam(x, z, r, cho, tay) {
    const tra = tay === 2, n = tra ? 9 : 5, s0 = (x * 3.1 + z * 1.7) % TAU; this.them(cho + 0.08, (u, t) => this.dat(K.AN, x, z, r, M.quy, Math.min(1, t * 9) * 0.8, { q: Math.min(0.6, t / cho * 0.6), w: 6, seed: 1.1, op: 0.15 }));
    this.them(0.55, (u) => { this.dat(K.SONG, x, z, r * (0.35 + 1.05 * ra(u)), M.quy, 1, { q: u, w: 0.42, seed: 2 }); this.dat(K.SONG, x, z, r * (0.2 + (tra ? 1.35 : 0.85) * ra(u)), M.lua, 0.8, { q: u, w: 0.18, seed: 5 }); }, cho, () => { this.cham(x, z, r, M.quy, { nut: 1.1, manh: tra ? 2.4 : 1.2 }); this.rung?.(tra ? 0.85 : 0.35); this.tieng?.(tra ? 'sap' : 'dam', tra ? 1 : 0.8); this.tan(tra ? 30 : 12, { x, y: 0.5, z, col: M.lua, size: 0.12, life: 0.8, g: 7, stretch: 2.6 }, r * 2.4, 6); });
    this.them(0.42, (u) => { this.dung(K.COT, x, 0, z, r * (tra ? 0.5 : 0.42) * (1 - 0.5 * u), tra ? 3 : 2.4, M.quy, 1, { q: u, op: 0 }); this.cao.put(K.NO, x, 0.6, z, r * 0.72, M.quy, 0.95, { q: 0.06 + u * 0.9, seed: 3, op: 0.4 }); }, cho);
    for (let v = 0; v < (tra ? 2 : 1); v++) for (let i = 0; i < n; i++) { const a = s0 + (i + v * 0.5) / n * TAU, d = r * (tra ? 0.55 + v * 0.42 : 0.62), X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, R = r * (tra ? 0.25 : 0.36) * (0.8 + 0.4 * ((i * 7) % 5) / 5); this.them(0.6, (u) => this.dung(K.LUA, X, 0, Z, R * Math.min(1, u * 9) * (1 - 0.3 * u), 1.55, i % 3 === 2 ? M.lua : M.quy, 1, { q: u * 0.95, seed: i * 1.7 + v }), cho + v * 0.09 + i * 0.012); } // cột lửa hồn phụt lên quanh chỗ đấm
  }
  /** Morthis: xác nổ tung, mảnh xương văng ra cùng hồn xanh. */
  noXac(x, z, r) {
    this.them(0.42, (u) => { this.cao.put(K.NO, x, 0.55, z, r * 0.62, M.hon, 1, { q: 0.08 + u * 0.9, seed: x + z, op: 0.45 }); this.dat(K.SONG, x, z, r * (0.3 + 0.8 * ra(u)), M.hon, 0.9, { q: u, w: 0.35, seed: 3 }); }, 0, () => { this.tan(7, { x, y: 0.5, z, col: XUONG_VO, size: 0.13, life: 0.7, g: 12, stretch: 1.6 }, r * 2.6, 5); this.tieng?.('sap', 0.25); });
  }
  /** Trống Da Quỷ. to: nhịp mạnh. */
  trong(x, z, r, to) {
    const c = M.trong; this.them(0.34, (u) => { this.dat(K.AN, x, z, r * 0.52, c, 1 - u, { q: 0.42, w: 8, seed: 2.2, op: 0.3 }); this.cao.put(K.NO, x, 0.5, z, r * 0.3, M.trang, 1 - u, { q: 0.06, op: 0 }); });
    for (let i = 0; i < (to ? 4 : 3); i++) this.them(0.44, (u) => { this.dat(K.SONG, x, z, r * (0.18 + 0.98 * ra(u)), i % 2 ? M.trang : c, i % 2 ? 0.7 : 1, { q: u, w: 0.34 - i * 0.05, seed: i * 1.7 }); this.cao.put(K.SONG, x, 0.55 + i * 0.3, z, r * (0.15 + 0.85 * ra(u)), c, 0.55 * (1 - u), { flat: 1, q: u, w: 0.16, seed: i, op: 0 }); }, i * 0.075);
    if (to) { this.them(1.1, (u) => this.dat(K.NUT, x, z, r * 0.95, c, 1, { q: u, seed: 3.3, op: 1 })); this.them(0.4, (u) => this.dung(K.COT, x, 0, z, r * 0.42, 2.6, c, 1, { q: u, op: 0 })); } const n = to ? 26 : 16; for (let i = 0; i < n; i++) { const a = i / n * TAU; this.parts.add({ kind: F.PUFF, x: x + Math.sin(a) * r * 0.35, y: 0.12, z: z + Math.cos(a) * r * 0.35, vx: Math.sin(a) * r * 3, vz: Math.cos(a) * r * 3, vy: 0.4, g: 0, drag: 3.4, size: 0.24, grow: 0.7, life: 0.55, col: BUI, op: 1, alpha: 0.75 }); } if (to) this.tan(14, { kind: F.SHARD, x, y: 0.2, z, col: DA, size: 0.13, life: 0.8, g: 15, op: 1, spin: 9 }, r * 1.7, 5);
  }
  /** Nhiễm bệnh. tu: nơi bệnh bay tới; nem: người chơi vừa phả sương ra (không phải lây từ con vừa chết). */
  benh(theo, s, tu, nem) {
    this.them(s, (u, t) => { const f = theo(); if (!f) return; const m = Math.min(1, t * 4, (s - t) * 2.5), o = f.id * 1.7; this.dat(K.SUONG, f.x, f.z, 1.05 * (0.6 + 0.4 * m), M.doc, 0.85 * m, { q: 0.1 * (1 - m), seed: o % 9, op: 0.8 }); this.cao.put(K.SUONG, f.x, 0.55, f.z, 0.72, M.doc, 0.42 * m, { q: 0.12, seed: o % 5 + 2, op: 0.7 }); for (let i = 0; i < 2; i++) { const a = t * 2.6 + o + i * Math.PI; this.dung(K.LUA, f.x + Math.sin(a) * 0.24, 0.05, f.z + Math.cos(a) * 0.24, 0.26, 1.7, M.doc, 0.5 * m, { seed: o + i * 2.3, op: 0.25 }); }
      for (let i = 0; i < 3; i++) { const a = t * (4.5 + i) + o + i * 2.1, y = 0.75 + i * 0.22 + 0.12 * Math.sin(t * 7 + i); this.lop2?.(f.x + Math.sin(a) * 0.52, y, f.z + Math.cos(a) * 0.52, 0.055, M.doc, m); } });
    if (!tu) return; const f0 = theo(); if (!f0) return; const { x, z } = tu, gx = f0.x, gz = f0.z, d = Math.hypot(gx - x, gz - z), nx = -(gz - z) / (d || 1), nz = (gx - x) / (d || 1);
    if (nem) for (let i = 0; i < 6; i++) { const v = (i + 0.4) / 6, l = (i % 2 ? 1 : -1) * 0.28, X = x + (gx - x) * v + nx * l, Z = z + (gz - z) * v + nz * l; this.them(1.15, (u) => { const a = Math.min(1, u * 7) * (1 - u ** 3); this.dat(K.SUONG, X + (gx - x) / (d || 1) * u * 0.7, Z + (gz - z) / (d || 1) * u * 0.7, (0.55 + v * 0.35) * (0.6 + 0.75 * ra(u)), M.doc, a, { q: u * 0.55, seed: i * 1.9 + x, op: 0.85 }); this.cao.put(K.SUONG, X, 0.42 + 0.25 * u, Z, (0.46 + v * 0.22) * (0.7 + 0.6 * ra(u)), M.doc, a * 0.75, { q: 0.05 + u * 0.6, seed: i * 2.7 + z, op: 0.8 }); }, v * 0.24); } // làn sương cuộn lăn từ người chơi ra
    else { this.them(0.8, (u) => { this.dat(K.SUONG, x, z, 1.5 * (0.5 + 0.6 * ra(u)), M.doc, 1 - u * u, { q: u * 0.6, seed: x, op: 0.85 }); this.dat(K.SONG, x, z, 1.4 * ra(u), M.doc, 0.7, { q: u, w: 0.22, seed: 3 }); }); this.them(0.42, (u) => { const f = theo() || f0; for (let k = -1; k < 2; k++) for (let i = 0; i < 4; i++) { const v = cl(u * 1.15 - i * 0.07), b = Math.sin(v * Math.PI), X = x + (f.x - x) * v + nx * k * 0.7 * b, Z = z + (f.z - z) * v + nz * k * 0.7 * b; this.cao.put(K.NO, X, 0.6 + b * (0.55 + 0.25 * k), Z, 0.26 - i * 0.045, M.doc, 0.9 - i * 0.2, { q: 0.2 + i * 0.1, seed: k * 3 + i, op: 0.35 }); } }); } // xác vỡ thành sương, ba luồng bệnh bay sang con kế
  }
  /** Khiên quét rộng ở nhịp thứ ba. */
  huc(x, z) { this.them(0.36, (u) => this.dat(K.SONG, x, z, 2.4 * (0.35 + 0.7 * ra(u)), M.oan, 0.8, { q: u, w: 0.24, seed: 5 })); }
  /** Viên đạn bị khiên đánh vỡ. */
  voDan(x, z, c) { this.them(0.3, (u) => { this.cao.put(K.NO, x, 0.9, z, 0.55 * (0.5 + ra(u)), c, 1 - u, { q: 0.1 + u * 0.8, seed: x, op: 0.1 }); this.cao.put(K.SONG, x, 0.9, z, 0.75 * ra(u), M.trang, 1 - u, { q: u, w: 0.3, seed: z, op: 0 }); }); this.tan(9, { x, y: 0.9, z, col: c, size: 0.12, life: 0.45, g: 5, stretch: 2.6 }, 5.5, 3); }
  /** Bóng mềm dưới đất. */
  phu(x, z, r, a) { this.lop?.(F.GLOW, x, z, r, DEN, a * 1.7, 0); }
  /** Rồng chui từ đất lên hoặc lặn xuống. */
  rongDat(x, z, co) { this.cham(x, z, 2 * co, M.doc, { nut: 1.1, manh: 1.6 }); this.them(0.7, (u) => { this.dung(K.COT, x, 0, z, 1.1 * co, 2.8, M.doc, 1, { q: u, op: 0 }); this.cao.put(K.NO, x, 0.9, z, 1.7 * co, M.doc, 1, { q: u, seed: 2, op: 0.4 }); }); this.rung?.(0.45); }

  /** Trạng thái hiện thẳng trên người. tt: các bit theo TT trong data.js; o: màu tô thân của khung này. */
  trangThai(h, tt, o, dt, T) {
    const m = h.ttM ||= [0, 0, 0, 0, 0, 0], x = h.x, z = h.z; let con = 0; for (let i = 0; i < 6; i++) { m[i] = Math.min(1, Math.max(0, m[i] + (tt >> i & 1 ? dt * 7 : -dt * 4))); con += m[i]; } if (!con) { h.ttM = null; return; }
    const [cham, ghim, chay, bat, rong, ngung] = m, pha = (c, k) => { if (k > o.chop) { o.r = c.r; o.g = c.g; o.b = c.b; o.chop = k; } }, truoc = 0.16;
    if (chay) { // lửa liếm quanh thân, da ửng cam, tàn bay lên
      pha(M.than, (0.26 + 0.12 * Math.sin(T * 23)) * chay); o.vien = 0xff5a10; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + T * 0.7, d = 0.27, y = 0.05 + (i % 3) * 0.42; this.dung(K.LUA, x + Math.sin(a) * d + truoc * 0.4, y, z + Math.cos(a) * d + truoc * 0.4, (0.34 - (i % 3) * 0.05) * chay, 1.75 + 0.35 * Math.sin(T * 9 + i * 2), M.lua, 0.92, { seed: i * 1.9 }); }
      this.dat(K.XOAY, x, z, 0.95 * chay, M.than, 0.7, { q: 0.4, w: 3, seed: 1, op: 0.1 }); if (Math.random() < dt * 40) this.parts.add({ x: x + (Math.random() - 0.5) * 0.7, y: 0.5 + Math.random() * 1.2, z: z + (Math.random() - 0.5) * 0.7, vy: 2.4, g: -1, life: 0.7, size: 0.07, col: M.lua, stretch: 1.6 }); if (Math.random() < dt * 9) this.parts.add({ kind: F.PUFF, x, y: 1.7, z, vy: 1.3, g: -0.3, size: 0.12, grow: 0.5, life: 0.8, col: DEN, op: 1, alpha: 0.5 });
    }
    if (cham) { // tơ nhện: lưới dưới chân, tơ quấn quanh ống chân và ngực
      pha(TO_, 0.28 * cham); this.lop?.(F.TO, x, z, 1.05 * cham, M.trang, 0.75, T * 0.05); for (const [y, r, g] of [[0.28, 0.36, 0], [0.62, 0.33, 1.1], [1.02, 0.36, 2.3]]) for (const q of [0, 1]) this.cao.put(K.CHEM, x, y + 0.05 * Math.sin(T * 3 + y * 5), z, r * (1.05 + 0.05 * Math.sin(T * 6 + y)), TO_, 0.9 * cham, { flat: 1, rot: g + q * Math.PI + Math.sin(T * 2) * 0.12, w: 1.5, q: 0.36, op: 0.8, seed: q ? 1.4 : -1.4 });
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6; this.cao.put(K.TIA, x + Math.sin(a) * 0.5, 0.3, z + Math.cos(a) * 0.5, 0.05, M.trang, 0.8 * cham, { flat: 1, rot: a, len: 9, q: 0.7, op: 0.5, seed: i }); }
    }
    if (ghim) { // ngón xương trồi lên kẹp chặt hai chân
      pha(M.tim, 0.22 * ghim); this.dat(K.NUT, x, z, 1, M.tim, ghim, { q: 0.14, seed: 2.4, op: 0.8 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, d = 0.42; this.dung(K.GAI, x + Math.sin(a) * d, -0.05, z + Math.cos(a) * d, 0.15, (3.4 + (i % 2) * 0.8) * ra(ghim), XG, 1, { op: 1, rot: Math.sin(a - Math.PI / 4) * 0.45, seed: a > 3.1 ? 1.2 : -1.2 }); } if (Math.random() < dt * 22) this.parts.add({ kind: F.PUFF, x: x + (Math.random() - 0.5), y: 0.08, z: z + (Math.random() - 0.5), vy: 0.6, g: 0.4, size: 0.12, grow: 0.4, life: 0.5, col: BUI, op: 1, alpha: 0.7 });
    }
    if (bat) { o.vien = 0xffd76a; pha(M.thanh, (0.16 + 0.08 * Math.sin(T * 12)) * bat); this.dat(K.AN, x, z, 0.95, M.thanh, bat, { q: 0.6, w: 4, seed: 0.4, op: 0.1 }); this.dung(K.COT, x, 0, z, 0.62, 2, M.thanh, 0.55 * bat, { q: 0, op: 0 }); }
    if (rong) { o.vien = 0xff7a1e; pha(M.lua, 0.18 * rong); this.dat(K.AN, x, z, 1, M.lua, 0.8 * rong, { q: 0.6, w: 5, seed: 1.9, op: 0.1 }); if (Math.random() < dt * 30) { const a = Math.random() * TAU; this.parts.add({ x: x + Math.sin(a) * 0.6, y: 0.2, z: z + Math.cos(a) * 0.6, vx: -Math.sin(a), vz: -Math.cos(a), vy: 2, g: -1, life: 0.6, size: 0.08, col: M.lua }); } }
    if (ngung) { this.dat(K.AN, x, z, 1.15, M.bang, 0.8 * ngung, { q: 0.6, w: 12, seed: 3.1, op: 0.1 }); if (Math.random() < dt * 16) this.parts.add({ kind: F.STAR, x: x + (Math.random() - 0.5) * 1.6, y: Math.random() * 1.9, z: z + (Math.random() - 0.5) * 1.6, vy: 0.2, g: 0, life: 0.6, size: 0.1, col: M.bang }); }
  }
  /** Bầy quạ: cơn lốc. b: { x, z, r, t } */
  /** Đạn đang bay. */
  dan(b, T) {
    const f = (len) => ({ flat: 1, rot: b.a, len, op: 0.5 });
    if (b.kind === 1) { this.cao.put(K.TIA, b.x - Math.sin(b.a) * 0.9, 0.95, b.z - Math.cos(b.a) * 0.9, 0.2, M.mau, 1, { ...f(6), q: 0.85, op: 0.35 }); this.cao.put(K.GAI, b.x + Math.sin(b.a) * 0.3, 0.96, b.z + Math.cos(b.a) * 0.3, 0.16, M.trang, 1, f(2.4)); }
    else if (b.kind === 8) { // Kiếm Tro bậc V: kiếm khí lửa bay xa
      this.cao.put(K.CHEM, b.x, 0.92, b.z, 1.55, M.than, 1, { flat: 1, rot: b.a, w: 1.55, q: 0.36, op: 0.35, seed: 1.3 });
      this.cao.put(K.CHEM, b.x, 1.02, b.z, 1.25, M.lua, 1, { flat: 1, rot: b.a, w: 1.4, q: 0.34, op: 0.2, seed: 2.1 });
      this.dat(K.XOAY, b.x, b.z, 1.05, M.lua, 0.55, { q: 0.4, w: 2, seed: 1, op: 0 });
      if (Math.random() < 0.55) this.parts.add({ x: b.x + (Math.random() - 0.5) * 1.1, y: 0.85, z: b.z + (Math.random() - 0.5) * 1.1, vy: 1.4, g: -0.5, life: 0.35, size: 0.1, col: M.lua, stretch: 2 });
    } else if (b.kind === 9) { // Nỏ Máu bậc V: đại tiễn luôn chí mạng
      this.cao.put(K.TIA, b.x - Math.sin(b.a) * 1.35, 0.96, b.z - Math.cos(b.a) * 1.35, 0.42, M.mau, 1, { ...f(7.2), q: 0.95, op: 0.4 });
      this.cao.put(K.TIA, b.x - Math.sin(b.a) * 1.0, 1.02, b.z - Math.cos(b.a) * 1.0, 0.18, M.thanh, 1, { ...f(6.2), q: 0.95, op: 0.1 });
      this.cao.put(K.GAI, b.x + Math.sin(b.a) * 0.45, 0.98, b.z + Math.cos(b.a) * 0.45, 0.32, M.mau, 1, { ...f(3.2), op: 0.95 });
      if (Math.random() < 0.65) this.parts.add({ x: b.x, y: 0.96, z: b.z, vy: 0.6, g: 3, life: 0.32, size: 0.11, col: M.mau, stretch: 2.6 });
    } else if (b.kind === 10) { // Bầy Quạ Huyết Lôi bậc V: lông máu bay toả ra
      this.cao.put(K.LONG, b.x, 0.95, b.z, 0.44, M.mau, 1, { flat: 1, rot: b.a, len: 1.7, op: 1 });
      this.cao.put(K.TIA, b.x - Math.sin(b.a) * 0.55, 0.93, b.z - Math.cos(b.a) * 0.55, 0.14, M.mau, 0.85, { ...f(4.2), q: 0.75, op: 0.2 });
    }
    else if (b.kind === 4) { this.cao.put(K.TINH, b.x, 0.95, b.z, 0.17, M.bang, 1, { ...f(3), op: 0.9, seed: 1 }); this.cao.put(K.TIA, b.x - Math.sin(b.a) * 0.8, 0.94, b.z - Math.cos(b.a) * 0.8, 0.2, M.bang, 0.7, { ...f(3.6), q: 0.6, op: 0.1 }); }
    else if (b.kind === 7) this.cao.put(K.TINH, b.x, 0.9, b.z, 0.13, M.bang, 1, { ...f(2.2), op: 0.9, seed: b.a });
    else if (b.kind === 5) { this.cao.put(K.LONG, b.x, 0.95, b.z, 0.46, M.set, 1, { flat: 1, rot: b.t * 19 + b.a, len: 1.5, op: 1 }); this.cao.put(K.CHEM, b.x, 0.94, b.z, 0.85, M.set, 0.9, { flat: 1, rot: b.t * 19 + b.a, w: 1.7, q: 0.4, op: 0.05, seed: -1 }); }
    else { this.cao.put(K.SONG, b.x, 1, b.z, 0.62, M.toi, 0.9, { q: 0.05, w: 0.5, seed: T * 0.4, op: 0.2 }); this.cao.put(K.XOAY, b.x, 1, b.z, 0.72, M.toi, 1, { q: 0.4, w: 2, seed: 1, op: 0.85 }); this.dat(K.XOAY, b.x, b.z, 0.7, M.toi, 0.4, { q: 0.4, w: 2, seed: 1, op: 0 }); } void T;
  }

  /** Hiệu ứng riêng khi vũ khí lên bậc V. loai: mã vũ khí 0–23 (và 60 cho nổ xương bậc V). */
  v5(loai, x, z, b, c = 0) {
    const s = Math.abs(x * 3.1 + z * 1.9 + loai) % 7;
    if (loai === 1) { // Băng Luân: vành băng bung rộng
      this.them(0.55, (u) => { this.dat(K.SONG, x, z, b * (0.6 + 0.55 * ra(u)), M.bang, 1, { q: u, w: 0.32, seed: s }); this.cao.put(K.SONG, x, 0.9, z, b * (0.55 + 0.55 * ra(u)), M.trang, 0.6 * (1 - u), { flat: 1, q: u, w: 0.16, seed: s + 1, op: 0 }); });
      this.tan(12, { kind: F.SHARD, x, y: 0.9, z, col: M.bang, size: 0.1, life: 0.5, g: 3, op: 0.8, spin: 7 }, b * 1.6, 2); this.tieng?.('bang', 0.55);
    } else if (loai === 2) { // Cầu Hư Không: hố đen mini kéo quái
      const dai = c || 1.35;
      this.them(dai, (u, t) => {
        const m = Math.min(1, t * 6, (dai - t) * 4);
        this.dat(K.XOAY, x, z, b * 1.05 * m, M.toi, 0.95 * m, { q: 0.4, w: 3, seed: 1, op: 0.85 });
        this.dat(K.SONG, x, z, b * (1 - ((t * 1.6) % 1)) + 0.15, M.tim, 0.85 * m, { q: 0.2, w: 0.24, seed: s, op: 0.1 });
        this.cao.put(K.XOAY, x, 0.85, z, 0.68 * m, M.toi, m, { q: 0.4, w: 2, seed: -1, op: 1 });
        if (Math.random() < 0.45) { const a = Math.random() * TAU; this.parts.add({ x: x + Math.sin(a) * b, y: 0.5, z: z + Math.cos(a) * b, vx: -Math.sin(a) * b * 2.2, vz: -Math.cos(a) * b * 2.2, g: 0, life: 0.35, size: 0.1, col: M.tim, stretch: 2 }); }
      });
    } else if (loai === 3) { // Trượng Dẫn Sét: sét trời giáng
      this.them(0.32, (u) => { this.dung(K.SET, x, 0, z, 0.72, 9.5, M.set, 1, { q: u, seed: s, op: 0.3 }); this.dung(K.COT, x, 0, z, 0.55 * (1 - u * 0.5), 6.5, M.trang, 0.85 * (1 - u), { q: u, op: 0 }); this.dat(K.SONG, x, z, b * (0.35 + 0.85 * ra(u)), M.set, 1, { q: u, w: 0.42, seed: s }); });
      this.tan(12, { x, y: 0.6, z, col: M.set, size: 0.1, life: 0.45, g: 7, stretch: 2.8 }, b * 2.4, 5); this.tieng?.('zap', 1); this.rung?.(0.22);
    } else if (loai === 4) { // Nỏ Máu: đại tiễn chí mạng nổ chéo
      this.them(0.3, (u) => { for (const g of [-0.6, 0.6]) this.cao.put(K.TIA, x, 1, z, 0.24 * (1 - u * 0.5), g > 0 ? M.mau : M.thanh, 1 - u, { flat: 1, rot: b + g, len: 7.5 * (0.5 + 0.5 * ra(u)), q: 0.9, op: 0.25, seed: s }); this.dat(K.SONG, x, z, 1.3 * ra(u), M.mau, 1, { q: u, w: 0.36, seed: s }); });
      this.tan(12, { x, y: 0.9, z, col: M.mau, size: 0.11, life: 0.42, g: 8, stretch: 2.6 }, 4.5, 4); this.tieng?.('gai', 0.65);
    } else if (loai === 5) { // Búa Hành Lễ: dư chấn vòng rộng
      this.them(0.5, (u) => { this.dat(K.SONG, x, z, b * (0.45 + 0.65 * ra(u)), M.thanh, 1, { q: u, w: 0.36, seed: s }); this.dat(K.SONG, x, z, b * (0.3 + 0.72 * ra(u)), M.trang, 0.7, { q: u, w: 0.18, seed: s + 2 }); });
      this.them(1.2, (u) => this.dat(K.NUT, x, z, b * 0.92, M.thanh, 0.9, { q: u, seed: s, op: 0.9 }));
      this.tan(10, { kind: F.SHARD, x, y: 0.2, z, col: DA, size: 0.13, life: 0.65, g: 14, op: 1, spin: 8 }, b * 1.8, 5); this.tieng?.('slam', 0.55); this.rung?.(0.24);
    } else if (loai === 6) { // Kinh Gọi Hồn: lính xương chém trọn vòng 360°
      this.them(0.3, (u) => { this.cao.put(K.CHEM, x, 0.75, z, b * (0.95 + 0.15 * u), M.hon, 0.95, { flat: 1, rot: s, w: 3.1, q: u, op: 0.3, seed: 1.4 }); this.cao.put(K.CHEM, x, 0.9, z, b * 0.72, XUONG_VO, 0.7, { flat: 1, rot: s + 1.2, w: 3.1, q: u, op: 0.15, seed: -1.4 }); });
    } else if (loai === 60) { // Kinh Gọi Hồn: nổ xương to gấp rưỡi
      this.them(0.48, (u) => { this.dat(K.SONG, x, z, b * (0.35 + 0.85 * ra(u)), M.hon, 1, { q: u, w: 0.45, seed: s }); this.dat(K.SONG, x, z, b * (0.2 + 0.65 * ra(u)), XUONG_VO, 0.8, { q: u, w: 0.2, seed: s + 1 }); });
      this.tan(10, { kind: F.SHARD, x, y: 0.6, z, col: XG, size: 0.14, life: 0.8, g: 13, op: 1, spin: 9 }, b * 1.8, 5.5); this.tieng?.('sap', 0.4);
    } else if (loai === 7) { // Lưỡi Hái Linh Hồn: nhát thứ ba rộng gấp rưỡi
      this.them(0.46, (u) => { this.cao.put(K.CHEM, x, 0.75, z, b * (0.95 + 0.14 * u), M.hon, 1, { flat: 1, rot: c, w: 3.1, q: u, op: 0.3, seed: 1.8 }); this.cao.put(K.CHEM, x, 1.08, z, b * 0.82, M.trang, 0.75, { flat: 1, rot: c + 1.1, w: 3.1, q: u, op: 0.1, seed: -2.1 }); this.dat(K.AN, x, z, b * 0.9, M.hon, 0.75 * (1 - u), { q: 0.6, w: 5, seed: s, op: 0.1 }); });
      this.tan(16, { x, y: 0.6, z, col: M.hon, size: 0.12, life: 0.6, g: -1.5, stretch: 2.2 }, b * 1.8, 3); this.tieng?.('hai', 0.95); this.rung?.(0.24);
    } else if (loai === 8) { // Đại Kiếm Phán Quyết (Huyền thoại): bốn luồng kiếm khí
      for (let q = 0; q < 4; q++) {
        const a = c + q * Math.PI / 2, sx = Math.sin(a), sz = Math.cos(a);
        this.them(0.48, (u) => {
          const d = b * (0.18 + 0.82 * ra(u)), cx = x + sx * d * 0.5, cz = z + sz * d * 0.5;
          this.thap.put(K.TIA, cx, 0.08, cz, 0.55 * (1 - u * 0.4), M.thanh, 1 - u * 0.5, { flat: 1, rot: a, len: d / 1.0, q: 0.95 * (1 - u * 0.3), op: 0.25, seed: q });
          this.cao.put(K.CHEM, x + sx * d, 0.95, z + sz * d, 1.45, q % 2 ? M.trang : M.thanh, 1 - u * 0.35, { flat: 1, rot: a, w: 1.5, q: 0.34, op: 0.25, seed: q + 1 });
        });
        for (let j = 1; j <= 3; j++) this.parts.add({ x: x + sx * b * j * 0.28, y: 0.6, z: z + sz * b * j * 0.28, vx: sx * 5, vz: sz * 5, vy: 2.2, g: 3, life: 0.55, size: 0.11, col: M.thanh, stretch: 2.4 });
      }
      this.tieng?.('chemto', 1); this.rung?.(0.45);
    } else if (loai === 9) { // Bão Từ Băng Giá (Huyền thoại): sét băng giáng xuống con vừa đóng băng
      this.them(0.36, (u) => { this.dung(K.SET, x, 0, z, 0.78, 9.5, M.dien, 1, { q: u, seed: s, op: 0.3 }); this.dung(K.COT, x, 0, z, 0.65 * (1 - u * 0.4), 6.2, M.bang, 0.9 * (1 - u), { q: u, op: 0 }); this.dat(K.SONG, x, z, b * (0.4 + 0.95 * ra(u)), M.bang, 1, { q: u, w: 0.45, seed: s }); });
      this.tan(10, { kind: F.SHARD, x, y: 0.7, z, col: M.bang, size: 0.11, life: 0.55, g: 10, op: 0.9, spin: 9 }, b * 2.2, 4.5); this.tieng?.('zap', 0.75); this.rung?.(0.2);
    } else if (loai === 10) { // Đạo Quân Tử Thần (Huyền thoại): quét thêm nhát thứ hai rộng hơn
      this.them(0.54, (u) => {
        this.cao.put(K.CHEM, x, 0.72, z, b * (0.94 + 0.16 * u), M.hon, 1, { flat: 1, rot: c, w: 3.1, q: u, op: 0.35, seed: -2.2 });
        this.cao.put(K.CHEM, x, 1.12, z, b * (0.8 + 0.2 * u), M.tim, 0.9, { flat: 1, rot: c - 1.3, w: 3.1, q: u, op: 0.2, seed: 2.5 });
        this.cao.put(K.CHEM, x, 1.48, z, b * (0.9 + 0.25 * u), M.trang, 0.6, { flat: 1, rot: c + 0.8, w: 3.1, q: u, op: 0, seed: -1.7 });
        this.dat(K.XOAY, x, z, b * (1.05 - 0.25 * u), M.hon, 0.85 * (1 - u), { q: 0.4, w: 5, seed: 1, op: 0.35 });
        this.dat(K.SONG, x, z, b * (0.4 + 0.75 * ra(u)), M.tim, 0.95, { q: u, w: 0.35, seed: s });
      });
      this.tan(24, { x, y: 0.7, z, col: M.hon, size: 0.13, life: 0.85, g: -2, stretch: 1.8 }, b * 1.9, 3); this.tieng?.('hai', 1); this.rung?.(0.45);
    } else if (loai === 11) { // Mắt Vực Thẳm (Huyền thoại): con ngươi hiện rồi nổ tung ở đích
      this.them(0.24, (u) => { const k = ra(u); this.cao.put(K.MAT, x, 1.15 + u * 0.25, z, b * (0.38 + 0.34 * k), M.mau, 1, { q: 0.5 + 0.5 * k, seed: 0, op: 0.95 }); this.dat(K.AN, x, z, b * (0.5 + 0.5 * k), M.mau, 0.9, { q: 0.6, w: 6, seed: s, op: 0.15 }); });
      this.them(0.55, (u) => { this.cao.put(K.NO, x, 1.1, z, b * (0.85 + 0.35 * ra(u)), M.mau, 1, { q: u, seed: s, op: 0.45 }); this.dat(K.SONG, x, z, b * (0.35 + 1.05 * ra(u)), M.tim, 1, { q: u, w: 0.45, seed: s }); this.dat(K.SONG, x, z, b * (0.2 + 0.8 * ra(u)), M.trang, 0.8, { q: u, w: 0.2, seed: s + 1 }); this.dung(K.COT, x, 0, z, b * 0.48 * (1 - u * 0.4), 3.2, M.mau, 1, { q: u, op: 0 }); }, 0.2, () => { this.cham(x, z, b, M.mau, { nut: 1.1, manh: 1.5 }); this.tan(26, { x, y: 1, z, col: M.tim, size: 0.12, life: 0.75, g: 3, stretch: 2.6 }, b * 2.8, 5); this.tieng?.('slam', 0.9); this.rung?.(0.55); });
    } else if (loai === 12) { // Bình Hỏa Ngục: vũng lửa tàn thì phun trào
      this.them(0.58, (u) => { this.dung(K.COT, x, 0, z, b * 0.48 * (1 - u * 0.35), 3.2, M.lua, 1, { q: u, op: 0 }); this.cao.put(K.NO, x, 0.9 + u * 0.5, z, b * 0.95, M.than, 1, { q: u, seed: s, op: 0.8 }); this.dat(K.SONG, x, z, b * (0.3 + 0.9 * ra(u)), M.lua, 1, { q: u, w: 0.42, seed: s }); });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + s; this.them(0.5, (u) => this.dung(K.LUA, x + Math.sin(a) * b * 0.65, 0, z + Math.cos(a) * b * 0.65, 0.5 * (1 - u * 0.4), 2.1, M.lua, 1, { q: u, seed: i }), 0.03 * (i % 3)); }
      this.tan(18, { x, y: 0.5, z, col: M.lua, size: 0.11, life: 0.7, g: 6, stretch: 2.4 }, b * 2.2, 6.5); this.tieng?.('lua', 1); this.rung?.(0.28);
    } else if (loai === 13) { // Cung Sương Giá: vỡ băng văng mọi phía
      this.them(0.45, (u) => { this.dat(K.SONG, x, z, b * (0.3 + 0.9 * ra(u)), M.bang, 1, { q: u, w: 0.38, seed: s }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + s; this.dung(K.TINH, x + Math.sin(a) * b * 0.55 * ra(u * 2), 0, z + Math.cos(a) * b * 0.55 * ra(u * 2), 0.28 * (1 - u * 0.4), 1.7, M.bang, 1 - u * 0.3, { q: Math.max(0, u - 0.5) * 2, seed: i, op: 0.7 }); } });
      this.tan(12, { kind: F.SHARD, x, y: 0.8, z, col: M.bang, size: 0.12, life: 0.55, g: 10, op: 0.9, spin: 9 }, 4.5, 4); this.tieng?.('bang', 0.7);
    } else if (loai === 14) { // Lông Quạ Gọi Sét: lông quay về gọi sét đánh theo
      this.set(x, z, b, c, 0, M.set, 0.5);
      this.them(0.25, (u) => this.dung(K.SET, b, 0, c, 0.55, 8.5, M.set, 1, { q: u, seed: s, op: 0.25 }));
      this.tieng?.('zap', 0.65);
    } else if (loai === 15) { // Gai Máu: đoá gai khổng lồ cuối hàng
      this.them(0.85, (u) => {
        const k = ra(u * 5.5) * (1 - sm((u - 0.62) / 0.38));
        this.dung(K.GAI, x, -0.05, z, b * 0.44, 2.6 * k + 0.02, M.mau, 1, { op: 1, seed: s });
        for (let i = 0; i < 8; i++) { const a = s + i / 8 * TAU, d = b * 0.55; this.dung(K.GAI, x + Math.sin(a) * d, -0.05, z + Math.cos(a) * d, b * 0.28, 1.95 * k + 0.02, M.mau, 1, { op: 1, rot: Math.sin(a) * 0.48, seed: s + i }); }
        this.dat(K.NUT, x, z, b * 1.08, M.mau, 1 - u * 0.5, { q: 0.1 + u * 0.7, seed: s, op: 0.9 });
      });
      this.them(0.42, (u) => this.dat(K.SONG, x, z, b * (0.4 + 0.85 * ra(u)), M.mau, 1, { q: u, w: 0.35, seed: s }));
      this.tan(16, { x, y: 0.4, z, col: M.mau, size: 0.12, life: 0.6, g: 12, op: 0.9, stretch: 1.8 }, b * 2.2, 6); this.tieng?.('gai', 0.95); this.rung?.(0.28);
    } else if (loai === 16) { // Thiên Thạch Băng Hỏa (Huyền thoại): thiên thạch khổng lồ song nguyên tố
      const cho = c || 0.72;
      this.hinh?.roiThach(x, z, b * 1.08, cho, false); this.hinh?.roiThach(x + 0.25, z - 0.25, b * 0.88, cho + 0.03, true);
      this.them(cho, (u) => { this.dat(K.AN, x, z, b, M.lua, 0.95, { q: Math.min(0.62, u), w: 6, seed: s }); this.dat(K.AN, x, z, b * 0.72, M.bang, 0.9, { q: Math.min(0.62, u), w: 4, seed: s + 2 }); });
      this.them(0.7, (u) => {
        this.cao.put(K.NO, x, 1 + u * 0.6, z, b * 1.15, M.lua, 1, { q: u, seed: s, op: 0.85 });
        this.dat(K.SONG, x, z, b * (0.35 + 1.1 * ra(u)), M.bang, 1, { q: u, w: 0.42, seed: s + 1 });
        this.dat(K.SONG, x, z, b * (0.2 + 0.9 * ra(u)), M.lua, 0.95, { q: u, w: 0.3, seed: s + 2 });
        this.dung(K.COT, x, 0, z, b * 0.52 * (1 - u * 0.4), 3.6, M.trang, 0.85 * (1 - u), { q: u, op: 0 });
      }, cho, () => { this.cham(x, z, b * 1.15, M.lua, { nut: 1.25, manh: 2.2 }); this.tan(24, { kind: F.SHARD, x, y: 0.6, z, col: M.bang, size: 0.14, life: 0.85, g: 12, op: 0.9, spin: 9 }, b * 2.2, 6); this.rung?.(0.78); this.tieng?.('slam', 1); });
    } else if (loai === 17) { // Bầy Quạ Huyết Lôi (Huyền thoại): tan thành mưa lông máu
      this.them(0.65, (u) => {
        this.dat(K.SONG, x, z, b * (0.3 + 1.1 * ra(u)), M.mau, 1, { q: u, w: 0.4, seed: s });
        this.cao.put(K.NO, x, 1, z, b * 0.72, M.mau, 0.9 * (1 - u * 0.4), { q: u, seed: s, op: 0.3 });
        for (let i = 0; i < 12; i++) { const a = s + i / 12 * TAU + u * 0.8, d = b * (0.25 + 1.15 * ra(u)), y = 1.6 * (1 - u * 0.65) + 0.3 * Math.sin(i * 2); this.cao.put(K.LONG, x + Math.sin(a) * d, y, z + Math.cos(a) * d, 0.48, M.mau, 1 - u * 0.5, { flat: 1, rot: a + u * 5, len: 1.6, op: 1 }); }
      });
      for (let i = 0; i < 4; i++) { const a = s + i / 4 * TAU; this.set(x, z, x + Math.sin(a) * b * 0.95, z + Math.cos(a) * b * 0.95, i, M.mau, 0.5); }
      this.tieng?.('qua_', 1); this.rung?.(0.4);
    } else if (loai === 18) { // Khiên Thánh: nổ sóng thánh khi tắt hoặc vỡ
      this.them(0.55, (u) => {
        this.dat(K.AN, x, z, b * 0.92, M.oan, 0.9 * (1 - u), { q: 0.6, w: 6, seed: s, op: 0.15 });
        this.dat(K.SONG, x, z, b * (0.25 + 0.95 * ra(u)), M.oan, 1, { q: u, w: 0.42, seed: s });
        this.dat(K.SONG, x, z, b * (0.15 + 0.82 * ra(u)), M.trang, 0.85, { q: u, w: 0.2, seed: s + 1 });
        this.cao.put(K.SONG, x, 0.85, z, b * (0.2 + 0.85 * ra(u)), M.oan, 0.7 * (1 - u), { flat: 1, q: u, w: 0.18, seed: s + 2, op: 0 });
      });
      this.tan(16, { kind: F.SHARD, x, y: 0.9, z, col: M.oan, size: 0.12, life: 0.65, g: 8, op: 0.95, spin: 9 }, b * 2, 4.5); this.tieng?.('khien', 0.95); this.rung?.(0.32);
    } else if (loai === 19) { // Trống Da Quỷ: dội thêm hai vòng sóng
      this.them(0.48, (u) => { this.dat(K.SONG, x, z, b * (0.25 + 0.95 * ra(u)), M.trong, 1, { q: u, w: 0.36, seed: s + c }); this.dat(K.SONG, x, z, b * (0.18 + 0.8 * ra(u)), M.trang, 0.75, { q: u, w: 0.18, seed: s + c + 2 }); this.cao.put(K.SONG, x, 0.65, z, b * (0.2 + 0.85 * ra(u)), M.trong, 0.55 * (1 - u), { flat: 1, q: u, w: 0.15, seed: c, op: 0 }); });
      this.tan(12, { kind: F.PUFF, x, y: 0.15, z, col: BUI, size: 0.25, grow: 0.65, life: 0.55, g: 0, drag: 3.2, op: 1, alpha: 0.7 }, b * 1.9, 1); this.tieng?.('trong', 0.8); this.rung?.(0.22);
    } else if (loai === 20) { // Sương Ôn Dịch: nổ độc khi quái chết vì bệnh
      this.them(0.75, (u) => { this.dat(K.SUONG, x, z, b * (0.45 + 0.75 * ra(u)), M.doc, 1 - u * u, { q: u * 0.65, seed: s, op: 0.85 }); this.cao.put(K.NO, x, 0.75, z, b * 0.72, M.doc, 1 - u * 0.3, { q: u, seed: s + 1, op: 0.45 }); this.dat(K.SONG, x, z, b * (0.25 + 0.85 * ra(u)), M.lucdiep, 0.85, { q: u, w: 0.32, seed: s }); });
      this.tan(14, { x, y: 0.6, z, col: M.doc, size: 0.11, life: 0.6, g: 5, stretch: 1.8 }, b * 2, 4); this.tieng?.('benh', 0.75);
    } else if (loai === 21) { // Đầu Lâu Cười: vỡ tách ra ba đầu lâu nhỏ
      this.them(0.45, (u) => { this.dat(K.SONG, x, z, b * (0.3 + 0.9 * ra(u)), M.hon, 1, { q: u, w: 0.36, seed: s }); this.cao.put(K.NO, x, 0.75, z, b * 0.65, M.hon, 0.9, { q: u, seed: s, op: 0.35 }); });
      this.tan(12, { kind: F.SHARD, x, y: 0.6, z, col: XG, size: 0.11, life: 0.6, g: 12, op: 1, spin: 9 }, b * 2.2, 5); this.tieng?.('cuoi', 0.95);
    } else if (loai === 22) { // Susano'o Giáng Thế (Huyền thoại): nhát chữ thập
      for (const a of [c, c + Math.PI / 2]) {
        this.them(0.55, (u) => {
          const w = 0.75 * (1 - u * 0.35);
          this.thap.put(K.TIA, x, 0.08, z, w, M.quy, 1 - u * 0.35, { flat: 1, rot: a, len: b * 2 / Math.max(0.2, w) * 0.6, q: 0.95 * (1 - u * 0.3), op: 0.35, seed: a });
          this.cao.put(K.TIA, x, 0.95, z, w * 0.72, M.lua, 1 - u * 0.3, { flat: 1, rot: a, len: b * 2 / Math.max(0.2, w * 0.72) * 0.58, q: 0.95, op: 0.15, seed: a + 1 });
          this.cao.put(K.CHEM, x, 1.05, z, b * (0.9 + 0.18 * u), M.quy, 1 - u * 0.25, { flat: 1, rot: a, w: 1.5, q: u, op: 0.3, seed: a > c ? -2 : 2 });
        });
      }
      this.cham(x, z, b * 0.9, M.quy, { nut: 1.15, manh: 1.8 }); this.tan(28, { x, y: 0.8, z, col: M.lua, size: 0.12, life: 0.75, g: 6, stretch: 2.8 }, b * 2.4, 5.5); this.tieng?.('sap', 1); this.rung?.(0.68);
    } else if (loai === 23) { // Cốt Long Ôn Dịch (Huyền thoại): long châu nổ, gieo dịch cả vùng
      this.them(0.75, (u) => {
        this.cao.put(K.NO, x, 1.15, z, b * (0.65 + 0.45 * ra(u)), M.doc, 1, { q: u, seed: s, op: 0.45 });
        this.dat(K.AN, x, z, b * 0.96, M.lucdiep, 1 - u * 0.4, { q: 0.6, w: 6, seed: s, op: 0.2 });
        this.dat(K.SONG, x, z, b * (0.3 + 1.05 * ra(u)), M.doc, 1, { q: u, w: 0.45, seed: s });
        this.dat(K.SONG, x, z, b * (0.2 + 0.85 * ra(u)), M.trang, 0.8, { q: u, w: 0.2, seed: s + 2 });
        this.dat(K.SUONG, x, z, b * (0.55 + 0.6 * ra(u)), M.lucdiep, 0.9 * (1 - u * u), { q: u * 0.6, seed: s + 1, op: 0.8 });
        this.dung(K.COT, x, 0, z, b * 0.48 * (1 - u * 0.4), 3.4, M.doc, 1, { q: u, op: 0 });
      });
      this.cham(x, z, b, M.doc, { nut: 1.1, manh: 1.6 }); this.tan(26, { x, y: 1, z, col: M.doc, size: 0.13, life: 0.85, g: 3, stretch: 2.2 }, b * 2.5, 5.5); this.tieng?.('rong', 1); this.rung?.(0.62);
    }
  }
}
const DA = mau('#8a80ac'), BUI = mau('#6f6890'), DEN = mau('#1a0f22'), XG = mau('#d8ccb4'), TO_ = mau('#cbbcff');
