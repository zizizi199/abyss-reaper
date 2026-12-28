# Đầu người có giải phẫu thật: khung MakeHuman (CC0) nắn theo từng nhân vật, tóc và râu là khối riêng, màu tô theo chỗ lồi lõm thật.
# Hệ toạ độ đầu: x sang trái nhân vật, y từ cằm (0) lên đỉnh sọ (1), z ra trước mặt.
import cv2, numba as nb, numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import fast_simplification, xatlas
from dung import _uv
from tranh import NGUON

sm = lambda t: (lambda q: q*q*(3-2*q))(np.clip(t, 0, 1))
def phap(v, f):
    fn = np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]); n = np.zeros_like(v)
    for k in range(3): np.add.at(n, f[:, k], fn)
    return n/np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
@nb.njit(cache=True)
def _ras(p, z, f, W, H):
    ID = np.full((H, W), -1, np.int64); D = np.full((H, W), -1e9)
    for t in range(len(f)):
        a, b, c = f[t]; x0, y0 = p[a]; x1, y1 = p[b]; x2, y2 = p[c]; d = (y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
        if abs(d) < 1e-12: continue
        for y in range(max(0, int(min(y0, y1, y2))), min(H, int(max(y0, y1, y2))+2)):
            for x in range(max(0, int(min(x0, x1, x2))), min(W, int(max(x0, x1, x2))+2)):
                u = ((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/d; v = ((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/d
                if u < -1e-6 or v < -1e-6 or u+v > 1+1e-6: continue
                q = u*z[a]+v*z[b]+(1-u-v)*z[c]
                if q > D[y, x]: D[y, x] = q; ID[y, x] = t
    return ID, D
def cau(n):
    i = np.arange(n)+.5; ph = np.arccos(1-2*i/n); t = np.pi*(1+5**.5)*i; return np.stack([np.cos(t)*np.sin(ph), np.cos(ph), np.sin(t)*np.sin(ph)], 1)
def _khung(d):
    a = np.cross(d, [0, 1, 0]) if abs(d[1]) < .9 else np.cross(d, [1, 0, 0]); a /= np.linalg.norm(a); return a, np.cross(a, d)
def che_khuat(v, n, f, o, on, ndir=64, S=300, lech=.012):
    """Độ thoáng của từng điểm o (0 = kín, 1 = thoáng), chiếu bóng từ nhiều hướng."""
    c = (v.min(0)+v.max(0))/2; k = S/(np.linalg.norm(v.max(0)-v.min(0))*1.02); ac = np.zeros(len(o)); tw = np.zeros(len(o)); q = o+on*lech
    for d in cau(ndir):
        a, b = _khung(d); pj = lambda p: np.stack([S/2+(p-c)@a*k, S/2+(p-c)@b*k], 1); _, D = _ras(pj(v), v@d, f, S, S); xy = np.clip(pj(q).astype(int), 0, S-1); w = np.maximum(on@d, 0)*(1.15 if d[1] > -.2 else .6); ac += w*(q@d > D[xy[:, 1], xy[:, 0]]-.004); tw += w
    return ac/np.maximum(tw, 1e-6)

# ------------------------------------------------------------------ lọn tóc
@nb.njit(parallel=True, fastmath=True, cache=True)
def _lon(P, A, B, RA, RB, NN, K, LID, T0, T1, SX):
    n = len(P); F = np.full(n, -9.); I = np.full(n, -1, np.int64); U = np.zeros(n); T = np.zeros(n)
    for i in nb.prange(n):
        for s in range(len(A)):
            d0, d1, d2 = B[s, 0]-A[s, 0], B[s, 1]-A[s, 1], B[s, 2]-A[s, 2]; L = d0*d0+d1*d1+d2*d2+1e-12; p0, p1, p2 = P[i, 0]-A[s, 0], P[i, 1]-A[s, 1], P[i, 2]-A[s, 2]
            t = min(1., max(0., (p0*d0+p1*d1+p2*d2)/L)); q0, q1, q2 = p0-d0*t, p1-d1*t, p2-d2*t; r = RA[s]+(RB[s]-RA[s])*t; dn = q0*NN[s, 0]+q1*NN[s, 1]+q2*NN[s, 2]; e2 = max(0., q0*q0+q1*q1+q2*q2-dn*dn)
            v = min(1., K[s])*(r-(e2+(dn/K[s])**2)**.5)
            if v > F[i]: F[i] = v; I[i] = LID[s]; U[i] = (q0*SX[s, 0]+q1*SX[s, 1]+q2*SX[s, 2])/max(r, 1e-4); T[i] = T0[s]+(T1[s]-T0[s])*t
    return F, I, U, T
def duong(pts, n=14):
    p = np.array(pts, float); t = np.linspace(0, len(p)-1, n); i = np.clip(t.astype(int), 0, len(p)-2); u = (t-i)[:, None]; P = lambda j: p[np.clip(j, 0, len(p)-1)]; a, b, c, d = P(i-1), P(i), P(i+1), P(i+2); return .5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3)
class Toc:
    """Khối tóc: phần ôm da đầu (có hàm độ dày) và các lọn riêng. mau(P) trả về màu ngay trên khối."""
    def __init__(s, goc, sang, toi, muc, tam=(0, .62, 0)): s.goc, s.sang, s.toi, s.muc = [np.array(q, float) for q in (goc, sang, toi, muc)]; s.seg = []; s.mm = {}; s.nl = 0; s.day = None; s.tam = np.array(tam, float); s.soc = None; s.vach = .25; s.vien = .72; s.bams = []; s.kl = None; s.kin = .34; s.toi_ao = .60; s.hoa = None; s.ma = 89.; s.muot = .2
    def lon(s, pts, r, det=.55, mau=None, n=14, huong=None, bam=None):
        """r: bán kính theo chiều dài (danh sách); det: độ dẹt theo hướng ra khỏi đầu."""
        if bam is not None: s.bams.append((pts, r, det, mau, n, huong, bam)); return s
        p = duong(pts, n); rr = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(r)), r); m = s.nl; s.nl += 1; s.mm[m] = None if mau is None else np.array(mau, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; L /= L[-1]
        for i in range(n-1):
            d = p[i+1]-p[i]; N = (np.array(huong, float) if huong is not None else (p[i]+p[i+1])/2-s.tam); N = N-d*(N@d)/(d@d+1e-9); N /= np.linalg.norm(N)+1e-9; x = np.cross(N, d); x /= np.linalg.norm(x)+1e-9; s.seg.append((p[i], p[i+1], rr[i], rr[i+1], N, det, m, L[i], L[i+1], x))
        return s
    def ap_da(s, dau):
        """Lọn sát mặt: đẩy ra khỏi da cho khỏi chìm vào má."""
        for pts, r, det, mau, n, huong, bam in s.bams:
            p = duong(pts, n)
            for _ in range(8): d = dau(p); g = np.stack([dau(p+e)-dau(p-e) for e in np.eye(3)*.02], 1); g /= np.linalg.norm(g, axis=1, keepdims=True)+1e-9; p = p+g*np.maximum(bam-d, 0)[:, None]*.8
            p = ndi.gaussian_filter1d(p, 1, axis=0, mode='nearest'); s.lon(p, r, det, mau, n, huong)
        s.bams = []; s.kl = None
    def _f(s, P, dau):
        F = np.full(len(P), -9.); I = np.full(len(P), -1); U = np.zeros(len(P)); T = np.zeros(len(P))
        if s.seg: a = list(zip(*s.seg)); F, I, U, T = _lon(P, *[np.array(q, float) for q in a[:6]], np.array(a[6]), np.array(a[7], float), np.array(a[8], float), np.array(a[9], float))
        if s.day is not None: d = dau(P); g = s.day(P)-d; q = g > F; F = np.where(q, g, F); I = np.where(q, -1, I)
        return F, I, U, T
    def luoi(s, dau, lo, hi, tris, h=.013, sig=.8):
        s.ap_da(dau); n = np.ceil((np.array(hi)-lo)/h).astype(int)+1; g = np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)], indexing='ij'), -1).reshape(-1, 3); F = np.clip(s._f(g, dau)[0], -.08, .08).reshape(n).astype(np.float32); F = ndi.gaussian_filter(F, sig)
        for a in range(3): np.moveaxis(F, a, 0)[[0, -1]] = -.05
        v, f, _, _ = marching_cubes(F, 0.); f = f[:, ::-1]; lab, k = ndi.label(F > 0); G = [ndi.gaussian_filter(np.gradient(F, axis=a), .7) for a in range(3)]
        for agg in (5, 7, 8, 9, 10):
            if len(f) <= tris*1.05: break
            v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_count=int(tris), agg=agg)
        nn = -np.stack([ndi.map_coordinates(q, v.T, order=1, mode='nearest') for q in G], 1); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); t = v[f]; fn = np.cross(t[:, 1]-t[:, 0], t[:, 2]-t[:, 0])
        if (fn*nn[f[:, 0]]).sum() < 0: f = f[:, ::-1]
        return v*h+lo, nn, f
    def mau(s, P, N, ao, dau):
        F, I, U, T = s._f(P, dau); col = np.tile(s.goc, (len(P), 1)); 
        for m, c in s.mm.items():
            if c is not None: col[I == m] = c
        ty = np.linalg.norm(s.goc); k = np.zeros(len(P)); q = I >= 0; a = np.abs(U); muc = sm((a-s.vien)/.12)*q*(T > .02)
        k += q*sm((U+.15)/.1)*.0
        if s.soc is not None: r = s.soc(P); muc = np.where(q, muc, r)
        toi = np.where(ao < s.toi_ao, 1., 0.); toi = np.maximum(toi, q*(U > s.vach)*1.); sg = (N[:, 1] > .55)*(ao > .8)*(np.where(q, np.abs(U+.25) < .3, True))
        if s.hoa: toi, sg = s.hoa(P, N, ao, q, U, T, toi)
        ratio_t, ratio_s = s.toi/np.maximum(s.goc, 1), s.sang/np.maximum(s.goc, 1)
        col = np.where(toi[:, None] > 0, col*ratio_t, np.where(sg[:, None], np.minimum(col*ratio_s, 255), col)); k = np.maximum(muc, sm((s.kin-ao)/.1))[:, None]; return col*(1-k)+s.muc*k

