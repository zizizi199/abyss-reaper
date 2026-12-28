# Dựng lưới 3D có xương từ bốn mặt tranh chữ T: khối từ hình bao, màu chiếu từ tranh, trọng số xương theo khớp.
import cv2, json, numpy as np, numba as nb, xatlas, fast_simplification
from scipy import ndimage as ndi
from scipy.spatial import cKDTree, Delaunay
from skimage.measure import marching_cubes
from tranh import views, X2
from bangmau import SON
VIEWS = ('truoc', 'phai', 'sau', 'trai')
BONES = ['hong','lung','nguc','co','dau','donT','tayT','cangT','banT','ngonT','donP','tayP','cangP','banP','ngonP','duiT','ongT','chanT','muiT','duiP','ongP','chanP','muiP']
B = {n: i for i, n in enumerate(BONES)}
sm = lambda t: (lambda c: c*c*(3-2*c))(np.clip(t, 0, 1))

def poly(shape, pts):
    m = np.zeros(shape, np.uint8)
    for p in (pts if isinstance(pts[0][0], (list, tuple)) else [pts]): cv2.fillPoly(m, [np.array(p, np.int32)], 1)
    return m.astype(bool)

# ------------------------------------------------------------------ khối
@nb.njit(parallel=True, fastmath=True, cache=True)
def _rows(F, ox, oy, oz, h, rowY, X0, X1, Z0, Z1, P):
    """Hợp thêm vào trường F các lát ngang hình bầu dục (nhiều lát mỗi hàng)."""
    nx, ny, nz = F.shape
    for j in nb.prange(ny):
        y = oy + j*h
        k = np.searchsorted(rowY, y)
        if k <= 0 or k >= len(rowY): continue
        k = k if abs(rowY[k]-y) < abs(rowY[k-1]-y) else k-1
        for r in range(X0.shape[1]):
            if X1[k, r] <= X0[k, r]: continue
            cx, a = (X0[k, r]+X1[k, r])*.5, max((X1[k, r]-X0[k, r])*.5, .6)
            cz, b = (Z0[k, r]+Z1[k, r])*.5, max((Z1[k, r]-Z0[k, r])*.5, .6)
            m = min(a, b)
            for i in range(nx):
                dx = abs(ox+i*h-cx)/a
                if dx > 3: continue
                for l in range(nz):
                    dz = abs(oz+l*h-cz)/b
                    if dz > 3: continue
                    v = m*(1-(dx**P+dz**P)**(1/P))
                    if v > F[i, j, l]: F[i, j, l] = v

@nb.njit(parallel=True, fastmath=True, cache=True)
def _cols(F, ox, oy, oz, h, colX, Y0, Y1, Z0, Z1, P):
    nx, ny, nz = F.shape
    for i in nb.prange(nx):
        x = ox + i*h; k = np.searchsorted(colX, x)
        if k <= 0 or k >= len(colX): continue
        k = k if abs(colX[k]-x) < abs(colX[k-1]-x) else k-1
        if Y1[k] <= Y0[k]: continue
        cy, a = (Y0[k]+Y1[k])*.5, max((Y1[k]-Y0[k])*.5, .6); cz, b = (Z0[k]+Z1[k])*.5, max((Z1[k]-Z0[k])*.5, .6); m = min(a, b)
        for j in range(ny):
            dy = abs(oy+j*h-cy)/a
            if dy > 3: continue
            for l in range(nz):
                dz = abs(oz+l*h-cz)/b
                if dz > 3: continue
                v = m*(1-(dy**P+dz**P)**(1/P))
                if v > F[i, j, l]: F[i, j, l] = v

@nb.njit(parallel=True, fastmath=True, cache=True)
def _caps(F, ox, oy, oz, h, A, Bp, ra, rb):
    nx, ny, nz = F.shape; d = Bp-A; L = (d*d).sum()+1e-6
    for i in nb.prange(nx):
        for j in range(ny):
            for l in range(nz):
                p0, p1, p2 = ox+i*h-A[0], oy+j*h-A[1], oz+l*h-A[2]
                t = min(1., max(0., (p0*d[0]+p1*d[1]+p2*d[2])/L)); q = ((p0-d[0]*t)**2+(p1-d[1]*t)**2+(p2-d[2]*t)**2)**.5
                v = ra+(rb-ra)*t-q
                if v > F[i, j, l]: F[i, j, l] = v

