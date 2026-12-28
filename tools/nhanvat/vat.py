# Quái không mang dáng người: chuột, nhện, bàn tay, gương, bọ lư hương, đèn lồng. Thân nặn theo hình bao rồi chiếu màu tranh;
# chân, sừng, xích, song sắt là ống có màu sẵn. Mỗi con tự đặt cây xương riêng (mảng cha 'cha', 23 xương), động tác nằm ở src/gfx/dienvat.js.
import cv2, numpy as np
from scipy import ndimage as ndi
from dung import *
from tranh import X2
from bangmau import X as HEX
E3 = np.eye(3)

def dinh_huong(V, F, tam=None):
    """Tính pháp tuyến, lật mặt cho hướng ra ngoài."""
    V = np.asarray(V, float); F = np.asarray(F, int); fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); c = V.mean(0) if tam is None else tam
    if (fn*(V[F].mean(1)-c)).sum() < 0: F = F[:, ::-1]; fn = -fn
    n = np.zeros_like(V); [np.add.at(n, F[:, q], fn) for q in range(3)]; return n/np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6), F

def ong(P, R, mau, xuong, n=7, dep=1., nang=None):
    """Ống theo đường gấp khúc P, bán kính R, màu và xương ở từng nút. xuong: số, hoặc [(xương, trọng số)...]. dep: ép dẹt."""
    P = np.asarray(P, float); m = len(P); V, F, C, W = [], [], [], []; T = np.gradient(P, axis=0); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-6); up = np.array([0, 0, 1.]) if abs(T[0][2]) < .8 else np.array([0, 1., 0])
    for i in range(m):
        a = np.cross(up, T[i]); a /= max(np.linalg.norm(a), 1e-6); b = np.cross(T[i], a); up = b
        for j in range(n): t = j/n*2*np.pi; V.append(P[i]+a*np.cos(t)*R[i]+b*np.sin(t)*R[i]*dep); C.append(HEX(mau[i])); W.append(xuong[i])
        if i: F += [q for j in range(n) for q in (((i-1)*n+j, i*n+j, (i-1)*n+(j+1) % n), ((i-1)*n+(j+1) % n, i*n+j, i*n+(j+1) % n))]
    k = len(V); V += [P[0], P[-1]]; C += [HEX(mau[0]), HEX(mau[-1])]; W += [xuong[0], xuong[-1]]; F += [(k, (j+1) % n, j) for j in range(n)]+[(k+1, k-n+j, k-n+(j+1) % n) for j in range(n)]
    V = np.array(V); F = np.array(F); fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); near = P[np.argmin(np.linalg.norm(V[F].mean(1)[:, None]-P[None], axis=2), 1)]
    if (fn*(V[F].mean(1)-near)).sum() < 0: F = F[:, ::-1]; fn = -fn
    nn = np.zeros_like(V); [np.add.at(nn, F[:, q], fn) for q in range(3)]; return co_mau(Luoi(V, nn/np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-6), F, None, 6), C, W)
def co_mau(L, C, W):
    L.mau = np.array(C, float); d = {}
    for i, w in enumerate(W):
        for b, k in (w if isinstance(w, list) else [(w, 1.)]): d.setdefault(b, np.zeros(len(W)))[i] += k
    L.weight(d); return L
def cau(c, r, mau, b, ex=(1, 1, 1), n=1):
    """Khối cầu nhỏ nhiều mặt."""
    from skimage.measure import marching_cubes
    t = np.linspace(0, np.pi, 5+n*2); u = np.linspace(0, 2*np.pi, 8+n*2, endpoint=False); V = [(np.sin(a)*np.cos(q), np.cos(a), np.sin(a)*np.sin(q)) for a in t for q in u]; m = len(u); F = [f for i in range(len(t)-1) for j in range(m) for f in ((i*m+j, (i+1)*m+j, i*m+(j+1) % m), (i*m+(j+1) % m, (i+1)*m+j, (i+1)*m+(j+1) % m))]
    V = np.array(V)*r*np.array(ex)+c; nn, F = dinh_huong(V, F); return co_mau(Luoi(V, nn, F, None, 6), [HEX(mau)]*len(V), [b]*len(V))