# ------------------------------------------------------------------ mặt
class Mat:
    """Khuôn mặt: khung xương mặt thật, mắt mũi miệng tô đúng chỗ của nó trên khối."""
    def __init__(s, name, nan=None):
        z = np.load(NGUON/'dau-nguoi.npz'); s.V, s.h, s.eye, s.wm = z[name+'_v'].astype(float), z[name+'_h'].astype(np.int64), [z[name+'_e0'].astype(np.int64), z[name+'_e1'].astype(np.int64)], z[name+'_m']; s.V = nan(s.V) if nan else s.V; s.N = phap(s.V, s.h); s.E = [s.V[np.unique(e)].mean(0) for e in s.eye]
        sf = s.V[s.h].mean(1); ss = np.vstack([sf, s.V[np.unique(s.h)]]); nn = np.vstack([np.cross(s.V[s.h[:, 1]]-s.V[s.h[:, 0]], s.V[s.h[:, 2]]-s.V[s.h[:, 0]]), s.N[np.unique(s.h)]]); nn /= np.linalg.norm(nn, axis=1, keepdims=True)+1e-9; s.kd = cKDTree(ss); s.kn = nn
        s._mattruoc(); s.kh = {sd: s.khe_mat(sd) for sd in (1, -1)}
    def cach(s, P):
        """Khoảng cách có dấu tới da (ngoài > 0)."""
        d, i = s.kd.query(P, k=3, workers=-1); q = P[:, None]-s.kd.data[i]; pr = (q*s.kn[i]).sum(2); return np.where(np.sign(pr.sum(1)) >= 0, 1, -1)*np.minimum(d[:, 0], np.abs(pr).mean(1)*.6+d[:, 0]*.4)
    PX = 900
    def xy(s, x, y): return s.PX/2+np.asarray(x)*s.PX/1.3, s.PX*.92-np.asarray(y)*s.PX/1.3
    def _mattruoc(s):
        """Ảnh mặt trước đo từ khối: khe mắt, môi."""
        px, py = s.xy(s.V[:, 0], s.V[:, 1]); al = np.vstack([s.h]+s.eye); ID, D = _ras(np.stack([px, py], 1), s.V[:, 2], al, s.PX, s.PX); s.IDf, s.Df = ID, D; s.khe = ID >= len(s.h)
        s.moi = {}
        for i, k in enumerate(('tren', 'duoi')): g = np.zeros((s.PX, s.PX), np.float32); ok = (ID >= 0) & (ID < len(s.h)); g[ok] = s.wm[al[ID[ok]], i].mean(1); s.moi[k] = cv2.GaussianBlur(g, (0, 0), 2.5)
    def khe_mat(s, sd):
        """Viền khe mắt trong toạ độ đầu: x, mép trên, mép dưới."""
        m = s.khe.copy(); c = s.PX//2; m[:, :c] &= sd < 0; m[:, c:] &= sd > 0; lab, n = ndi.label(m); m = lab == 1+np.argmax(np.bincount(lab.ravel())[1:]); xs = np.nonzero(m.any(0))[0]; t = np.array([np.nonzero(m[:, x])[0][[0, -1]] for x in xs], float); k = 1.3/s.PX; return (xs-s.PX/2)*k, (s.PX*.92-t[:, 0])*k, (s.PX*.92-t[:, 1])*k