def runs(row, gap=2):
    x = np.nonzero(row)[0]
    if not len(x): return []
    s = np.nonzero(np.diff(x) > gap)[0]
    return list(zip(np.r_[x[0], x[s+1]], np.r_[x[s], x[-1]]+1))

class Khoi:
    """Một khối độc lập trong hệ toạ độ mét-điểm-ảnh: x sang trái nhân vật, y lên, z ra trước."""
    def __init__(s, lo, hi, h=2.0):
        s.lo, s.h = np.array(lo, float), h; s.F = np.full(tuple(np.ceil((np.array(hi)-lo)/h).astype(int)+1), -30., np.float32)
    def rows(s, C, mf, ms, thin=2.6, P=2.3, fill=False, xview='truoc', sview='phai', smooth=1.2, zfix=None, em=0):
        """mf: mặt nạ nhìn thẳng (truoc/sau), ms: mặt nạ nhìn ngang. Mỗi hàng, mỗi đoạn liền là một lát bầu dục."""
        H = mf.shape[0]; R = 9; X0 = np.zeros((H, R)); X1 = np.zeros((H, R)); Z0 = np.zeros((H, R)); Z1 = np.zeros((H, R))
        for r in range(H):
            sr = np.nonzero(ms[r])[0]; rr = runs(mf[r])
            if not rr or not len(sr): continue
            if fill: rr = [(rr[0][0], rr[-1][1])]
            za, zb = sorted((C.z(sview, sr[0]), C.z(sview, sr[-1]+1)))
            for i, (a, b) in enumerate(sorted(rr, key=lambda q: q[0]-q[1])[:R]):
                xa, xb = sorted((C.x(xview, a), C.x(xview, b))); X0[r, i], X1[r, i] = xa, xb; hb = min((zb-za)/2, thin*(xb-xa)/2) ; c = (za+zb)/2
                if zfix is not None: c = zfix
                Z0[r, i], Z1[r, i] = c-hb, c+hb
        if fill and smooth:
            ok = X1[:, 0] > X0[:, 0]
            for A in (X0, X1, Z0, Z1):
                v = A[ok, 0]; A[ok, 0] = ndi.gaussian_filter1d(v, smooth*2, mode='nearest')
        if em: # làm êm hình bao theo hàng để mặt không bị gờ ngang
            ok = X1[:, 0] > X0[:, 0]
            for A in (X0, X1, Z0, Z1): A[ok, 0] = ndi.gaussian_filter1d(A[ok, 0], em, mode='nearest')
        o = slice(None, None, -1); _rows(s.F, *s.lo, s.h, C.foot-np.arange(H)[o]-.5, X0[o].copy(), X1[o].copy(), Z0[o].copy(), Z1[o].copy(), P)
    def cols(s, C, mask, x0, x1, row, zc, depth, side, back=16):
        """Tay dang ngang: lát dọc theo từng cột. depth(x) = nửa bề dày trước sau tối đa."""
        cs = np.arange(int(x0), int(x1)+1); n = len(cs)+back; X = np.zeros(n); Y0 = np.zeros(n); Y1 = np.zeros(n); D = np.zeros(n)
        seq = cs if side > 0 else cs[::-1]
        for i, c in enumerate(seq):
            rr = runs(mask[:, c]); j = i+back; X[j] = C.x('truoc', c+.5)
            if not rr: continue
            a, b = min(rr, key=lambda q: 0 if q[0] <= row <= q[1] else min(abs(q[0]-row), abs(q[1]-row)))
            b = min(b, row+C.S.get('ao_dai', 999)); Y0[j], Y1[j] = C.foot-b, C.foot-a; D[j] = min((b-a)/2*1.02, depth) if i < len(seq)-0 else 0
        ok = np.nonzero(Y1 > Y0)[0]; f = ok[0]+3
        for j in range(ok[0]+3): # kéo gốc tay vào trong thân cho liền
            X[j] = X[f]-side*(f-j); q = .92; c = (Y0[f]+Y1[f])/2; Y0[j], Y1[j] = c-(c-Y0[f])*q, c+(Y1[f]-c)*q; D[j] = D[f]*q
        w = np.array([C.hand(abs(x)) for x in X]); D = np.maximum(D, w)
        for A in (Y0, Y1, D): A[ok[0]:ok[-1]+1] = ndi.gaussian_filter1d(A[ok[0]:ok[-1]+1], 1.2, mode='nearest')
        o = slice(None, None, side); _cols(s.F, *s.lo, s.h, X[o].copy(), Y0[o].copy(), Y1[o].copy(), (zc-D)[o].copy(), (zc+D)[o].copy(), 2.1)
    def cap(s, a, b, ra, rb): _caps(s.F, *s.lo, s.h, np.array(a, float), np.array(b, float), float(ra), float(rb))
    def phong(s, C, mask, zs, k, theo):
        """Sừng, tai: thổi phồng hình bao mặt trước quanh một đường tâm z(hàng) hoặc z(|x|), nên giữ đúng dáng thuôn nhọn."""
        d = ndi.distance_transform_edt(np.pad(mask, 2))[2:-2, 2:-2]; R = ndi.gaussian_filter(ndi.maximum_filter(d, 13), 2.); nx, ny, nz = s.F.shape
        x = s.lo[0]+np.arange(nx)*s.h; y = s.lo[1]+np.arange(ny)*s.h; z = s.lo[2]+np.arange(nz)*s.h; cc, rr = np.meshgrid(C.cx+x-.5, C.foot-y-.5, indexing='ij')
        D = ndi.map_coordinates(d-ndi.distance_transform_edt(~mask)*(~mask), [rr, cc], order=1, mode='constant', cval=-30); r = ndi.map_coordinates(R, [rr, cc], order=1)
        q = np.array(zs, float); zc = np.interp(np.abs(x)[:, None]*np.ones(ny) if theo == 'x' else rr, q[:, 0], q[:, 1]); half = np.maximum(k*np.sqrt(np.maximum(D*(2*np.maximum(r, D)-D), 0)), 1.3)
        s.F = np.maximum(s.F, np.minimum(D[..., None], half[..., None]-np.abs(z-zc[..., None])).astype(np.float32))
    def mesh(s, tris, sig=.8, iso=-.35):
        F = ndi.gaussian_filter(s.F, sig); F[0] = F[-1] = -5; F[:, 0] = F[:, -1] = -5; F[:, :, 0] = F[:, :, -1] = -5
        v, f, _, _ = marching_cubes(F, iso); f = f[:, ::-1]
        for agg in (4, 6, 8, 9, 10, 10, 10):
            if len(f) <= tris*1.04: break
            v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_count=int(tris), agg=agg)
        g = np.stack([ndi.map_coordinates(ndi.gaussian_filter(F, 1.), (v+np.eye(3)[k]*.8).T, order=1, mode='nearest')-ndi.map_coordinates(ndi.gaussian_filter(F, 1.), (v-np.eye(3)[k]*.8).T, order=1, mode='nearest') for k in range(3)], 1)
        n = -g/np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6)
        t = v[f]; fn = np.cross(t[:, 1]-t[:, 0], t[:, 2]-t[:, 0])
        if (fn*n[f[:, 0]]).sum() < 0: f = f[:, ::-1]
        return Luoi(v*s.h+s.lo, n, f)

