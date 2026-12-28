# Lấy khung đầu từ MakeHuman (tài nguyên CC0) và nắn theo từng nhân vật, ghi gọn vào nguon/dau-nguoi.npz.
# Chỉ cần chạy lại khi đổi mục 'khung' trong dau6.py:
#   git clone --depth 1 https://github.com/makehumancommunity/makehuman && python lay_khung.py <thư mục>/makehuman/data
import sys, numpy as np
from dau import NGUON, _khung, _ras, cau, phap
from dau6 import N6
D = sys.argv[1]+'/'
def obj():
    V, G, g = [], {}, None
    for l in open(D+'3dobjs/base.obj'):
        t = l.split()
        if not t: continue
        if t[0] == 'v': V.append(list(map(float, t[1:4])))
        elif t[0] == 'g': g = t[1]; G.setdefault(g, [])
        elif t[0] == 'f': q = [int(x.split('/')[0])-1 for x in t[1:]]; G[g] += [(q[0], q[i], q[i+1]) for i in range(1, len(q)-1)]
    return np.array(V), {k: np.array(v) for k, v in G.items() if v}
def tg(n):
    d = np.zeros((19158, 3))
    for l in open(D+'targets/'+n+'.target'):
        t = l.split()
        if len(t) == 4 and t[0] != '#': d[int(t[0])] = list(map(float, t[1:]))
    return d
B0, G = obj(); out = {}
for name, C in N6.items():
    if 'khung' not in C(): continue
    gioi, tuoi, co, can, chung, them = C()['khung']; V = B0+tg(f'macrodetails/universal-{gioi}-{tuoi}-{co}-{can}')
    for r, w in chung.items(): V = V+w*tg(f'macrodetails/{r}-{gioi}-{tuoi}')
    for k, w in them.items():
        for s in (('l-', 'r-') if '/*' in k else ('',)): V = V+w*tg(k.replace('*', s))
    f = G['body']; top = V[np.unique(f), 1].max(); h = f[(V[f][:, :, 1] > top-4.2).all(1)]; eye = [G['helper-l-eye'], G['helper-r-eye']]; mid = np.abs(V[:, 0]) < .12; u = np.unique(h); Ez = V[np.unique(eye[0])].mean(0)
    q = u[mid[u] & (V[u, 1] < Ez[1]-.5)]; ys = np.linspace(Ez[1]-.8, Ez[1]-2.2, 60); pr = np.array([V[q][np.abs(V[q, 1]-y) < .06][:, 2].max() if (np.abs(V[q, 1]-y) < .06).any() else -9 for y in ys]); dd = pr[:-1]-pr[1:]; chin = ys[np.argmax(dd > .12) if (dd > .12).any() else np.argmax(dd)]
    k = 1/(top-chin); sk = (V[u, 2].max()+V[u][V[u, 1] > Ez[1], 2].min())/2; W = (V-np.array([0, chin, sk]))*k; h = h[(W[h][:, :, 1] > -.34).all(1)]; co_ = u[(np.abs(W[u, 1]+.12) < .03) & (np.abs(W[u, 0]) < .3)]; zc = np.median(W[co_, 2]); r = .235 if gioi == 'male' else .19; xa = np.hypot(W[:, 0], W[:, 2]-zc); h = h[~((W[h][:, :, 1] < -.03) & (xa[h] > r)).any(1)]
    al = np.vstack([h]+eye); c = W[np.unique(al)].mean(0); see = np.zeros(len(al), bool) # bỏ mặt lưới không ai nhìn thấy
    for d in cau(90): a, b = _khung(d); ID, _ = _ras(np.stack([350+(W-c)@a*380, 350+(W-c)@b*380], 1), W@d, al, 700, 700); see[np.unique(ID[ID >= 0])] = True
    h = h[see[:len(h)]]; eye = [e[(W[e][:, :, 2] > W[np.unique(e)][:, 2].mean()-.01).all(1)] for e in eye]; wm = [np.linalg.norm(tg('mouth/mouth-%slip-volume-incr' % t), axis=1) for t in ('upper', 'lower')]; wm = np.stack([w/w.max() for w in wm], 1)
    us = np.unique(np.vstack([h]+eye)); mp = np.full(len(W), -1); mp[us] = np.arange(len(us)); out.update({name+'_v': W[us].astype(np.float32), name+'_h': mp[h].astype(np.uint16), name+'_e0': mp[eye[0]].astype(np.uint16), name+'_e1': mp[eye[1]].astype(np.uint16), name+'_m': wm[us].astype(np.float32)}); print(name, len(us), len(h))
np.savez_compressed(NGUON/'dau-nguoi.npz', **out)
