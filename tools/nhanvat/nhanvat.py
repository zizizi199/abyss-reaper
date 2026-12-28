# Lắp một nhân vật hoàn chỉnh từ thông số trong thongso.py rồi ghi ra public/nv/<tên>.bin + .webp
import sys, json, cv2, numpy as np
from pathlib import Path
from scipy import ndimage as ndi
from dung import *
from dung import _rows
from tranh import views, net, X2
from dau import co_ao, lam_dau
from dau6 import N6
from bangmau import DA, KIM, TOC, VAI, chat_lieu, phang
OUT = Path(__file__).resolve().parents[2]/'public'/'nv'

class C:
    def __init__(s, name, S):
        s.dau = None; s.name, s.S, s.V = name, S, views(name); s.M = {k: s.V[k][1].astype(bool) for k in VIEWS}; s.I = {k: s.V[k][0].astype(np.float32) for k in VIEWS}
        for k in VIEWS: # lỗ trong khuôn mặt (mặt nạ trắng gần trùng màu nền) phải tính là thân
            if 'mat' in S: s.M[k] |= ndi.binary_fill_holes(s.M[k]) & (np.arange(s.M[k].shape[0])[:, None] < S['mat']['day'])
        s.I2 = {k: (cv2.resize(s.V[k][0], None, fx=X2, fy=X2, interpolation=cv2.INTER_CUBIC) if net(name, k) is None else net(name, k)).astype(np.float32) for k in VIEWS}
        s.I2 = {k: phang(s.I2[k], cv2.resize(s.M[k].astype(np.uint8), s.I2[k].shape[1::-1]) > 0, name) for k in VIEWS}
        s.f = {k: int(np.nonzero(s.M[k])[0].max())+1 for k in VIEWS}; s.foot = s.f['truoc']; s.cx, s.cxb = S['cx']; s.zr, s.zl = S['cz']; s.hem = S.get('gau', -99)
        s.scale = {k: s.foot/s.foot for k in VIEWS}
        w = S.get('tay', {}); s.wx = w.get('co', 1e9); s.hd = w.get('banday', 10)
        s.top = int(np.nonzero(s.M['truoc'])[0].min())
        # đưa mọi góc về cùng hàng chân
        for k in VIEWS:
            d = s.foot-s.f[k]
            if d: s.M[k] = np.roll(s.M[k], d, 0); s.I[k] = np.roll(s.I[k], d, 0); s.I2[k] = np.roll(s.I2[k], d*X2, 0)
        s.body = {k: s.M[k].copy() for k in VIEWS}
        if 'ngang' in S: s.body['phai'] = poly(s.M['phai'].shape, S['ngang'])
        s.valid = {k: s.M[k].copy() for k in VIEWS}
        for k, ps in S.get('xoa', {}).items(): m = poly(s.M[k].shape, ps); s.body[k] &= ~m; s.valid[k] &= ~m
        for k, ps in S.get('che', {}).items(): s.valid[k] &= ~poly(s.M[k].shape, ps)
        for k, ps in S.get('them', {}).items(): m = poly(s.M[k].shape, ps); s.valid[k] &= ~(m & ~s.body[k]); s.body[k] |= m
        for hsv in S.get('bo_mau', []):
            for k in VIEWS: h = cv2.cvtColor(np.clip(s.I[k], 0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV); m = (h[..., 0] >= hsv[0]) & (h[..., 0] <= hsv[1]) & (h[..., 1] >= hsv[2]) & (h[..., 2] >= hsv[3]) & (h[..., 1] <= (hsv[4] if len(hsv) > 4 else 255)) & (np.arange(len(h))[:, None] >= (hsv[5] if len(hsv) > 5 else 0)); s.valid[k] &= ~ndi.binary_dilation(m, iterations=3)
    def x(s, v, c): return c-s.cx if v == 'truoc' else s.cxb-c
    def z(s, v, c): return c-s.zr if v == 'phai' else s.zl-c
    def px(s, v, P):
        y = s.foot-P[:, 1]
        return {'truoc': s.cx+P[:, 0], 'sau': s.cxb-P[:, 0], 'phai': s.zr+P[:, 2], 'trai': s.zl-P[:, 2]}[v], y
    def hand(s, ax): return s.hd*float(sm((ax-s.wx)/8)) if ax < s.tip-6 else s.hd*.45
    Y = lambda s, row: s.foot-row

def mid(C, view, mask, row, side=0, pick=None):
    rr = runs(mask[int(row)]); 
    if not rr: return 0.
    if view in ('truoc', 'sau'):
        rr = [((C.x(view, a)+C.x(view, b))/2, b-a) for a, b in rr]; rr = [r for r in rr if r[0]*side > 0] if side else rr; return max(rr, key=lambda r: r[1])[0]
    a, b = rr[0][0], rr[-1][1]; return (C.z(view, a)+C.z(view, b))/2

def khop(C):
    """Toạ độ khớp ở tư thế chữ T."""
    S = C.S; J = np.zeros((len(BONES), 3)); t, c = S['tay'], S['chan']; m, side = C.body['truoc'], C.body['phai']; Yr = C.Y; th = S['than']; cz = lambda r: mid(C, 'phai', side, r)
    zt = S.get('zthan'); z = lambda r: zt if zt is not None else cz(r)
    J[0] = (0, Yr(th['hong']), z(th['hong'])); J[1] = (0, Yr(th['lung']), z(th['lung'])-2); J[2] = (0, Yr(th['nguc']), z(th['nguc'])-4); J[3] = (0, Yr(th['co']), th.get('zco', z(th['nguc'])-2)); J[4] = (0, Yr(th['dau']), J[3][2]+3)
    for sd, i in ((1, 5), (-1, 10)):
        y = Yr(t['hang']); zt_ = t.get('z', 0)
        for k, xx in enumerate((t['don'], t['vai'], t['khuyu'], t['co'], t['ngon'])): J[i+k] = (sd*xx, y, zt_ if k else (zt_+J[2][2])/2)
    for sd, i in ((1, 15), (-1, 19)):
        for k, (r, xx) in enumerate(((c['hong'], c['x']), (c['goi'], c.get('xg')), (c['co'], c.get('xc')))):
            X = sd*xx if xx is not None else mid(C, 'truoc', m, r, sd); Z = c['z'][k] if 'z' in c else cz(r); J[i+k] = (X, Yr(r), Z)
        J[i+3] = (J[i+2][0], 6, c['mui'])
    C.tip = t.get('dau', max(C.cx-np.nonzero(m)[1].min(), np.nonzero(m)[1].max()-C.cx)); return J

def trong_so(C, J, v):
    """Trọng số theo trục khớp: mỗi khớp là một dải chuyển êm, nên khuỷu và gối gập mềm."""
    S = C.S; t, c = S['tay'], S['chan']; x, y, z = v.T; ax = np.abs(x); L = (x > 0); W = {}
    band = S.get('dai_tay', 30); gate = sm((y-(J[6][1]-band))/16)*(1-sm((y-(J[6][1]+S['tren_tay']))/12)*sm((S.get('tren_x', t['nach']+16)-ax)/10) if 'tren_tay' in S else 1); arm = sm((ax-(t['vai']-12))/24)*gate
    up = np.zeros((5, len(v))); pr = np.ones(len(v))
    ys = J[:5, 1]; bw = th = S.get('mem', (12, 14, 9, 6)); lv = [np.ones(len(v))]+[sm((y-(ys[i+1]-bw[i]))/(2*bw[i])) for i in range(4)]
    for i in range(5): up[i] = lv[i]*(1-lv[i+1] if i < 4 else 1)
    if 'co_ao' in S: r, top = S['co_ao']; q = sm((np.hypot(ax, z-J[4][2])-r)/5)*(y < C.Y(top)+1); mv = (up[3]+up[4])*q; up[3] *= 1-q; up[4] *= 1-q; up[2] += mv
    leg = sm((J[15][1]+10-y)/26)*(y < J[0][1]+20); sd = sm((x+5)/10)
    up *= (1-arm)*(1-leg)
    clav = up[2]*sm((ax-9)/(t['vai']-9))*sm((y-(J[6][1]-26))/20)*.55; up[2] -= clav
    for i in range(5): W[i] = up[i]
    e, w, k = sm((ax-(t['khuyu']-10))/20), sm((ax-(t['co']-6))/12), sm((ax-(t['ngon']-4))/8)
    for s, i in ((L, 5), (~L, 10)): W[i] = clav*s; W[i+1] = arm*(1-e)*s; W[i+2] = arm*e*(1-w)*s; W[i+3] = arm*w*(1-k)*s; W[i+4] = arm*k*s
    g, a = sm((J[16][1]+10-y)/20), sm((J[17][1]+5-y)/10); b = sm((z-(J[17][2]+J[18][2])/2)/10)*a
    for s, i in ((sd, 15), (1-sd, 19)): q = leg*s; W[i] = q*(1-g); W[i+1] = q*g*(1-a); W[i+2] = q*a*(1-b); W[i+3] = q*a*b
    return W

def chuoi_trong(xs, ys, W, ids, u, v, fade=None):
    """Chia trọng số cho lưới chuỗi mềm: u = chuỗi (số thực), v = đốt (số thực)."""

def gan_dau(c, name, J, nb_, soft):
    """Đặt đầu giải phẫu lên cổ: khớp cằm, đỉnh sọ và chóp mũi với tranh; đuôi tóc, râu dài gắn chuỗi mềm."""
    D = c.S['dau']; v, n, o, f, uv, im, k = lam_dau(name, N6[name](), D.get('co', 1024)); h = (D['cam']-D['dinh'])*D.get('phong', 1.); m = poly(c.M['phai'].shape, c.S['mat']['phai']) & c.body['phai']; rs = m[int(D['dinh']+.3*(D['cam']-D['dinh'])):int(D['dinh']+.85*(D['cam']-D['dinh']))]; mui = c.z('phai', np.nonzero(rs.any(0))[0].max())
    zm = v[(k == (0 if (k == 0).any() else 2)) & (np.abs(v[:, 0]) < .06), 2].max(); at = np.array([D.get('lech', 0.), c.Y(D['cam'])-.5, mui-zm*h+D.get('z', 0)]); P = v*h+at; g = sm((v[:, 1]+.20)/.24); W = {4: g, 3: 1-g}
    for q in D.get('mem', []): # chuỗi mềm theo toạ độ đầu
        pts = np.array(q['diem'], float); seg = len(pts)-1; d = pts[-1]-pts[0]; t = np.clip(((v-pts[0])@d)/(d@d), 0, 1)*seg; s_ = sm((t-q.get('tu', .05))*2.)*(k == q['khoi']); s_ = s_*q['chon'](v) if 'chon' in q else s_
        for i in list(W): W[i] = W[i]*(1-s_)
        vv = np.clip(t-.5, 0, seg-1); g0 = np.floor(vv).astype(int); fv = vv-g0
        for i in range(seg): W[nb_+i] = np.where(g0 == i, 1-fv, np.where(g0+1 == i, fv, 0))*s_
        soft.append(dict(cha=B['dau'], loai=q.get('loai', 'toc'), diem=(pts*h+at).tolist(), xuong=[nb_+i for i in range(seg)])); nb_ += seg
    if D.get('ma_muot'): w_ = (k == 0)*sm((np.abs(v[:, 0])-.06)/.05)*sm((v[:, 1]-.06)/.06)*sm((.46-v[:, 1])/.06)*sm((v[:, 2]-.0)/.08)*D['ma_muot']; e = (v-np.array([0, .50, -.04]))/np.array([.30, .56, .43])**2; e /= np.linalg.norm(e, axis=1, keepdims=True); n = n*(1-w_[:, None])+e*w_[:, None]; n /= np.linalg.norm(n, axis=1, keepdims=True) # má ăn sáng thành một mặt phẳng, không lốm đốm
    L = Luoi(P, n, f, o, 7); L.weight(W); c.dau = [(L, uv, im)]; c.zm = mui
    for q in N6[name]().get('phu', []): # phụ kiện: trăng khuyết, giáp vai... gắn vào khớp nào thì đi theo khớp đó
        v, n, o, f, uv, im, k = lam_dau(name, dict(toc=q['toc']), q.get('co', 320)); g0 = (np.array(q['dat'], float) if 'dat' in q else J[q['xuong']]+np.array(q.get('lech', (0, 0, 0)), float)); l = Luoi(v*q.get('cao', 47)+g0, n, f, o, 7); l.weight({q['xuong']: np.ones(len(v))}); c.dau.append((l, uv, im))
    if 'co_ao3' in D: v, n, o, f, uv, im = co_ao(c, dict(D['co_ao3'], **{q: [(a, z+mui) for a, z in D['co_ao3'][q]] for q in ('z_duoi', 'z_tren')})); l = Luoi(v, n, f, o, 7); g = sm((v[:, 1]-c.Y(D['co_ao3'].get('nguc', 80)))/22)*.55; l.weight({2: 1-g, 3: g}); c.dau.append((l, uv, im))
    return nb_

def lam(name, S, tris, size):
    c = C(name, S); J = khop(c); c.nz = J[4][2]; c.giua = 1e9; c.sau = 0
    if S.get('canh'): return lam_canh(c, J, S, tris, size)
    X = c.tip+8; top = c.Y(c.top)+8; parts = []; soft = []; bones = [list(BONES)]; nb_ = len(BONES)
    zlo, zhi = S.get('hopz', (-75, 75)); sideM = c.body['phai']; front = c.body['truoc'].copy(); t = S['tay']; xa = t['nach']; row = t['hang']
    armM = front.copy(); yy, xx = np.mgrid[0:front.shape[0], 0:front.shape[1]]; far = np.abs(xx-c.cx) > xa; under = yy < t.get('duoi', row+60)
    if 'ao_tay' in S: sleeve = poly(front.shape, S['ao_tay']); armreg = (far & (yy < row+t.get('dai', 24))) | sleeve
    else: armreg = far & under
    armM &= armreg; torso = front & ~armreg
    skirt = S.get('vay'); K = Khoi((-X, -4, zlo), (X, top, zhi), S.get('h', 2.))
    dm_ = name in N6; c.dau = None; pieces = [] if dm_ else S.get('mieng', [])
    if 'mat' in S: # đầu dựng riêng, lưới mịn hơn
        ma, mb = poly(front.shape, S['mat']['truoc']), poly(front.shape, S['mat']['phai'])
        if dm_: torso &= ~(ma & (yy < S['mat']['day']+2)); c.valid['truoc'] &= ~(ndi.binary_dilation(ma, iterations=3) & (yy < S['dau']['cam']+S['dau'].get('duoi', 5))); [c.valid[k_].__iand__(~ndi.binary_dilation(poly(front.shape, q_), iterations=2)) for k_, q_ in S['dau'].get('che', {}).items()]
        if dm_:
            for vw, pg, mu_ in S['dau'].get('to', []): m_ = cv2.GaussianBlur(cv2.resize(ndi.binary_dilation(poly(front.shape, pg)).astype(np.uint8)*255, None, fx=X2, fy=X2, interpolation=cv2.INTER_LINEAR), (0, 0), 2.5) > 127; c.I2[vw][m_] = mu_; c.valid[vw] |= poly(front.shape, pg) & c.M[vw]
        KH = Khoi((-48, c.Y(S['mat']['day'])-14, zlo), (48, top, zhi), 1.); KH.rows(c, c.body['truoc'] & ma, sideM & mb, P=2.15, thin=2.2, em=2.); [KH.cap(*q) for q in S['mat'].get('mui', [])]; cr = S['dau'].get('cat', S['mat']['co']) if dm_ else S['mat']['co']; torso[:cr] = 0; zz = [c.z('phai', q) for q in np.nonzero((sideM & mb)[:S['mat']['day']-14].any(0))[0][[0, -1]]]; c.giua = zz[0]+(zz[1]-zz[0])*S['mat'].get('ranh', .69); c.sau = zz[0]
    tz = sideM.copy()
    if 'mat' in S: # cổ áo lùi vào sau cằm, không đâm xuyên mặt
        for r in range(S['mat']['day']+4):
            q = np.nonzero((sideM & mb)[r])[0]
            if len(q): tz[r, max(0, q[-1]-7):] = 0
    if 'tru' in S.get('mat', {}): tz &= ~poly(front.shape, S['mat']['tru']) # mõm chìa ra trước: không cho ngực dày theo
    tb = {k: c.body[k].copy() for k in VIEWS}
    for p in pieces: # mảnh rời (đuôi tóc, sừng...) có hình bao riêng ở hai mặt
        a = poly(front.shape, p['xm']); b = poly(front.shape, p['zm']); mx = c.body[p.get('xv', 'truoc')] & a; torso = torso & ~poly(front.shape, [[(120,20),(228,46),(230,74),(120,74)], [(400,20),(276,46),(274,74),(400,74)]]) if name == 'yeutinh' else torso; mz = c.body['phai'] & b
        if p.get('tru', 1): torso &= ~(a if p.get('xv', 'truoc') == 'truoc' else np.zeros_like(a)); tz &= ~b
        p['_'] = (mx, mz)
    if skirt:
        legs = poly(front.shape, skirt['chan']) if 'chan' in skirt else np.zeros_like(front); r0 = skirt['tu']; up = torso.copy(); up[r0:] = 0; dn = torso & ~legs; dn[:r0-2] = 0; sz = tz.copy(); 
        if 'chanz' in skirt: sz &= ~poly(front.shape, skirt['chanz'])
        K.rows(c, up, tz); dn2 = dn.copy(); dn2[r0+22:] = 0; K.rows(c, dn2, sz, fill=True, thin=9, P=2.2)
    else: K.rows(c, torso, tz)
    for p in pieces:
        if 'z' in p: K.phong(c, p['_'][0], p['z'], p.get('k', .95), p.get('theo', 'hang'))
        else: K.rows(c, *p['_'], thin=p.get('thin', 1.3), xview=p.get('xv', 'truoc'))
    for sd in (1, -1):
        cs = np.nonzero(armM.any(0))[0]; cs = cs[cs > c.cx] if sd > 0 else cs[cs < c.cx]; K.cols(c, armM, cs.min(), cs.max(), row, t.get('z', 0), t.get('day', 24), sd)
    body = K.mesh(tris)
    if 'nan' in S: S['nan'](c, J, body)
    if 'mat' in S and not dm_: hm = KH.mesh(S['mat'].get('tris', 1500), .7, -.25); hm.kind[:] = 7; body = gop([body, hm])
    if skirt: body = gop([body, vo(c, dn, sz, r0-3, N=skirt.get('N', 96), M=skirt.get('M', 11), seed=len(name), nep=skirt.get('nep', .05), rong=skirt.get('rong', 1.))])
    W = trong_so(c, J, body.v)
    if 'mat' in S: # cả khối đầu theo xương đầu, cổ mềm
        q = body.kind == 7; k7 = sm((body.v[:, 1]-(J[3][1]-4))/14)*q; [W.__setitem__(i, np.where(q, 0, W[i])) for i in list(W)]; W[4] = np.where(q, k7, W[4]); W[3] = np.where(q, 1-k7, W[3])
    for p in pieces: # sừng, tai đi liền với đầu, không bị tay kéo theo
        if 'z' not in p and 'xuong' not in p: continue
        px_, py_ = c.px('truoc', body.v); mm = ndi.binary_dilation(p['_'][0], iterations=3)[np.clip(py_.astype(int), 0, front.shape[0]-1), np.clip(px_.astype(int), 0, front.shape[1]-1)] & (body.kind != 7)
        for i in list(W): W[i] = np.where(mm, 0, W[i])
        W[p.get('xuong', 4)] = np.where(mm, 1, W[p.get('xuong', 4)])
    if skirt: # váy treo vào các chuỗi mềm quanh hông
        n, seg = skirt.get('chuoi', 8), skirt.get('dot', 2); y1 = c.Y(r0); y0 = c.hem if c.hem > 0 else 20; y0 = skirt.get('day', y0); idx = {}
        ths = np.arange(n)/n*2*np.pi; ang = np.arctan2(body.v[:, 0], body.v[:, 2]-J[0][2]); 
        for q in range(n):
            pts = []
            for g in range(seg+1):
                yy_ = y1+(y0-y1)*g/seg; near = np.abs(body.v[:, 1]-yy_) < 14; d = np.abs((ang-ths[q]+np.pi) % (2*np.pi)-np.pi); near &= d < 2*np.pi/n; p = body.v[near] if near.any() else np.array([[np.sin(ths[q])*20, yy_, np.cos(ths[q])*20+J[0][2]]]); pts.append([p[:, 0].mean(), yy_, p[:, 2].mean()])
            soft.append(dict(cha=0, loai='vay', diem=pts, xuong=[nb_+i for i in range(seg)])); idx[q] = nb_; nb_ += seg
        inside = sm((y1+4-body.v[:, 1])/12)*(body.kind != 7)*np.where(body.kind == 5, 1, .8); armw = sum(W[i] for i in (6, 7, 8, 9, 11, 12, 13, 14)); inside *= np.where(body.kind == 5, 1, 1-np.clip(armw*3, 0, 1))
        for i in list(W): W[i] = W[i]*(1-inside)
        u = (ang/(2*np.pi)*n) % n; q0 = np.floor(u).astype(int) % n; fu = u-np.floor(u); vv = np.clip((y1-body.v[:, 1])/(y1-y0)*seg-.5, 0, seg-1); g0 = np.floor(vv).astype(int); fv = sm(vv-g0)
        for q in range(n):
            for g in range(seg): wq = np.where(q0 == q, 1-fu, np.where((q0+1) % n == q, fu, 0)); wg = np.where(g0 == g, 1-fv, np.where(g0+1 == g, fv, 0)); W[idx[q]+g] = wq*wg*inside
    for h in [] if dm_ else S.get('mem_them', []): # đuôi tóc, râu: một chuỗi mềm gắn vào xương cha
        pts = np.array([[p[0], c.Y(p[1]), p[2]] for p in h['diem']], float); seg = len(pts)-1; m = poly(front.shape, h['zm']); col = np.clip((c.zr+body.v[:, 2]).astype(int), 0, front.shape[1]-1); rw = np.clip((c.foot-body.v[:, 1]).astype(int), 0, front.shape[0]-1); sel = ndi.binary_dilation(m, iterations=3)[rw, col] & (np.abs(body.v[:, 0]-pts[:, 0].mean()) < h.get('rong', 30))
        d = pts[-1]-pts[0]; tt = np.clip(((body.v-pts[0])@d)/(d@d), 0, 1)*seg; k = sm((tt-.05)*2.5)*sel
        for i in list(W): W[i] = W[i]*(1-k)
        vv = np.clip(tt-.5, 0, seg-1); g0 = np.floor(vv).astype(int); fv = vv-g0
        for g in range(seg): W[nb_+g] = np.where(g0 == g, 1-fv, np.where(g0+1 == g, fv, 0))*k
        soft.append(dict(cha=B[h.get('cha', 'dau')], loai=h.get('loai', 'toc'), diem=pts.tolist(), xuong=[nb_+i for i in range(seg)])); nb_ += seg
    if 'ao_ru' in S: # tay áo rộng: buông xuống theo trọng lực thay vì dính cứng vào cẳng tay
        for sd, b in ((1, 'cangT'), (-1, 'cangP')):
            xo, dai = S['ao_ru']; ya = J[6][1]; bx = J[B[b]][0]; z0 = t.get('z', 0); below = sm((ya-10-body.v[:, 1])/26)*sm((np.abs(body.v[:, 0])-t['nach']+4)/14)*(body.v[:, 0]*sd > 0)*sm((t['co']-4-np.abs(body.v[:, 0]))/8)*sm((body.v[:, 1]-(ya-S['ao_dai']-6))/6)
            for i in list(W): W[i] = W[i]*(1-below)
            W[nb_] = below; soft.append(dict(cha=B[b], loai='ao', diem=[[sd*xo, ya-6, z0], [sd*xo, ya-6-dai, z0]], xuong=[nb_])); nb_ += 1
    body.weight(W); parts.append(body)
    if skirt: # chân bên trong váy
        KL = Khoi((-X*.5, -4, zlo), (X*.5, J[0][1]+6, zhi), 2.); lm = (front & poly(front.shape, skirt['chan'])) if 'chan' in skirt else None; r = skirt.get('r', (15, 11, 8))
        if lm is not None: KL.rows(c, lm, sideM & poly(front.shape, skirt['chanz']) if 'chanz' in skirt else sideM)
        for i in (15, 19): KL.cap(J[i], J[i+1], r[0], r[1]); KL.cap(J[i+1], J[i+2]+[0, 4, 0], r[1], r[2])
        lg = KL.mesh(tris*.28); w = trong_so(c, J, lg.v); tot = sum(w[i] for i in range(15, 23)); 
        for i in range(15): w[i] = w[i]*0
        w[0] = np.where(tot < .02, 1, 0)*1.; lg.weight(w); lg.kind[:] = 3; parts.append(lg)
    for cp in S.get('choang', []): # áo choàng: tấm vải mỏng treo vào vài chuỗi mềm
        v = cp.get('mat', 'sau'); m = (c.M[v] & poly(front.shape, cp['vung'])); 
        if cp.get('mau'): h = cv2.cvtColor(np.clip(c.I[v], 0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV); q = ((h[..., 0] < cp['mau'][0]) | (h[..., 0] > cp['mau'][1])) & (h[..., 1] > 90); m = ndi.binary_closing(m & q, iterations=cp.get('kin', 9)) & m
        if 'hinh' in cp: m = poly(front.shape, cp['hinh'])
        lab, k = ndi.label(m); m = lab == 1+np.argmax(np.bincount(lab.ravel())[1:]); m = ndi.binary_fill_holes(m); zl = np.array(cp['z'], float); om = cp.get('om', 10); 
        rr = {r: runs(m[r]) for r in range(m.shape[0]) if m[r].any()}; r0, r1 = min(rr), max(rr); cen = np.array([(rr[r][0][0]+rr[r][-1][1])/2 for r in range(r0, r1+1)]); hw = np.array([max(6, (rr[r][-1][1]-rr[r][0][0])/2) for r in range(r0, r1+1)]); hw = np.maximum.accumulate(ndi.gaussian_filter1d(hw, 6)); cen = ndi.gaussian_filter1d(cen, 12)
        def to3(cx_, ry, zl=zl, om=om, cp=cp, cen=cen, hw=hw, r0=r0, r1=r1, v=v):
            i = int(np.clip(ry-r0, 0, r1-r0)); k = (cx_-cen[i])/hw[i]; zz = np.interp(ry, zl[:, 0], zl[:, 1])-c.zr+(cp['nep'](k, (ry-r0)/(r1-r0)) if 'nep' in cp else 0); o_ = np.interp(ry, zl[:, 0], zl[:, 2]) if zl.shape[1] > 2 else om; return (c.x(v, cx_), c.foot-ry, zz+o_*min(abs(k), 1.15)**2)
        lt, A = tam(m, to3, cp.get('buoc', 9), cp.get('day_vai', 1.4)); n, seg = cp.get('chuoi', 3), cp.get('dot', 4); cols = A[:, 0]; I = np.clip(A[:, 1]-r0, 0, r1-r0).astype(int); u = np.clip(((cols-cen[I])/hw[I]+1)/2, 0, 1)*(n-1); vv = np.clip((A[:, 1]-cp.get('ghim', r0))/(r1-cp.get('ghim', r0)), 0, 1)*seg; W = {}; pin = 1-sm(vv*2.2); W[B[cp.get('cha', 'nguc')]] = np.tile(pin, 2)
        lt.mau = np.tile(np.stack([(cols-cen[I])/hw[I], I/(r1-r0), np.full(len(I), float(cp.get('so', 0)))], 1), (2, 1))
        q0 = np.minimum(np.floor(u).astype(int), n-2); fu = u-q0; w2 = np.clip(vv-.5, 0, seg-1); g0 = np.floor(w2).astype(int); fv = w2-g0
        for q in range(n):
            pts = []
            for g in range(seg+1): ry = cp.get('ghim', r0)+(r1-cp.get('ghim', r0))*g/seg; i = int(np.clip(ry-r0, 0, r1-r0)); pts.append(list(map(float, to3(cen[i]+hw[i]*(q/(n-1)*2-1)*.85, ry))))
            soft.append(dict(cha=B[cp.get('cha', 'nguc')], loai='choang', diem=pts, xuong=[nb_+i for i in range(seg)]))
            for g in range(seg): W[nb_+g] = np.tile(np.where(q0 == q, 1-fu, np.where(q0+1 == q, fu, 0))*np.where(g0 == g, 1-fv, np.where(g0+1 == g, fv, 0))*(1-pin), 2)
            nb_ += seg
        lt.weight(W); parts.append(lt)
    if 'long_vu' in S: # lông vai: gốc theo ngực, hai bên theo cả bắp tay
        lv = long_vu(c, J, S['long_vu']); ax = np.abs(lv.v[:, 0]); a = sm((ax-t['vai']+4)/40)*.6; lv.weight({2: 1-a, 6: a*(lv.v[:, 0] > 0), 11: a*(lv.v[:, 0] <= 0)}); parts.append(lv)
    L = gop(parts); imgs = {}
    edge = S.get('vien', 3.2)
    to = lambda m: cv2.resize(m.astype(np.uint8)*255, None, fx=X2, fy=X2, interpolation=cv2.INTER_LINEAR) > 127
    for k in VIEWS:
        dm = to(poly(front.shape, S['mat'][k])) if 'mat' in S and k in S['mat'] and S['mat'].get('loc', True) else None
        im, ok = sach(c.I2[k], to(c.valid[k]), edge*X2, dau=dm, da=S.get('mat', {}).get('da')); ok = ok[::X2, ::X2]
        raw = c.M[k].copy(); raw &= ~(poly(front.shape, S['chan_mo']) if 'chan_mo' in S and k == 'truoc' else np.zeros_like(raw)); imgs[k] = (im, ok, raw.astype(np.float32))
        if any(cp.get('mat', 'sau') == k for cp in S.get('choang', [])): # mặt vải lấy tranh nguyên, chỉ bỏ nét viền
            im2, _ = sach(c.I2[k], to(c.M[k]), 2.2*X2); imgs['vai'] = im2
    if 'vai' in imgs: # hai lớp: thân dùng ảnh đã bỏ áo choàng, vải dùng ảnh gốc
        imgs['sau'] = (imgs['sau'][0], imgs['sau'][1], imgs['sau'][2], imgs['vai'])
    L, tex = to_mau(c, L, size, imgs); q = L.kind == 7
    if q.any(): lo, hi = L.v[q].min(0), L.v[q].max(0); m = L.v[q]-(lo+hi)/2; m /= (hi-lo)/2; m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-6); m = L.n[q]*.3+m*.7; L.n[q] = m/np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-6) # khối đầu ăn sáng như quả cầu, mặt sạch bóng lem
    if dm_: nb_ = gan_dau(c, name, J, nb_, soft)
    return c, J, L, tex, soft, nb_