def vong(c, R, r, mau, b, truc=(0, 1, 0), n=16, m=6, ep=1., kheo=(1, 1)):
    """Vòng xuyến quanh trục."""
    k = np.array(truc, float); k /= np.linalg.norm(k); a = np.cross(k, [0, 0, 1.] if abs(k[2]) < .8 else [1., 0, 0]); a /= np.linalg.norm(a); e = np.cross(k, a); V, F = [], []
    for i in range(n):
        t = i/n*2*np.pi; o = a*np.cos(t)*kheo[0]+e*np.sin(t)*kheo[1]
        for j in range(m): q = j/m*2*np.pi; V.append(np.array(c)+o*R+(a*np.cos(t)+e*np.sin(t))*np.cos(q)*r+k*np.sin(q)*r*ep); F += [(i*m+j, ((i+1) % n)*m+j, i*m+(j+1) % m), (i*m+(j+1) % m, ((i+1) % n)*m+j, ((i+1) % n)*m+(j+1) % m)]
    V = np.array(V); F = np.array(F); fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); g = V[F].mean(1)-c; g -= (g@k)[:, None]*k; o = g/np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6)*R; 
    if (fn*(V[F].mean(1)-c-o)).sum() < 0: F = F[:, ::-1]; fn = -fn
    nn = np.zeros_like(V); [np.add.at(nn, F[:, q], fn) for q in range(3)]; return co_mau(Luoi(V, nn/np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-6), F, None, 6), [HEX(mau)]*len(V), [b]*len(V))
def tien(ho, mau, b, n=6, xoay=0., cung=True):
    """Khối tiện nhiều cạnh quanh trục y: ho = [(y, r)...]. cung: mỗi mặt một pháp tuyến riêng cho ra dáng kim loại gấp."""
    V, F, C = [], [], []
    for (y0, r0), (y1, r1), m0 in zip(ho, ho[1:], mau):
        for j in range(n):
            a, e = (j/n)*2*np.pi+xoay, ((j+1)/n)*2*np.pi+xoay; k = len(V); V += [(np.sin(a)*r0, y0, np.cos(a)*r0), (np.sin(e)*r0, y0, np.cos(e)*r0), (np.sin(e)*r1, y1, np.cos(e)*r1), (np.sin(a)*r1, y1, np.cos(a)*r1)]; F += [(k, k+1, k+2), (k, k+2, k+3)]; C += [HEX(m0)]*4
    V = np.array(V); F = np.array(F); fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); bad = np.linalg.norm(fn, axis=1) < 1e-6; F = F[~bad]; fn = fn[~bad]; 
    if (fn*(V[F].mean(1)-[0, np.mean([h[0] for h in ho]), 0])).sum() < 0: F = F[:, ::-1]; fn = -fn
    nn = np.zeros_like(V); [np.add.at(nn, F[:, q], fn) for q in range(3)]; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-6); o = V-[0, V[:, 1].mean(), 0]; o /= np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-6); return co_mau(Luoi(V, nn, F, o, 6), C, [b]*len(V))
def xich(P, mau, xuong, R=6, r=2.1):
    """Dây xích: các mắt xích xoay vuông góc nhau, dọc theo các điểm P."""
    out = []
    for i, p in enumerate(P): d = np.array(P[min(i+1, len(P)-1)], float)-P[max(i-1, 0)]; d /= np.linalg.norm(d); s = np.cross(d, [0, 0, 1.] if i % 2 else [1., 0, 0]); out.append(vong(p, R, r, mau, xuong[i], truc=s, n=10, m=5, kheo=(1.35, .8) if abs(np.cross(s, [0, 0, 1.] if abs(s[2]) < .8 else [1., 0, 0])@d) > .5 else (.8, 1.35)))
    return out
def lat(K, C, mask, z0, half, view='truoc'):
    """Tấm dày đều hai mặt phẳng, cạnh vát, theo hình bao nhìn thẳng."""
    nx, ny, nz = K.F.shape; x = K.lo[0]+np.arange(nx)*K.h; y = K.lo[1]+np.arange(ny)*K.h; z = K.lo[2]+np.arange(nz)*K.h; cc, rr = np.meshgrid(C.cx+x-.5, C.foot-y-.5, indexing='ij'); d = ndi.distance_transform_edt(mask)-ndi.distance_transform_edt(~mask); D = ndi.map_coordinates(d, [rr, cc], order=1, mode='constant', cval=-30); K.F = np.maximum(K.F, np.minimum(D[..., None], half-np.abs(z-z0)[None, None]+np.minimum(0, D-half)[..., None]*.5).astype(np.float32))
def hoan(c, J, parts, size, name):
    L = gop(parts); imgs = {}; to = lambda m: cv2.resize(m.astype(np.uint8)*255, None, fx=X2, fy=X2, interpolation=cv2.INTER_LINEAR) > 127
    for k in VIEWS: im, ok = sach(c.I2[k], to(c.valid[k]), 2.6*X2); imgs[k] = (im, ok[::X2, ::X2], c.M[k].astype(np.float32))
    L, tex = to_mau(c, L, size, imgs); return c, J, L, tex, [], len(BONES)