def _xen(P, A, ys):
    """Đường chân tóc: độ cao theo góc quanh đầu (0 = trán, pi = gáy)."""
    return np.interp(np.abs(np.arctan2(P[:, 0], P[:, 2]+.05)), A, ys)
def ve_mat(m, S):
    """Lớp vẽ mặt trước (mắt, mày, môi, nét mực) trên toạ độ đo từ khối."""
    n = m.PX; im = np.zeros((n, n, 3), np.float32); al = np.zeros((n, n), np.float32); da, bong, muc = [np.array(q, float) for q in (S['da'], S['bong'], S['muc'])]
    def lop(mask, col, k=1.): nonlocal im, al; a = np.clip(mask, 0, 1)*k; im = im*(1-a[..., None])+np.array(col, float)*a[..., None]; al = a+al*(1-a)
    def da_giac(pts, col, k=1., mo=1.2): q = np.zeros((n, n), np.uint8); p = np.stack(m.xy(*np.array(pts, float).T), 1); cv2.fillPoly(q, [np.round(p*16).astype(np.int32)], 255, cv2.LINE_AA, 4); lop(cv2.GaussianBlur(q.astype(np.float32)/255, (0, 0), mo), col, k)
    def net(pts, w0, w1, col, k=1., cung=True):
        p = duong(pts, 24) if len(pts) > 2 and cung else np.array(pts, float); p = np.c_[p, np.zeros(len(p))][:, :2]; d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True)+1e-9; o = np.stack([-d[:, 1], d[:, 0]], 1); t = np.linspace(0, 1, len(p)); w = np.interp(t, np.linspace(0, 1, len(w1)) if np.ndim(w1) else [0, 1], w1 if np.ndim(w1) else [w0, w1])[:, None]/2; da_giac(np.vstack([p+o*w, (p-o*w)[::-1]]), col, k)
    # môi
    ys, xs = np.mgrid[0:n, 0:n]; mt, md = m.moi['tren'], m.moi['duoi']; lop(sm((np.maximum(mt, md)-.28)/.2), S.get('moi', bong), S.get('moi_k', .8)); c0 = [x for x in range(n) if (mt[:, x] > .3).any() and (md[:, x] > .3).any()]
    if c0:
        se = np.array([[(x-n/2)*1.3/n, (n*.92-(np.nonzero(mt[:, x] > .3)[0].max()*.5+np.nonzero(md[:, x] > .3)[0].min()*.5))*1.3/n] for x in c0]); w = np.abs(se[:, 0]).max(); g = np.interp(np.linspace(-w, w, 15), se[:, 0], ndi.gaussian_filter1d(se[:, 1], 6)); xx = np.linspace(-w*1.12, w*1.12, 15); xu = S.get('khoe_mieng', -.012); g = g+xu*np.abs(np.linspace(-1, 1, 15))**2.5; net(np.stack([xx, g], 1), 0, [.004, .016, .013, .016, .004], muc); m.ymoi = g[7]; yb = g[7]-S.get('moi_day', .055); net([(-w*.5, yb+.004), (0, yb-.006), (w*.5, yb+.004)], 0, [.002, .013, .002], bong*.62, .85)
    for sd in (1, -1):
        x, t, b = m.khe_mat(sd); x = x*sd; o = np.argsort(x); x, t, b = x[o], t[o], b[o]; t, b = ndi.gaussian_filter1d(t, 4), ndi.gaussian_filter1d(b, 4); x0, x1 = x[0], x[-1]; rg = S.get('mat_rong', 1.14); xm = (x0+x1)/2; x = xm+(x-xm)*rg; x0, x1 = x[0], x[-1]; W = x1-x0; cx = (x0+x1)/2; yt = lambda u: np.interp(x0+u*W, x, t); yb_ = lambda u: np.interp(x0+u*W, x, b); H = max(t.max()-b.min(), .03); g = S.get('mat_cao', 1.)
        fl = lambda pts: [(p[0]*sd, p[1]) for p in pts]; ng = S.get('mat_xech', .012)
        # hốc mắt tối giữa mày và mi
        ym = yt(.5)+S.get('may_cach', .045); da_giac(fl([(x0-.02, yt(0)+.0), (x0+.1*W, ym-.01), (cx, ym+.02), (x1+.03, ym+.02), (x1+.035, yb_(1)+.0), (cx, yb_(.5)-.016)]), bong*S.get('hoc', .8), .9, 5)
        # tròng mắt: khe nhọn, mí trên hạ thấp vẻ dữ
        u = np.linspace(0, 1, 13); up = np.array([yt(q) for q in u]); lo = np.array([yb_(q) for q in u]); mid = (up+lo)/2; up = mid+np.maximum(up-mid, .4*H*np.sin(np.pi*u)**.6)*g; lo = mid-np.maximum(mid-lo, .4*H*np.sin(np.pi*u)**.7)*g*.9; til = (u-.35)*ng; up += til; lo += til; X = x0-.004+u*(W+.012)
        tg_ = S['trong'][sd] if isinstance(S['trong'], dict) else S['trong']; da_giac(fl(np.vstack([np.c_[X, up+.004], np.c_[X, lo-.004][::-1]])), tg_, 1, .8)
        if not ('long' in S and sd in S.get('long_ben', (1, -1))): da_giac(fl(np.vstack([np.c_[X, mid+til+(up-mid-til)*.35][3:-3], np.c_[X, mid+til+(lo-mid-til)*.35][3:-3][::-1]])), np.minimum(np.array(tg_, float)*.5+140, 255), .9, 2)
        if 'long' in S and sd in S.get('long_ben', (1, -1)):
            r = S.get('long_r', .034); c = (cx+S.get('nhin', -.004), mid[6]+til[6]+.006); th = np.linspace(0, 2*np.pi, 30); q = np.zeros((n, n), np.uint8); cv2.fillPoly(q, [np.round(np.stack(m.xy(*np.array(fl(np.vstack([np.c_[X, up], np.c_[X, lo][::-1]]))).T), 1)*16).astype(np.int32)], 255, cv2.LINE_AA, 4); trong = q.astype(np.float32)/255
            for rr, col in ((r, muc), (r*.8, np.array(S['long'], float)), (r*.36, muc)): q = np.zeros((n, n), np.uint8); cv2.fillPoly(q, [np.round(np.stack(m.xy(c[0]*sd+np.cos(th)*rr, c[1]+np.sin(th)*rr), 1)*16).astype(np.int32)], 255, cv2.LINE_AA, 4); lop(q.astype(np.float32)/255*trong, col)
        if 'long' in S and sd in S.get('long_ben', (1, -1)): da_giac([(c[0]*sd-.013+.0085*np.cos(q), c[1]+.012+.0085*np.sin(q)) for q in np.linspace(0, 6.28, 9)], (255, 255, 255), 1, .7)
        # mi trên dày, đuôi mắt vuốt; mi dưới mảnh
        dm = S.get('mi', .02); net(fl(np.vstack([[X[0]-.012, up[0]-.012], np.c_[X, up+dm*.35][1:-1], [X[-1]+.022, up[-1]+S.get('duoi_mat', .012)]])), 0, [.006, dm*.9, dm*1.1, dm*1.25, .003], muc); net(fl(np.c_[X, lo-.003][3:]), 0, [.002, .009, .012], muc*.6+bong*.4)
        if S.get('quang'): da_giac(fl([(x0, lo[2]-.004), (cx, lo[6]-.012), (x1+.01, lo[-2]-.006), (x1, lo[-2]-.04), (cx, lo[6]-S['quang']), (x0+.01, lo[2]-.03)]), bong*.75, .8, 4)
        # lông mày
        B = S['may']; yi, yo, yd = B.get('trong', .028), B.get('dinh', .075), B.get('duoi', .05); d = B.get('day', .034); da_giac(fl([(x0-.024, up[0]+yi-d*.45), (x0-.020, up[0]+yi+d*.55), (cx+.012, up[7]+yo+d*.42), (x1+.012, up[9]+yo+d*.30), (x1+.055, up[-1]+yd), (x1+.004, up[9]+yo-d*.42), (cx, up[6]+(yi+yo)/2-d*.40)]), B.get('mau', muc), 1, .9)
        if B.get('nhiu', 1): net([((x0-.028)*sd, up[0]+yi+.02), ((x0-.034)*sd, up[0]+yi+.055)], .009, .002, bong*.6, .9)
        for q in S.get('nep', []): net([((q_[0])*sd, q_[1]) for q_ in q[0]], q[1], q[2], bong*.5 if len(q) < 4 else q[3], .95)
    for q in S.get('seo', []): net(q[0], q[1], q[2], muc*.8+bong*.2 if len(q) < 4 else q[3])
    m.lop = (im, np.clip(al, 0, 1))