def lam_canh(c, J, S, tris, size):
    """Con bay: thân là khối, cánh là tấm màng treo vào xương tay."""
    J[2][2], J[3][2], J[4][2], J[1][2], J[0][2] = 0, 14, 24, -18, -32; J[5:15, 2] = -8; H, W = c.M['truoc'].shape; K = Khoi((-70, -6, -80), (70, 260, 100), 2.); bx = c.M['truoc'] & poly((H, W), S['than_x']); K.rows(c, bx, c.body['phai'], P=2.1)
    for p in S['mieng']: K.rows(c, c.M['truoc'] & poly((H, W), p['xm']), poly((H, W), p['zm']), thin=p['thin'])
    b = K.mesh(tris); x, y, z = b.v.T; hd = sm((z-6)/20)*sm((y-(c.Y(225)))/20); hd = np.maximum(hd, sm((y-c.Y(150))/10)); ft = sm((c.Y(284)-y)/8)*(1-hd); lo = sm((c.Y(222)-y)/40)*(1-hd)*(1-ft); W_ = {4: hd, 2: 1-hd-ft-lo, 0: lo, 16: ft*(x > 0), 20: ft*(x <= 0)}; b.weight(W_); parts = [b]; t = S['tay']
    for pl, sd in zip(S['canh_x'], (-1, 1)):
        m = c.M['truoc'] & poly((H, W), pl); lab, k = ndi.label(m); m = lab == 1+np.argmax(np.bincount(lab.ravel())[1:]); w, A = tam(m, lambda cx_, ry: (c.x('truoc', cx_), c.foot-ry, -8-.10*max(0, abs(c.x('truoc', cx_))-50)), 13, 1.6, 1.4); ax = np.abs(w.v[:, 0]); a, e, h = sm((ax-26)/26), sm((ax-(t['khuyu']-16))/32), sm((ax-(t['co']-14))/28); i = 5 if sd > 0 else 10; w.weight({2: 1-a, i+1: a*(1-e), i+2: a*e*(1-h), i+3: a*e*h}); w.kind[:] = 4; parts.append(w)
    L = gop(parts); imgs = {}
    to = lambda m: cv2.resize(m.astype(np.uint8)*255, None, fx=X2, fy=X2, interpolation=cv2.INTER_LINEAR) > 127
    for k in VIEWS: im, ok = sach(c.I2[k], to(c.valid[k]), 3*X2); ok = ok[::X2, ::X2]; imgs[k] = (im, ok, c.M[k].astype(np.float32))
    L, tex = to_mau(c, L, size, imgs); return c, J, L, tex, [], len(BONES)