def mo(name, S):
    from nhanvat import C
    c = C(name, S); c.nz = 0; c.giua = 1e9; c.sau = 0; c.tip = 0; J = np.zeros((23, 3)); return c, J
T_ = lambda p, q, k: [a+(b-a)*k for a, b in zip(p, q)]
KO = 0 # xương gốc
TV = {}

# ---------------------------------------------------------------- chuột: 0 thân, 1 ngực, 2 đầu, 3-5 đuôi, chân trước 6-9, chân sau 10-13, tai 14 15
def lam_chuot(name, S, tris, size):
    c, J = mo(name, S); Y = c.Y; H = c.M['truoc'].shape; K = Khoi((-90, -4, -130), (90, 200, 170), 1.8)
    bf = poly(H, [(188,150),(214,136),(240,136),(262,150),(286,176),(304,206),(310,236),(302,266),(280,282),(170,282),(150,266),(141,236),(148,206),(165,176)]); bs = poly(H, [(108,190),(130,176),(160,166),(200,164),(240,166),(262,176),(276,200),(280,240),(262,262),(220,268),(170,276),(130,276),(108,264),(98,232)])
    K.rows(c, bf, bs, P=2.2, thin=4, em=2); hf = poly(H, [(198,166),(224,150),(252,166),(258,190),(248,206),(236,222),(224,226),(212,222),(200,206),(192,190)]); hs = poly(H, [(262,178),(296,172),(318,178),(342,190),(362,206),(358,218),(336,224),(310,226),(280,240),(256,240)]); K.rows(c, hf, hs, P=2., thin=6, em=2.)
    b = K.mesh(tris*.62, .9, -.3); z = b.v[:, 2]; hd = sm((z-(258-c.zr))/26); ng = sm((z-(200-c.zr))/50)*(1-hd); b.weight({2: hd, 1: ng, 0: 1-hd-ng}); parts = [b]; Z = lambda q: q-c.zr
    J[0] = (0, Y(215), Z(160)); J[1] = (0, Y(205), Z(215)); J[2] = (0, Y(205), Z(268)); J[14] = (22, Y(170), Z(286)); J[15] = (-22, Y(170), Z(286)); N_ = '#4a4038'; H_ = '#b98078'
    for i, (sd, z0, zf, xb, xf) in enumerate(((1, 232, 278, 34, 45), (-1, 232, 278, 34, 45), (1, 128, 168, 40, 54), (-1, 128, 168, 40, 54))): # chân: đùi, cẳng, bàn chân
        a, q = 6+i*2, 7+i*2; J[a] = (sd*xb, Y(238), Z(z0)); J[q] = (sd*(xb+xf)/2, Y(276), Z(z0+(14 if i < 2 else -10))); P = [(sd*(xb-6), Y(226), Z(z0-4)), J[a]+[0, -8, 0], J[q], (sd*xf, Y(300), Z(zf-22)), (sd*xf, Y(308), Z(zf-4)), (sd*xf, Y(309), Z(zf+12))]; parts.append(ong(P, [22, 18, 11, 7.5, 7.5, 3.5], [N_, N_, N_, '#5a4a42', H_, '#e8d8b8'], [a, a, [(a, .5), (q, .5)], q, q, q], 7))
    tl = [(0, Y(252), Z(104)), (2, Y(258), Z(84)), (6, Y(268), Z(66)), (14, Y(284), Z(50)), (30, Y(296), Z(44)), (50, Y(302), Z(56)), (66, Y(304), Z(74))]; J[3], J[4], J[5] = tl[0], tl[2], tl[4]; parts.append(ong(tl, [9, 8, 7, 6, 5, 3.6, 1.4], [H_]*7, [3, 3, [(3, .5), (4, .5)], 4, [(4, .5), (5, .5)], 5, 5], 6))
    for sd, i in ((1, 14), (-1, 15)): # tai rách: phiến mỏng hai lớp
        t = np.array(J[i]); q = [t, t+[sd*14, 16, -4], t+[sd*34, 16, -8], t+[sd*52, 2, -10], t+[sd*44, -2, -8], t+[sd*46, -10, -8], t+[sd*26, -2, -4], t+[sd*8, -6, 0]]; V = np.array(q+[p+np.array([0, 1, -5]) for p in q]); n = len(q); F = [(0, j, j+1) for j in range(1, n-1)]+[(n, n+j+1, n+j) for j in range(1, n-1)]+[f for j in range(n) for f in ((j, n+j, (j+1) % n), ((j+1) % n, n+j, n+(j+1) % n))]; nn, F = dinh_huong(V, F); parts.append(co_mau(Luoi(V, nn, F, None, 6), [HEX(H_)]*n+[HEX('#5a4a44')]*n, [i]*(2*n)))
    for z_, x_, r in ((140, 2, 8), (160, -5, 8), (178, 5, 12), (196, -6, 9), (214, 1, 14), (232, 6, 7), (206, 14, 7), (184, -13, 6)): parts.append(cau((x_, Y(168)+r*.2-(abs(x_)*.25), Z(z_)), r, '#d6cf4a', 0 if z_ < 200 else [(0, .5), (1, .5)], (1, .85, 1.1), 0))
    for sd in (1, -1): parts.append(ong([(sd*4, Y(212), Z(352)), (sd*4, Y(228), Z(352)), (sd*3.5, Y(244), Z(346))], [4.5, 4.2, 1.5], ['#efe2c0']*3, [2, 2, 2], 5))
    parts.append(vong((0, Y(214), Z(268)), 39, 4.5, '#6e4a34', 1, (0, .22, 1), 18, 6, 2., (.86, 1.08))); parts.append(vong((0, Y(262), Z(284)), 7, 2.4, '#8a7a70', 1, (1, 0, 0), 10, 5)); return hoan(c, J, parts, size, name)