class Luoi:
    def __init__(s, v, n, f, o=None, kind=0): s.v, s.n, s.f = np.asarray(v, float), np.asarray(n, float), np.asarray(f, int); s.o = s.n if o is None else o; s.kind = np.full(len(s.v), kind); s.bi = np.zeros((len(s.v), 4), int); s.bw = np.zeros((len(s.v), 4)); s.bw[:, 0] = 1; s.mau = np.full((len(s.v), 3), np.nan)
    def weight(s, W):
        """W: ma trận đỉnh × xương thưa dạng dict {xương: trọng số}. Giữ bốn xương nặng nhất."""
        k = list(W); A = np.stack([np.broadcast_to(W[i], len(s.v)) for i in k], 1); o = np.argsort(-A, 1)[:, :4]; w = np.take_along_axis(A, o, 1)
        if w.shape[1] < 4: w = np.pad(w, ((0, 0), (0, 4-w.shape[1]))); o = np.pad(o, ((0, 0), (0, 4-o.shape[1])))
        s.bi = np.array(k)[o]; s.bw = w/np.maximum(w.sum(1, keepdims=True), 1e-9)
def gop(ls):
    r = Luoi(np.concatenate([l.v for l in ls]), np.concatenate([l.n for l in ls]), np.concatenate([l.f+sum(len(q.v) for q in ls[:i]) for i, l in enumerate(ls)]), np.concatenate([l.o for l in ls])); r.kind = np.concatenate([l.kind for l in ls]); r.bi = np.concatenate([l.bi for l in ls]); r.bw = np.concatenate([l.bw for l in ls]); r.mau = np.concatenate([l.mau for l in ls]); return r