def phang_mat(m, S):
    """Vùng mắt làm phẳng nhẹ thành một mặt cong liền: mắt vẽ tay lên trên, góc nào nhìn cũng sạch, không lộ mí và hốc 3D."""
    from scipy.interpolate import RBFInterpolator
    V, h = m.V.copy(), m.h; giu = np.ones(len(h), bool); eye = []; rx, ry = S.get('o_mat', (.118, .074)); front = V[:, 2] > .08; u = np.unique(h)
    x, t, b = m.kh[1]; ds = [(np.array([((x[0]+x[-1])/2+.004)*sd, (t.max()+b.min())/2+.006]), rx, ry, 0) for sd in (1, -1)]+[(np.array([0., m.ymoi+.002]), .118, .056, 1)]
    for c, rx, ry, moi in ds: # hai mắt và miệng
        q = np.hypot((V[:, 0]-c[0])/rx, (V[:, 1]-c[1])/ry); px, py = m.xy(V[:, 0], V[:, 1]); near = V[:, 2] > m.Df[np.clip(py.astype(int), 0, m.PX-1), np.clip(px.astype(int), 0, m.PX-1)]-.012
        ring = np.array([i for i in u if 1.0 < q[i] < 1.55 and front[i] and near[i]]); f = RBFInterpolator(V[ring, :2], V[ring, 2], smoothing=2e-4, kernel='thin_plate_spline'); cen = V[h].mean(1); qc = np.hypot((cen[:, 0]-c[0])/rx, (cen[:, 1]-c[1])/ry); giu &= ~((qc < 1.0) & (cen[:, 2] > .05))
        bl = u[(q[u] >= .9) & (q[u] < 1.25) & front[u]]; w = sm((1.25-q[bl])/.25); V[bl, 2] = V[bl, 2]*(1-w)+f(V[bl, :2])*w
        n1, n2 = 8, 26; P = [c]; [P.append(c+np.array([np.cos(a)*rx, np.sin(a)*ry])*k*1.24/n1) for k in range(1, n1+1) for a in np.arange(n2)/n2*2*np.pi]; P = np.array(P); kk = np.maximum(0, 1-np.hypot((P[:, 0]-c[0])/rx, (P[:, 1]-c[1])/ry)**2); dy = P[:, 1]-m.ymoi; z = f(P)+(kk**.5*S['net'].get('moi_nho', 1.)*(.016*np.exp(-((dy-.013)/.014)**2)+.018*np.exp(-((dy+.022)/.016)**2)) if moi else -.010*kk)-.010*sm((np.hypot((P[:, 0]-c[0])/rx, (P[:, 1]-c[1])/ry)-1.02)/.18); F = [(0, 1+i, 1+(i+1) % n2) for i in range(n2)]+[t_ for k in range(n1-1) for i in range(n2) for t_ in ((1+k*n2+i, 1+(k+1)*n2+i, 1+(k+1)*n2+(i+1) % n2), (1+k*n2+i, 1+(k+1)*n2+(i+1) % n2, 1+k*n2+(i+1) % n2))]; o = len(V); V = np.vstack([V, np.c_[P, z]]); eye.append(np.array(F)+o)
    m.V, m.h, m.eye = V, h[giu], eye; m.wm = np.vstack([m.wm, np.zeros((len(V)-len(m.wm), 2))]); m.N = phap(V, m.h); k = m.moi; m._mattruoc(); m.moi = k