TV['chuot'] = dict(lam=lam_chuot, bo_mau=[(24, 40, 95, 95)], cx=(226, 222), cz=(200, 236), cao=.72, tris=1000, co=512, dinh=122, haimat=False, cha=[-1, 0, 1, 0, 3, 4, 1, 6, 1, 8, 0, 10, 0, 12, 2, 2, 0, 0, 0, 0, 0, 0, 0])

# ---------------------------------------------------------------- nhện: 0 thân, 1 đầu mặt nạ, tám chân: 2+2i đùi, 3+2i cẳng kim
def lam_nhen(name, S, tris, size):
    c, J = mo(name, S); Y = c.Y; H = c.M['truoc'].shape; K = Khoi((-130, -4, -150), (130, 310, 170), 2.4); Z = lambda q: q-c.zr
    bf = poly(H, [(180,88),(222,73),(264,82),(300,106),(326,146),(336,180),(330,222),(302,262),(262,284),(222,289),(180,284),(140,262),(110,222),(100,180),(116,138),(144,104)]); bs = poly(H, [(84,112),(120,92),(170,76),(220,78),(262,98),(292,122),(306,160),(300,220),(270,262),(220,276),(150,274),(104,250),(68,216),(56,160),(66,130)])
    K.rows(c, bf, bs, P=2.15, thin=4, em=2); mf = poly(H, [(222,130),(254,142),(272,170),(272,210),(258,248),(236,276),(222,280),(208,276),(184,248),(172,210),(172,170),(190,142)]); ms = poly(H, [(280,124),(300,122),(326,146),(342,180),(353,208),(348,232),(344,252),(326,256),(290,236)]); K.rows(c, mf, ms, P=2.3, thin=3, em=1.5)
    b = K.mesh(tris*.6, .9, -.3); q = sm((b.v[:, 2]-Z(296))/10); b.weight({1: q, 0: 1-q}); parts = [b]; J[0] = (0, Y(200), Z(190)); J[1] = (0, Y(200), Z(292)); TI, TI2, XG = '#6d4560', '#4a2d44', '#e6d8bc'
    A = [(2, 292, 352, 1.), (3, 236, 296, .3), (4, 176, 120, -.3), (5, 116, 24, -1.)] # gốc z, mũi z
    for i, (_, z0, z1, _) in enumerate(A):
        for sd in (1, -1):
            a = 2+4*i+(0 if sd > 0 else 2); x0 = 74 if i in (0, 3) else 96; xf = [120, 176, 180, 128][i]; g = np.array((sd*x0, Y(232), Z(z0))); m = np.array((sd*(x0+(xf-x0)*.45), Y(202 if i in (1, 2) else 206), Z(z0+(z1-z0)*.38))); k = np.array((sd*(x0+(xf-x0)*.86), Y(276), Z(z0+(z1-z0)*.8))); f = np.array((sd*xf, Y(364), Z(z1))); J[a] = g; J[a+1] = m
            parts.append(ong([g-[sd*16, 0, 0], g+(m-g)*.4, m, m+(k-m)*.5, k, k+(f-k)*.1], [10, 11, 11.5, 9.5, 8.5, 5.5], [TI2, TI, TI, TI, TI2, TI2], [a, a, [(a, .5), (a+1, .5)], a+1, a+1, a+1], 6)); parts.append(ong([k+(f-k)*.06, k+(f-k)*.3, k+(f-k)*.7, f], [6.5, 6, 3.4, .6], [XG, XG, XG, '#fff6e0'], [a+1]*4, 5))
    return hoan(c, J, parts, size, name)
