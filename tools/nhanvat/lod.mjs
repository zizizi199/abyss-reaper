// Làm lưới nhẹ dùng trong trận, ghi nối vào cuối tệp .bin. Chạy lại được nhiều lần: node tools/nhanvat/lod.mjs [tên...]
// Lưới đầy đủ vẫn giữ nguyên cho màn chọn nhân vật; đỉnh, màu, xương không đổi.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready;
const D = 'public/nv/', NV = ['kael', 'seraphine', 'vesna', 'morthis', 'aldric', 'khongten'], TRUM = ['quychuong', 'daohuyet', 'chetchim', 'phuthuy', 'caibong', 'phongcam', 'kegaclo', 'chuate', 'chuate2'];
const ten = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(D).filter((f) => f.endsWith('.bin') && f !== 'dong-tac.bin').map((f) => f.slice(0, -4));
let a = 0, b = 0;
for (const t of ten) {
  const B = readFileSync(D + t + '.bin'), l = B.readUInt32LE(0), h = JSON.parse(B.subarray(4, 4 + l)), n = h.dinh, o = 4 + l, goc = B.subarray(o, o + n * 28 + (h.chiso + h.bong + (h.vien || 0)) * 2), doc = (i, c) => Uint32Array.from(new Uint16Array(goc.buffer.slice(goc.byteOffset + i, goc.byteOffset + i + c * 2)));
  const V = new Float32Array(n * 3), A = new Float32Array(n * 5); // vị trí tính bằng mét; thuộc tính: pháp tuyến và toạ độ ảnh
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { V[i * 3 + k] = goc.readInt16LE(i * 28 + k * 2) * h.q; A[i * 5 + k] = goc.readInt8(i * 28 + 8 + k) / 127; } for (let k = 0; k < 2; k++) A[i * 5 + 3 + k] = goc.readUInt16LE(i * 28 + 16 + k * 2) / 65535; }
  const nv = NV.includes(t), tr = TRUM.includes(t), day = doc(n * 28, h.chiso), vien = h.vien ? doc(n * 28 + (h.chiso + h.bong) * 2, h.vien) : day;
  // quái trong trận chỉ cao chừng 100 điểm ảnh: quá vài trăm tam giác thì mỗi tam giác bé hơn một điểm ảnh, card yếu tốn gấp mấy lần mà không đẹp hơn
  const bong = doc(n * 28 + h.chiso * 2, h.bong), dich = nv ? 11400 : tr ? Math.round(h.chiso * 0.5 / 3) * 3 : 2010, dv = nv ? 6000 : tr ? Math.round(vien.length * 0.5 / 3) * 3 : 1260, db = nv ? 900 : tr ? 600 : 390;
  const [N] = day.length > dich ? S.simplifyWithAttributes(day, V, 3, A, 5, [0.35, 0.35, 0.35, 1.2, 1.2], null, dich, nv ? 0.05 : 0.15) : [day], [W] = vien.length > dv ? S.simplify(vien, V, 3, dv, nv ? 0.06 : 0.12) : [vien], [Z] = bong.length > db ? S.simplifySloppy(bong, V, 3, null, db, 0.3) : [bong];
  const H = { ...h, nhe: N.length, viennhe: W.length, bongnhe: Z.length }, js = Buffer.from(JSON.stringify(H)), dem = Buffer.alloc((4 - (js.length % 4)) % 4, 32), hd = Buffer.alloc(4); hd.writeUInt32LE(js.length + dem.length);
  writeFileSync(D + t + '.bin', Buffer.concat([hd, js, dem, goc, Buffer.from(Uint16Array.from(N).buffer), Buffer.from(Uint16Array.from(W).buffer), Buffer.from(Uint16Array.from(Z).buffer)]));
  a += day.length + vien.length; b += N.length + W.length; console.log(t.padEnd(10), 'thân', day.length / 3, '→', N.length / 3, '| viền', vien.length / 3, '→', W.length / 3, '| bóng', bong.length / 3, '→', Z.length / 3);
}
console.log('tổng', Math.round(a / 3), '→', Math.round(b / 3));