def ve_mat2(m, S):
    """Mặt vẽ mực: mảng da phẳng, mắt lớn có tròng và điểm sáng, mí trên đậm, mày góc cạnh, mũi và môi chỉ bằng vài nét. Mỗi người một bộ số trong 'net'."""
    n = m.PX; im = np.zeros((n, n, 3), np.float32); al = np.zeros((n, n), np.float32); da, bong, muc = [np.array(q, float) for q in (S['da'], S['bong'], S['muc'])]; T = S['net']; nhe = da*.45+bong*.55
    def lop(a, col): nonlocal im, al; im = im*(1-a[..., None])+np.array(col, float)*a[..., None]; al = a+al*(1-a)
    def mang(pts, mo=.8, cong=False): q = np.zeros((n, n), np.uint8); p = duong(list(pts)+[pts[0]], 60) if cong else np.array(pts, float); p = np.stack(m.xy(p[:, 0], p[:, 1]), 1); cv2.fillPoly(q, [np.round(p*16).astype(np.int32)], 255, cv2.LINE_AA, 4); return cv2.GaussianBlur(q.astype(np.float32)/255, (0, 0), mo)
    def to(pts, col, k=1., mo=.8, cong=False): lop(mang(pts, mo, cong)*k, col)
    def net(pts, w, col, k=1.):
        p = np.array(pts, float); p = np.c_[p, np.zeros(len(p))]; p = duong(p, 30)[:, :2] if len(p) > 2 else np.linspace(p[0, :2], p[1, :2], 12); d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True)+1e-9; o = np.stack([-d[:, 1], d[:, 0]], 1); ww = np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(w)), w)[:, None]/2; to(np.vstack([p+o*ww, (p-o*ww)[::-1]]), col, k, .7)
    G = lambda sd, pts: [(x*sd, y) for x, y in pts]
    kh = m.kh[1]; ex, ey = (kh[0][0]+kh[0][-1])/2+T.get('mat_x', 0), (kh[1].max()+kh[2].min())/2+T.get('mat_y', 0); W = (kh[0][-1]-kh[0][0])*T.get('rong', 1.15); H = T.get('cao', .058); L = ex-W/2; R = ex+W/2; ng = T.get('xech', .02); D = T.get('mi', .022)
    # nền da phẳng quanh mắt: xoá bóng hốc mắt
    for sd in (1, -1): lop(mang([(ex*sd+np.cos(a)*.15, ey+.02+np.sin(a)*.105) for a in np.linspace(0, 2*np.pi, 40)], 9), da)
    # mảng bóng góc cạnh: dưới gò má, một bên sống mũi, dưới mũi
    my = T.get('mui', .335); mr = T.get('mui_r', .038); go = T.get('go', [(.285, .43), (.205, .335), (.150, .225), (.205, .245), (.275, .34)])
    for sd in (1, -1): to(G(sd, go), nhe, T.get('go_k', .8), 1.2)
    to([(.012, ey+.055), (.030, ey+.012), (.026, my+.05), (.044, my+.012), (.020, my-.004), (.012, my+.03)], nhe, .85, .9); to([(-mr*.95, my-.004), (0, my-.026), (mr*.95, my-.004), (mr*.5, my+.006), (0, my-.006), (-mr*.5, my+.006)], bong, 1., .8)
    for sd in (1, -1): net(G(sd, [(mr*.55, my-.006), (mr*1.02, my+.002), (mr*1.12, my+.022)]), [.004, .011, .003], muc) # cánh mũi
    # môi: hai hình khối mực
    y = m.ymoi if hasattr(m, 'ymoi') else T.get('mieng', .215); y = T.get('mieng', y); w = T.get('moi_r', .092); nh = T.get('khoe', -.008); mo = np.array(S['moi'], float)
    if 'moi2' in T: # môi hồng trầm: môi trên lượn hình cung, khoé hai bên lệch nhau chút ít, một mảng sáng nhỏ ở môi dưới
        Q = T['moi2']; d2 = T.get('moi_day', .036); l, r_ = Q.get('lech', (.003, -.002)); mm = np.array(Q['mau'], float); e = lambda t: np.interp(t, (-1, 0, 1), (y+nh+l, y-.003, y+nh+r_))
        to([(-w, e(-1)), (-w*.62, y+.012), (-w*.20, y+.0265), (-w*.02, y+.0195), (w*.18, y+.0255), (w*.60, y+.011), (w, e(1)), (w*.45, y-.004), (0, y-.006), (-w*.45, y-.004)], mm*.84, 1., .8, True)
        to([(-w*.80, y-.001), (-w*.3, y-.007), (w*.3, y-.007), (w*.80, y-.002), (w*.46, y-d2*.80), (w*.04, y-d2), (-w*.44, y-d2*.84)], mm*1.04, 1., .8, True)
        to([(-w*.34, y-d2*.50), (-w*.02, y-d2*.42), (w*.16, y-d2*.50), (0, y-d2*.68), (-w*.24, y-d2*.68)], np.minimum(mm*1.0+np.array(Q.get('sang', (52, 58, 44)), float), 255), .9, .7)
        net([(-w*1.02, e(-1)+.001), (-w*.45, y+.001), (-w*.06, y-.004), (w*.12, y-.001), (w*.45, y+.001), (w*1.02, e(1)+.001)], [.003, .008, .010, .009, .008, .003], np.array(Q['ke'], float)); to([(-w*.34, y-d2-.013), (w*.32, y-d2-.013), (w*.14, y-d2-.022), (-w*.16, y-d2-.022)], nhe, .75, 1.)
    else:
        to([(-w, y+nh), (-w*.45, y+.020), (-w*.14, y+.027), (0, y+.020), (w*.14, y+.027), (w*.45, y+.020), (w, y+nh), (w*.4, y-.002), (0, y-.005), (-w*.4, y-.002)], mo*.80, 1.); d2 = T.get('moi_day', .036); to([(-w*.72, y-.003), (0, y-.007), (w*.72, y-.003), (w*.40, y-d2*.9), (0, y-d2), (-w*.40, y-d2*.9)], mo*1.08+4, 1.)
        net([(-w*1.06, y+nh*1.4), (-w*.45, y+.002), (0, y-.003), (w*.45, y+.002), (w*1.06, y+nh*1.4)], [.010, .014, .014, .014, .010], muc); to([(-w*.42, y-d2-.012), (w*.42, y-d2-.012), (w*.20, y-d2-.026), (-w*.20, y-d2-.026)], nhe, .9, 1.)
    for sd in (1, -1):
        X = lambda u: L+u*(R-L); nghieng = lambda u: (u-.35)*ng; dang = T.get('dang', [(0, 0), (.16, .62), (.42, 1.), (.72, .86), (1, .10)]); duoi = T.get('duoi', [(0, 0), (.22, -.36), (.55, -.52), (.84, -.34), (1, .10)]); u = np.linspace(0, 1, 25); up = np.interp(u, *zip(*dang))*H*.62; lo = np.interp(u, *zip(*duoi))*H*.72; up = ndi.gaussian_filter1d(up, 1.1); lo = ndi.gaussian_filter1d(lo, 1.1); up[0] = lo[0] = 0; tr = G(sd, [(X(a), ey+nghieng(a)+b) for a, b in zip(u, up)]); du = G(sd, [(X(a), ey+nghieng(a)+b) for a, b in zip(u, lo)]); mk = mang(tr+du[::-1], .6)
        trong = S['trong'][sd] if isinstance(S['trong'], dict) else S['trong']; lop(mk, trong); al_ = al.copy()
        if 'long' in S and sd in S.get('long_ben', (1, -1)):
            cx, cy, rr = (X(.47)+T.get('nhin', 0))*sd, ey+nghieng(.47)+H*T.get('tron', .12), T.get('long_r', .034); vong = lambda q, x0=0, y0=0: mang([(cx+x0+np.cos(a)*q*.94, cy+y0+np.sin(a)*q) for a in np.linspace(0, 2*np.pi, 40)], .6); lg = np.array(S['long'], float)
            lop(vong(rr)*mk, muc); lop(vong(rr*.80)*mk, lg*.72); lop(vong(rr*.62, 0, -rr*.26)*mk*vong(rr*.80), np.minimum(lg*1.18+18, 255)); lop(vong(rr*.38)*mk, muc)
        bongmi = mang(G(sd, [(X(a), ey+nghieng(a)+b+.004) for a, b in zip(u, up)]+[(X(a), ey+nghieng(a)+b-H*.20) for a, b in zip(u, up)][::-1]), .8); lop(bongmi*mk*.55, muc*.5+np.array(trong, float)*.35) # bóng mí hắt lên tròng
        if 'long' in S and sd in S.get('long_ben', (1, -1)): lop(vong(rr*.24, -rr*.34, rr*.36), (255, 255, 255)); lop(vong(rr*.11, rr*.34, -rr*.36)*.8, (255, 246, 236))
        # mí trên đậm có đuôi, nếp mí, mí dưới chỉ nửa ngoài
        tr_ = [(X(-.05), ey+nghieng(0)-.010)]+[(X(a), ey+nghieng(a)+b+D*.42) for a, b in zip(u[1:-1:2], up[1:-1:2])]+[(X(1.0), ey+nghieng(1)+up[-1]+D*.30), (X(1.20), ey+nghieng(1.2)+T.get('vuot', .020))]; net(G(sd, tr_), [.003]+[D*.75]*2+[D*1.05]*6+[D*1.25]*4+[.002], muc); net(G(sd, [(X(a), ey+nghieng(a)+b-.004) for a, b in zip(u[9:-1:2], lo[9:-1:2])]+[(X(1.04), ey+nghieng(1)+.004)]), [.002, .007, .010, .009], muc*.7+bong*.3)
        if T.get('nep_mi', 1): net(G(sd, [(X(.10), ey+nghieng(.1)+up[3]+D+.012), (X(.45), ey+nghieng(.45)+up[11]+D+.016), (X(.92), ey+nghieng(.92)+up[22]+D+.014)]), [.002, .006, .002], bong*.8)
        # lông mày: lưỡi dao hai đoạn
        a, b, c, d = T['may']; t = T.get('may_day', .030); y0 = ey+H*.62+D; to(G(sd, [(L-.030, y0+a-t*.40), (L-.022, y0+a+t*.62), (X(.62), y0+b+t*.52), (X(1.0), y0+c+t*.34), (X(1.24), y0+d), (X(.98), y0+c-t*.34), (X(.60), y0+b-t*.44)]), S['may_mau'], 1., .8)
        for q in T.get('nhiu', []): net(G(sd, q[0]), q[1], bong*.7)
        for q in T.get('muc_ma', []): net(G(sd, q[0]), q[1], muc*.35+bong*.65)
    for q in S.get('seo', []): net(q[0], [q[2], q[1], q[1]*.8, q[2]], muc*.8+bong*.2 if len(q) < 4 else q[3])
    m.lop = (im, np.clip(al, 0, 1))
