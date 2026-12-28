// Chặn các cử chỉ mặc định của trình duyệt điện thoại làm hỏng trận đấu: giữ lâu để bôi đen và hiện bảng Sao chép, bấm đúp hay chụm hai ngón để phóng to.
// Phần chính nằm ở style.css (user-select, touch-callout, touch-action); ở đây chặn nốt những máy không theo CSS, nhất là iPhone. Ô nhập chữ vẫn chọn và dán bình thường.
const oNhap = (e) => !!e.target?.closest?.('input, textarea');
export function chanCuChi(canvas) {
  const chan = (e) => { if (e.cancelable) e.preventDefault(); }, tru = (e) => { if (!oNhap(e)) chan(e); }, manh = { passive: false, capture: true };
  canvas.addEventListener('touchstart', chan, { passive: false }); // sân chơi dùng sự kiện pointer, vẫn nhận đủ sau khi chặn
  for (const t of ['contextmenu', 'selectstart', 'dragstart', 'dblclick']) document.addEventListener(t, tru, manh);
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, chan, manh); // Safari: chụm hai ngón
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) chan(e); }, manh);
  let truoc = 0; document.addEventListener('touchend', (e) => { const nay = e.timeStamp, nhanh = nay - truoc < 350; truoc = nay; if (nhanh && !e.target?.closest?.('button, input, a')) chan(e); }, manh); // bấm đúp ngoài nút; trên nút thì touch-action lo, chặn ở đây sẽ mất cú bấm
  document.addEventListener('selectionchange', () => { const s = getSelection(); if (s && !s.isCollapsed && !document.activeElement?.matches?.('input, textarea')) s.removeAllRanges(); });
}