def ve_ma(H, W, parts):
    im = np.full((H*4, W*4, 3), 30, np.uint8); m = np.zeros((H*4, W*4), np.uint8)
    for pts, col in parts: q = [np.round(np.array(pts, float)*4).astype(np.int32)]; cv2.fillPoly(im, q, col, cv2.LINE_AA); cv2.fillPoly(m, q, 255)
    return cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA), (cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA) > 100).astype(np.uint8)
def hao_quang():
    """Vòng mặt trời vỡ: bảy mảnh lớn, khe hở không đều, mỗi mảnh có tia nhọn."""
    g = lambda a, r: (60+np.sin(a)*r, 60-np.cos(a)*r); P = []; m = [(-150, -112, 0), (-104, -62, 1), (-54, -16, 1), (-9, 29, 2), (37, 72, 1), (80, 116, 1), (123, 148, 0)]
    for a0, a1, to in m:
        a0, a1 = np.radians([a0, a1]); t = np.linspace(a0, a1, 9); mid = (a0+a1)/2; w = (a1-a0)/2; r0, r1 = 37, 45
        P.append(([g(a, r1) for a in t]+[g(a, r0) for a in t[::-1]], (46, 96, 150))); P.append(([g(mid-w*.62, r1-1), g(mid, r1+[7, 10, 14][to]), g(mid+w*.62, r1-1)], (46, 96, 150)))
        P.append(([g(a, r1-1.6) for a in t[1:-1]]+[g(a, r0+3.4) for a in t[1:-1][::-1]], (96, 190, 246))); P.append(([g(mid-w*.36, r1), g(mid, r1+[4, 7, 10.5][to]), g(mid+w*.36, r1)], (150, 222, 255)))
    return ve_ma(120, 120, P)
