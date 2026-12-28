# Bảng màu và mảng sáng tối của trang phục: gom màu tranh thành mảng phẳng, đổi sang màu chuẩn của từng nhân vật (60–30–10), ghi chất liệu.
import cv2, numpy as np
X = lambda h: np.array([int(h[i:i+2], 16) for i in (5, 3, 1)], float) # '#rrggbb' -> BGR
MUC = X('#160f20')
VAI, KIM, DA, TOC = 255, 166, 217, 89 # mã chất liệu trong kênh alpha, khớp với dam.js
# mỗi họ màu: (sắc từ, sắc đến, đậm tối thiểu, đậm tối đa, sáng tối thiểu, sáng tối đa, màu chuẩn, chất liệu)
BANG = dict(
    kael=[(168, 7, 120, 256, 60, 256, '#ad2f38', VAI), (8, 17, 60, 170, 70, 215, None, DA), (18, 32, 110, 256, 110, 256, '#ffb95a', KIM), (0, 180, 0, 110, 26, 105, '#43324d', VAI)],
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

def _bac(V, moc, mau): return np.stack([np.interp(V, moc, [m[i] for m in mau]) for i in range(3)], 1)
def son_kael(P, N, K, col, C, U=None):
    """Tô Kael theo từng món đồ (toạ độ chữ T): mảng phẳng lớn, nét mực góc cạnh, ranh giới sắc. Chỉ mượn nếp quần và vòng cổ từ tranh."""
    x, r, z = P[:, 0], C.foot-P[:, 1], P[:, 2]; ax = np.abs(x); V = col.max(1); h = cv2.cvtColor(np.clip(col, 0, 255).astype(np.uint8)[None], cv2.COLOR_BGR2HSV)[0].astype(int); vang = (h[:, 0] > 14) & (h[:, 0] < 34) & (h[:, 1] > 100) & (V > 105); do = ((h[:, 0] > 166) | (h[:, 0] < 7)) & (h[:, 1] > 110) & (V > 70)
    out = col.copy(); cl = np.full(len(P), VAI, np.uint8); hang = C.S['tay']['hang']; mem = lambda d, w=.7: np.clip(d/w+.5, 0, 1)
    def lop(q, a, c): a = np.clip(np.where(q, a, 0), 0, 1)[:, None]; out[:] = out+(np.array(c, float)-out)*a
    def vach(q, d, w, c): lop(q, mem(w-np.abs(d)), c)
    q0 = K == 0; tay = q0 & (r < 124) & (ax > 39.5-.02*(r-90)) & (r > 54); than = q0 & ~tay; T_ = lambda t: 2*np.abs(t-np.floor(t+.5)) # sóng tam giác 0..1
    # da tay: màu nền, bóng góc cạnh ở mặt dưới, hai nét cắt khối cơ
    da, da2, da3 = np.array([62, 94, 148.]), np.array([46, 62, 110.]), np.array([36, 40, 74.]); yy, rr = hang-r, np.maximum(np.hypot(hang-r, z), 1e-3); goc = yy/rr
    lop(tay, 1., da); cl[tay] = DA; lop(tay, mem(-.42+.30*T_(ax/23+.25)-goc, .06), da2)
    truoc_ = z > 0; vach(tay & (goc < .75) & (goc > -.6) & truoc_, ax-(63+7*goc), 1.5*np.clip(1-np.abs(goc+.05)*1.1, 0, 1), da3); vach(tay & (goc < .55) & (goc > -.75) & ~truoc_, ax-(66-6*goc), 1.4*np.clip(1-np.abs(goc+.1)*1.2, 0, 1), da3); vach(tay & (ax > 70) & (ax < 97), yy+3-.12*(ax-70), 1.1*np.clip(1-np.abs(ax-84)/13, 0, 1), da3)
    # cẳng tay lệch nhau: tay trái (bên giáp vai) bao da viền vàng, tay kiếm quấn vải
    e0 = 110.5-1.5*np.cos(z*.10); bao = tay & (ax > e0) & (ax < 158); trai = x > 0; than_ = X('#2a3354')
    lop(bao & trai, 1., than_); lop(bao & trai, mem(goc-.55, .06), than_*1.55+6); lop(bao & trai, mem(-.35+.3*T_(ax/20)-goc, .06), than_*.62); cl[bao] = VAI
    vai = X('#9c8878'); lop(bao & ~trai, 1., vai); lop(bao & ~trai, mem(-.30-goc, .06), vai*np.array([.72, .58, .60])); cuon = (ax+yy*.34)/9.2; vach(bao & ~trai, (np.abs(cuon-np.floor(cuon+.5)))*9.2, .75, X('#4a3440'))
    vg = X('#d9983a'); q = bao & trai; vach(tay & trai, ax-e0-3.2, 2.2, vg); vach(tay & trai, ax-153.2, 1.7, vg); cl[tay & trai & ((np.abs(ax-e0-3.2) < 2.2) | (np.abs(ax-153.2) < 1.7))] = KIM
    vach(tay, ax-e0, 1.1, MUC); vach(tay, ax-157.6, 1.0, MUC); vach(tay & trai, ax-e0-6.4, .6, MUC); vach(tay & trai, ax-150.4, .5, MUC)
    # thân: áo tím than, đai da nâu, quần tím khói, ủng chàm
    ao, dai, quan, ung = than & (r < 151), than & (r >= 151) & (r < 175), than & (r >= 175) & (r < 326), than & (r >= 326); truoc = z > -4
    cA, cD, cQ, cU = X('#33264c'), X('#70453a'), X('#594b69'), X('#28304f'); toi = lambda c: c*np.array([.74, .60, .62])
    giu = than & (z > 6) & ((do & (r < 100) & (ax < 30)) | vang & (ax < 18) & (r < 118)); G = out.copy(); cl[giu & vang] = KIM
    lop(ao, 1., cA); lop(ao & truoc, mem((ax-24-7*T_(r/34))/1., 1.), toi(cA)) # hông áo tối, răng cưa lớn
    nguc = 116-5.5*np.cos((ax-17)/17*np.pi*.5)**2+.0*ax; lop(ao & truoc & (ax < 35), mem(np.minimum(r-(nguc+.5), nguc+7*np.clip(1-ax/36, .2, 1)-r), 1.), toi(cA)*.62+MUC*.3); vach(ao & truoc & (r > 100) & (r < 151), ax, .9*np.clip((r-98)/22, 0, 1), toi(cA)*.6); vach(ao & truoc & (ax < 21), r-134-.12*ax, .8*np.clip(1-ax/22, 0, 1), toi(cA)*.6)
    lop(ao & ~truoc, mem(11-ax+5*T_(r/30), 1.), toi(cA)); 
    lop(dai, 1., cD); lop(dai, mem(r-168+3*T_(x/26), 1.), toi(cD)); vach(dai, r-160-.10*x, .8, toi(cD)*.62)
    T = np.where(quan & (r < 240) & (ax > 12) & (z > -8), 78, np.where(quan & (h[:, 1] < 25) & (V > 120) | do | vang, 78, V)); T = np.where((r < 240) & (z < 4), np.clip(T, 60, 84), T); T = np.where((ax < 15) & (z > -6) & (r < 306), np.maximum(T, 54), T); lop(quan, 1., cQ); lop(quan, mem(55-T, 7.), toi(cQ)); lop(quan, mem(40-T, 6.), MUC*.7+toi(cQ)*.3)
    lop(quan & (z > -10) & (r < 306), mem(np.clip((r-206)/80, 0, 1)*5.5+1.5*T_(r/40)*(r > 225)-ax-.6, 1.2), toi(cQ)*.62) # khe tối tách hai chân
    lop(ung, 1., cU); lop(ung, mem(z-(C.zc_ung if hasattr(C, 'zc_ung') else 0)-9+5*T_(r/44), 1.2)*(r < 412), cU*1.42+6); lop(ung, mem(-np.sign(x)*(x-np.sign(x)*22)-5+3*T_(r/38), 1.2), toi(cU)*.9)
    vach(than, r-151, 1.0, MUC); vach(than, r-175, 1.2, MUC); chan = than & (r > 300); vach(chan, r-331, 3.0, X('#7b6a86')); vach(chan, r-326, 1.3, MUC); vach(chan, r-335.5, .8, MUC); vach(chan & (r > 380), r-393-.25*z, 1.1, MUC); lop(than, mem(r-425, 1.), MUC*1.3)
    out[giu] = G[giu]; lop(than & (z > 6) & (ax < 16) & (r < 89) & ~vang, mem((89-1.25*ax*.0)-r, 1.), X('#b32e39'))
    # khăn quấn vai và phần lưng dưới khăn
    kd, k2, k3 = X('#b32e39'), X('#7d1c2b'), X('#4e1220'); bk = np.interp(r, [58, 72, 82, 92], [45, 42, 22, 8]); ak = q0*mem(bk-ax, 1.4)*mem(92-r, 1.4)*(z > -14)*~((ax < 15) & (r > 83)); khan = ak > .02; lung = q0 & (r < 101) & (N[:, 2] < .25) & (z < -6) & (x > -38) & (x < 27-.06*(r-66)); ky = (khan | lung) & ~giu
    al = np.where(lung, mem(26.5-.06*(r-66)-x, 1.2)*mem(x+37.5, 1.2)*mem(100.5-r, 1.2), ak); lop(ky, al, kd); lop(ky, al*mem(r-(76-.42*ax)-6*T_(ax/22), 1.)*(z > -6), k2); cl[ky & (al > .5)] = VAI; vach(q0 & (z > -14) & ~giu & (r < 95) & (ax > 9), (bk+.8-ax)*.8, 1., MUC)
    vach(q0 & (r < 122) & (r > 62) & ~ky, ax-39.5+.02*(r-90), 1., MUC)
    if U is not None: # hai đuôi khăn: ba mảng nếp gấp lớn, mép dưới tối, viền mực
        q = K == 1; k, t, so = U[:, 0], U[:, 1], U[:, 2]; gap = np.cos(k*np.pi*1.25+.5); lop(q, 1., kd); lop(q, mem(gap*(.35+t)-.40-.22*T_(t*3.2+so*.4), .07), k2); lop(q, mem((k-.45)*(.4+t)-.28, .06)*(t > .12), k3); lop(q & (so < .5), mem(.20-t, .05)*mem(-k+.6-2*t, .08), k2); cl[q] = VAI
    return out, cl
SON = dict(kael=son_kael)
