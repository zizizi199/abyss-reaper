# Tạo hình đầu cho từng nhân vật: khung mặt, màu, mắt mày, tóc, râu. Toạ độ đầu: cằm y=0, đỉnh sọ y=1.
import numpy as np
from dau import Khoi3, Toc, bau, duong, hop, sm
B = {'eyebrows/eyebrows-angle-down': .6, 'eyebrows/eyebrows-trans-down': .5}; X = lambda k: {a: v*k for a, v in B.items()}
def goc(P): return np.abs(np.arctan2(P[:, 0], P[:, 2]+.05))
def chan_toc(ys, A=(0, .35, .8, 1.15, 1.5, 1.9, 2.5, np.pi)): return lambda P: np.interp(goc(P), A, ys)
def da_dau(t, yl, van, ts, g=.05):
    """Tóc ôm da đầu: dày t, vân gợn theo hàm van(P) (0 ở rãnh), chân tóc theo yl."""
    return lambda P: np.where(P[:, 1] > yl(P)-.02, (t+ts*van(P))*sm((P[:, 1]-yl(P)+.02)/g)-.02*(1-sm((P[:, 1]-yl(P)+.02)/g)), -.2)
def van_sau(k, lech=0): # vân vuốt từ trán ra sau
    return lambda P: np.abs(np.sin((np.arctan2(P[:, 0], P[:, 1]-.55)+lech)*k))**.7
E3 = lambda *a: np.array(a, float)

def nan_kael(V):
    """Hàm vuông và gọn hơn, gò má nhô thành cạnh, hốc má lõm, cằm chắc; sọ và mắt giữ nguyên."""
    V = V.copy(); x, y, z = V.T; ax = np.abs(x); sd = np.sign(x); g = lambda t, w: np.exp(-(t/w)**2)
    ma = g(ax-.215, .06)*g(y-.40, .055)*sm((z-.05)/.15); hoc = g(ax-.19, .06)*g(y-.255, .06)*sm((z-.05)/.12); ham = g(ax-.235, .07)*g(y-.13, .08)*sm((z+.12)/.12)*sm((.24-z)/.1); cam = g(ax, .085)*g(y-.03, .05)*sm((z-.18)/.1)
    V[:, 0] += sd*(.018*ma+.0*hoc+.016*ham); V[:, 2] += .012*ma+.004*hoc+.014*cam; return V