TV['nhen'] = dict(lam=lam_nhen, cx=(222, 222), cz=(186, 218), cao=1.0, tris=1100, co=640, dinh=73, cha=[-1, 0]+[v for i in range(8) for v in (0, 2+2*i)]+[0]*5)

# ---------------------------------------------------------------- bàn tay: 0 mu bàn tay, 1 cổ tay, năm ngón 2+3i (gốc, giữa, đầu), xích 17 18
def lam_tay(name, S, tris, size):
    c, J = mo(name, S); Y = c.Y; K = Khoi((-190, -4, -150), (190, 340, 230), 2.6); Z = lambda q: q-c.zr
    W0 = np.array((-14, Y(170), Z(62))); mu = np.array((0, Y(196), Z(150))); J[0] = (0, Y(205), Z(120)); J[1] = (-6, Y(170), Z(76))
    fz = [(-150, 260, -86, 236, 318, 216), (-98, 332, -72, 246, 354, 262), (0, 386, 0, 244, 356, 300), (84, 346, 66, 246, 354, 272)] # các ngón: x đầu, z đầu, x khớp, hàng khớp, _, z khớp
    ngon = [((-60, 214, 118), (-108, 262, 104), (-134, 330, 92), 15), ((-44, 206, 196), (-88, 246, 272), (-98, 346, 326), 23), ((0, 202, 206), (0, 246, 306), (0, 346, 384), 24), ((44, 206, 196), (82, 246, 276), (92, 346, 340), 23), ((66, 214, 170), (118, 262, 246), (152, 340, 300), 16)]
    K.cap(W0, mu, 62, 58); K.cap(mu, (0, Y(212), Z(196)), 58, 44); K.cap((-36, Y(206), Z(140)), (-34, Y(208), Z(190)), 40, 32); K.cap((36, Y(206), Z(140)), (34, Y(208), Z(190)), 40, 32); K.cap((-6, Y(120), Z(36)), W0, 50, 54); moc = '#2e2a30'; parts = []; P3 = []
    for a, b, d, r in ngon: A, B_, D = [np.array((q[0], Y(q[1]), Z(q[2])), float) for q in (a, b, d)]; M = B_+(D-B_)*.5; K.cap(A, B_, r+3, r); K.cap(B_, M, r, r*.94); K.cap(M, D, r*.94, r*.72); P3.append((A, B_, M, D))
    K.cap((-26, Y(236), Z(92)), (-30, Y(338), Z(66)), 27, 24) # ngón cái chống phía sau
    b = K.mesh(tris*.8, .8, -.3); v = b.v; w = {}; con = np.ones(len(v)); D = []
    for A, B_, M, F in P3: D.append(np.min([np.linalg.norm(v-(p+(q-p)*np.clip(((v-p)@(q-p))/((q-p)@(q-p)), 0, 1)[:, None]), axis=1) for p, q in ((A+(B_-A)*.35, B_), (B_, M), (M, F))], 0))
    th0, th1 = np.array((-26, Y(236), Z(92.))), np.array((-30, Y(338), Z(66.))); D.append(np.linalg.norm(v-(th0+(th1-th0)*np.clip(((v-th0)@(th1-th0))/((th1-th0)@(th1-th0)), .25, 1)[:, None]), axis=1)); D = np.array(D); ai = D.argmin(0); gan = 1-sm((D.min(0)-24)/14)
    for i, (A, B_, M, F) in enumerate(P3): # bốn ngón trước + ngón út: ba đốt
        s = (ai == i); a = 2+3*i; J[a], J[a+1], J[a+2] = A, B_, M; g = gan*s*sm(((v-A)@(B_-A))/((B_-A)@(B_-A))*2.2-.3); k1 = sm(((v-B_)@(M-A))/np.linalg.norm(M-A)/14+.5); k2 = sm(((v-M)@(F-M))/np.linalg.norm(F-M)/12+.5); w[a] = g*(1-k1); w[a+1] = g*k1*(1-k2); w[a+2] = g*k1*k2; con -= g
    J[17] = th0; g = gan*(ai == len(P3))*sm((Y(240)-v[:, 1])/18); w[17] = g; con -= g; up = sm((v[:, 1]-Y(150))/20)*(v[:, 2] < Z(90)); w[1] = con*up; w[0] = con*(1-up); b.weight(w); parts.append(b)
    for i, (A, B_, M, F) in enumerate(P3): d = (F-M)/np.linalg.norm(F-M); o = np.array([0, .55, .84]); r = ngon[i][3]; parts.append(ong([F-d*r*1.3+o*r*.55, F-d*r*.2+o*r*.62, F+d*r*.5+o*r*.3, F+d*r*1.05], [r*.42, r*.52, r*.42, r*.12], [moc]*4, [4+3*i]*4, 6, .6))
    ax = np.array((-8, Y(110), Z(20)))-W0; ax = ax/np.linalg.norm(ax); cr = W0+ax*30+[4, 0, 2]; parts.append(vong(cr, 59, 7, '#8a5636', 1, ax, 20, 6, 2.1)); top = W0+ax*98; parts.append(ong([cr+ax*6, W0+ax*66, top, top-ax*3, top-ax*26], [50, 49, 52, 40, 34], ['#6e6a72', '#7a7680', '#8d8992', '#3a343c', '#1c161e'], [1]*5, 9))
    for i in range(6): t = i/6*2*np.pi; e1 = np.cross(ax, [1., 0, 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1); parts.append(cau(cr+(e1*np.cos(t)+e2*np.sin(t))*64, 6, '#b07a4a', 1, n=0))
    q = cr+np.array([60, 6, 0]); J[18] = q; parts += xich([q+[10, -4, 0], q+[24, -14, 0], q+[33, -30, 0], q+[38, -49, 0], q+[41, -68, 0]], '#7d5238', [18]*5, 9, 3); return hoan(c, J, parts, size, name)
TV['bantay'] = dict(lam=lam_tay, cx=(214, 226), cz=(150, 270), cao=1.05, tris=1500, co=640, dinh=48, cha=[-1, 0]+[v for i in range(5) for v in (0, 2+3*i, 3+3*i)]+[0, 1, 0, 0, 0, 0])

# ---------------------------------------------------------------- gương: 0 khung kính, 1-3 vải rách trái giữa phải, 4 5 đốt dưới
def lam_guong(name, S, tris, size):
    c, J = mo(name, S); Y = c.Y; H = c.M['truoc'].shape; K = Khoi((-112, 60, -30), (112, 428, 30), 1.8); M = c.M['truoc'].copy(); M[306:] &= poly(H, [(196,300),(260,300),(262,330),(240,346),(228,366),(214,346),(194,330)])[306:]; M &= ~poly(H, [(140,262),(160,262),(172,300),(200,330),(196,345),(130,345)]); M &= ~poly(H, [(312,262),(294,262),(282,300),(256,330),(262,345),(320,345)]); el = np.hypot((np.arange(H[1])[None]-227)/80, (np.arange(H[0])[:, None]-187)/130) < 1; lat(K, c, M | el, 0, 8.5)
    b = K.mesh(tris*.7, .6, -.2); b.weight({0: np.ones(len(b.v))}); parts = [b]; DA_, KM = '#84908f', '#8f8570'
    parts.append(vong((0, Y(187), 2), 73, 8, '#9b917c', 0, (0, 0, 1), 30, 7, 1.4, (1, 1.56))) if False else None; parts = [q for q in parts if q is not None]
    t = np.linspace(0, 2*np.pi, 33)[:-1]; P = np.stack([np.sin(t)*73, Y(187)+np.cos(t)*119, np.full(32, 0.)], 1); V, F = [], [] # viền khung: vòng bầu dục nổi hai mặt
    for i, p in enumerate(P):
        o = np.array([np.sin(t[i]), np.cos(t[i])*.7, 0]); o /= np.linalg.norm(o)
        for a in np.arange(7)/7*2*np.pi: V.append(p+o*np.cos(a)*7.5+np.array([0, 0, 1.])*np.sin(a)*14)
        F += [f for j in range(7) for f in ((i*7+j, ((i+1) % 32)*7+j, i*7+(j+1) % 7), (i*7+(j+1) % 7, ((i+1) % 32)*7+j, ((i+1) % 32)*7+(j+1) % 7))]
    V = np.array(V); F = np.array(F); fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); near = P[F[:, 0]//7]; F = F[:, ::-1] if (fn*(V[F].mean(1)-near)).sum() < 0 else F; fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); nn = np.zeros_like(V); [np.add.at(nn, F[:, q], fn) for q in range(3)]; parts.append(co_mau(Luoi(V, nn/np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-6), F, None, 6), [HEX(KM)]*len(V), [0]*len(V)))
    for sd in (1, -1): # hai bàn tay xương bám khung từ phía sau
        parts.append(ong([(sd*62, Y(226), -20), (sd*84, Y(222), -16), (sd*94, Y(214), -4)], [9, 12, 12], [DA_]*3, [0]*3, 6))
        for j, y in enumerate((200, 214, 228)): parts.append(ong([(sd*92, Y(y), -8), (sd*95, Y(y-3), 6), (sd*84, Y(y-1), 19), (sd*64, Y(y+3), 17)], [6.5, 7, 6, 2.5], [DA_, DA_, '#9aa6a4', '#b9c0b8'], [0]*4, 6))
    for x, y0, y1, w, g in ((-62, 262, 342, 20, 1), (-44, 290, 392, 26, 1), (-18, 300, 398, 28, 2), (2, 306, 426, 32, 2), (26, 300, 400, 28, 2), (46, 290, 386, 26, 3), (62, 262, 342, 20, 3)): # dải vải rách phía sau
        z = -9-abs(x)*.05-(8 if g == 2 else 0); ys = np.linspace(y0, y1, 5); R = [w*.5, w*.55, w*.46, w*.32, .8]; q = [[(g, 1.)], [(g, 1.)], [(g, .5), (g+3, .5)], [(g+3, 1.)], [(g+3, 1.)]]; parts.append(ong([(x*(1+.14*i/4)+(3 if i % 2 else -3), Y(y), z-i*2.2) for i, y in enumerate(ys)], R, ['#2c3760', '#3a4a7a', '#445690', '#3a4a7a', '#2c3760'], q, 6, .22))
    J[0] = (0, Y(200), 0); 
    for i, x in ((1, -48), (2, 2), (3, 48)): J[i] = (x, Y(290), -10); J[i+3] = (x*1.08, Y(345), -14)
    return hoan(c, J, parts, size, name)
TV['guong'] = dict(lam=lam_guong, cx=(227, 226), cz=(208, 204), cao=1.75, tris=1500, co=768, dinh=15, cha=[-1, 0, 0, 0, 1, 2, 3]+[0]*16)

# ---------------------------------------------------------------- bọ lư hương: 0 mai, 1 đầu, sáu chân 2+2i đùi, 3+2i móng, 14 nắp
def lam_bo(name, S, tris, size):
    c, J = mo(name, S); Y = c.Y; H = c.M['truoc'].shape; K = Khoi((-160, 10, -160), (160, 310, 210), 2.6); Z = lambda q: q-c.zr
    bf = poly(H, [(202,72),(228,57),(254,72),(238,90),(262,96),(300,110),(326,132),(322,142),(346,176),(362,180),(380,212),(372,226),(354,232),(330,284),(228,306),(126,284),(100,232),(84,226),(76,212),(94,180),(110,176),(134,142),(130,132),(156,110),(194,96),(218,90)]); bs = poly(H, [(162,76),(186,65),(211,76),(196,94),(230,104),(266,118),(286,146),(300,172),(330,214),(320,280),(262,300),(170,298),(110,284),(78,240),(70,224),(80,190),(98,142),(94,134),(118,116),(160,102),(176,94)])
    K.rows(c, bf, bs, P=2.2, thin=4); K.rows(c, poly(H, [(170,176),(228,172),(286,176),(312,224),(280,270),(176,270),(142,224)]), poly(H, [(38,170),(76,156),(104,150),(104,262),(62,268),(34,258)]), P=3.4, thin=6)
    hf = poly(H, [(196,190),(228,170),(260,190),(316,224),(304,254),(250,276),(228,290),(206,276),(150,254),(138,224)]); hs = poly(H, [(286,172),(306,174),(350,200),(392,224),(406,246),(402,280),(382,274),(330,262),(296,240)]); K.rows(c, hf, hs, P=2., thin=5)
    b = K.mesh(tris*.62, .9, -.3); q = sm((b.v[:, 2]-Z(300))/22)*sm((Y(168)-b.v[:, 1])/12); b.weight({1: q, 0: 1-q}); parts = [b]; J[0] = (0, Y(230), Z(190)); J[1] = (0, Y(222), Z(306)); SU, SU2 = '#6a4e2c', '#b98a44'
    for sd in (1, -1): parts.append(ong([(sd*34, Y(236), Z(362)), (sd*60, Y(222), Z(366)), (sd*74, Y(196), Z(376)), (sd*68, Y(164), Z(384)), (sd*46, Y(140), Z(376))], [13, 13, 11, 7, 1], [SU, SU, SU2, SU2, '#e6c078'], [1]*5, 7))
    TI, DE, MO = '#5d5396', '#2e2846', '#8a7f8c'
    for i, (z0, z1) in enumerate(((286, 352), (200, 204), (118, 56))):
        for j, sd in enumerate((1, -1)):
            a = 2+4*i+2*j; xg, xf = (96, 128) if i == 1 else (92, 142); xf = [118, 176, 150][i]; g = np.array((sd*xg*.8, Y(252), Z(z0))); m = np.array((sd*(xg+(xf-xg)*.6), Y(258), Z(z0+(z1-z0)*.55))); f = np.array((sd*xf, Y(334), Z(z1))); J[a] = g; J[a+1] = m; parts.append(ong([g+[0, 10, 0], g+(m-g)*.6+[0, 8, 0], m, m+(f-m)*.55, f], [30, 29, 24, 16, 17], [TI, TI, TI, DE, DE], [a, a, [(a, .5), (a+1, .5)], a+1, a+1], 7)); parts.append(ong([f+[0, 6, 0], f+[sd*2, -10, 4], f+[sd*4, -22, 8]], [17, 23, 26], [MO, MO, '#6c6270'], [a+1]*3, 7))
    return hoan(c, J, parts, size, name)
TV['bo'] = dict(lam=lam_bo, cx=(228, 228), cz=(190, 250), cao=1.32, tris=1500, co=768, dinh=57, cha=[-1, 0]+[v for i in range(6) for v in (0, 2+2*i)]+[0]*9)

# ---------------------------------------------------------------- đèn lồng: 0 lồng sắt, 1 sọ, 2 lửa, 3 lửa ngọn, xích 4-7
def lam_den(name, S, tris, size):
    c, J = mo(name, S); Y = c.Y; H = c.M['truoc'].shape; K = Khoi((-66, 120, -66), (66, 270, 82), 1.6); Z = lambda q: q-c.zr; SA, SA2, TO = '#4c4258', '#6a5c7c', '#241c2c'
    K.rows(c, poly(H, [(184,176),(224,166),(264,176),(280,204),(280,234),(268,254),(250,262),(248,290),(200,290),(198,262),(180,254),(168,234),(168,204)]), poly(H, [(180,176),(214,164),(258,170),(278,192),(286,216),(294,234),(286,246),(288,268),(284,288),(252,290),(246,262),(216,258),(184,250),(170,224),(170,196)]), P=2.15, thin=4, em=1.5); b = K.mesh(tris*.5, .7, -.25); b.weight({1: np.ones(len(b.v))}); parts = [b]; r8 = np.pi/6; YY = lambda q: Y(q)
    parts.append(tien([(YY(330), 0), (YY(330), 40), (YY(312), 56), (YY(309), 70), (YY(291), 71), (YY(289), 60), (YY(289), 0)], [TO, SA, SA, SA2, SA, TO], 0, 6, r8)); parts.append(tien([(YY(180), 0), (YY(180), 82), (YY(164), 90), (YY(137), 34), (YY(134), 30), (YY(130), 38), (YY(121), 38), (YY(117), 20), (YY(110), 13), (YY(110), 0)], [TO, SA2, SA, SA, TO, SA2, SA, SA, SA], 0, 6, r8))
    for i in range(6): t = i/6*2*np.pi+r8; o = np.array([np.sin(t), 0, np.cos(t)]); parts.append(ong([o*62+[0, YY(292), 0], o*78+[0, YY(178), 0]], [4.6, 5], [SA, SA2], [0, 0], 4))
    parts.append(vong((0, YY(90), 0), 29, 5.5, SA2, 0, (0, 0, 1), 14, 6)); L1, L2, L3 = '#ff7a1a', '#ffa02a', '#ffd24a'; parts.append(ong([(0, YY(110), -8), (4, YY(92), -9), (-6, YY(66), -8), (-10, YY(46), -6), (8, YY(28), -4), (22, YY(12), -2)], [8, 12, 14, 11, 7, .6], [L3, L2, L1, L1, L1, L2], [2, 2, [(2, .5), (3, .5)], 3, 3, 3], 7, .7))
    for i, sd in enumerate((1, -1)): parts += xich([(sd*30, YY(q), 0) for q in (340, 356, 372, 388, 404)], SA2, [4+2*i, 4+2*i, 5+2*i, 5+2*i, 5+2*i], 8.5, 2.8); J[4+2*i] = (sd*30, YY(332), 0); J[5+2*i] = (sd*30, YY(364), 0)
    J[0] = (0, YY(230), 0); J[1] = (0, YY(235), 0); J[2] = (0, YY(110), -8); J[3] = (-6, YY(66), -8); return hoan(c, J, parts, size, name)
TV['denlong'] = dict(lam=lam_den, cx=(224, 224), cz=(222, 224), cao=1.15, tris=1000, co=512, dinh=11, cha=[-1, 0, 0, 2, 0, 4, 0, 6]+[0]*15, che=dict(truoc=[[(166,170),(192,170),(196,290),(160,290)], [(256,170),(284,170),(290,290),(252,290)]], phai=[[(224,160),(246,160),(244,290),(224,290)], [(150,170),(180,170),(184,290),(150,290)]], trai=[[(196,160),(220,160),(218,290),(196,290)], [(272,170),(300,170),(296,290),(264,290)]], sau=[[(212,160),(236,160),(236,290),(212,290)], [(130,170),(172,170),(172,290),(150,290)], [(276,170),(320,170),(300,290),(272,290)]]))