def to_da(m, S, P, N, ao):
    """Màu da tại điểm bất kỳ trên khối."""
    da, bong, muc = [np.array(q, float) for q in (S['da'], S['bong'], S['muc'])]; c = np.tile(da, (len(P), 1)); s = np.maximum(np.maximum(sm((.60-ao)/.07), sm((-.42-N[:, 1])/.08)*(P[:, 1] < .42)), 0*ao); s = np.maximum(s, sm((.015-P[:, 1])/.02)*(N[:, 1] < .2)*(np.abs(P[:, 2]) < .33)*.0)
    if S.get('ma_sach'): w_ = sm((np.abs(P[:, 0])-.05)/.03)*sm((.30-np.abs(P[:, 0]))/.03)*sm((P[:, 1]-.10)/.03)*sm((.44-P[:, 1])/.03)*sm((P[:, 2]-.02)/.05); s = s*(1-w_); ao = ao+(1-ao)*w_ # má sạch, chỉ còn mảng bóng vẽ tay
    c = c*(1-s[:, None])+bong*s[:, None]
    if 'net' in S: # mặt vẽ mực: bỏ bóng lem trên mặt, chỉ giữ mép tóc, cổ và dưới hàm
        mt = sm((N[:, 2]-.05)/.2)*sm((P[:, 1]-.02)/.05)*sm((.80-P[:, 1])/.06)*(np.abs(P[:, 0]) < .27); c = c*(1-mt[:, None])+da*mt[:, None]; ao = ao*(1-mt)+mt; trg = (np.abs(P[:, 0]) < .13) & (np.abs(P[:, 1]-m.ymoi) < .05) & (P[:, 2] > .15); ao = np.where(trg, 1., ao)
        if 'ham' in S: # bóng dưới hàm là một mảng liền có mép sắc; mặt và cổ còn lại để sạch
            mat_ = (P[:, 2] > .06) & (P[:, 1] > .03) & (np.abs(P[:, 0]) < .27); tai = (np.abs(P[:, 0]) > .20) & (P[:, 1] > .37) & (P[:, 1] < .62) & (P[:, 2] < .02) & (P[:, 2] > -.16); jl = np.interp(P[:, 2], *zip(*S['ham'])); d_ = jl-P[:, 1]; b_ = sm((d_-.012)/.012)*sm((S.get('ham_day', .17)-d_+.25*P[:, 2])/.012)*(N[:, 2] > -.6)
            tr_ = sm((.66-ao)/.05)*tai+sm((.55-ao)/.05)*(P[:, 1] > .70); b_ = np.maximum(b_*~tai, tr_)[:, None]; c = da*(1-b_)+bong*b_; ao = np.where(tai, np.maximum(ao, .27), 1.)

    if 'rau_lun' in S: r = S['rau_lun'](P, N)[:, None]; c = c*(1-r)+np.array(S['rau_mau'], float)*r
    hs = sm((ao-.93)/.04)*sm((N[:, 1]-.15)/.15)*sm((N[:, 2]-.2)/.3)*.0; c = c+(255-c)*hs[:, None]
    im, al = m.lop; px, py = m.xy(P[:, 0], P[:, 1]); mp = lambda q: cv2.remap(q, px.astype(np.float32).reshape(-1, 1)-.5, py.astype(np.float32).reshape(-1, 1)-.5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0).reshape(len(P), *q.shape[2:]) if len(P) < 32000 else np.concatenate([mp1(q, px[i:i+32000], py[i:i+32000]) for i in range(0, len(P), 32000)])
    mp1 = lambda q, a, b: cv2.remap(q, a.astype(np.float32).reshape(-1, 1)-.5, b.astype(np.float32).reshape(-1, 1)-.5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0).reshape(len(a), *q.shape[2:])
    D = cv2.dilate(np.where(m.Df > -5, m.Df, -5).astype(np.float32), np.ones((5, 5))); a = mp(al)*(sm((N[:, 2]-.06)/.16) if 'ham' in S else sm((N[:, 2]+.12)/.12))*(P[:, 2] > mp(D)-.05); k = sm((.30-ao)/.08); c = c*(1-k[:, None])+muc*k[:, None]; q = a > 1e-3; c[q] = c[q]*(1-a[q, None])+mp(im)[q]/np.maximum(mp(al)[q, None], 1e-3)*a[q, None]; return c