def kael(): # sống sót sau nhiều lần xuống vực: bảy khối tóc trắng vuốt ngược, sẹo cắt lông mày, một bên giáp vai vàng
    T = Toc((190, 204, 216), (218, 240, 252), (150, 122, 126), (32, 15, 22)); yl = chan_toc((.80, .87, .80, .66, .60, .50, .36, .32)); v = van_sau(2.); T.day = da_dau(.030, yl, v, .016); T.soc = lambda P: 0*P[:, 0]; T.vach = .42; T.vien = .86
    # ba khối lớn trên đỉnh, khối giữa cao nhất
    for x, w, h, z in ((-.165, .150, .015, -.36), (.0, .165, .085, -.32), (.165, .145, .0, -.38)): T.lon([(x*.95, .815+abs(x)*.25, .40-abs(x)*.35), (x*1.0, .965+h*.7, .33-abs(x)*.35), (x*1.05, 1.0+h, .04), (x*1.15, .955+h*.9, z)], [.02, w, w*.98, .006], .5, n=12)
    # hai khối bên ôm thái dương
    for sd in (-1, 1): T.lon([(.235*sd, .74, .24), (.312*sd, .79, .03), (.31*sd, .79, -.2), (.16*sd, .80, -.50)], [.014, .085, .105, .02], .5, n=12)
    T.lon([(0, .73, -.36), (0, .75, -.47)], [.095, .082], .95, mau=(40, 44, 158), n=4)
    # đuôi tóc hai khối dài ngắn khác nhau
    for x, y, z, w in ((-.07, .22, -.90, .165), (.12, .46, -.82, .125)): T.lon([(x*.2, .745, -.43), (x*.8, .81, -.58), (x*1.1, (y+.76)/2+.02, (z-.5)/2-.08), (x, y, z)], [.05, w*.9, w, .004], .72, n=12)
    R = Toc((62, 48, 58), (96, 78, 92), (42, 30, 40), (32, 15, 22)); R.vach = .4
    R.lon([(0, .080, .335), (0, .0, .365), (0, -.18, .345)], [.045, .085, .004], .65)
    for sd in (-1, 1): R.lon([(.012*sd, .262, .418), (.07*sd, .245, .392), (.108*sd, .18, .345), (.10*sd, .085, .315)], [.012, .022, .021, .006], .5)
    # giáp vai: hai phiến lớn mũi nhọn chúc xuống
    def phien(P, i): # i: 0 phiến trên, 1 phiến dưới chìa ra; mép dưới xéo xuống phía ngoài, nhọn ở giữa
        c = np.array((.02+.13*i, -.02-.12*i, 0)); a = np.array((.40+.02*i, .40-.02*i, .47-.03*i)); v_ = np.minimum(bau(P, c, a), -bau(P, c-np.array((.02, .05, 0)), a-.045)); mep = P[:, 1]-(.10-.17*i-.55*P[:, 0]+.50*np.abs(P[:, 2])); return np.minimum(np.minimum(v_, mep*.8), P[:, 0]+.13-.18*i), mep
    def gia(P): return np.maximum(phien(P, 0)[0], phien(P, 1)[0])
    def mep_(P): a, b = phien(P, 0), phien(P, 1); return np.where(P[:, 0] < -.105, .5, np.where(b[0] > a[0], b[1], a[1]))
    G = Toc((48, 140, 212), (120, 206, 255), (34, 78, 140), (32, 15, 22)); G.kl = lambda P: np.full(len(P), True); G.day = gia; G.vien = 9; G.toi_ao = .5; G.kin = .12
    G.soc = lambda P: sm((.020-np.abs(mep_(P)-.085))/.008)*1.; G.hoa = lambda P, N, ao, q, U, T_, toi: (np.where((ao < .42) | (N[:, 2] < -.35), 1., 0.), (mep_(P) < .065)*1. > 0)
    return dict(nan=nan_kael, khung=('male', 'young', 'maxmuscle', 'minweight', {'african': .4, 'caucasian': .6}, {'chin/chin-width-incr': .3, 'chin/chin-prominent-incr': .5, 'cheek/*cheek-bones-incr': 1, 'cheek/*cheek-volume-decr': .8, 'nose/nose-hump-incr': .7, 'nose/nose-scale-depth-incr': .4, 'ears/*ear-shape-pointed': 1, 'ears/*ear-scale-incr': .4, 'head/head-square': .3, 'eyes/*eye-corner2-up': .4, 'mouth/mouth-lowerlip-middle-up': .5, **B}),
        son=dict(da=(62, 94, 148), bong=(48, 46, 88), muc=(32, 15, 22), trong=(222, 240, 250), long=(30, 132, 240), long_r=.036, moi=(48, 52, 96), may=dict(mau=(34, 18, 26), day=.062, trong=.022, dinh=.080, duoi=.062, nhiu=1), mat_cao=1.55, mat_rong=1.2, mi=.032, duoi_mat=.022, hoc=.85, khoe_mieng=-.010, ma_sach=1, nep=[([(.262, .425), (.205, .325), (.150, .235)], .030, .003, (48, 62, 112))], rau_mau=(52, 50, 72), rau_lun=lambda P, N: .8*sm((.17+.42*np.maximum(0, .30-P[:, 2])-P[:, 1])/.02)*sm((P[:, 2]+.05)/.10)*sm((P[:, 1]+.10)/.10), seo=[([(-.075, .76), (-.115, .62), (-.12, .50), (-.10, .40)], .022, .004, (128, 150, 200))]), toc=[(T, 2350, (-.50, .1, -1.05), (.50, 1.34, .52)), (R, 500, (-.2, -.26, .2), (.2, .32, .5))],
        phu=[dict(xuong=5, lech=(17.5, 5, 0), cao=68, co=320, toc=[(G, 640, (-.40, -.62, -.56), (.75, .66, .56))])])

