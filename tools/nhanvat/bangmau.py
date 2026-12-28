# Bảng màu và mảng sáng tối của trang phục: gom màu tranh thành mảng phẳng, đổi sang màu chuẩn của từng nhân vật (60–30–10), ghi chất liệu.
import cv2, numpy as np
X = lambda h: np.array([int(h[i:i+2], 16) for i in (5, 3, 1)], float) # '#rrggbb' -> BGR
MUC = X('#160f20')
VAI, KIM, DA, TOC = 255, 166, 217, 89 # mã chất liệu trong kênh alpha, khớp với dam.js
# mỗi họ màu: (sắc từ, sắc đến, đậm tối thiểu, đậm tối đa, sáng tối thiểu, sáng tối đa, màu chuẩn, chất liệu)
BANG = dict(
    kael=[(168, 7, 120, 256, 60, 256, '#ba3543', VAI), (8, 17, 60, 170, 70, 215, None, DA), (18, 32, 110, 256, 110, 256, '#ffb95a', KIM), (0, 180, 0, 110, 26, 105, '#43324d', VAI)],
    seraphine=[(120, 172, 45, 256, 40, 256, '#7038a8', VAI), (168, 12, 60, 190, 90, 256, None, DA), (14, 30, 110, 256, 120, 256, '#e8b04a', KIM), (0, 180, 0, 50, 150, 256, '#f2e6d4', VAI), (0, 180, 0, 256, 26, 80, '#33224a', VAI)],
    vesna=[(168, 6, 110, 256, 50, 256, '#922541', VAI), (7, 20, 60, 150, 140, 256, None, DA), (15, 32, 60, 200, 170, 256, '#ffe4bc', KIM), (0, 180, 0, 60, 120, 256, '#c9d2d8', KIM), (0, 180, 0, 110, 26, 120, '#2f3a58', VAI)],
    morthis=[(26, 52, 70, 256, 40, 256, '#6c7440', VAI), (8, 25, 25, 90, 150, 256, '#d8c6a0', VAI), (18, 32, 110, 256, 120, 256, '#dba94c', KIM), (0, 180, 0, 60, 130, 256, '#d8c6a0', VAI), (0, 180, 0, 120, 26, 110, '#43353f', VAI)],
    aldric=[(12, 28, 95, 256, 95, 256, '#d59a40', KIM), (8, 28, 15, 80, 170, 256, '#fff1cf', VAI), (5, 16, 90, 220, 40, 120, '#6b4136', VAI), (0, 180, 0, 95, 26, 115, '#383a58', KIM)],
    # quái: mỗi loài một màu riêng để nhìn đám đông vẫn phân biệt được
    yeutinh=[(26, 60, 70, 256, 60, 256, '#93a83e', VAI), (8, 26, 90, 256, 60, 256, '#a8642e', VAI), (0, 180, 0, 90, 26, 256, '#5a4638', VAI)],
    linhcanh=[(90, 130, 40, 256, 50, 256, '#5574b8', KIM), (14, 34, 90, 256, 90, 256, '#d29a48', KIM), (0, 180, 0, 90, 120, 256, '#a7b2c4', KIM), (0, 180, 0, 120, 26, 120, '#3a4058', KIM)],
    tusi=[(135, 175, 50, 256, 40, 256, '#7d2f6e', VAI), (0, 180, 0, 80, 130, 256, '#e6d8bc', VAI), (0, 180, 0, 256, 26, 90, '#39264a', VAI)],
    linhxuong=[(0, 40, 0, 110, 120, 256, '#e4d6b4', VAI), (0, 24, 90, 256, 40, 200, '#7a4a34', VAI), (0, 180, 0, 120, 26, 120, '#4a4450', VAI)],
    quychuong=[(12, 34, 90, 256, 70, 256, '#d08a34', KIM), (165, 10, 90, 256, 50, 256, '#a8393c', VAI), (0, 180, 0, 100, 26, 130, '#4a3a48', VAI)],
    bupbe=[(168, 10, 60, 170, 70, 230, '#b0455a', VAI), (145, 168, 120, 256, 90, 256, None, VAI), (8, 30, 30, 150, 130, 256, '#d9b48a', VAI), (0, 180, 0, 110, 26, 110, '#3b3446', VAI)],
    nutu=[(0, 40, 0, 90, 150, 256, '#ece0cc', VAI), (10, 30, 60, 256, 80, 200, '#b98a48', KIM), (0, 180, 0, 110, 26, 130, '#35345c', VAI)],
    thapnen=[(165, 10, 90, 256, 40, 200, '#8c3040', VAI), (8, 24, 170, 256, 190, 256, None, VAI), (8, 40, 20, 170, 130, 256, '#f0d9a4', VAI), (0, 24, 60, 256, 40, 170, '#8a5a34', VAI)],
    tuongda=[(26, 60, 50, 256, 70, 256, '#7f8c52', VAI), (165, 10, 120, 256, 80, 256, None, VAI), (0, 180, 0, 80, 26, 256, '#6f7d92', VAI)],
    khongdau=[(88, 112, 130, 256, 120, 256, None, VAI), (35, 85, 20, 256, 40, 200, '#4d7a5c', KIM), (0, 180, 0, 30, 90, 200, '#8f8ca6', VAI)],
    thangat=[(135, 168, 50, 256, 50, 256, '#6440a4', VAI), (125, 145, 130, 256, 120, 256, None, VAI), (0, 40, 0, 70, 160, 256, '#efe2d4', VAI), (0, 180, 0, 256, 26, 70, '#2b2140', VAI)],
    daohuyet=[(20, 45, 15, 90, 90, 220, '#a7a983', VAI), (0, 16, 40, 170, 40, 190, '#7a4a3c', VAI), (0, 180, 0, 40, 90, 200, '#9a98a2', KIM), (0, 180, 0, 110, 26, 100, '#4a3b3e', VAI)],
    chetchim=[(78, 100, 120, 256, 170, 256, None, VAI), (76, 100, 30, 256, 40, 200, '#3e8a86', VAI), (8, 24, 60, 200, 60, 200, '#a5683c', KIM), (18, 40, 10, 80, 170, 256, '#ece0c0', VAI), (24, 60, 40, 256, 26, 90, '#4c5a34', VAI)],
    kegaclo=[(8, 28, 150, 256, 170, 256, None, VAI), (3, 14, 90, 220, 60, 180, '#a3492e', VAI), (0, 180, 0, 45, 105, 200, '#a19aa2', VAI), (0, 180, 0, 90, 26, 105, '#4b4558', KIM)],
    phuthuy=[(170, 8, 130, 256, 70, 256, '#c0243c', VAI), (0, 180, 0, 60, 130, 256, '#d9ccd2', VAI), (0, 180, 0, 256, 26, 90, '#3a2136', VAI)],
    phongcam=[(17, 32, 130, 256, 170, 256, None, KIM), (14, 32, 90, 256, 100, 200, '#d09a3e', KIM), (15, 40, 5, 70, 170, 256, '#f0e4cc', VAI), (4, 22, 60, 220, 40, 150, '#7c4a34', VAI)],
    chuate=[(5, 18, 200, 256, 190, 256, None, VAI), (165, 6, 90, 256, 50, 200, '#97283f', VAI), (14, 30, 90, 256, 90, 230, '#c2913f', KIM), (112, 140, 30, 256, 40, 180, '#50468e', VAI), (15, 40, 10, 75, 170, 256, '#efe2c4', VAI), (4, 30, 20, 120, 60, 170, '#7d6458', VAI)],
    chuate2=[(5, 34, 150, 256, 170, 256, None, VAI), (165, 6, 90, 256, 50, 200, '#a8243c', VAI), (15, 40, 10, 90, 170, 256, '#f2e2be', VAI), (0, 180, 0, 170, 26, 120, '#46334f', VAI)],
    songsinh=[(70, 95, 60, 256, 80, 256, None, VAI), (0, 40, 0, 90, 175, 256, '#efe0c8', VAI), (0, 180, 0, 90, 90, 175, '#7f7488', VAI), (0, 180, 0, 256, 26, 90, '#3b3448', VAI)],
    khongten=[(100, 135, 70, 256, 40, 256, '#3a4684', VAI), (70, 95, 80, 256, 120, 256, None, VAI), (0, 180, 0, 90, 26, 130, '#3b3850', VAI)])
