"""Vẽ 12 icon thuộc tính s0..s11: hai tông phẳng, viền tối. Chạy: python3 tools/icon/thuoctinh.py public/art"""
import sys, io, math, cairosvg
from PIL import Image
VIEN = '#150b22'
def hai(i, a, b, x1=0, y1=0, x2=100, y2=0, m=.5):
    return f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"><stop offset="{m}" stop-color="{a}"/><stop offset="{m}" stop-color="{b}"/></linearGradient>'
def P(d, f, them=''): return f'<path d="{d}" fill="{f}" {them}/>'
def N(d, w, c): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def tron(x, y, r): return f'M{x-r},{y}a{r},{r} 0 1 0 {2*r},0a{r},{r} 0 1 0 {-2*r},0Z'
def khung(defs, hinh, toi='', quay=0):
    """hinh: các hình sáng (được viền tối bao ngoài); toi: nét tối vẽ đè lên."""
    q = f'transform="rotate({quay} 50 50)"'
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 100 100"><defs>{defs}<g id="h">{hinh}</g></defs>
<g {q}><g stroke="{VIEN}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">{hinh}</g>{hinh}{toi}</g></svg>'''
T = VIEN
def s0():  # Lưỡi Tế: rìu tế hai lưỡi
    d = hai('a', '#ff9c8c', '#e8323f') + hai('b', '#f0c89a', '#a8703c')
    luoi = 'M44,24 C34,26 24,20 18,10 C6,24 6,46 18,60 C24,50 34,44 44,46Z M56,24 C66,26 76,20 82,10 C94,24 94,46 82,60 C76,50 66,44 56,46Z'
    return khung(d, P('M46,12 L50,6 L54,12 L54,88 L50,94 L46,88Z', 'url(#b)') + P(luoi, 'url(#a)') + P('M41,20h18v30h-18Z', 'url(#b)'), N('M41,28h18M41,42h18', 3, T), 28)
def s1():  # Nhịp Trống Trận: trống trận và hai dùi
    d = hai('a', '#ffb35c', '#e8691c') + hai('b', '#fff0c8', '#f2cf8a') + hai('c', '#e9d3b0', '#b98c5a')
    dui = 'M8,14 L14,8 L48,34 L43,40Z M92,14 L86,8 L52,34 L57,40Z'
    return khung(d, P('M16,48 L20,82 C28,95 72,95 80,82 L84,48Z', 'url(#a)') + P('M14,46 a36,13 0 1 0 72,0 a36,13 0 1 0 -72,0Z', 'url(#b)') + P(dui, 'url(#c)') + P(tron(11, 11, 7) + tron(89, 11, 7), 'url(#a)'),
                 N('M20,62 L32,87 L42,66 L50,91 L58,66 L68,87 L80,62', 3.6, T))
def s2():  # Tim Đá: bia đá khắc trái tim
    d = hai('a', '#c9c6da', '#8783a0') + hai('b', '#ff8c96', '#e52a45')
    return khung(d, P('M20,80 V40 C20,2 80,2 80,40 V80Z', 'url(#a)') + P('M10,80 h80 v12 h-80Z', 'url(#a)'),
                 P('M50,69 L29,47 C20,34 36,22 50,35 C64,22 80,34 71,47Z', T) + P('M50,62 L34,45 C28,36 40,29 50,41 C60,29 72,36 66,45Z', 'url(#b)') + N('M14,80h72', 3, T) + N('M66,17l-5,7l6,4M27,72l6,-5', 2.6, T))
def s3():  # Gót Quạ: bàn chân quạ
    d = hai('a', '#8ff0e0', '#1fae9f') + hai('b', '#f2efe2', '#bdb7a4')
    xuong = 'M44,6 H57 L56,48 L82,62 L78,73 L55,64 L56,80 H45 L45,64 L22,73 L18,62 L44,48Z'
    vuot = 'M82,60 L96,78 L77,75Z M18,60 L4,78 L23,75Z M44,78 L50,98 L57,78Z M43,40 L30,30 L44,26Z'
    return khung(d, P(vuot, 'url(#b)') + P(xuong, 'url(#a)'), N('M46,16h9M46,25h9M46,34h9', 3, T))
def s4():  # Da Sắt: giáp ngực
    d = hai('a', '#c4dcf2', '#6a8fb8') + hai('b', '#ffe09a', '#e0a63a')
    than = 'M30,12 L38,10 C40,24 60,24 62,10 L70,12 L88,22 L82,44 L76,46 L74,70 C66,84 58,90 50,93 C42,90 34,84 26,70 L24,46 L18,44 L12,22Z'
    return khung(d, P(than, 'url(#a)'), N('M50,26 V54', 3.4, T) + N('M28,50 C38,60 46,58 50,54 C54,58 62,60 72,50', 3.4, T) + N('M29,68 C40,76 60,76 71,68', 3.4, T) + P('M50,57 l6,8 l-6,8 l-6,-8Z', 'url(#b)', f'stroke="{T}" stroke-width="2.4"'))
def s5():  # Tay Dài: bàn tay với lấy viên hồn
    d = hai('a', '#ffd9b0', '#e09a5a') + hai('b', '#a8fff0', '#22c9b0') + hai('c', '#a88cff', '#6a45d8')
    tay = 'M31,96 L30,66 C22,60 14,50 8,44 C4,38 12,32 18,37 L31,48 L27,22 C26,14 36,12 38,20 L43,42 L44,14 C44,6 55,6 55,14 L56,42 L63,19 C65,11 75,14 73,22 L68,47 L77,34 C81,27 90,32 86,40 L73,66 L70,96Z'
    return khung(d, P(tay, 'url(#a)') + P('M27,82 h47 v15 h-47Z', 'url(#c)'), N('M40,58 C48,52 58,53 64,60', 3, T) + N('M29,82h43', 3, T))
def s6():  # Ấn Sát Thủ: dấu sáp in đầu lâu
    d = hai('a', '#ff8ab0', '#c9184f') + hai('b', '#fff2f4', '#e3bcc8')
    r = ''.join(f"{'M' if i == 0 else 'L'}{50+(44 if i%2 else 37)*math.sin(i*math.pi/12):.1f},{50-(44 if i%2 else 37)*math.cos(i*math.pi/12):.1f} " for i in range(24)) + 'Z'
    lau = 'M50,24 C32,24 27,38 29,49 C30,56 36,57 37,60 V71 H63 V60 C64,57 70,56 71,49 C73,38 68,24 50,24Z'
    return khung(d, P(r, 'url(#a)'), P(lau, 'url(#b)', f'stroke="{T}" stroke-width="6" stroke-linejoin="round"') + P(lau, 'url(#b)') + P('M34,43 L46,48 L43,55 L35,53Z M66,43 L54,48 L57,55 L65,53Z M50,54 l3.5,6 h-7Z', T) + N('M45,65v7M50,65v7M55,65v7', 2.4, T))
def s7():  # Nhẫn Khổng Lồ: nhẫn mặt đá to
    d = hai('a', '#ffe08a', '#e8a21e') + hai('b', '#b9ffb0', '#2fb85a')
    vong = tron(50, 65, 29) + 'M69,65a19,19 0 1 1 -38,0a19,19 0 1 1 38,0Z'
    return khung(d, P(vong, 'url(#a)', 'fill-rule="evenodd"') + P('M34,40 L30,30 H70 L66,40Z', 'url(#a)') + P('M28,18 L38,5 H62 L72,18 L50,40Z', 'url(#b)'), N('M28,18H72M42,18L50,38L58,18L54,6M42,18L46,6', 2.8, T))
def s8():  # Hũ Linh Hồn: hũ gốm bốc hồn
    d = hai('a', '#b79cff', '#6b3fd6') + hai('b', '#b8ffe6', '#25d3a0')
    return khung(d, P('M50,4 C54,14 66,18 64,30 C63,38 57,41 50,41 C43,41 37,38 36,30 C36,24 41,23 42,17 C47,19 50,12 50,4Z', 'url(#b)') + P('M31,40 H69 V50 C86,58 86,80 68,94 H32 C14,80 14,58 31,50Z', 'url(#a)'),
                 N('M31,50h38', 3.4, T) + N('M21,66 L31,74 L41,66 L50,74 L59,66 L69,74 L79,66', 3.4, T))
def s9():  # Tim Gai Sắt: cành gai sắt
    d = hai('b', '#f4f7fb', '#98a4b8')
    c = 'M22,88 C58,84 24,54 50,48 C78,42 46,20 78,12'
    gai = 'M30,92 L10,72 L38,72Z M44,84 L72,88 L46,66Z M38,64 L12,48 L44,46Z M58,54 L90,60 L66,34Z M56,40 L30,24 L58,22Z M68,24 L94,30 L78,8Z'
    return khung(d, P(gai, 'url(#b)'), N(c, 20, T) + N(c, 12, '#4d9a52') + N('M21,85 C54,81 21,52 48,46 C74,40 43,18 76,10', 4.5, '#a4e58e'))
def s10():  # Sừng Diệt Chúa: sọ thú có sừng
    d = hai('a', '#fff0d6', '#d9b98c') + hai('b', '#ff9a5a', '#d63a1c')
    return khung(d, P('M36,36 C20,38 6,28 6,6 C14,18 26,22 40,24Z M64,36 C80,38 94,28 94,6 C86,18 74,22 60,24Z', 'url(#b)') + P('M34,24 H66 L74,42 L64,56 L60,84 L50,94 L40,84 L36,56 L26,42Z', 'url(#a)'),
                 P('M34,42 L46,48 L41,56 L35,52Z M66,42 L54,48 L59,56 L65,52Z M46,78 l2,-10 l2,8 l2,-8 l2,10Z', T) + N('M50,26v14', 3, T))
def s11():  # Mặt Nạ Điên: nửa cười nửa khóc
    d = hai('a', '#d8f4ff', '#3f9fe0')
    return khung(d, P('M50,6 C80,6 92,24 90,46 C88,74 70,94 50,94 C30,94 12,74 10,46 C8,24 20,6 50,6Z', 'url(#a)'),
                 N('M50,6 L45,22 L55,36 L46,52 L54,66 L50,94', 3.4, T) + P('M20,42 C26,30 38,32 41,44 C34,40 27,40 20,42Z', T) + P('M60,36 C66,48 76,48 82,36 C78,56 64,56 60,36Z', T) + P('M22,60 C30,66 40,68 48,66 L47,82 C36,80 26,72 22,60Z', T) + P('M56,84 C58,70 70,64 78,66 C72,72 66,78 62,86Z', T) + P('M71,52 c5,7 3,10 0,10 c-3,0 -5,-3 0,-10Z', '#0d3a6a'))
def binhmau():  # Bình Máu ở Chợ
    d = hai('a', '#ff8c96', '#dc2340') + hai('b', '#e2f1fa', '#a9c4d8') + hai('c', '#d9a86c', '#9a6636')
    return khung(d, P('M40,18 H60 V38 L76,54 V86 L70,93 H30 L24,86 V54 L40,38Z', 'url(#b)') + P('M37,6 h26 v13 h-26Z', 'url(#c)'),
                 P('M31,52 C40,46 44,58 52,53 C60,48 64,53 69,52 V84 L66,87 H34 L31,84Z', 'url(#a)') + P('M50,58 C55,66 60,69 60,75 a10,8 0 0 1 -20,0 C40,69 45,66 50,58Z', '#5a0a1c') + N('M37,22h26', 3, T))
def mon2():  # Hồn Triệu: cầu hồn xoáy trên vuốt bạc
    d = hai('a', '#a8ffe8', '#1fb795') + hai('b', '#e6e0f4', '#9a90b8')
    vuot = 'M20,92 L26,80 C12,70 10,54 14,40 C22,56 30,64 40,70 H60 C70,64 78,56 86,40 C90,54 88,70 74,80 L80,92Z'
    return khung(d, P(tron(50, 42, 33), 'url(#a)') + P(vuot, 'url(#b)'), N('M50,42 C50,36 58,36 59,43 C60,53 45,55 40,46 C35,34 48,24 60,28 C71,32 74,42 70,52', 4.6, '#0b4a44') + N('M50,42 C50,36 58,36 59,43', 4.6, '#f4fffb') + N('M30,80 H70', 3, T))
def mon3():  # Chuông Diệt Hồn
    d = hai('a', '#ffe59a', '#dd9620') + hai('b', '#fff3dc', '#cdb48c')
    return khung(d, P(tron(50, 13, 9) + 'M54,13a4,4 0 1 0 -8,0a4,4 0 1 0 8,0Z', 'url(#a)', 'fill-rule="evenodd"') + P('M50,20 C72,20 74,44 76,58 C77,68 84,72 90,78 H10 C16,72 23,68 24,58 C26,44 28,20 50,20Z', 'url(#a)') + P(tron(50, 86, 9), 'url(#b)'),
                 N('M13,78 H87', 3.4, T) + N('M27,38 H73', 3, T) + P('M50,43 C40,43 37,50 38,56 C39,60 42,60 43,62 V68 H57 V62 C58,60 61,60 62,56 C63,50 60,43 50,43Z', 'url(#b)', f'stroke="{T}" stroke-width="2.6"') + P('M41,53 l7,2 l-2,4 l-4,-1Z M59,53 l-7,2 l2,4 l4,-1Z', T) + N('M68,22 L62,31 L69,36', 3, T))
def mon4():  # Đồng Hồ Ngưng: đồng hồ quả quýt đóng băng
    d = hai('a', '#cfe4f4', '#6f9cc4') + hai('b', '#f4fcff', '#c6e2f2') + hai('c', '#e4fbff', '#6fd0f4')
    bang = 'M8,60 L20,52 L24,74 L14,96 L4,80Z M92,56 L80,52 L74,78 L86,98 L97,78Z M30,82 L42,74 L46,99 L34,98Z M56,76 L68,82 L62,99 L54,96Z'
    return khung(d, P('M43,2 h14 v13 h-14Z', 'url(#a)') + P(tron(50, 50, 38), 'url(#a)') + P(tron(50, 50, 28), 'url(#b)') + P(bang, 'url(#c)'),
                 N(tron(50, 50, 28), 3, T) + N('M50,50 V30 M50,50 L62,56', 4.6, T) + N('M50,26v1M74,50h1M25,50h1', 4, T) + P(bang, 'url(#c)', f'stroke="{T}" stroke-width="3" stroke-linejoin="round"') + P(tron(50, 50, 3.4), '#e8323f'))
def mon5():  # Hơi Thở Rồng: đầu rồng phun lửa
    d = hai('a', '#ff8a6a', '#b8243a', 0, 0, 0, 100, .42) + hai('b', '#ffe07a', '#ff8a1e', 0, 0, 0, 100, .66) + hai('c', '#fff0d0', '#d9b98c')
    dau = 'M6,58 C4,34 18,20 38,20 L58,24 L82,34 L84,44 L66,46 L46,50 L62,58 L58,66 L40,68 C36,80 28,90 12,94 C16,82 8,72 6,58Z'
    lua = 'M54,54 C66,50 78,50 97,40 C94,52 98,58 94,66 C98,74 90,86 78,92 C80,84 74,82 68,84 C70,76 62,68 54,64Z'
    return khung(d, P('M30,24 C22,18 18,10 20,2 C28,10 38,12 48,22Z M14,34 C6,28 2,20 2,12 C10,18 18,20 26,24Z', 'url(#c)') + P(lua, 'url(#b)') + P(dau, 'url(#a)'),
                 P('M34,34 L50,38 L44,44 L36,42Z', '#ffe45a', f'stroke="{T}" stroke-width="2.6"') + P('M42,36 l3,1 l-1,6 l-3,-1Z', T) + N('M74,37l2,1', 4, T) + N('M46,50 L62,46 L66,46', 3, T) + P('M70,46 l3,7 l4,-8Z M58,48 l3,6 l4,-7Z', '#fff4e0', f'stroke="{T}" stroke-width="1.6"') + P('M66,62 C76,60 84,58 88,56 C86,66 84,74 78,78 C78,70 72,66 66,62Z', '#fff3b0') + N('M14,52c4,2 8,2 12,0M14,64c5,2 9,2 14,0', 3, T))
def tt0():  # Chậm: chân mắc mạng nhện
    d = hai('a', '#eef4ff', '#a9b8d8') + hai('b', '#9a7cff', '#5b3bd0')
    return khung(d, P(tron(50, 50, 44), 'url(#b)'), N('M50,8V92M12,28L88,72M12,72L88,28', 3.4, '#e6ecff') + N('M50,24 Q62,30 73,36 Q72,50 73,64 Q62,70 50,76 Q38,70 27,64 Q28,50 27,36 Q38,30 50,24Z', 3.4, '#e6ecff') + P('M34,40 L50,56 L66,40 V53 L50,69 L34,53Z M34,22 L50,38 L66,22 V33 L50,49 L34,33Z', 'url(#a)', f'stroke="{T}" stroke-width="4.5" stroke-linejoin="round"'))
def tt1():  # Ghim chân: xích
    d = hai('a', '#d8deea', '#8a94ac') + hai('b', '#ff8a6a', '#c0392b')
    return khung(d, P(tron(50, 50, 44), 'url(#b)'), ''.join(P(f'M{x-13},{y} a13,9 0 1 0 26,0 a13,9 0 1 0 -26,0Z M{x-6},{y} a6,3.4 0 1 1 12,0 a6,3.4 0 1 1 -12,0Z', 'url(#a)', f'fill-rule="evenodd" stroke="{T}" stroke-width="3" transform="rotate({g} {x} {y})"') for x, y, g in ((30, 28, 50), (42, 40, 50), (58, 58, 50), (70, 72, 50), (70, 28, -50), (58, 40, -50), (42, 58, -50), (30, 72, -50))) + P('M38,40h24v22h-24Z', 'url(#a)', f'stroke="{T}" stroke-width="4" stroke-linejoin="round"') + P('M50,45a4,4 0 0 1 2,7.500l1.500,6h-7l1.500,-6a4,4 0 0 1 2,-7.500Z', T))
def tt2():  # Cháy
    d = hai('a', '#ffb03a', '#f0461c') + hai('b', '#fff3a8', '#ffc83a')
    return khung(d, P('M52,4 C58,24 82,34 82,62 C82,82 68,95 50,95 C32,95 18,82 18,62 C18,48 26,40 32,30 C36,40 40,42 43,42 C40,26 44,14 52,4Z', 'url(#a)') , P('M51,46 C54,58 66,62 66,75 C66,86 59,91 50,91 C41,91 34,85 34,75 C34,66 40,62 43,56 C46,61 48,61 50,60 C49,54 49,50 51,46Z', 'url(#b)'))
def tt3():  # Bất tử
    d = hai('a', '#fff0b8', '#e8a92e') + hai('b', '#fffdf0', '#ffe08a')
    return khung(d, P('M50,5 L86,18 V48 C86,72 70,87 50,96 C30,87 14,72 14,48 V18Z', 'url(#a)'), P('M50,20 L56,42 L76,48 L56,54 L50,78 L44,54 L24,48 L44,42Z', 'url(#b)', f'stroke="{T}" stroke-width="4" stroke-linejoin="round"'))
if __name__ == '__main__':
    ra = sys.argv[1]
    for f in (s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, binhmau, mon2, mon3, mon4, mon5, tt0, tt1, tt2, tt3):
        im = Image.open(io.BytesIO(cairosvg.svg2png(f().encode(), output_width=640))).convert('RGBA').resize((160, 160), Image.LANCZOS)
        im.save(f'{ra}/{f.__name__}.webp', quality=92, method=6)