def tam(mask, to3, step=9, day=1.4, eps=1.1):
    """Tấm vải: lưới tam giác khít hình bao (kể cả mép rách), hai mặt. to3(cột, hàng) -> xyz mặt giữa."""
    m = cv2.copyMakeBorder(mask.astype(np.uint8), 2, 2, 2, 2, cv2.BORDER_CONSTANT); cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = max(cs, key=cv2.contourArea)
    c = cv2.approxPolyDP(c, eps, True)[:, 0].astype(float)-2; P = []
    for a, b in zip(c, np.roll(c, -1, 0)):
        n = max(1, int(np.ceil(np.linalg.norm(b-a)/step))); P += [a+(b-a)*t/n for t in range(n)]
    P = np.array(P); nb_ = len(P); d = ndi.distance_transform_edt(mask); ys, xs = np.mgrid[0:mask.shape[0]:step, 0:mask.shape[1]:step]; xs = xs+(ys//step % 2)*step/2
    q = np.stack([xs.ravel(), ys.ravel()], 1); q = q[(q[:, 0] < mask.shape[1]-1)]; q = q[d[q[:, 1].astype(int), q[:, 0].astype(int)] > step*.45]; A = np.vstack([P, q]); T = Delaunay(A).simplices; g = A[T].mean(1)
    T = T[mask[np.clip(g[:, 1].astype(int), 0, mask.shape[0]-1), np.clip(g[:, 0].astype(int), 0, mask.shape[1]-1)] > 0]; V = np.array([to3(x, y) for x, y in A])
    n = np.zeros_like(V); fn = np.cross(V[T[:, 1]]-V[T[:, 0]], V[T[:, 2]]-V[T[:, 0]])
    s = np.sign(fn[:, 2]); T = np.where(s[:, None] > 0, T[:, ::-1], T); fn = np.where(s[:, None] > 0, -fn, fn) # mặt ngoài quay ra sau (z âm)
    for k in range(3): np.add.at(n, T[:, k], fn)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6); cen = V[:nb_].mean(0); prv, nxt = np.roll(V[:nb_], 1, 0), np.roll(V[:nb_], -1, 0); e = np.cross(nxt-prv, n[:nb_]); e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-6); 
    if (e*(V[:nb_]-cen)).sum() < 0: e = -e
    O = n.copy(); O2 = -n; O[:nb_] = e*.9+n[:nb_]*.3; O2[:nb_] = e*.9-n[:nb_]*.3
    return gop([Luoi(V+n*day/2, n, T, O, 1), Luoi(V-n*day/2, -n, T[:, ::-1], O2, 2)]), A

# ------------------------------------------------------------------ tô màu
@nb.njit(cache=True)
def _uv(v2, f, W, H, ID, BA, BB):
    for t in range(len(f)):
        a, b, c = v2[f[t, 0]], v2[f[t, 1]], v2[f[t, 2]]; x0, x1 = int(max(0, min(a[0], b[0], c[0])-1)), int(min(W-1, max(a[0], b[0], c[0])+1)); y0, y1 = int(max(0, min(a[1], b[1], c[1])-1)), int(min(H-1, max(a[1], b[1], c[1])+1))
        d = (b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d) < 1e-9: continue
        for y in range(y0, y1+1):
            for x in range(x0, x1+1):
                p, q = x+.5-c[0], y+.5-c[1]; u = ((b[1]-c[1])*p+(c[0]-b[0])*q)/d; w = ((c[1]-a[1])*p+(a[0]-c[0])*q)/d; e = -.02
                if u >= e and w >= e and 1-u-w >= e: ID[y, x], BA[y, x], BB[y, x] = t, u, w
