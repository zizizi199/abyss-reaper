# Tách 8 góc nhìn chữ T trong tranh gốc thành mặt nạ và ảnh đã chuẩn hoá chiều cao.
import cv2, numpy as np
from pathlib import Path
NGUON = Path(__file__).resolve().parents[1]/'nguon'; FILES = {f.stem: f for f in sorted(NGUON.glob('*.webp'))}
RA = Path(__file__).resolve().parents[1]/'nguon'/'net'; X2 = 2 # tranh đã làm nét, gấp đôi cỡ gốc
NAMES = ['truoc', 'cheo_p', 'phai', 'cheo_sau_p', 'sau', 'cheo_sau_t', 'trai', 'cheo_t']

cho_net = {}
def net(name, k):
    """Cùng ô với views() nhưng lấy từ tranh đã làm nét (gấp đôi)."""
    if (name, k) not in cho_net: return None
    if name not in _anh: _anh.clear(); im = cv2.imread(str(RA/f'{name}.webp')); _anh[name] = cv2.copyMakeBorder(im, 0, 0, 0, 120, cv2.BORDER_CONSTANT, value=[int(v) for v in np.median(im[:6].reshape(-1, 3), 0)])
    x0, y0, x1, y1 = cho_net[(name, k)]; return _anh[name][y0*2:y1*2, x0*2:x1*2]
_anh = {}

def views(name):
    """Trả về {góc: (ảnh BGR, mặt nạ 0/1)}; mỗi góc là một ô riêng đã cắt sát."""
    im = cv2.imread(str(FILES[name])); h, w = im.shape[:2]
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.int32)
    out = {}; RONG = 60 # ô rộng thêm bên phải: tay dài lấn sang ô kế bên
    bg0 = np.median(np.concatenate([lab[:6].reshape(-1, 3), lab[-6:].reshape(-1, 3)]), 0); M0 = (np.abs(lab-bg0).max(2) > 16).astype(np.uint8); n0, L0, S0, C0 = cv2.connectedComponentsWithStats(M0, connectivity=8)
    im = cv2.copyMakeBorder(im, 0, 0, 0, RONG, cv2.BORDER_CONSTANT, value=[int(v) for v in np.median(im[:6].reshape(-1, 3), 0)]); lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.int32); L0 = np.pad(L0, ((0, 0), (0, RONG)))
    for k in range(8):
        c, r = k % 4, k // 4; x0, y0 = c*w//4, r*h//2; x1, y1 = x0+w//4+RONG, y0+h//2
        cell = lab[y0:y1, x0:x1].copy(); bg = np.median(np.concatenate([cell[:6, :380].reshape(-1,3), cell[-6:, :380].reshape(-1,3)]), 0)
        lo = L0[y0:y1, x0:x1]; la = [i for i in np.unique(lo) if i and S0[i, 4] > 60 and not (x0 <= C0[i][0] < x0+w//4 and y0 <= C0[i][1] < y1)]
        if la: cell[cv2.dilate(np.isin(lo, la).astype(np.uint8), np.ones((5, 5))) > 0] = bg
        d = np.abs(cell - bg).max(2); m = (d > 16).astype(np.uint8)
        n, L, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
        keep = np.zeros_like(m)
        for i in range(1, n):
            if st[i, 4] > 60: keep[L == i] = 1
        f = keep.copy(); ff = np.zeros((f.shape[0]+2, f.shape[1]+2), np.uint8); pad = cv2.copyMakeBorder(f, 1, 1, 1, 1, cv2.BORDER_CONSTANT); ff = np.zeros((pad.shape[0]+2, pad.shape[1]+2), np.uint8); cv2.floodFill(pad, ff, (0, 0), 2); hole = (pad[1:-1, 1:-1] == 0); hn, hl, hs, _ = cv2.connectedComponentsWithStats(hole.astype(np.uint8), connectivity=4)
        for i in range(1, hn): # lỗ bên trong: tóc trắng gần màu nền thì lấp, khoảng trống thật (cùng màu nền) thì giữ
            z = hl == i
            if np.abs(cell[z]-bg).max(1).mean() > 5 or hs[i, 4] < 40: keep[z] = 1
        if RA.joinpath(name+'.webp').exists(): cho_net[(name, NAMES[k])] = (x0, y0, x1, y1)
        out[NAMES[k]] = (im[y0:y1, x0:x1].copy(), keep)
    return out
if __name__ == '__main__':
    import sys
    for n in sys.argv[1:] or FILES:
        v = views(n); s = [n]
        for k in ('truoc', 'phai', 'sau', 'trai'):
            ys, xs = np.nonzero(v[k][1]); s.append((k, int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())))
        print(*s)