def phang(im, M, name=None):
    """Tranh -> mảng màu phẳng ba cấp. M: mặt nạ nhân vật cùng cỡ ảnh."""
    a = cv2.pyrMeanShiftFiltering(np.clip(im, 0, 255).astype(np.uint8), 5, 20, maxLevel=1).astype(np.float32); R = BANG.get(name)
    if R:
        h = cv2.cvtColor(a.astype(np.uint8), cv2.COLOR_BGR2HSV); H, S, V = [h[..., i].astype(int) for i in range(3)]; xong = V < 26; out = a.copy(); out[xong] = MUC
        for h0, h1, s0, s1, v0, v1, mau, _ in R:
            q = ~xong & ((H >= h0) & (H <= h1) if h0 <= h1 else (H >= h0) | (H <= h1)) & (S >= s0) & (S < s1) & (V >= v0) & (V < v1); xong |= q
            if mau is None or not (q & M).any(): continue
            r = V/max(np.percentile(V[q & M], 62), 1); c = X(mau); am = c[2] > c[0]+30; b = c*(np.array([.62, .50, .60]) if am else np.array([.80, .56, .58])); g = np.minimum(c*1.14+np.array([14, 18, 22]), 255); t = np.where((r < .70)[..., None], b, np.where((r > 1.20)[..., None], g, c)); out[q] = t[q]
        a = out
    return cv2.GaussianBlur(a, (0, 0), .7)
def chat_lieu(tex, name):
    """Đọc lại ảnh đã trải để ghi chất liệu từng điểm."""
    out = np.full(tex.shape[:2], VAI, np.uint8); R = BANG.get(name)
    if not R: return out
    for *_, mau, cl in R:
        if cl == VAI: continue
        if mau is not None: c = X(mau); L = [c, np.minimum(c*1.14+np.array([14, 18, 22]), 255)]+([c*np.array([.62, .50, .60])] if c[2] > c[0]+30 else [c*np.array([.80, .56, .58])]); q = np.min([np.abs(tex[..., :3].astype(float)-(l*.94+np.array([15., 8., 10.])*.9)).max(2) for l in L], 0) < 16
        else: h = cv2.cvtColor(tex[..., :3], cv2.COLOR_BGR2HSV).astype(int); H = h[..., 0]; r = [k for k in R if k[6] is None and k[7] == cl][0]; q = ((H >= r[0]) & (H <= r[1]) if r[0] <= r[1] else (H >= r[0]) | (H <= r[1])) & (h[..., 1] >= r[2]) & (h[..., 1] < r[3]) & (h[..., 2] >= r[4])
        out[cv2.medianBlur(q.astype(np.uint8)*255, 5) > 0] = cl
    return out