def seraphine(): # biết trước kết cục mà giấu: tóc lệch một bên dài một bên ngắn, một mắt sáng xanh độc, khuyên trăng khuyết
    T = Toc((190, 206, 218), (215, 242, 255), (165, 133, 137), (40, 18, 34)); T.vach = .62; T.vien = .90; T.kin = .16; T.toi_ao = .46; yl = chan_toc((.84, .86, .80, .64, .52, .42, .32, .28)); T.day = da_dau(.036, yl, lambda P: 0*P[:, 0], 0); p = E3(-.06, .985, .05)
    D = lambda *k: [tuple(p+E3(0, 0, 0))]+list(k)
    # ngắn bên phải: ba mảng nhọn quét ra sau, hở tai và mặt
    T.lon(D((-.20, .97, .26), (-.33, .76, .20), (-.37, .56, .06), (-.33, .42, -.10)), [.05, .12, .13, .10, .004], .36)
    T.lon(D((-.27, .95, .05), (-.40, .74, -.08), (-.42, .50, -.18), (-.34, .28, -.30)), [.05, .15, .17, .13, .004], .34)
    T.lon(D((-.20, .96, -.22), (-.31, .76, -.42), (-.30, .46, -.52), (-.20, .16, -.50)), [.05, .16, .18, .14, .004], .34)
    # gáy và bên trái: dài dần
    T.lon(D((.03, .97, -.28), (.02, .76, -.54), (.02, .40, -.60), (.03, .02, -.52)), [.05, .17, .19, .15, .004], .34)
    T.lon(D((.22, .96, -.16), (.36, .74, -.33), (.37, .38, -.40), (.29, -.10, -.36)), [.05, .16, .18, .15, .004], .34)
    T.lon(D((.27, .96, .06), (.42, .74, -.04), (.45, .34, -.08), (.40, -.24, -.03)), [.05, .15, .17, .14, .004], .34)
    T.lon(D((.20, .99, .28), (.34, .80, .26), (.40, .40, .17), (.36, -.06, .19), (.29, -.42, .27)), [.05, .12, .15, .14, .10, .004], .36)
    T.lon([(-.05, .985, .20), (.07, .985, .39), (.18, .80, .42), (.245, .52, .355), (.27, .18, .30), (.20, -.10, .33)], [.03, .08, .10, .085, .065, .004], .4)
    L = (70, 226, 200); T.lon([(.02, .99, .29), (.115, .90, .435), (.21, .66, .415), (.262, .38, .345), (.265, .06, .32), (.215, -.26, .345)], [.012, .034, .042, .042, .036, .003], .5, mau=L)
    T.lon([(-.07, .99, .17), (-.13, .955, .36), (-.21, .84, .335), (-.27, .70, .235)], [.03, .055, .05, .004], .42)
    V = Toc((74, 176, 232), (170, 226, 255), (50, 74, 140), (32, 15, 22)); V.kl = lambda P: np.full(len(P), True); t = np.linspace(-2.3, 2.3, 7); V.lon([(-.335+.0*a, .255+.075*np.cos(a), .02+.075*np.sin(a)) for a in t], [.004, .018, .026, .028, .026, .018, .004], .8, n=16, huong=(-1, 0, 0)); V.lon([(-.33, .41, .0), (-.335, .33, .015)], [.008, .008], 1., n=3)
    return dict(khung=('female', 'young', 'averagemuscle', 'minweight', {'african': .5, 'caucasian': .5}, {'head/head-scale-horiz-decr': .6, 'cheek/*cheek-bones-incr': 1, 'cheek/*cheek-volume-decr': .5, 'eyes/*eye-scale-incr': 1.1, 'eyes/*eye-corner2-up': .9, 'mouth/mouth-lowerlip-volume-incr': .5, 'mouth/mouth-lowerlip-middle-up': .8, 'chin/chin-triangle': .6, 'chin/chin-width-decr': .4, 'nose/nose-scale-horiz-decr': .4, **X(.6)}),
        son=dict(da=(74, 84, 142), bong=(74, 44, 88), muc=(40, 18, 34), co_mau=(74, 36, 51), trong={1: (206, 232, 244), -1: (70, 246, 190)}, long=(86, 170, 236), long_ben=(1,), moi=(70, 28, 84), moi_k=1., may=dict(mau=(50, 24, 42), day=.032, trong=.040, dinh=.095, duoi=.075), mat_cao=1.12, mi=.030, duoi_mat=.036, hoc=.9, khoe_mieng=.006), toc=[(T, 3400, (-.66, -.48, -.80), (.66, 1.2, .6)), (V, 260, (-.45, .12, -.12), (-.25, .46, .16))])

def nan_vesna(V):
    """Hàm thon hơn 8%, mặt dưới ngắn hơn 5%, cằm vát nhẹ, mũi bớt nhô; cổ và sọ giữ nguyên."""
    V = V.copy(); x, y, z = V.T; ham = sm((.40-y)/.22)*sm((y+.16)/.16)*sm((z+.22)/.12); cam = sm((.13-y)/.13)*sm((y+.14)/.12)*sm((z-.02)/.12); V[:, 0] = x*(1-.08*ham-.10*cam)
    V[:, 1] = y+.0175*np.where(y > 0, np.clip(1-y/.345, 0, 1), sm((y+.22)/.22))*sm((z+.20)/.15)
    mui = np.exp(-(x/.055)**2-((y-.375)/.055)**2)*sm((z-.30)/.06); V[:, 2] = z-.020*mui+.006*np.exp(-(x/.10)**2-((y-.04)/.05)**2)*sm((z-.15)/.1); return V
