// Điều khiển: bàn phím, tay cầm, cần ảo hiện ở chỗ ngón tay chạm.
import { RIGHT, TOWARD } from '../gfx/toon.js';

const PHU = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', ' ': 'Space' }; // bộ gõ tiếng Việt có lúc không báo mã phím

export class Controls {
  constructor(canvas, hud) {
    this.canvas = canvas; canvas.tabIndex = -1; canvas.style.outline = 'none'; this.keys = new Set(); this.stick = null; this.hud = hud; this.sx = this.sy = 0; const touch = () => document.body.classList.add('cham'); if (matchMedia('(pointer: coarse)').matches) touch();
    addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); const code = e.code || PHU[e.key?.toLowerCase()] || ''; this.keys.add(code); if (e.repeat) return; // phím đang giữ vẫn được nhận lại sau khi mất tiêu điểm
      if (code === 'Space') this.bam(); if (e.code === 'Escape' || e.code === 'KeyP') this.onPause?.(); if (/^Digit[123]$/.test(e.code)) this.onDigit?.(+e.code[5] - 1); });
    addEventListener('keyup', (e) => { this.keys.delete(e.code || PHU[e.key?.toLowerCase()] || ''); }); addEventListener('blur', () => this.keys.clear()); canvas.addEventListener('contextmenu', (e) => e.preventDefault()); canvas.addEventListener('mousedown', (e) => { if (e.button === 2) this.bam(); });
    canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; touch(); if (this.stick) { if (this.stick.id !== e.pointerId) this.bam(); return; } this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; Object.assign(hud.stick.style, { left: e.clientX + 'px', top: e.clientY + 'px' }); hud.stick.hidden = false; this.move(e); });
    addEventListener('pointermove', (e) => { if (this.stick?.id === e.pointerId) this.move(e); });
    const up = (e) => { if (this.stick?.id === e.pointerId) { this.stick = null; this.sx = this.sy = 0; hud.stick.hidden = true; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    // đang chạy mà ngón thứ hai chạm nút chiêu hoặc chạm bất kỳ đâu trên sân thì ra chiêu; nghe cả touchstart vì có máy không báo pointer cho ngón thứ hai
    document.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) if (t.target.closest?.('.chieu') || (e.touches.length > 1 && this.stick && t.target === canvas && e.touches[0].identifier !== t.identifier)) this.bam(); }, { capture: true, passive: true });
    const het = (e) => { if (!e.touches.length && this.stick) up({ pointerId: this.stick.id }); }; document.addEventListener('touchend', het, true); document.addEventListener('touchcancel', het, true); // nhấc hết tay mà cần chưa nhả thì nhả
  }
  move(e) { const m = 52, dx = e.clientX - this.stick.x, dy = e.clientY - this.stick.y, l = Math.hypot(dx, dy), k = Math.min(1, m / (l || 1)); this.hud.stick.firstChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`; const v = Math.min(1, l / m), g = v < 0.18 ? 0 : 0.45 + 0.55 * v; this.sx = l ? dx / l * g : 0; this.sy = l ? dy / l * g : 0; }
  /** Bấm chiêu: giữ hiệu lực 0,25 giây để không trượt giữa hai nhịp. */
  bam() { this.hen = performance.now() + 250; }
  /** Giành lại bàn phím cho game. */
  layPhim() { try { window.focus(); this.canvas.focus({ preventScroll: true }); } catch { /* trình duyệt không cho */ } }
  /** Hướng đi theo màn hình, đổi ra hướng trên sân. */
  read(input) {
    const k = this.keys, on = (...c) => c.some((v) => k.has(v)); let x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') + this.sx, y = on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp') + this.sy;
    for (const p of navigator.getGamepads?.() || []) if (p?.connected) { const a = !!p.buttons[0]?.pressed; if (a && !this.padA) this.bam(); this.padA = a; if (Math.hypot(p.axes[0], p.axes[1]) > 0.22) { x += p.axes[0]; y += p.axes[1]; } break; }
    const l = Math.hypot(x, y), s = l > 1 ? 1 / l : 1, a = l ? Math.atan2(y * 1.45, x) : 0, m = Math.min(1, l) * (s ? 1 : 1); // mặt sân bị ép dẹt trên màn hình: bù bớt để đi chéo đúng hướng nhìn
    const u = l ? Math.cos(a) * m : 0, v = l ? Math.sin(a) * m : 0; input.mx = u * RIGHT.x + v * TOWARD.x; input.mz = u * RIGHT.z + v * TOWARD.z; if (this.hen > performance.now()) { input.nut = 1; }
  }
}