def lam_dau(name, C, size=1024, tris=2700):
    """Trả về đầu hoàn chỉnh trong hệ toạ độ đầu: đỉnh, hướng, mặt lưới, uv, ảnh màu."""
    if 'khung' not in C: return _khoi(C, size)
    m = Mat(name, C.get('nan')); S = C['son']
    if 'net' in S: m.ymoi = S['net'].get('mieng', .215); phang_mat(m, S); ve_mat2(m, S)
    else: ve_mat(m, S)
    f0 = np.vstack([m.h]+m.eye); na = phap(m.V, f0); al, fa, nn = [m.V], [f0], [na]; o = len(m.V); toc = []
    for T, tr, lo, hi in C['toc']: v, n, f = T.luoi(m.cach, np.array(lo, float), np.array(hi, float), tr); toc.append((T, v, n, f)); al.append(v); fa.append(f+o); nn.append(n); o += len(v)
    al, fa, nn = np.vstack(al), np.vstack(fa), np.vstack(nn); ao = np.ones(len(al)); u = np.unique(fa); ao[u] = che_khuat(al, None, fa, al[u], nn[u])
    # mặt: giảm số tam giác nhưng giữ mắt mũi miệng; bỏ da đầu nằm hẳn dưới tóc
    h = m.h; sc = m.V[h].mean(1); an = np.zeros(len(h), bool)
    for T, *_ in toc:
        if T.day is not None or len(T.seg) > 20: an |= (T._f(sc+m.N[h].mean(1)*.012, m.cach)[0] > .006) & (T._f(sc+m.N[h].mean(1)*.03, m.cach)[0] > 0)
    h = h[~an]; us, inv = np.unique(h, return_inverse=True); v1, f1 = fast_simplification.simplify(m.V[us].astype(np.float32), inv.reshape(-1, 3).astype(np.int32), target_count=min(tris, len(h)), agg=6); v1 = v1.astype(float); kd = cKDTree(m.V[us]); d, i = kd.query(v1, k=3); w = 1/np.maximum(d, 1e-5); w /= w.sum(1, keepdims=True); n1 = (na[us][i]*w[..., None]).sum(1)
    ev = [np.unique(e) for e in m.eye]; V = [v1]; F = [f1.astype(int)]; N = [n1]; K = [np.zeros(len(v1), int)]; o = len(v1)
    for e in m.eye: q, iv = np.unique(e, return_inverse=True); V.append(m.V[q]); N.append(na[q]); F.append(iv.reshape(-1, 3)+o); K.append(np.zeros(len(q), int)); o += len(q)
    for i, (T, v, n, f) in enumerate(toc): V.append(v); N.append(n); F.append(f+o); K.append(np.full(len(v), i+1)); o += len(v)
    V, N, F, K = np.vstack(V), np.vstack(N), np.vstack(F), np.concatenate(K); N /= np.linalg.norm(N, axis=1, keepdims=True)+1e-9
    mat = (K == 0) & (V[:, 2] > .05) & (V[:, 1] > .0) & (V[:, 1] < .85); at = xatlas.Atlas(); at.add_mesh((V*np.where(K == 0, 1.7, 1.)[:, None]*100).astype(np.float32), F.astype(np.uint32), N.astype(np.float32)); po = xatlas.PackOptions(); po.resolution = size; po.padding = 3; co = xatlas.ChartOptions(); co.max_iterations = 2; at.generate(co, po)
    vm, idx, uv = at[0]; W, H = at.width, at.height; f = idx.astype(np.int64); v, n, k = V[vm], N[vm], K[vm]; ID = np.full((H, W), -1, np.int64); BA, BB = np.zeros((H, W)), np.zeros((H, W)); _uv(uv*[W, H], f, W, H, ID, BA, BB); ys, xs = np.nonzero(ID >= 0); t = f[ID[ys, xs]]; a, b = BA[ys, xs][:, None], BB[ys, xs][:, None]; mx = lambda z: z[t[:, 0]]*a+z[t[:, 1]]*b+z[t[:, 2]]*(1-a-b)
    P = mx(v); G = mx(n); G /= np.linalg.norm(G, axis=1, keepdims=True)+1e-9; kt = k[t[:, 0]]; col = np.zeros((len(P), 3)); cl = np.where(kt == 0, 217., 89.); lo = 0
    q = kt == 0; uu = np.unique(f0); d, i = cKDTree(m.V[uu]).query(P[q], k=4); w = 1/np.maximum(d, 1e-5)**1.5; w /= w.sum(1, keepdims=True); G0 = (na[uu][i]*w[..., None]).sum(1); G0 /= np.linalg.norm(G0, axis=1, keepdims=True)+1e-9; col[q] = to_da(m, S, P[q], G0, (ao[uu][i]*w).sum(1)); lo = len(m.V)
    for j, (T, tv, tn, tf) in enumerate(toc): q = kt == j+1; d, i = cKDTree(tv).query(P[q], k=3); w = 1/np.maximum(d, 1e-5); w /= w.sum(1, keepdims=True); col[q] = T.mau(P[q], G[q], (ao[lo:lo+len(tv)][i]*w).sum(1), m.cach); lo += len(tv)
    if 'co_mau' in S: r = sm((-.05-P[:, 1])/.03)*(kt == 0); col = col*(1-r[:, None])+np.array(S['co_mau'], float)*r[:, None]
    cl = np.where((kt == 0) & (P[:, 1] < -.05) & ('co_mau' in S), 255., cl)
    for j, (T, *_) in enumerate(toc): cl[kt == j+1] = getattr(T, 'ma', 89.)
    for j, (T, *_) in enumerate(toc): cl[(kt == j+1) & (T.kl(P) if T.kl else False)] = 166.
    im = np.zeros((H, W, 4), np.float32); im[ys, xs, :3] = col; im[ys, xs, 3] = cl; have = ID >= 0; i = ndi.distance_transform_edt(~have, return_distances=False, return_indices=True); im = im[i[0], i[1]]
    c = v-np.array([0, .5, 0]); c /= np.linalg.norm(c, axis=1, keepdims=True)+1e-9; fr = (sm((n[:, 2]+.1)/.4)*sm((v[:, 1]-.0)/.1) if 'net' in S else 0*v[:, 0])[:, None]; e3 = v-np.array([0, .46, -.10]); e3 = e3/np.array([.30, .56, .52])**2; e3 /= np.linalg.norm(e3, axis=1, keepdims=True)+1e-9; nm = n*.55+c*.45; nm = nm*(1-fr*.85)+e3*fr*.85; mt_ = np.array([.2]+[getattr(T, 'muot', .2) for T, *_ in toc])[k][:, None]; nt = np.where((k == 0)[:, None], nm, n*(1-mt_)+c*mt_); nt /= np.linalg.norm(nt, axis=1, keepdims=True)+1e-9
    return v, nt, n, f, uv, np.clip(im, 0, 255), k