@nb.njit(cache=True)
def _depth(p, z, f, W, H, D):
    for t in range(len(f)):
        a, b, c = p[f[t, 0]], p[f[t, 1]], p[f[t, 2]]; x0, x1 = int(max(0, min(a[0], b[0], c[0]))), int(min(W-1, max(a[0], b[0], c[0])+1)); y0, y1 = int(max(0, min(a[1], b[1], c[1]))), int(min(H-1, max(a[1], b[1], c[1])+1)); d = (b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d) < 1e-9: continue
        for y in range(y0, y1+1):
            for x in range(x0, x1+1):
                p0, q = x+.5-c[0], y+.5-c[1]; u = ((b[1]-c[1])*p0+(c[0]-b[0])*q)/d; w = ((c[1]-a[1])*p0+(a[0]-c[0])*q)/d
                if u >= 0 and w >= 0 and u+w <= 1:
                    k = u*z[f[t, 0]]+w*z[f[t, 1]]+(1-u-w)*z[f[t, 2]]
                    if k > D[y, x]: D[y, x] = k

def vo(C, mf, ms, r0, N=96, M=11, nep=.05, seed=1, rong=1.0):
    """Vạt áo: một lớp vải mỏng quanh hông, gấu rách theo đúng hình bao tranh, có nếp gấp thật."""
    H = mf.shape[0]; rf = {r: runs(mf[r]) for r in range(r0, H) if mf[r].any()}; rl = max(rf); R = np.arange(r0, rl+1); F = np.array([(rf[r][0][0], rf[r][-1][1]) if r in rf else (np.nan, np.nan) for r in R], float); G = np.array([(np.nonzero(ms[r])[0][0], np.nonzero(ms[r])[0][-1]+1) if ms[r].any() else (np.nan, np.nan) for r in R], float)
    for A in (F, G):
        for q in range(2): v = A[:, q]; ok = ~np.isnan(v); v[~ok] = np.interp(R[~ok], R[ok], v[ok])
    F[:, 0] = np.minimum.accumulate(F[:, 0]); F[:, 1] = np.maximum.accumulate(F[:, 1]) # vải chỉ xoè ra, không thắt lại ở tua rách
    G[:, 0] = np.minimum.accumulate(G[:, 0]); G[:, 1] = np.maximum.accumulate(G[:, 1]); F = ndi.gaussian_filter1d(F, 5, 0, mode='nearest'); G = ndi.gaussian_filter1d(G, 5, 0, mode='nearest')
    low = lambda m: np.array([np.nonzero(m[r0:, c])[0].max()+r0 if m[r0:, c].any() else np.nan for c in range(m.shape[1])]); hf, hs = low(mf), low(ms)
    def tai(h, x): i = np.clip(np.round(x).astype(int), 0, len(h)-1); v = h[i]; ok = ~np.isnan(h); k = np.nonzero(ok)[0]; return np.where(np.isnan(v), h[k[np.clip(np.searchsorted(k, i), 0, len(k)-1)]], v)
    th = np.arange(N)/N*2*np.pi; sn, cs = np.sin(th), np.cos(th); pw = 2/2.25; ex, ez = np.sign(sn)*np.abs(sn)**pw, np.sign(cs)*np.abs(cs)**pw; rb = np.full(N, float(rl)); I = lambda A, r, q: np.interp(r, R, A[:, q])
    def cho(r): xa, xb = I(F, r, 0), I(F, r, 1); za, zb = C.z('phai', I(G, r, 0)), C.z('phai', I(G, r, 1)); return (xa+xb)/2-C.cx, (xb-xa)/2, (za+zb)/2, (zb-za)/2
    for _ in range(4): cx, a, cz, b = cho(rb); wf = cs**2; rb = wf*tai(hf, C.cx+cx+a*ex*.97)+(1-wf)*tai(hs, C.zr+cz+b*ez*.97)
    rng = np.random.default_rng(seed); f1 = np.sin(9*th+rng.uniform(0, 6))*.55+np.sin(14*th+rng.uniform(0, 6))*.45; V = []
    for j in range(M):
        s = j/(M-1); r = r0+(rb-r0)*s; cx, a, cz, b = cho(r); k = rong*(1.03+nep*f1*s**1.2); V.append(np.stack([cx+a*ex*k, C.foot-r, cz+b*ez*k], 1))
    V = np.concatenate(V); T = []
    for j in range(M-1):
        for i in range(N): p, q = j*N+i, j*N+(i+1) % N; T += [(p, p+N, q), (q, p+N, q+N)]
    T = np.array(T); fn = np.cross(V[T[:, 1]]-V[T[:, 0]], V[T[:, 2]]-V[T[:, 0]]); g = V[T].mean(1)
    if (fn*np.c_[g[:, 0], np.zeros(len(g)), g[:, 2]-g[:, 2].mean()]).sum() < 0: T = T[:, ::-1]; fn = -fn
    n = np.zeros_like(V); [np.add.at(n, T[:, q], fn) for q in range(3)]; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6); O = n.copy(); O[-N:] = n[-N:]*.6+[0, -.8, 0]; return Luoi(V, n, T, O, 5)