def kich():
    return ve_ma(490, 120, [([(56.6,470),(63.4,470),(63.4,84),(56.6,84)], (52,62,84)), ([(60.6,470),(62.4,470),(62.4,84),(60.6,84)], (80,96,124)), ([(54,476),(66,476),(65,452),(55,452)], (86,120,150)), ([(53,104),(67,104),(66,82),(54,82)], (86,120,150)), ([(60,12),(74,58),(69,86),(51,86),(46,58)], (120,104,92)), ([(60,12),(74,58),(69,86),(60,86)], (196,182,168)), ([(60,14),(61.5,86),(58.5,86)], (60,50,44)), ([(68,98),(88,78),(84,106),(68,112)], (150,134,120)), ([(52,98),(32,78),(36,106),(52,112)], (104,90,80))])
def kiem_gi():
    return ve_ma(262, 80, [([(37,250),(43,250),(43,212),(37,212)], (40,56,80)), ([(35,256),(45,256),(45,247),(35,247)], (70,96,120)), ([(24,212),(56,212),(56,203),(24,203)], (60,84,108)), ([(33,204),(47,204),(48,120),(46,60),(40,10),(33,64),(35,90),(32,130)], (98,106,120)), ([(40,204),(47,204),(48,120),(46,60),(40,10)], (150,158,168)), ([(33,170),(41,164),(38,140),(32,150)], (50,82,128)), ([(41,110),(47,104),(46,84),(42,92)], (50,82,128))])