# ------------------------------------------------------------------ khối đặc biệt
def _khoi(C, size):
    khong = lambda P: np.zeros(len(P))
    toc = [(T, *T.luoi(khong, np.array(lo, float), np.array(hi, float), tr)) for T, tr, lo, hi in C['toc']]; V, N, F, K, o = [], [], [], [], 0
    for i, (T, v, n, f) in enumerate(toc): V.append(v); N.append(n); F.append(f+o); K.append(np.full(len(v), i+1)); o += len(v)
    V, N, F, K = np.vstack(V), np.vstack(N), np.vstack(F), np.concatenate(K); ao = che_khuat(V, None, F, V, N, lech=.02); at = xatlas.Atlas(); at.add_mesh((V*np.where(K == 2, 1.8, 1.)[:, None]*100).astype(np.float32), F.astype(np.uint32), N.astype(np.float32)); po = xatlas.PackOptions(); po.resolution = size; po.padding = 3; co = xatlas.ChartOptions(); co.max_iterations = 2; at.generate(co, po)
    vm, idx, uv = at[0]; W, H = at.width, at.height; f = idx.astype(np.int64); v, n, k = V[vm], N[vm], K[vm]; ID = np.full((H, W), -1, np.int64); BA, BB = np.zeros((H, W)), np.zeros((H, W)); _uv(uv*[W, H], f, W, H, ID, BA, BB); ys, xs = np.nonzero(ID >= 0); t = f[ID[ys, xs]]; a, b = BA[ys, xs][:, None], BB[ys, xs][:, None]; mx = lambda z: z[t[:, 0]]*a+z[t[:, 1]]*b+z[t[:, 2]]*(1-a-b); P, G, A = mx(v), mx(n), mx(ao[vm][:, None])[:, 0]; kt = k[t[:, 0]]; col = np.zeros((len(P), 3))
    for j, (T, *_) in enumerate(toc): q = kt == j+1; col[q] = T.mau(P[q], G[q], A[q], khong)
    cl = np.full(len(P), 255.)
    for j, (T, *_) in enumerate(toc): cl[(kt == j+1) & (T.kl(P) if getattr(T, 'kl', None) else False)] = 166.
    im = np.zeros((H, W, 4), np.float32); im[ys, xs, :3] = col; im[ys, xs, 3] = cl; i = ndi.distance_transform_edt(ID < 0, return_distances=False, return_indices=True); im = im[i[0], i[1]]; return v, n, n, f, uv, np.clip(im, 0, 255), k
class Khoi3:
    """Khối tự do: hàm trường f(P) (dương = bên trong) và hàm màu."""
    day = None; seg = ()
    def __init__(s, f, mau, toi=.58, dam=.30, muc=(20, 14, 20)): s.f, s.to, s.toi, s.dam, s.muc = f, mau, toi, dam, np.array(muc, float)
    def luoi(s, dau, lo, hi, tris, h=.014, sig=.7):
        T = Toc((1, 1, 1), (1, 1, 1), (1, 1, 1), (1, 1, 1)); T._f = lambda P, d: (s.f(P), None, None, None); return T.luoi(dau, lo, hi, tris, h, sig)
    def mau(s, P, N, ao, dau): c, b = s.to(P, N); q = sm((s.toi-ao)/.06)[:, None]; k = sm((s.dam-ao)/.09)[:, None]; c = c*(1-q)+b*q; return c*(1-k)+s.muc*k
def bau(P, c, r): q = (P-np.array(c))/np.array(r); return min(r)*(1-np.linalg.norm(q, axis=1))
def hop(a, b, k=.06): h = np.clip(.5+.5*(a-b)/k, 0, 1); return b*(1-h)+a*h+k*h*(1-h)
def co_ao(c, q):
    """Cổ áo loe: một dải vải hai mặt chạy quanh cổ, mở chữ V phía trước. Số đo theo hàng và điểm ảnh của tranh."""
    n, m = q.get('n', 40), q.get('m', 5); g0 = q.get('mo', 5.); A = np.radians(np.linspace(g0, 360-g0, n)); d = np.degrees(np.minimum(A, 2*np.pi-A)); I = lambda k: np.interp(d, *zip(*q[k])); V = []; UV = []
    for j in range(m):
        t = j/(m-1); w = t**q.get('cong', 1.5); r = I('hang_duoi')*(1-t)+I('hang_tren')*t; rx = I('rx_duoi')*(1-w)+I('rx_tren')*w; z = I('z_duoi')*(1-w)+I('z_tren')*w; V.append(np.stack([np.sin(A)*rx, c.foot-r, z], 1)); UV.append(np.stack([np.linspace(0, 1, n), np.full(n, t)], 1))
    V, UV = np.concatenate(V), np.concatenate(UV); ix = lambda j, i: j*n+i; F = np.array([[(ix(j, i), ix(j, i+1), ix(j+1, i+1)), (ix(j, i), ix(j+1, i+1), ix(j+1, i))] for j in range(m-1) for i in range(n-1)]).reshape(-1, 3); N = phap(V, F); cen = V.mean(0)
    if (N*(V-cen))[:, [0, 2]].sum() < 0: F = F[:, ::-1]; N = -N
    th = q.get('day', 1.3); u = UV[:, 0]; t = UV[:, 1]; v2 = np.vstack([V+N*th/2, V-N*th/2]); nn = np.vstack([N, -N]); up = np.tile([0, 1., 0], (len(V), 1)); O = np.vstack([N*.7+up*t[:, None]**4, -N*.7+up*t[:, None]**4]); f = np.vstack([F, F[:, ::-1]+len(V)])
    H, W = 96, 512; im = np.zeros((H, W, 3), np.float32); im[:] = q['mau']; yy, xx = np.mgrid[0:H, 0:W]/np.array([H, W])[:, None, None]; im[:, :, :] = np.where((yy < .5)[..., None], np.array(q['mau'], float), np.array(q['trong'], float)) # nửa trên: mặt ngoài, nửa dưới: mặt trong
    tt = np.where(yy < .5, yy*2, yy*2-1); fold = np.abs(((xx*q.get('nep', 7)+.15*tt) % 1)-.5); im[(fold < .05*(1-tt)) & (yy < .5)] = q['muc']; im[(tt < .22*(1+.6*np.sin(xx*31))) & (yy < .5)] = np.array(q['mau'], float)*.62; im[(tt > .93)] = q['muc']
    if 'vien' in q: im[(tt > .80) & (tt < .92)] = q['vien'] # viền kim loại
    im[(xx < .012) | (xx > .988)] = q['muc']; im[(tt < .45) & (yy >= .5)] = np.array(q['trong'], float)*.6; im = cv2.GaussianBlur(im, (0, 0), 1.)
    uv = np.vstack([np.stack([.004+u*.992, .01+t*.475], 1), np.stack([.004+u*.992, .51+t*.475], 1)]); return v2, nn, O, f, uv, im
