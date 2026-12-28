# Rút động tác người thật (Quaternius Universal Animation Library 1+2, CC0) thành góc xoay của 23 xương, 30 hình/giây.
import json, struct, sys, numpy as np
from pathlib import Path
from scipy.spatial.transform import Rotation as Ro, Slerp
from dung import BONES
SRC = Path(__file__).resolve().parents[1]/'nguon'; OUT = Path(__file__).resolve().parents[2]/'public'/'nv'
MAP = ['pelvis','spine_01','spine_03','neck_01','Head','clavicle_l','upperarm_l','lowerarm_l','hand_l','middle_01_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','middle_01_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r']
CLIPS = json.loads((Path(__file__).parent/'dongtac.json').read_text())
class G:
    def __init__(s, p):
        b = p.read_bytes(); l = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20+l]); s.bin = b[28+l:]; s.n = s.j['nodes']; s.idx = {x.get('name'): i for i, x in enumerate(s.n)}; s.par = {c: i for i, x in enumerate(s.n) for c in x.get('children', [])}; s.an = {a['name']: a for a in s.j['animations']}
    def acc(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0)+a.get('byteOffset', 0); k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; assert a['componentType'] == 5126; return np.frombuffer(s.bin, '<f4', a['count']*k, o).reshape(-1, k).astype(float)
    def pose(s, name, ts):
        """Góc xoay toàn cục và vị trí từng xương tại các thời điểm ts."""
        ch = {}
        for c in s.an[name]['channels']: q = s.an[name]['samplers'][c['sampler']]; ch[(c['target']['node'], c['target']['path'])] = (s.acc(q['input'])[:, 0], s.acc(q['output']))
        R, T = {}, {}
        def go(i):
            if i in R: return
            n = s.n[i]; k = ch.get((i, 'rotation')); t = ch.get((i, 'translation')); r = Ro.from_quat(np.tile(n.get('rotation', [0, 0, 0, 1]), (len(ts), 1))) if k is None else (Slerp(k[0], Ro.from_quat(k[1]))(np.clip(ts, k[0][0], k[0][-1])) if len(k[0]) > 1 else Ro.from_quat(np.tile(k[1][0], (len(ts), 1))))
            tr = np.tile(n.get('translation', [0, 0, 0]), (len(ts), 1)).astype(float) if t is None else np.stack([np.interp(ts, t[0], t[1][:, d]) for d in range(3)], 1)
            if i in s.par: p = s.par[i]; go(p); R[i] = R[p]*r; T[i] = T[p]+R[p].apply(tr)
            else: R[i], T[i] = r, tr
        for m in MAP: go(s.idx[m])
        return [R[s.idx[m]] for m in MAP], [T[s.idx[m]] for m in MAP]
    def dur(s, name): return max(s.acc(q['input'])[-1, 0] for q in s.an[name]['samplers'])
g = {1: G(SRC/'UAL1.glb'), 2: G(SRC/'UAL2.glb')}; blob = b''; meta = {}
rest = {}
for k in g: R, T = g[k].pose('A_TPose', np.array([0.])); rest[k] = (R, T)
R0, T0 = rest[1]; dirs = {}
child = {6: 7, 7: 8, 8: 9, 11: 12, 12: 13, 13: 14, 15: 16, 16: 17, 17: 18, 19: 20, 20: 21, 21: 22, 0: 1, 1: 2, 2: 3, 3: 4}
for a, b in child.items(): d = T0[b][0]-T0[a][0]; dirs[a] = (d/np.linalg.norm(d)).round(4).tolist()
print('chan dai', T0[0][0], 'tay T', dirs[6], dirs[7], 'dui', dirs[15], dirs[16], 'chan', dirs[17])
for out, c in CLIPS.items():
    k, name = c['tu']; dur = g[k].dur(name); a, b = c.get('cat', [0, dur]); b = min(b, dur); fps = 30; n = max(2, int(round((b-a)*fps))); loop = c.get('lap', False); ts = a+np.arange(n+(0 if loop else 1))*(b-a)/n; R, T = g[k].pose(name, ts); R_, T_ = rest[k]
    Q = np.stack([(R[i]*R_[i][0].inv()).as_quat() for i in range(23)], 1); p = (T[0]-T_[0])/T_[0][0][1]
    if not loop or c.get('ghim'): p[:, 0] -= p[0, 0]; p[:, 2] -= p[0, 2]
    blob_ = np.round(Q*32767).astype('<i2').tobytes()+np.round(p*8000).astype('<i2').tobytes(); meta[out] = dict(o=len(blob), n=len(ts), t=(b-a), lap=loop); blob += blob_; blob += b'\0'*((-len(blob)) % 4); print(out, name, 'dài %.2f' % dur, len(ts))
h = json.dumps(dict(huong=dirs, clip=meta)).encode(); h += b' '*((-len(h)-4) % 4); (OUT/'dong-tac.bin').write_bytes(len(h).to_bytes(4, 'little')+h+blob); print((len(h)+len(blob))//1024, 'KB')