RANG = [(0, 0), (40, .2), (62, .75), (70, .1), (96, .35), (112, 1.), (121, .15), (150, .3), (166, .8), (176, .05), (203, .25), (221, .9), (229, .1), (258, .4), (276, 1.), (284, .1), (320, .3), (360, 0)] # răng nhọn dài ngắn không đều
def hoa_vesna(P, N, ao, q, U, T, toi):
    """Mảng bóng và sáng của tóc: vẽ theo khối lớn, cạnh góc, không theo từng mặt lưới."""
    a = np.arctan2(P[:, 0], P[:, 2]+.05); rang = np.interp(np.degrees(a) % 360, *zip(*RANG)); r2 = np.interp((np.degrees(a)+47) % 360, *zip(*RANG))
    s = np.where(q, (U > .52) | (ao < .40), (P[:, 1] < .60+.20*rang) & (P[:, 2] < .16)); sg = np.where(q, (U > -.50) & (U < -.12) & (T > .16) & (T < .62) & (N[:, 1] > -.1), (P[:, 1] > .955-.085*r2) & (P[:, 1] < .975+.02*rang) & (P[:, 2] < .22)); return s*1., sg & ~(s > 0)
def vesna(): # ít nói, quyết đoán: tóc đỏ tươi, mắt hẹp, mày sắc, tóc mai nhọn, trăng khuyết lớn trên vai
    T = Toc((40, 46, 196), (96, 122, 248), (78, 24, 104), (32, 15, 22)); yl = chan_toc((.84, .85, .80, .68, .58, .46, .34, .30)); v = van_sau(3.); T.day = da_dau(.042, yl, v, .02); T.soc = lambda P: sm((.18-v(P))/.1)*(P[:, 1] > yl(P)+.05); T.vach = .5; T.vien = .82
    for sd in (-1, 1): # một bím to quấn quanh đầu
        c = np.array([(.03*sd, .985, .27), (.17*sd, .945, .22), (.285*sd, .86, .05), (.33*sd, .75, -.16), (.27*sd, .64, -.38), (.12*sd, .58, -.52)]); p = duong(c, 8)
        for i in range(7): a, b = p[i], p[i+1]; d = b-a; o = np.cross(d, a-E3(0, .6, 0)); o /= np.linalg.norm(o)+1e-9; s = 1 if i % 2 else -1; n = (a-E3(0, .6, 0)); n /= np.linalg.norm(n); T.lon([a-d*.2+o*s*.045+n*.02, (a+b)/2+n*.05, b+d*.2-o*s*.038+n*.02], [.024, .068, .024], .75, n=6)
    for i in range(4): a = i/4*2*np.pi+.4; f = lambda t: (np.cos(t)*.17, .52+np.sin(t)*.16, -.62-.03*np.cos(t*2)); T.lon([f(a), f(a+.7), f(a+1.4), f(a+2.0)], [.03, .115, .12, .02], .85, huong=(0, 0, -1)) # búi thấp
    T.lon([(-.06, .60, -.66), (.0, .54, -.75), (.07, .46, -.68)], [.03, .09, .03], .8, huong=(0, 0, -1))
    for x, y, z in ((-.20, .20, -.66), (.17, .16, -.62)): T.lon([(x*.5, .46, -.60), (x*.9, .36, -.68), (x, y, z)], [.04, .05, .003], .6)
    T.lon([(.05, .93, .33), (-.06, .965, .40), (-.175, .82, .40), (-.24, .58, .32), (-.25, .34, .27), (-.20, .06, .27)], [.02, .07, .095, .075, .055, .003], .42, bam=.035)
    T.lon([(.0, .94, .33), (-.11, .955, .36), (-.25, .80, .28), (-.30, .58, .16), (-.285, .36, .12)], [.02, .055, .07, .05, .003], .42, bam=.03)
    T.lon([(.05, .94, .33), (.13, .95, .37), (.215, .80, .32), (.24, .60, .25)], [.02, .05, .055, .003], .42, bam=.03)
    T.lon([(.08, .94, .31), (.18, .91, .30), (.262, .72, .20), (.268, .50, .13), (.24, .26, .14)], [.02, .045, .05, .036, .003], .42, bam=.03)
    M = Toc((176, 216, 246), (232, 246, 255), (96, 108, 158), (32, 15, 22)); M.kl = lambda P: np.full(len(P), True); t = np.linspace(-2.45, 2.45, 9); M.lon([(.30*np.sin(a-.6), .30*np.cos(a-.6)-.02, .02) for a in t], [.004, .055, .092, .112, .12, .112, .092, .055, .004], .55, n=26, huong=(0, 0, 1)); M.vien = .88; M.vach = 9
    return dict(khung=('female', 'young', 'maxmuscle', 'minweight', {'caucasian': 1}, {'cheek/*cheek-bones-incr': 1, 'cheek/*cheek-volume-decr': .5, 'eyes/*eye-scale-incr': .9, 'eyes/*eye-corner2-up': .8, 'mouth/mouth-lowerlip-middle-up': .9, 'nose/nose-scale-horiz-decr': .4, **X(.6)}),
        son=dict(da=(132, 172, 226), bong=(112, 100, 176), muc=(32, 15, 22), trong=(232, 240, 246), long=(30, 142, 236), moi=(92, 78, 176), 
            may=dict(mau=(46, 20, 84), day=.036, trong=.018, dinh=.082, duoi=.066), mat_cao=1.12, mi=.024, duoi_mat=.030, hoc=.9, khoe_mieng=-.008,
            seo=[([(.215, .43), (.175, .37), (.135, .29)], .013, .003, (92, 74, 168))]), toc=[(T, 3600, (-.50, .0, -.90), (.50, 1.16, .54))],
        phu=[dict(xuong=2, dat=(34, 352, 33), cao=44, co=256, toc=[(M, 420, (-.48, -.48, -.12), (.48, .44, .16))])])

