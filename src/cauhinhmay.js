// Cấu hình do quản trị viên lưu trên máy chủ. Máy chủ miễn phí có khi ngủ, nên game chạy ngay bằng bản đã cất trong máy rồi mới hỏi bản mới;
// bản mới chỉ áp vào lúc đang ở ngoài trận, để ván đang chơi không đổi luật giữa chừng.
import { apCauHinh } from './sim/cauhinh.js';

const KHOA = 'abyss-ch';
export class CauHinhMay {
  /** ranh(): đang ở ngoài trận không. onDoi(): vừa áp bản mới. */
  constructor(kho, may, ranh, onDoi) { Object.assign(this, { kho, may, ranh, onDoi, v: -1, ch: {} }); try { const o = JSON.parse(kho.get(KHOA) || 'null'); if (o && Number.isInteger(o.v)) { this.v = o.v; this.ch = o.ch || {}; } } catch { /* bản cất hỏng thì dùng mặc định */ } this.ap(); may.onChv = (v) => { if (v !== this.v) this.hoi(); }; }
  ap() { apCauHinh(this.ch); this.cho = false; }
  nhan(v, ch) { if (v === this.v) return; this.v = v; this.ch = ch; this.kho.set(KHOA, JSON.stringify({ v, ch })); if (this.ranh()) { this.ap(); this.onDoi(); } else this.cho = true; }
  async hoi() { if (this.dang) return; this.dang = true; try { const o = await this.may.goi('GET', 'cau-hinh'); this.nhan(o.v, o.ch); } catch { /* máy chủ chưa thức: lần đồng bộ sau hỏi lại */ } this.dang = false; }
  /** Gọi mỗi khi rời một ván. */
  veNgoai() { this.ap(); }
}