def long_vu(C, J, hang, seed=3):
    """Cổ áo lông vũ: nhiều lớp lông nhọn xếp quanh vai. hang: [(hàng, rx, rz, số lông, dài, chúi, màu gốc, màu ngọn)]"""
    rng = np.random.default_rng(seed); V, T, M = [], [], []
    for (row, rx, rz, cnt, dai, chui, c0, c1) in hang:
        for i in range(cnt):
            th = (i+rng.uniform(-.25, .25))/cnt*2*np.pi; o = np.array([np.sin(th), 0, np.cos(th)]); p = np.array([o[0]*rx, C.Y(row)+rng.uniform(-2, 2), o[2]*rz+J[2][2]]); L = dai*rng.uniform(.8, 1.2)*(1+.18*abs(o[0])); d = o*np.cos(chui)+np.array([0, -np.sin(chui), 0]); s = np.cross(d, [0, 1, 0]); s /= np.linalg.norm(s); u = np.cross(s, d); u *= np.sign(u[1]) or 1; w = L*.2; b = len(V)
            q = [p-s*w*.7, p+s*w*.7, p+d*L*.45-s*w, p+d*L*.45+s*w, p+d*L*.45+u*w*.45, p+d*L-np.array([0, L*.12, 0]), p+u*w*.3]; V += q; k = [0, 0, .45, .45, .35, 1, 0]; M += [np.array(c0)*(1-e)+np.array(c1)*e for e in k]; T += [(b+0, b+2, b+6), (b+6, b+2, b+4), (b+6, b+4, b+1), (b+1, b+4, b+3), (b+2, b+5, b+4), (b+4, b+5, b+3)]
    V = np.array(V); T = np.array(T); fn = np.cross(V[T[:, 1]]-V[T[:, 0]], V[T[:, 2]]-V[T[:, 0]]); g = V[T].mean(1)-[0, C.Y(hang[0][0])-60, J[2][2]]; fl = (fn*g).sum(1) < 0; T[fl] = T[fl][:, ::-1]; fn[fl] *= -1; n = np.zeros_like(V); [np.add.at(n, T[:, q], fn) for q in range(3)]; r = Luoi(V, n/np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6), T, None, 6); r.mau = np.array(M, float); return r