def kiem_kael():
    """Kiếm một tay của Kael: chuôi đen, cán bịt vàng, chắn tay hình chuông vàng như tranh gốc; lưỡi thép lạnh hai mặt phẳng sáng tối, vệt sáng sắc dọc cạnh."""
    t = np.linspace(0, 2*np.pi, 20); dia = lambda x, y, r: [(x+r*np.sin(a), y+r*np.cos(a)) for a in t]; vang, toi, sang, muc = (62, 156, 226), (36, 88, 148), (150, 226, 255), (32, 20, 30)
    return ve_ma(310, 80, [(dia(40, 292, 6.6), vang), (dia(42, 294, 4.2), toi), (dia(38, 290, 2.2), sang), ([(35.6,286),(44.4,286),(43.8,252),(36.2,252)], muc)]+[([(35.8,y+5),(44.2,y),(44.2,y+2.4),(35.8,y+7.4)], (62,46,66)) for y in (255,264,273)]+[([(35,287),(45,287),(45,283),(35,283)], vang),
         ([(33.1,42),(40,8),(40,236),(33.1,236)], (232,214,196)), ([(46.9,42),(40,8),(40,236),(46.9,236)], (140,108,84)), ([(33.1,42),(40,8),(35.2,44),(35.2,236),(33.1,236)], (255,252,246)), ([(45.6,44),(46.9,42),(46.9,236),(45.6,236)], (176,146,120)),
         ([(34,254),(46,254),(48.5,243),(58,230),(22,230),(31.5,243)], vang), ([(41,254),(46,254),(48.5,243),(58,230),(45,230)], toi), ([(34.4,253),(37,253),(35,243),(28,231.5),(25,231.5),(32.4,243)], sang), ([(21,233),(59,233),(59,226),(21,226)], toi), ([(22,231.4),(58,231.4),(58,228.6),(22,228.6)], sang)])
