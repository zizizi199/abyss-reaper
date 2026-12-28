# Dáng nghỉ riêng của Kael: đứng dồn 65% trọng lượng lên chân phải, chân trái bước trước, hông và vai nghiêng ngược nhau, thân trên xoay.
# Đọc động tác gốc trong dong-tac.bin, tính chân bằng hai đoạn xương cho bàn chân đứng yên trên sân, rồi ghi thêm clip 'dung_kael'. Chạy sau dongtac.py và nhanvat.py.
import json, numpy as np
from pathlib import Path
from scipy.spatial.transform import Rotation as Ro
OUT = Path(__file__).resolve().parents[2]/'public'/'nv'
b = (OUT/'dong-tac.bin').read_bytes(); l = int.from_bytes(b[:4], 'little'); H = json.loads(b[4:4+l]); blob = b[4+l:]; H['clip'].pop('dung_kael', None); het = max(c['o']+c['n']*(23*8+6) for c in H['clip'].values()); het += -het % 4; blob = blob[:het]
k = (OUT/'kael.bin').read_bytes(); lk = int.from_bytes(k[:4], 'little'); J = np.array(json.loads(k[4:4+lk])['khop']); huong = {int(a): np.array(v, float) for a, v in H['huong'].items()}
CHA = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 8, 2, 10, 11, 12, 13, 0, 15, 16, 17, 0, 19, 20, 21]; CON = {6: 7, 7: 8, 8: 9, 11: 12, 12: 13, 13: 14, 15: 16, 16: 17, 19: 20, 20: 21}
R = lambda x=0, y=0, z=0: Ro.from_euler('YXZ', [y, x, z], degrees=True) # xoay ngang, cúi, nghiêng
def khung(d, h): # khung vuông góc: trục 0 = hướng xương, trục 1 = bản lề
    d = d/np.linalg.norm(d); h = h-d*(h@d); h = h/np.linalg.norm(h); return np.stack([d, h, np.cross(d, h)], 1)
def huong_xuong(i, d, h, h0=(1, 0, 0)): return Ro.from_matrix(khung(d, np.array(h, float))@khung(huong[i], np.array(h0, float)).T)
def tu(a, b): c = np.cross(a, b); return Ro.from_quat(np.r_[c, 1+a@b])
AL = [Ro.identity()]*23
for i, c in CON.items(): d = J[c]-J[i]; AL[i] = tu(d/np.linalg.norm(d), huong[i])
L = lambda a, c: np.linalg.norm(J[c]-J[a]); dai = L(15, 16)+L(16, 17); hong = J[0][1]+dai-(J[15][1]-J[17][1]); n, T = 48, 3.4; Wq, Pp = [], []
def tinh(W, P): # vị trí khớp, đúng cách game tính
    pos = np.zeros((23, 3)); f = [W[i]*AL[i] for i in range(23)]; pos[0] = [P[0]*J[0][1], hong+P[1]*J[0][1], P[2]*J[0][1]]
    for i in range(1, 23): pos[i] = pos[CHA[i]]+f[CHA[i]].apply(J[i]-J[CHA[i]])
    return pos
s = J[0][1]; mat = J[17][1] # cổ chân cách đất
CHAN = {15: (np.array([.178, mat+.002, .175]), 26), 19: (np.array([-.092, mat, -.08]), -20)} # chân trái trước, chân phải trụ: vị trí cổ chân, góc mở mũi chân
tam = lambda t: CHAN[19][0][0]*.65+CHAN[15][0][0]*.35
for q in range(n):
    a = q/n*2*np.pi; th, lac = np.sin(a), np.sin(a+1.1) # nhịp thở, nhịp đung đưa rất nhẹ
    P = np.array([(tam(0)+.004*lac)/s, (-.0185-.003*th)/s, (CHAN[19][0][2]*.65+CHAN[15][0][2]*.35-.015)/s]); W = [Ro.identity()]*23
    W[0] = R(3, -7, -6.5+.4*lac); W[1] = R(-4-.6*th, -1, 1.); W[2] = R(5-1.4*th, 6, 5.2-.4*lac); W[3] = R(9, 3, 1); W[4] = R(7+.5*th, 0, -1.5+.5*lac) # hông, lưng, ngực, cổ, đầu
    W[5] = W[2]*R(0, 0, 3+1.2*th); W[10] = W[2]*R(0, 0, 4.5-1.*th) # vai trái cao, vai kiếm hạ
    # tay: hướng cánh tay và cẳng tay trong hệ ngực, khuỷu hơi gập
    for i, x, na, ra, tr, ga in ((6, 1, 15, 0, -9, 34), (11, -1, 16, 0, -5, 26)):
        na += .6*th; d = np.array([x*np.sin(np.radians(na)), -np.cos(np.radians(na)), np.sin(np.radians(tr))]); d = W[2].apply(d); e = np.array([x*.10, -np.cos(np.radians(ga)), np.sin(np.radians(ga+tr))]); e = Ro.from_euler('y', (-18 if x > 0 else -10), degrees=True).apply(e); e = W[2].apply(e)
        h = np.cross(d, e); h /= np.linalg.norm(h); W[i] = huong_xuong(i, d, h, np.cross(huong[i], [0, 0, 1])); W[i+1] = huong_xuong(i+1, e, h, np.cross(huong[i+1], [0, 0, 1])); W[i+2] = W[i+1]; W[i+3] = W[i+1]*R(0, 0, -58 if x > 0 else 0)
    pos = tinh(W, P)
    for i in (15, 19):
        A, ya = CHAN[i]; g = A-pos[i]; D = np.linalg.norm(g); l1, l2 = L(i, i+1), L(i+1, i+2); D = min(D, (l1+l2)*.9995); g = g/np.linalg.norm(g); toe = np.array([np.sin(np.radians(ya)), 0, np.cos(np.radians(ya))]); m = toe-g*(toe@g); m /= np.linalg.norm(m); c = (l1**2+D**2-l2**2)/(2*l1*D); d1 = g*c+m*np.sqrt(max(0, 1-c*c)); d2 = g*D-d1*l1; h = np.cross(m, g); h = -h if h@[1, 0, 0] < 0 else h
        W[i] = huong_xuong(i, d1, h); W[i+1] = huong_xuong(i+1, d2, h); W[i+2] = Ro.from_euler('y', ya, degrees=True); W[i+3] = W[i+2]
    pos = tinh(W, P); Wq.append(np.stack([w.as_quat() for w in W])); Pp.append(P)
    if q == 0: print('cổ chân', pos[17].round(3), pos[21].round(3), 'gối gập', [round(np.degrees(np.arccos(np.clip((pos[i+1]-pos[i])@(pos[i+2]-pos[i+1])/L(i, i+1)/L(i+1, i+2), -1, 1))), 1) for i in (15, 19)], 'tay', pos[8].round(2), pos[13].round(2))
Wq = np.stack(Wq); Wq[1:] *= np.sign((Wq[1:]*Wq[:1]).sum(-1, keepdims=True)); H['clip']['dung_kael'] = dict(o=len(blob), n=n, t=T, lap=True); blob += np.round(Wq*32767).astype('<i2').tobytes()+np.round(np.stack(Pp)*8000).astype('<i2').tobytes(); blob += b'\0'*(-len(blob) % 4)
h = json.dumps(H).encode(); h += b' '*((-len(h)-4) % 4); (OUT/'dong-tac.bin').write_bytes(len(h).to_bytes(4, 'little')+h+blob); print('dong-tac.bin', (len(h)+len(blob))//1024, 'KB')