def sach(im, valid, edge, keep=None, dau=None, da=None):
    """Bỏ nét mực ở viền ngoài và vùng bị che, lấp bằng màu gần nhất bên trong để khi xoay không lộ viền đen."""
    d = ndi.distance_transform_edt(valid); ok = d > edge
    if keep is not None: ok |= keep & (d > 1.6)
    lum0 = im.max(2).astype(np.float32); net_ = (cv2.morphologyEx(lum0, cv2.MORPH_CLOSE, np.ones((13, 13), np.uint8))-lum0 > 34) & (lum0 < 70); src = ok & ~ndi.binary_dilation(net_, iterations=1) # chỗ lấp không kéo dài nét mực mảnh thành vệt bẩn
    if src.sum() < 50: src = ok
    if dau is not None: # vùng đầu: nét mực sát viền không được loang ra thái dương, chỉ lấy màu da / màu tóc sáng
        lum = cv2.GaussianBlur(im, (0, 0), 1.2).max(2); g = np.percentile(lum[dau & ok], 38) if (dau & ok).any() else 0; ink = dau & (lum < g*.8); ok = ok & ~(ink & (d < edge*(da[2] if da else 2.1))); src = ok & ~ndi.binary_dilation(ink, iterations=2)
        if da: # từ hàng này trở xuống chỉ loang màu da: bỏ tròng mắt trắng, tóc bạc
            trang = dau & ((im.min(2) > da[1]) | (im[..., 0].astype(int) > im[..., 2]-8) & (im.max(2) > 60)); trang[:da[0]] = False; src &= ~ndi.binary_dilation(trang, iterations=3); ok = ok & ~(ndi.binary_dilation(trang | ink, iterations=2) & (d < edge*1.6)); ok = ndi.binary_opening(ok, iterations=2) | (ok & (d > edge*1.6)); src &= ok
    i = ndi.distance_transform_edt(~src, return_distances=False, return_indices=True); out = im[i[0], i[1]].copy(); bl = cv2.GaussianBlur(out, (0, 0), 2.6); return np.where(ok[..., None], im, bl), ok