def luoi_hai():
    """Lưỡi hái vẽ bằng code: cán gỗ xương, lưỡi cong ánh ngọc."""
    H, W = 320, 300; im = np.full((H*4, W*4, 3), 30, np.uint8); m = np.zeros((H*4, W*4), np.uint8); q = lambda pts: [np.round(np.array(pts)*4).astype(np.int32)]
    def f(pts, col): cv2.fillPoly(im, q(pts), col, cv2.LINE_AA); cv2.fillPoly(m, q(pts), 255)
    y = np.linspace(300, 22, 40); w = 3.4+.9*np.sin(y*.21); f(np.r_[np.c_[150-w, y], np.c_[150+w, y][::-1]], (58, 44, 46)); f([(150.6, 300), (152.4, 300), (152.4, 22), (150.6, 22)], (96, 78, 80))
    for r in (286, 210, 196, 120, 106, 60): f([(145, r-4), (155, r-4), (155, r+4), (145, r+4)], (70, 92, 104))
    t = np.linspace(0, 1, 40); o = np.c_[158-118*t**1.05, 30-14*np.sin(t*2.6)+92*t**2.1]; i = np.c_[158-118*t**1.05, 30-14*np.sin(t*2.6)+92*t**2.1+34*(1-t)**.8]; f(np.r_[o, i[::-1]], (88, 70, 66)); mid = o*.45+i*.55; f(np.r_[mid, i[::-1]], (176, 210, 150)); f(np.r_[o*.12+i*.88, i[::-1]], (225, 255, 214)); f([(140, 18), (164, 14), (172, 30), (164, 66), (143, 62)], (62, 48, 52)); f([(149, 32), (157, 38), (150, 48), (145, 39)], (170, 255, 120))
    return cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA), (cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA) > 100).astype(np.uint8)

