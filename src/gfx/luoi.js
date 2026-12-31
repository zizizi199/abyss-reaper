// Làm nhẹ lưới dựng bằng mã: gộp các điểm trùng nhau (mỗi điểm chỉ tính một lần), và chia tam giác theo chất liệu để mỗi lượt vẽ chỉ đụng tới phần của nó.
import * as THREE from 'three';

/** Bản chỉ giữ vài thuộc tính của một lưới, cho lượt vẽ không cần phần còn lại (bóng đổ, nét viền) nên gộp được nhiều điểm hơn. */
export function rutGon(g, ...ten) { const r = new THREE.BufferGeometry(); for (const k of ten) r.setAttribute(k, g.attributes[k]); r.setIndex(g.index); return gopDinh(r); }

/** Gộp các điểm giống hệt nhau ở mọi thuộc tính. Hình không đổi, thứ tự tam giác giữ nguyên. */
export function gopDinh(g) {
  const A = Object.entries(g.attributes), n = g.attributes.position.count, bit = A.map(([, a]) => new Int32Array(a.array.buffer, a.array.byteOffset, a.array.length)), co = A.map(([, a]) => a.itemSize);
  let m = 1; while (m < n * 2) m *= 2; const o = new Int32Array(m).fill(-1), so = new Uint32Array(n), giu = [];
  for (let i = 0; i < n; i++) {
    let h = 17; for (let k = 0; k < bit.length; k++) for (let j = 0, c = co[k]; j < c; j++) h = Math.imul(h ^ bit[k][i * c + j], 0x9e3779b1) ^ (h >>> 15);
    let q = (h ^ (h >>> 13)) & (m - 1);
    for (;; q = (q + 1) & (m - 1)) {
      const v = o[q]; if (v < 0) { o[q] = giu.length; so[i] = giu.length; giu.push(i); break; }
      const t = giu[v]; let bang = true; for (let k = 0; bang && k < bit.length; k++) for (let j = 0, c = co[k]; j < c; j++) if (bit[k][i * c + j] !== bit[k][t * c + j]) { bang = false; break; }
      if (bang) { so[i] = v; break; }
    }
  }
  const r = new THREE.BufferGeometry(); A.forEach(([ten, a], k) => { const c = co[k], b = new Float32Array(giu.length * c); giu.forEach((t, i) => { for (let j = 0; j < c; j++) b[i * c + j] = a.array[t * c + j]; }); r.setAttribute(ten, new THREE.BufferAttribute(b, c)); });
  const cu = g.index?.array, I = cu ? Array.from(cu, (i) => so[i]) : so; r.setIndex(new THREE.BufferAttribute(giu.length < 65536 ? new Uint16Array(I) : new Uint32Array(I), 1)); return r;
}

/** Một lưới con dùng chung điểm với g, chỉ gồm các tam giác có chất liệu được chọn. vl(i): chất liệu của điểm thứ i. */
export function chonTamGiac(g, vl, chon) {
  const I = g.index.array, L = []; for (let t = 0; t < I.length; t += 3) if (chon(vl(I[t]))) L.push(I[t], I[t + 1], I[t + 2]);
  const r = new THREE.BufferGeometry(); for (const k in g.attributes) r.setAttribute(k, g.attributes[k]); r.setIndex(new THREE.BufferAttribute(new I.constructor(L), 1)); return r;
}