def vesna_ve_muc(): # bản mặt vẽ mực (vòng 2), người dùng không chọn; giữ lại để so # ít nói, quyết đoán: tóc đỏ tươi, mắt hẹp, mày sắc, tóc mai nhọn, trăng khuyết lớn trên vai
    T = Toc((40, 46, 196), (62, 84, 232), (40, 26, 128), (30, 14, 34)); T.hoa = hoa_vesna; T.ma = 135.; T.muot = .45; T.kin = .09; yl_ = chan_toc((.845, .85, .80, .68, .58, .46, .34, .30)); yl = lambda P: yl_(P)+.016*(np.abs(((goc(P)*3.2) % 1.)*2-1)-.5)*(goc(P) < 1.5); v = van_sau(3.); T.day = da_dau(.042, yl, v, .02); T.soc = lambda P: sm((.18-v(P))/.1)*(P[:, 1] > yl(P)+.05); T.vach = .5; T.vien = .82
    for sd in (-1, 1): # một bím to quấn quanh đầu
        c = np.array([(.03*sd, .985, .27), (.17*sd, .945, .22), (.285*sd, .86, .05), (.33*sd, .75, -.16), (.27*sd, .64, -.38), (.12*sd, .58, -.52)]); p = duong(c, 8)
        for i in range(7): a, b = p[i], p[i+1]; d = b-a; o = np.cross(d, a-E3(0, .6, 0)); o /= np.linalg.norm(o)+1e-9; s = 1 if i % 2 else -1; n = (a-E3(0, .6, 0)); n /= np.linalg.norm(n); T.lon([a-d*.2+o*s*.045+n*.02, (a+b)/2+n*.05, b+d*.2-o*s*.038+n*.02], [.024, .068, .024], .75, n=6)
    T.lon([(0, .60, -.52), (0, .54, -.62), (0, .50, -.70)], [.10, .165, .10], .95, n=8, huong=(0, 0, -1)) # búi thấp: một khối tròn, hai dải tóc xoắn ốc ôm quanh
    for a0 in (.3, .3+np.pi): T.lon([(np.cos(a0+t)*r_, .535+np.sin(t+a0)*r_*.95, z_) for t, r_, z_ in ((0, .185, -.56), (.8, .175, -.61), (1.6, .150, -.66), (2.4, .115, -.705), (3.2, .07, -.735), (4.0, .02, -.745))], [.035, .075, .078, .068, .050, .012], .8, n=16, huong=(0, 0, -1))
    for x, y, z in ((-.20, .20, -.66), (.17, .16, -.62)): T.lon([(x*.5, .46, -.60), (x*.9, .36, -.68), (x, y, z)], [.04, .05, .003], .6)
    T.lon([(.05, .93, .33), (-.06, .965, .40), (-.175, .82, .40), (-.24, .58, .32), (-.25, .34, .27), (-.20, .06, .27)], [.02, .07, .095, .075, .055, .003], .42, bam=.035)
    T.lon([(.0, .94, .33), (-.11, .955, .36), (-.25, .80, .28), (-.30, .58, .16), (-.285, .36, .12)], [.02, .055, .07, .05, .003], .42, bam=.03)
    T.lon([(.05, .94, .33), (.13, .95, .37), (.215, .80, .32), (.24, .60, .25)], [.02, .05, .055, .003], .42, bam=.03)
    T.lon([(.08, .94, .31), (.18, .91, .30), (.262, .72, .20), (.268, .50, .13), (.24, .26, .14)], [.02, .045, .05, .036, .003], .42, bam=.03)
    M = Toc((176, 216, 246), (232, 246, 255), (96, 108, 158), (32, 15, 22)); M.kl = lambda P: np.full(len(P), True); t = np.linspace(-2.45, 2.45, 9); M.lon([(.30*np.sin(a-.6), .30*np.cos(a-.6)-.02, .02) for a in t], [.004, .055, .092, .112, .12, .112, .092, .055, .004], .55, n=26, huong=(0, 0, 1)); M.vien = .88; M.vach = 9
    return dict(nan=nan_vesna, khung=('female', 'young', 'maxmuscle', 'minweight', {'caucasian': 1}, {'cheek/*cheek-bones-incr': 1, 'cheek/*cheek-volume-decr': .5, 'eyes/*eye-scale-incr': .9, 'eyes/*eye-corner2-up': .8, 'chin/chin-triangle': .6, 'chin/chin-bones-incr': .5, 'head/head-scale-horiz-decr': .25, 'mouth/mouth-lowerlip-middle-up': .9, 'nose/nose-scale-depth-incr': .1, 'nose/nose-scale-horiz-decr': .6, 'nose/nose-flaring-decr': .8, **X(.6)}),
        son=dict(da=(132, 172, 226), bong=(112, 100, 176), muc=(32, 15, 22), trong=(232, 240, 246), long=(30, 142, 236), ham=[(-.30, .34), (-.02, .27), (.12, .15), (.26, .045), (.36, .012), (.60, .0)], moi=(92, 78, 176), may_mau=(46, 20, 84),
            net=dict(rong=1.20, cao=.064, xech=.034, mi=.026, vuot=.034, long_r=.037, dang=[(0, 0), (.14, .42), (.40, .84), (.70, .92), (1, .12)], duoi=[(0, 0), (.22, -.34), (.55, -.50), (.84, -.32), (1, .12)], may=(-.002, .032, .059, .044), may_day=.044, mui=.352, mui_r=.034, mieng=.230, moi_r=.092, tron=.24, moi_day=.040, khoe=-.003, moi_nho=.55, moi2=dict(mau=(104, 100, 192), ke=(58, 34, 84))),
            seo=[([(.215, .43), (.175, .37), (.135, .29)], .013, .003, (92, 74, 168))]), toc=[(T, 3600, (-.50, .0, -.90), (.50, 1.16, .54))],
        phu=[dict(xuong=2, dat=(34, 352, 33), cao=44, co=256, toc=[(M, 420, (-.48, -.48, -.12), (.48, .44, .16))])])