def vu_khi(c, p, size):
    """Vũ khí cầm tay: cắt từ tranh, dựng thành khối, trục dọc theo +y, gốc ở chỗ nắm."""
    if 've' in p: return_ = globals()[p['ve']](); c = type('V', (), dict(V={'truoc': return_}))()
    v = p.get('mat', 'truoc'); a, b = np.array(p['truc'], float); d = b-a; L = np.linalg.norm(d); W = p['rong']; H = int(L+16); wd = int(W*2+16); ex = d/L; ey = np.array([-ex[1], ex[0]]); M = np.array([[ey[0], -ex[0]], [ey[1], -ex[1]]]) # cột ảnh -> gốc
    o = b+ex*8-ey*wd/2; A = np.array([[ey[0], -ex[0], o[0]], [ey[1], -ex[1], o[1]]]); fl = cv2.WARP_INVERSE_MAP | cv2.INTER_CUBIC; im = cv2.warpAffine(c.V[v][0], A, (wd, H), flags=fl, borderMode=cv2.BORDER_REPLICATE).astype(np.float32); m0 = c.V[v][1].astype(np.float32)*(poly(c.V[v][1].shape, p['vung']) if 'vung' in p else 1); m = cv2.warpAffine(m0, A, (wd, H), flags=cv2.WARP_INVERSE_MAP | cv2.INTER_LINEAR) > .5
    lab, k = ndi.label(m); m = m > 0 if p.get('nhieu') else lab == 1+np.argmax(np.bincount(lab.ravel())[1:]); ok = m.copy(); im, _ = sach(im, ok, 1.6)
    prof = np.array(p['day'], float); lim = p.get('toida', 99)
    if p.get('khoi'): # hình nhiều nhánh (nỏ): dựng bằng khối
        h = p.get('h', 1.); K = Khoi((-wd/2, -4, -W-4), (wd/2, H+4, W+4), h); R = 6; X0 = np.zeros((H, R)); X1 = np.zeros((H, R)); Z0 = np.zeros((H, R)); Z1 = np.zeros((H, R))
        for r in range(H):
            t = 1-(r-8)/L
            for i, (q0, q1) in enumerate(sorted(runs(m[r]), key=lambda q: q[0]-q[1])[:R]): X0[r, i], X1[r, i] = q0-wd/2, q1-wd/2; w = min(max(1.4, (q1-q0)/2*np.interp(t, prof[:, 0], prof[:, 1])), lim); Z0[r, i], Z1[r, i] = -w, w
        o_ = slice(None, None, -1); _rows(K.F, *K.lo, K.h, H-np.arange(H)[o_]-.5, X0[o_].copy(), X1[o_].copy(), Z0[o_].copy(), Z1[o_].copy(), p.get('P', 1.6)); g = K.mesh(p.get('tris', 700), .6, -.2)
    else: # lưỡi, cán: vòng khép dọc trục, mép sắc
        rs = [r for r in range(H) if m[r].any()]; ext = np.array([(runs(m[r], 30)[0][0]-wd/2, runs(m[r], 30)[-1][1]-wd/2) for r in rs]); keep = cv2.approxPolyDP(np.stack([np.array(rs), ext[:, 1]-ext[:, 0]], 1).astype(np.float32)[:, None], .9, False)[:, 0, 0].astype(int); ks = []
        for a_, b_ in zip(keep, keep[1:]): q = max(1, int(np.ceil((b_-a_)/14))); ks += [int(a_+(b_-a_)*i/q) for i in range(q)]
        ks.append(keep[-1]); n = 10; V, F = [], []; pw = 1/p.get('P', 1.5)
        for i, r in enumerate(ks):
            e0, e1 = ext[r-rs[0]]; c0, a_ = (e0+e1)/2, max(.8, (e1-e0)/2); t = 1-(r-8)/L; b_ = min(max(.7, a_*np.interp(t, prof[:, 0], prof[:, 1])), lim)
            for j in range(n): th = j/n*2*np.pi; cs, sn = np.cos(th), np.sin(th); V.append((c0+a_*np.sign(cs)*abs(cs)**(2*pw), H-r-.5, b_*np.sign(sn)*abs(sn)**(2*pw)))
            if i: F += [t_ for j in range(n) for t_ in (((i-1)*n+j, i*n+j, (i-1)*n+(j+1) % n), ((i-1)*n+(j+1) % n, i*n+j, i*n+(j+1) % n))]
        k_ = len(V); V += [np.mean(V[:n], 0)+[0, .5, 0], np.mean(V[k_-n:k_], 0)-[0, .5, 0]]; F += [(k_, j, (j+1) % n) for j in range(n)]+[(k_+1, k_-n+(j+1) % n, k_-n+j) for j in range(n)]; V = np.array(V, float); F = np.array(F); fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])
        if (fn[:k_]*(V[F[:k_, 0]]*[1, 0, 1])).sum() < 0: F = F[:, ::-1]; fn = -fn
        nn = np.zeros_like(V); [np.add.at(nn, F[:, q], fn) for q in range(3)]; g = Luoi(V, nn/np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-6), F)
    uv = np.stack([(g.v[:, 0]+wd/2)/wd, 1-g.v[:, 1]/H], 1)
    # gốc ảnh hàng H -> y=0 là đầu 'truc[0]'; dời về chỗ nắm
    g.v[:, 1] -= 8+L*p['nam']; return g, uv, im