def sample(img, x, y):
    x, y = x[0], y[0]; n = len(x); w = 4096; h = -(-n//w); X = np.zeros(h*w, np.float32); Y = np.zeros(h*w, np.float32); X[:n], Y[:n] = x-.5, y-.5
    r = cv2.remap(img, X.reshape(h, w), Y.reshape(h, w), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); return [r.reshape(h*w, *img.shape[2:])[:n]]

def to_mau(C, L, size, imgs, power=5):
    """Trải lưới ra ảnh phẳng rồi chiếu bốn mặt tranh lên, trộn theo hướng mặt; chỗ bị che thì lấy mặt khác."""
    at = xatlas.Atlas(); tl = np.where(L.kind == 7, C.S.get('net_mat', 1.9), np.where(L.kind == 6, .45, 1.))[:, None]; at.add_mesh((L.v*tl).astype(np.float32), L.f.astype(np.uint32), L.n.astype(np.float32)); po = xatlas.PackOptions(); po.resolution = size; po.padding = 3; co = xatlas.ChartOptions(); co.max_iterations = 2; co.normal_deviation_weight = 1.2; at.generate(co, po)
    vm, idx, uv = at[0]; f = idx.astype(np.int64); v, n, kind = L.v[vm], L.n[vm], L.kind[vm]; W = H = size; uvp = uv*[W, H]
    ID = np.full((H, W), -1, np.int64); BA = np.zeros((H, W)); BB = np.zeros((H, W)); _uv(uvp, f, W, H, ID, BA, BB); ys, xs = np.nonzero(ID >= 0); t = f[ID[ys, xs]]; u, w = BA[ys, xs][:, None], BB[ys, xs][:, None]
    P = v[t[:, 0]]*u+v[t[:, 1]]*w+v[t[:, 2]]*(1-u-w); N = n[t[:, 0]]*u+n[t[:, 1]]*w+n[t[:, 2]]*(1-u-w); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6); K = kind[t[:, 0]]; mm = L.mau[vm]; MM = mm[t[:, 0]]*u+mm[t[:, 1]]*w+mm[t[:, 2]]*(1-u-w)
    acc = np.zeros((len(P), 3)); tot = np.zeros(len(P)); al = np.zeros(len(P)); 
    for name in VIEWS:
        dv = {'truoc': (0, 0, 1), 'sau': (0, 0, -1), 'phai': (-1, 0, 0), 'trai': (1, 0, 0)}[name]; im, ok, rawm = imgs[name][:3]; okm = cv2.GaussianBlur(ok.astype(np.float32), (0, 0), .8); S_ = C.S.get('mat', {}).get; px, py = C.px(name, P); vp = np.stack(C.px(name, v), 1); D = np.full(im.shape[:2], -1e9); _depth(vp, v@np.array(dv, float), f, im.shape[1], im.shape[0], D)
        ix, iy = np.clip(px.astype(int), 0, im.shape[1]-1), np.clip(py.astype(int), 0, im.shape[0]-1); vis = (P@np.array(dv, float)) > D[iy, ix]-5
        nd = np.maximum(0, N@np.array(dv, float)); ngang = name in ('phai', 'trai'); g = (nd/np.where(K == 7, C.S.get('mat', {}).get('ngang', 2.), 1.45) if ngang else nd)**11*vis*(sample(okm, px[None], py[None])[0]**2*(1-1e-6)+1e-6); g[(K == 6)] = 0; g = np.where((K == 7) & ngang & (P[:, 2] > C.giua), g*1e-4*np.clip((C.giua+(C.giua-C.sau)*S_('them', .14)-P[:, 2])/4, 0, 1), g); # mặt bên chỉ dùng cho nửa sau đầu, để không mọc thêm mắt
        # mỗi điểm chỉ lấy màu từ một mặt tranh, dải trộn rất hẹp: hết nhoè đôi
        g = np.where((K == 1) | (K == 2), 0, g) if name in ('phai', 'trai', 'truoc') else np.where(K == 2, 0, g); g = np.where((K == 1) & (name == 'sau'), 1, g)
        c = sample(im, px[None]*X2, py[None]*X2)[0]
        if len(imgs[name]) > 3: c = np.where((K == 1)[:, None], sample(imgs[name][3], px[None]*X2, py[None]*X2)[0], c)
        acc += c*g[:, None]; tot += g; al += g*sample(rawm.astype(np.float32), px[None], py[None])[0]
    good = tot > 1e-13; col = np.zeros((len(P), 3)); col[good] = acc[good]/tot[good][:, None]
    for sel, dk in ((K == 0, 1), (K == 7, 1), (K == 5, 1), (K == 3, 1), (K == 1, 1)):
        bad = ~good & sel
        if bad.any() and (good & sel).any(): d, i = cKDTree(P[good & sel]/[1, 1, 1]).query(P[bad], k=4); w = 1/np.maximum(d, .5)**2; col[bad] = (col[good & sel][i]*w[..., None]).sum(1)/w.sum(1)[:, None]*.92
    if (K == 2).any(): # mặt trong áo choàng: cùng màu, tối hơn
        k1 = K == 1; d, i = cKDTree(P[k1]).query(P[K == 2]); col[K == 2] = col[k1][i]*.5+np.array(C.S.get('lot', (20, 12, 18)))*.5; al[K == 2] = 1; tot[K == 2] = 1
    for r0, r1, bgr, rad, rmax in C.S.get('nap', []): q = (K == 0) & (N[:, 1] > .5) & (P[:, 1] < C.foot-r0) & (P[:, 1] > C.foot-r1) & (np.hypot(P[:, 0], P[:, 2]-C.nz) > rad) & (np.abs(P[:, 0]) < rmax); k = np.clip((N[q, 1]-.55)*5, 0, 1)[:, None]; col[q] = col[q]*(1-k)+np.array(bgr)*k
    if 'chan_mau' in C.S: col[K == 3] = np.array(C.S['chan_mau'], float)
    CL = None
    if C.name in SON: col, CL = SON[C.name](P, N, K, col, C, MM)
    q = K == 6; col[q] = MM[q]; good = good | q; al[q] = tot[q] = 1; col = col*.94+np.array([15., 8., 10.])*.9 # nâng nhẹ màu đen cho hợp nền
    A = np.where(good, al/np.maximum(tot, 1e-6), 1); A = np.where((K == 0) & (P[:, 1] < C.hem), A, 1)
    img = np.zeros((H, W, 4), np.float32); img[ys, xs, :3] = col; img[ys, xs, 3] = A*255; have = np.zeros((H, W), bool); have[ys, xs] = True; i = ndi.distance_transform_edt(~have, return_distances=False, return_indices=True); img = img[i[0], i[1]]; chat = None
    if CL is not None: chat = np.zeros((H, W), np.uint8); chat[ys, xs] = CL; chat = chat[i[0], i[1]]
    L2 = Luoi(v, n, f, L.o[vm]); L2.kind = kind; L2.bi = L.bi[vm]; L2.bw = L.bw[vm]; L2.uv = uv; L2.mau = L.mau[vm]; L2.chat = chat; return L2, np.clip(img, 0, 255).astype(np.uint8)