def morthis(): # nhà tiên tri đổi mạng sống lấy cái nhìn vào vực: hốc má sâu, một mắt sáng lục, một mắt mù, ấn trên trán, râu ba mảng nhọn
    R = Toc((150, 152, 164), (206, 218, 232), (124, 92, 98), (32, 15, 22)); R.vach = .45; R.vien = .88
    Z = (0, .15, 1)
    for sd in (-1, 1): # râu quai nón liền xuống hai mảng bên
        R.lon([(.250*sd, .50, .03), (.255*sd, .33, .10), (.235*sd, .10, .20), (.23*sd, -.25, .31), (.20*sd, -.98, .38)], [.012, .045, .10, .165, .004], .55, huong=(.55*sd, .1, .8))
        R.lon([(.012*sd, .275, .43), (.085*sd, .255, .405), (.15*sd, .13, .365), (.185*sd, -.08, .39)], [.018, .042, .046, .004], .7, huong=Z, bam=.03) # ria
    R.lon([(0, .13, .33), (0, -.10, .40), (0, -.62, .44), (.02, -1.50, .42)], [.10, .20, .215, .004], .5, huong=Z) # mảng giữa dài nhất
    R.lon([(.0, .165, .385), (0, .06, .44), (0, -.12, .47)], [.035, .06, .004], .7, huong=Z)
    return dict(khung=('male', 'old', 'averagemuscle', 'minweight', {'caucasian': 1}, {'head/head-scale-horiz-decr': .5, 'cheek/*cheek-volume-decr': .9, 'cheek/*cheek-bones-incr': 1, 'nose/nose-hump-incr': .4, 'nose/nose-scale-depth-incr': .2, 'nose/nose-scale-vert-incr': .3, 'head/head-age-decr': .5, 'mouth/mouth-lowerlip-middle-up': .8, 'eyes/*eye-scale-incr': .8, **B}),
        son=dict(da=(96, 124, 164), bong=(86, 72, 116), muc=(32, 15, 22), trong={1: (206, 214, 220), -1: (150, 250, 120)}, moi=(70, 76, 112), may=dict(mau=(150, 146, 158), day=.050, trong=.030, dinh=.080, duoi=.05), mat_cao=1.25, mi=.026, hoc=.95, nep=[([(.19, .42), (.215, .32), (.19, .22)], .013, .002), ([(.055, .70), (.10, .725), (.15, .71)], .010, .002)],
            seo=[([(0, .93), (.0, .74)], .016, .016, (150, 240, 130)), ([(-.05, .87), (0, .81), (.05, .87)], .014, .014, (150, 240, 130)), ([(.17, .66), (.135, .50), (.14, .40)], .012, .003, (110, 110, 160))]), toc=[(R, 2400, (-.48, -1.6, -.1), (.48, .6, .68))])