def xuat(name, S, tris=4200, size=1024, cao=1.8):
    c, J, L, tex, soft, nb_ = S['lam'](name, S, tris, size) if 'lam' in S else lam(name, S, tris, size); k = cao/c.Y(S.get('dinh', c.top)); V, N, O, UV, F, BI, BW = L.v, L.n, L.o, L.uv.copy(), L.f, L.bi, L.bw; tex[..., 3] = chat_lieu(tex, name) if getattr(L, 'chat', None) is None else L.chat; img = tex; H, W = tex.shape[:2]; info = {}
    for l2, uv, im in c.dau or []: # ảnh đầu nối xuống dưới ảnh thân
        f_ = min(1., W/im.shape[1]); im = cv2.resize(im.astype(np.float32), (int(im.shape[1]*f_), int(im.shape[0]*f_)), interpolation=cv2.INTER_AREA) if f_ < 1 else im; h, w = im.shape[:2]; strip = np.zeros((h, W, 4), np.uint8); strip[..., 3] = 255; strip[:, :w, :3] = im[..., :3]; strip[:, :w, 3] = im[..., 3] if im.shape[2] > 3 else 255; strip[:, w:, :3] = 24; H0 = img.shape[0]; UV[:, 1] *= H0/(H0+h); img = np.vstack([img, strip]); UV = np.vstack([UV, np.stack([uv[:, 0]*w/W, (H0+uv[:, 1]*h)/(H0+h)], 1)]); F = np.vstack([F, l2.f+len(V)]); V = np.vstack([V, l2.v]); N = np.vstack([N, l2.n]); O = np.vstack([O, l2.o]); BI = np.vstack([BI, l2.bi]); BW = np.vstack([BW, l2.bw])
    for p in S.get('vukhi', []):
        g, uv, im = vu_khi(c, p, size); h, w = im.shape[:2]; f = min(1., W/w); im = cv2.resize(im, (int(w*f), int(h*f)), interpolation=cv2.INTER_AREA) if f < 1 else im
        if h > w and h*1. > 200: im = cv2.rotate(im, cv2.ROTATE_90_CLOCKWISE); uv = np.stack([1-uv[:, 1], uv[:, 0]], 1)
        h, w = im.shape[:2]; h2 = h+6; strip = np.zeros((h2, W, 4), np.uint8); strip[..., 3] = 255; strip[3:3+h, :w, :3] = np.clip(im, 0, 255); strip[..., 3] = KIM if p.get('kim', True) else VAI; strip[3:3+h, w:, :3] = strip[3:3+h, w-1:w, :3]; H0 = img.shape[0]; UV[:, 1] *= H0/(H0+h2); img = np.vstack([img, strip]); uv = np.stack([uv[:, 0]*w/W, (H0+3+uv[:, 1]*h)/(H0+h2)], 1)
        b = B[p.get('xuong', 'banP')]; s = p.get('phong', 1.); R = np.array(p.get('xoay', [[1, 0, 0], [0, 0, 1], [0, 1, 0]]), float).T; at = np.array([J[b][0]+(-1 if 'P' in p.get('xuong', 'banP') else 1)*p.get('ra', 13), J[b][1]-p.get('xuongduoi', 4), J[b][2]]) if 'dat' not in p else np.array(p['dat'], float)
        v = g.v*s@R.T+at; n = g.n@R.T; sg = np.linalg.det(R) < 0; F = np.vstack([F, (g.f[:, ::-1] if sg else g.f)+len(V)]); V = np.vstack([V, v]); N = np.vstack([N, n]); O = np.vstack([O, n]); UV = np.vstack([UV, uv]); BI = np.vstack([BI, np.tile([b, 0, 0, 0], (len(v), 1))]); BW = np.vstack([BW, np.tile([1., 0, 0, 0], (len(v), 1))]); info[p.get('ten', 'vukhi')] = dict(nam=(at*k).tolist(), mui=((R@np.array([0, (1-p['nam'])*np.linalg.norm(np.subtract(*p['truc'])), 0])*s+at)*k).tolist(), xuong=b)
    if len(V) > 65000: raise SystemExit('quá nhiều đỉnh')
    OUT.mkdir(parents=True, exist_ok=True); q = np.abs(V*k).max()/32000; bw = np.round(BW*255).astype(int); bw[:, 0] += 255-bw.sum(1)
    rec = np.zeros(len(V), dtype=[('p', '<i2', 4), ('n', 'i1', 4), ('o', 'i1', 4), ('t', '<u2', 2), ('b', 'u1', 4), ('w', 'u1', 4)]); rec['p'][:, :3] = np.round(V*k/q); rec['n'][:, :3] = np.round(N*127); on = O/np.maximum(np.linalg.norm(O, axis=1, keepdims=True), 1e-6); rec['o'][:, :3] = np.round(on*127); rec['t'] = np.round(np.clip(UV, 0, 1)*65535); rec['b'] = BI; rec['w'] = bw
    # lưới thưa chỉ để đổ bóng: ít đỉnh hơn hẳn, dùng lại đỉnh có sẵn
    _, u, inv = np.unique(np.round(V, 2), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); fw = inv[F]; fw = fw[(fw[:, 0] != fw[:, 1]) & (fw[:, 1] != fw[:, 2]) & (fw[:, 0] != fw[:, 2])]; sv, sf = fast_simplification.simplify(V[u].astype(np.float32), fw.astype(np.int32), target_count=max(420, len(F)//6), agg=8); sf = u[cKDTree(V[u]).query(sv)[1]][sf]; sf = sf[(sf[:, 0] != sf[:, 1]) & (sf[:, 1] != sf[:, 2]) & (sf[:, 0] != sf[:, 2])]
    vf = np.zeros((0, 3), int)
    if name not in N6: # quái và trùm: nét viền dùng lưới thưa hơn, nhìn không khác mà nhẹ hơn hẳn khi đông
        sv, sf2 = fast_simplification.simplify(V[u].astype(np.float32), fw.astype(np.int32), target_count=int(len(F)*.4), agg=5); vf = u[cKDTree(V[u]).query(sv)[1]][sf2]; vf = vf[(vf[:, 0] != vf[:, 1]) & (vf[:, 1] != vf[:, 2]) & (vf[:, 0] != vf[:, 2])]
    head = json.dumps(dict(ten=name, dinh=len(V), chiso=F.size, bong=sf.size, vien=vf.size, q=q, cao=cao, xuong=nb_, khop=np.round(J*k, 4).tolist(), mem=[dict(s, diem=np.round(np.array(s['diem'])*k, 4).tolist()) for s in soft], vukhi=info, cat=False, haimat=bool(S.get('vay') or S.get('long_vu') or S.get('haimat')), **({'cha': S['cha']} if 'cha' in S else {}), **({'gio': S['gio']} if 'gio' in S else {})), ensure_ascii=False).encode(); head += b' '*((-len(head)-4) % 4)
    (OUT/f'{name}.bin').write_bytes(len(head).to_bytes(4, 'little')+head+rec.tobytes()+F.astype('<u2').tobytes()+sf.astype('<u2').tobytes()+vf.astype('<u2').tobytes()); cv2.imwrite(str(OUT/f'{name}.webp'), img, [cv2.IMWRITE_WEBP_QUALITY, 90]); print(name, 'đỉnh', len(V), 'tam giác', len(F), 'xương', nb_, 'ảnh', img.shape, (OUT/f'{name}.webp').stat().st_size//1024, 'KB')

if __name__ == '__main__':
    from thongso import TS
    from vat import TV; TS.update(TV)
    import time
    for n in sys.argv[1:] or TS: t = time.time(); S = TS[n]; xuat(n, S, S.get('tris', 4200), S.get('co', 1024), S.get('cao', 1.8)); print('  %.1f giây' % (time.time()-t))