def aldric(): # thánh sa ngã, tin mình đúng: tóc khối lớn như tượng Hy Lạp, mắt vàng không con ngươi, cổ ngắn trong gorget
    T = Toc((78, 146, 200), (168, 220, 250), (66, 74, 134), (32, 15, 22)); yl = chan_toc((.81, .84, .80, .70, .60, .46, .28, .22)); T.day = da_dau(.05, yl, lambda P: 0*P[:, 0], 0, .035); T.vach = .5; T.vien = .86
    def cuon(a, b, r=.082): # một lọn cuộn: gốc trên đầu, đuôi vểnh nhọn
        P0 = E3(np.sin(a)*np.cos(b)*.285, .60+np.sin(b)*.40, np.cos(a)*np.cos(b)*.40-.06); o = P0-E3(0, .60, -.06); o /= np.linalg.norm(o); tt = np.cross(o, (0, 1, 0)) if abs(o[1]) < .95 else E3(1, 0, 0); tt /= np.linalg.norm(tt)+1e-9; dn = np.cross(o, tt); dn = dn if dn[1] < 0 else -dn; s = 1 if a > 0 else -1; T.lon([P0+o*.03-dn*.09, P0+o*.075+tt*s*.03, P0+o*.075+dn*.09, P0+o*.055+dn*.15+tt*s*.06], [.03, r, r*.8, .003], .7, n=8)
    for b, n, w in ((1.25, 3, 2.6), (.98, 6, 5.4), (.70, 7, 5.8)):
        for i in range(n): cuon(-w/2+w*(i+.5)/n+(.12 if b < 1 else 0), b)
    for i in range(5): a = np.pi+(i/4*2-1)*1.1; cuon(a if a < np.pi else a-2*np.pi, .30, .075)
    for i in range(5): a = np.pi+(i/4*2-1)*.8; cuon(a if a < np.pi else a-2*np.pi, -.12, .07)
    for x, e in ((-.175, -.03), (-.075, .02), (.03, -.02), (.13, .03), (.215, -.02)): T.lon([(x*.9, .93, .30-abs(x)*.3), (x*1.0, .955, .385-abs(x)*.42), (x*1.05+.012, .83+e, .395-abs(x)*.42), (x*1.05+.045, .785+e, .37-abs(x)*.42)], [.03, .07, .055, .003], .65, n=8)
    for sd in (-1, 1): T.lon([(.28*sd, .72, .14), (.305*sd, .60, .12), (.285*sd, .42, .13)], [.03, .045, .003], .45, bam=.02)
    return dict(khung=('male', 'young', 'maxmuscle', 'averageweight', {'caucasian': 1}, {'head/head-square': .8, 'chin/chin-width-incr': .9, 'chin/chin-prominent-incr': .7, 'chin/chin-cleft-incr': .5, 'cheek/*cheek-bones-incr': .8, 'cheek/*cheek-volume-decr': .4, 'nose/nose-greek-incr': .8, 'head/head-age-incr': .3, 'eyes/*eye-scale-incr': .8, 'mouth/mouth-lowerlip-middle-up': .6, **B}),
        son=dict(da=(108, 146, 200), bong=(92, 74, 142), muc=(32, 15, 22), trong=(84, 214, 255), moi=(86, 88, 146), may=dict(mau=(44, 62, 104), day=.048, trong=.024, dinh=.078, duoi=.05), mat_cao=1.12, mi=.030, hoc=.95, khoe_mieng=-.02, nep=[([(.075, .36), (.105, .30), (.11, .25)], .010, .002)], seo=[([(.235, .50), (.15, .40), (.125, .31)], .013, .003, (84, 84, 150))]), toc=[(T, 3000, (-.50, .1, -.66), (.50, 1.2, .54))])

def khongten():
    xanh, bong = E3(120, 62, 52), E3(84, 34, 36)
    def mu(P):
        o = hop(bau(P, (0, .60, -.06), (.46, .64, .58)), bau(P, (0, .02, -.06), (.60, .52, .60)), .12); o = hop(o, .07-np.linalg.norm((P-E3(0, .86, -.52))*E3(1, 1, .32), axis=1), .16); o = hop(o, .05-np.linalg.norm((P-E3(0, 1.16, .06))*E3(1, .5, .45), axis=1), .14)
        w = np.interp(P[:, 1], [-.45, -.1, .35, .72, .95, 1.04], [.10, .26, .315, .27, .12, .0]); return np.minimum(o, np.maximum(np.abs(P[:, 0])-w, .02-P[:, 2]+.10))
    def mu_mau(P, N):
        c = np.tile(xanh, (len(P), 1)); tr = (N[:, 2]*np.sign(P[:, 2])*0+(np.abs(P[:, 0]) < .34)*(P[:, 2] > .06)*((N*(P-E3(0, .4, -.1))).sum(1) < .02))[:, None]; c = c*(1-tr)+E3(34, 24, 22)*tr
        n1 = np.abs(P[:, 1]-(.20+.9*(np.abs(P[:, 0])-.30)+.35*P[:, 2])); k = 0*n1[:, None]; c = c*(1-k)+E3(30, 18, 20)*k; return c, bong*(1-tr)+E3(20, 14, 14)*tr
    def na(P):
        y = P[:, 1]; w = np.interp(y, [-.16, -.10, .05, .30, .55, .75, .90, .96], [.0, .05, .105, .185, .235, .22, .13, .0])+1e-4; d = np.interp(y, [-.16, .0, .35, .6, .85, .96], [.12, .24, .30, .28, .20, .06])*(1+.10*np.exp(-(P[:, 0]/.045)**2)*sm((.75-y)/.3)); q = np.hypot(P[:, 0]/w, (P[:, 2]-.10)/d); return np.minimum(w, d)*(1-q)
    def na_mau(P, N):
        c = np.tile(E3(214, 222, 226), (len(P), 1)); x, y = np.abs(P[:, 0]), P[:, 1]; a = np.array([.045, .405]); b = np.array([.165, .565]); L = np.linalg.norm(b-a); d = (b-a)/L; u = (x-a[0])*d[0]+(y-a[1])*d[1]; v = np.abs(-(x-a[0])*d[1]+(y-a[1])*d[0]); w = np.where((u > 0) & (u < L), .036*np.sin(np.pi*np.clip(u/L, 0, 1))**.8, -.01); f = P[:, 2] > .15; m = sm((w+.013-v)/.006)*f; e = sm((w-v)/.005)*f
        c = c*(1-m[:, None])+E3(40, 34, 26)*m[:, None]; c = c*(1-e[:, None])+E3(168, 236, 96)*e[:, None]; s = sm((np.abs(P[:, 0])/np.interp(y, [-.1, .3, .55, .9], [.05, .185, .235, .13])-.80)/.05)*(P[:, 0] < 0); c = c*(1-s[:, None])+E3(150, 154, 160)*s[:, None]; return c, E3(150, 154, 160)
    return dict(toc=[(Khoi3(mu, mu_mau, .50, .20), 2400, (-.72, -.42, -1.0), (.72, 1.34, .66)), (Khoi3(na, na_mau, .30, .10), 900, (-.3, -.22, -.1), (.3, 1.02, .5))])
N6 = dict(khongten=khongten, kael=kael, seraphine=seraphine, vesna=vesna, morthis=morthis, aldric=aldric)
