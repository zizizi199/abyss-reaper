// Số liệu của bản mẫu: quái, trùm, vũ khí, thẻ, đợt.
export const TICK = 1 / 30;
export const WAVES = 30;
export const MAX_PLAYERS = 4;

export const E = { YEUTINH: 0, DOI: 1, TUSI: 2, LINH: 3, CHUONG: 4, XUONG: 5, BUPBE: 6, NUTU: 7, THAPNEN: 8, TUONGDA: 9, KHONGDAU: 10, THANGAT: 11, DAOHUYET: 12, CHETCHIM: 13, CAIBONG: 14, KEGACLO: 15, PHUTHUY: 16, PHONGCAM: 17, CHUATE: 18, CHUATE2: 19, CHUOT: 20, NHEN: 21, BANTAY: 22, GUONG: 23, BO: 24, DENLONG: 25, SONGSINH: 26 };
// wind: lấy đà (báo trước), hit: ra đòn, rest: hồi sau đòn. kieu: cách đánh (cao cào, phep bắn, dam đâm thẳng, chem chém ngang, nen nện đất, tho toả đạn quanh, luoi nhả lưới, dao chui đất trồi lên dưới chân, no nổ tung cả mình)
export const ENEMIES = [
  { name: 'Yêu Tinh Trộm', kieu: 'cao', hp: 30, speed: 3.3, dmg: 12, r: 0.38, mass: 1, xp: 1, range: 1.4, wind: 0.36, hit: 0.2, rest: 0.45, cd: 1.1 },
  { name: 'Dơi Hút Máu', kieu: 'cao', hp: 16, speed: 4.5, dmg: 8, r: 0.34, mass: 0.6, xp: 1, range: 1.4, wind: 0.32, hit: 0.24, rest: 0.3, cd: 1.3, fly: true },
  { name: 'Tu Sĩ Hắc Ám', kieu: 'phep', hp: 34, speed: 2.3, dmg: 12, r: 0.42, mass: 1.2, xp: 2, range: 9.5, wind: 0.75, hit: 0.12, rest: 0.6, cd: 2.9 },
  { name: 'Lính Canh Hầm Mộ', kieu: 'dam', hp: 125, speed: 2.2, dmg: 20, r: 0.52, mass: 3.5, xp: 4, range: 2.5, wind: 0.62, hit: 0.18, rest: 0.75, cd: 1.6 },
  { name: 'Quỷ Chuông Tận Thế', hp: 12000, speed: 2.5, dmg: 28, r: 1.15, mass: 60, xp: 60, boss: true },
  { name: 'Lính Xương', kieu: 'chem', hp: 42, speed: 2.7, dmg: 13, r: 0.4, mass: 1.3, xp: 1, range: 1.75, wind: 0.5, hit: 0.2, rest: 0.6, cd: 1.3 },
  { name: 'Búp Bê Nguyền', kieu: 'cao', hp: 26, speed: 4.1, dmg: 12, r: 0.34, mass: 0.8, xp: 1, range: 1.4, wind: 0.3, hit: 0.2, rest: 0.35, cd: 0.9 },
  { name: 'Nữ Tu Khóc', kieu: 'tho', hp: 62, speed: 2, dmg: 12, r: 0.42, mass: 1.4, xp: 3, range: 7, wind: 0.95, hit: 0.15, rest: 0.8, cd: 3.4 },
  { name: 'Kẻ Thắp Nến', kieu: 'cao', hp: 78, speed: 2.7, dmg: 15, r: 0.46, mass: 1.8, xp: 2, range: 1.5, wind: 0.42, hit: 0.2, rest: 0.55, cd: 1.3, chay: true },
  { name: 'Tượng Quỷ', kieu: 'nen', hp: 170, speed: 2.2, dmg: 24, r: 0.56, mass: 4.5, xp: 5, range: 2.3, wind: 0.8, hit: 0.2, rest: 0.8, cd: 1.9 },
  { name: 'Kỵ Sĩ Không Đầu', kieu: 'chem', hp: 130, speed: 3, dmg: 21, r: 0.48, mass: 3.2, xp: 4, range: 2.1, wind: 0.5, hit: 0.2, rest: 0.55, cd: 1.2 },
  { name: 'Thần Gặt', kieu: 'cao', hp: 56, speed: 3.5, dmg: 17, r: 0.4, mass: 1, xp: 2, range: 1.6, wind: 0.42, hit: 0.22, rest: 0.45, cd: 1.2, fly: true },
  // trùm phụ và trùm chính
  { name: 'Táng Chủ Vạn Mộ', hp: 4200, speed: 2.5, dmg: 24, r: 1.0, mass: 60, xp: 45, boss: true, phu: true },
  { name: 'Ác Thần Thâm Uyên', hp: 36000, speed: 2.4, dmg: 31, r: 1.1, mass: 60, xp: 70, boss: true, phu: true },
  { name: 'Hắc Ảnh Vô Diện', hp: 210000, speed: 3.6, dmg: 42, r: 0.6, mass: 60, xp: 100, boss: true, phu: true, xa: 4.5 },
  { name: 'Ngục Chủ Hỏa Luyện', hp: 900000, speed: 2.6, dmg: 72, r: 1.15, mass: 60, xp: 140, boss: true, phu: true },
  { name: 'Nữ Hoàng Huyết Nguyệt', hp: 76000, speed: 2.7, dmg: 36, r: 0.9, mass: 60, xp: 90, boss: true, xa: 5.5 },
  { name: 'Thánh Ca Tử Vong', hp: 460000, speed: 1.9, dmg: 62, r: 1.2, mass: 60, xp: 120, boss: true, xa: 4 },
  { name: 'Chúa Tể Vực Thẳm', hp: 860000, speed: 2.6, dmg: 80, r: 1.2, mass: 60, xp: 0, boss: true, sau: 19 },
  { name: 'Ma Thần Vực Thẳm', hp: 860000, speed: 3.4, dmg: 85, r: 1.0, mass: 60, xp: 0, boss: true },
  // quái không mang dáng người. bay: đi theo bầy mấy con; phan: dội tên và cầu bay tới từ trước mặt; tach: chết thì tách ra hai con khác
  { name: 'Chuột Dịch Hạch', kieu: 'cao', hp: 13, speed: 4.2, dmg: 7, r: 0.32, mass: 0.6, xp: 0.5, range: 1.3, wind: 0.3, hit: 0.2, rest: 0.35, cd: 1, bay: 6 },
  { name: 'Nhện Khâu Xác', kieu: 'luoi', hp: 58, speed: 3, dmg: 13, r: 0.5, mass: 1.6, xp: 2, range: 7.5, wind: 0.7, hit: 0.2, rest: 0.6, cd: 3.4 },
  { name: 'Bàn Tay Mộ', kieu: 'dao', hp: 90, speed: 2.3, dmg: 16, r: 0.52, mass: 2.4, xp: 3, range: 7, wind: 1.05, hit: 0.3, rest: 0.9, cd: 2.8 },
  { name: 'Gương Ma', kieu: 'phep', hp: 95, speed: 1.9, dmg: 13, r: 0.5, mass: 2.6, xp: 5, range: 8.5, wind: 0.85, hit: 0.15, rest: 0.7, cd: 3.2, fly: true, phan: true },
  { name: 'Bọ Lư Hương', kieu: 'no', hp: 70, speed: 3.4, dmg: 26, r: 0.55, mass: 3.2, xp: 3, range: 2, wind: 0.95, hit: 0.1, rest: 0.1, cd: 0.3, chay: true },
  { name: 'Hồn Đèn Lồng', kieu: 'cao', hp: 18, speed: 3.2, dmg: 9, r: 0.34, mass: 0.7, xp: 1, range: 1.4, wind: 0.38, hit: 0.22, rest: 0.5, cd: 1.3, fly: true },
  { name: 'Ma Trơi Song Sinh', kieu: 'cao', hp: 105, speed: 2.4, dmg: 17, r: 0.5, mass: 2.2, xp: 3, range: 1.6, wind: 0.5, hit: 0.22, rest: 0.6, cd: 1.4, tach: 25 },
];
/** Đợt có trùm. 5, 12, 19, 27 là trùm phụ; 8, 15, 23, 30 là trùm chính và hết một khu. */
export const TRUM_DOT = { 5: E.DAOHUYET, 8: E.CHUONG, 12: E.CHETCHIM, 15: E.PHUTHUY, 19: E.CAIBONG, 23: E.PHONGCAM, 27: E.KEGACLO, 30: E.CHUATE };
export const KHU = [{ den: 8, ten: 'Hầm Mộ' }, { den: 15, ten: 'Thánh Đường Ngập Nước', hiem: 'Triều dâng làm chậm chân, hãy lên bệ khô' }, { den: 23, ten: 'Nhà Hát Phong Cầm', hiem: 'Tránh dải phím sáng, coi chừng đèn tắt' }, { den: 30, ten: 'Đáy Vực', hiem: 'Đất nứt ra lửa, vòng lửa sẽ khép lại' }];
/** Từ cấp 8 mỗi cấp cần thêm chừng này hồn, để không gom đủ mọi món quá sớm. */
export const CAP_CHAM = 0.45;
/** Tốc độ hồi chiêu của vũ khí theo bậc, nhân vào thời gian chờ gốc: bậc I chỉ còn 0,6 (chờ gấp 1,67 lần), nâng bậc thì nhanh dần. leg: huyền thoại, tính theo bậc của chính nó. Lính xương có nhịp gọi riêng ở XUONG. */
export const TOC_VK = { dau: 0.6, them: 0.06, leg: 0.8, legThem: 0.03 };
/** Hệ số quản trị viên chỉnh được lúc game đang chạy (xem cauhinh.js). 1 là như trong mã; bốn mục sau là tỉ lệ thật. */
/** hon2, hon3, hon4: chơi đông thì quái ra nhiều hơn mà ai cũng nhận đủ hồn, nên mỗi người chỉ nhận chừng này phần để mua được ngang chơi một mình. */
export const CH = { quaiMau: 1, quaiDon: 1, quaiChay: 1, ra: 1, dong: 1, trumMau: 1, trumDon: 1, nguoiMau: 1, nguoiDon: 1, xu: 1, kn: 1, cho: 1, timRoi: 0.02, timHoi: 0.12, hoiKhu: 0.2, chonThe: 10, chonVat: 20, gioCho: 60, giuCho: 180, danDon: 0.75, donCuoi: 0.1, sung: 4, hon: 1, hon2: 0.7, hon3: 0.5, hon4: 0.4, thongBao: '' }; // chonThe, chonVat, gioCho: số giây chờ mọi người khi chơi đội (thẻ nâng cấp, thánh vật của trùm, Chợ); giuCho: số giây giữ chỗ cho người mất kết nối
// // timRoi: quái thường chết rơi tim; timHoi: tim hồi mấy phần máu; hoiKhu: sang khu mới hồi mấy phần
/** Tốc đánh riêng của từng vũ khí, cũng do quản trị viên chỉnh. */
export const NHANH = Array.from({ length: 24 }, () => 1);
/** Bảng cân bằng, mỗi vũ khí ba số: sức ở bậc I, sức ở bậc V (các bậc giữa nội suy), và hệ số tập trung (nhân thêm khi quanh người còn ít quái).
 * Do máy dò bằng tools/can-bang.mjs để các vũ khí cùng loại mạnh ngang nhau. Đổi công thức hay thêm vũ khí thì chạy lại, đừng sửa tay. */
export const SUC = [[0.53, 0.37, 1.32], [4.34, 2.76, 0.48], [4.59, 1.21, 0.46], [2.17, 1.24, 1.11], [0.84, 0.27, 0.94], [0.32, 0.4, 2.22], [0.82, 0.65, 0.73], [0.83, 0.61, 1.72], [0.54, 0.38, 2.71], [0.84, 0.54, 3.2], [0.72, 0.58, 2.82], [1.14, 0.7, 1.4], [0.45, 0.61, 3.2], [2.11, 1.46, 0.41], [0.92, 0.85, 0.4], [0.62, 0.98, 1.42], [0.72, 0.44, 1.97], [0.73, 0.54, 0.9], [0.86, 2.25, 0.46], [0.75, 0.66, 2.16], [1.73, 1.78, 0.59], [0.75, 0.52, 1.21], [1.11, 0.95, 2.42], [0.47, 0.67, 2.59]];
/** p.it: 1 khi quanh người chỉ còn một con, 0 khi từ 20 con trở lên. */
export const suc = (i, lv, p) => (SUC[i][0] + (SUC[i][1] - SUC[i][0]) * (Math.max(1, lv) - 1) / 4) * SUC[i][2] ** (p?.it || 0);
export const tocVk = (lv, leg) => (leg ? TOC_VK.leg + TOC_VK.legThem * (lv - 1) : TOC_VK.dau + TOC_VK.them * (Math.max(1, lv) - 1));
/** Ghép huyền thoại: đủ điều kiện rồi thì mỗi lần chọn thẻ có dau phần trăm hiện ra, mỗi lần trượt cộng thêm truot, mỗi món huyền thoại đã có trừ bot (không dưới san). */
export const GHEP = { dau: 0.25, truot: 0.08, bot: 0.05, san: 0.08 };
/** Lời Nguyền: phá đảo ở bậc nào thì mở bậc kế. Tác dụng cộng dồn từ bậc I. xu: phần Xu Cổ thưởng thêm. */
export const LOI = [
  { mo: 'Không có lời nguyền', xu: 0 }, { mo: 'Quái trâu hơn 20%', xu: 0.25 }, { mo: 'Quái đánh đau hơn 25%', xu: 0.5 }, { mo: 'Sang map mới không hồi máu', xu: 0.75 }, { mo: 'Hiểm họa dồn dập hơn', xu: 1 }, { mo: 'Trùm trâu hơn 40%, quái đông hơn', xu: 1.5 },
];
export const LA_MA = ['0', 'I', 'II', 'III', 'IV', 'V'];
/** Hiểm họa của ba khu sau (luật ở hiem.js), tính bằng giây và mét. dmg: sát thương gốc, nhân theo đợt như quái. */
export const DAT = { dmg: 14, dau: 6, lut: 0.9, trieu: { nghi: 19, cho: 2.4, dai: 7, r: 3.1, tay: 1.6 }, dan: { nghi: 9, nhip: 4, cach: 0.6 }, den: { dai: 7 }, khe: { nghi: 5.5, dai: 5, o: 7, dmg: 0.28 }, lua: { r: 6.8, dai: 7, dmg: 0.26 } };
/** Lửa dưới đất đốt một người nhiều nhất một lần mỗi chừng này giây, dù đứng trên mấy hố chồng nhau. */
export const NHIP_LUA = 0.8;
/** Bề dày của vành lửa: chỉ dải này mới cháy. Luật và hình dùng chung. */
export const VANH_LUA = 2.2;
export const khuCua = (w) => Math.max(0, KHU.findIndex((k) => w <= k.den));
// trạng thái quái
export const ST = { RISE: 0, MOVE: 1, WIND: 2, HIT: 3, REST: 4, STUN: 5 };
export const KHE = 0.42; // nửa bề rộng khe hở giữa ba vùng đỏ của chiêu chuông (radian)
export const TAM_CHUONG = 6.4; // sóng chuông chạy xa chừng này mét rồi tắt
// chiêu của trùm, gửi kèm trạng thái
export const SK = { NONE: 0, NEN: 1, CHUONG: 2, LUA: 3, GIAM: 4, QUAT: 5, XOAY: 6, MUA: 7, GOI: 8, TIA: 9, HO: 10, LAN: 11, VONG: 12, TRAO: 13, PHIM: 14, NGUYET: 15, KEO: 16, LO: 17 };
/** Dáng của từng chiêu trên hình. */
export const DANG_SK = ['', 'nen', 'nang', 'ran', 'nhay', 'phep', 'ran', 'giang', 'giang', 'nang', 'nen', 'lan', 'giang', 'nen', 'giang', 'ran', 'phep', 'ran'];

export const WEAPONS = [
  { name: 'Kiếm Tro', desc: 'Chém phía trước, nhát thứ ba rộng hơn và đốt cháy quái', v5: 'Nhát thứ ba phóng kiếm khí lửa bay xa', color: '#ff8a3d' },
  { name: 'Băng Luân', desc: 'Vòng băng xoay quanh người, làm chậm rồi đóng băng quái', v5: 'Vành băng định kỳ bung rộng gấp rưỡi', color: '#9fe3ff' },
  { name: 'Cầu Hư Không', desc: 'Bắn cầu bóng tối tự tìm mục tiêu, bậc cao nảy thêm nhiều con', v5: 'Cầu nổ thành hố đen kéo quái lại', color: '#a06bff' },
  { name: 'Trượng Dẫn Sét', desc: 'Phóng tia sét lan từ con này sang con khác', v5: 'Con cuối chuỗi bị sét trời giáng và choáng', color: '#ffe45a' },
  { name: 'Nỏ Máu', desc: 'Bắn mũi tên xuyên thấu, nhắm vào con nhiều máu nhất', v5: 'Mũi cuối mỗi loạt là đại tiễn, luôn chí mạng', color: '#e0304a' },
  { name: 'Búa Hành Lễ', desc: 'Giáng búa xuống nơi đông quái nhất, gây choáng', v5: 'Dư chấn lan thêm một vòng rộng', color: '#ffe9a8' },
  { name: 'Kinh Gọi Hồn', desc: 'Triệu hồi lính xương, hết thời gian thì phát nổ', v5: 'Lính xương chém trọn vòng, hết giờ nổ to gấp rưỡi', color: '#d9d2c0' },
  { name: 'Lưỡi Hái Linh Hồn', desc: 'Quét một vòng, kéo quái lại gần và kết liễu con yếu máu', v5: 'Nhát thứ ba quét rộng gấp rưỡi, kết liễu mạnh hơn', color: '#7dffb0' },
  // huyền thoại: chỉ có khi ghép hai vũ khí bậc cao nhất (a, b) và đang có thuộc tính tương ứng (can)
  { name: 'Đại Kiếm Phán Quyết', desc: 'Chém trọn một vòng, cứ hai nhát lại gọi thánh kiếm giáng xuống', v5: 'Thánh kiếm toả bốn luồng kiếm khí', color: '#ffc95c', leg: true, a: 0, b: 5, can: 'dmg' },
  { name: 'Bão Từ Băng Giá', desc: 'Vành băng mang sét, định kỳ đóng băng mọi quái xung quanh', v5: 'Sét giáng xuống những con vừa bị đóng băng', color: '#c8f4ff', leg: true, a: 1, b: 3, can: 'rate' },
  { name: 'Đạo Quân Tử Thần', desc: 'Gọi Tử Thần lao vào đám đông, kết liễu những con yếu máu', v5: 'Quét thêm nhát thứ hai rộng hơn', color: '#b98cff', leg: true, a: 7, b: 6, can: 'hp' },
  { name: 'Mắt Vực Thẳm', desc: 'Phóng tia huỷ diệt xuyên qua mọi quái trên đường', v5: 'Tia tắt thì con ngươi nổ tung ở đích', color: '#ff4a76', leg: true, a: 2, b: 15, can: 'crit' },
  { name: 'Bình Hỏa Ngục', desc: 'Ném bình lửa, tạo vũng cháy thiêu đốt quái bên trong', v5: 'Vũng lửa khi tàn sẽ phun trào', color: '#ff5a1f' },
  { name: 'Cung Sương Giá', desc: 'Bắn tên băng làm chậm, trúng đích thì vỡ thành nhiều mảnh', v5: 'Trúng đích là đóng băng, mảnh văng mọi phía', color: '#bfefff' },
  { name: 'Lông Quạ Gọi Sét', desc: 'Phóng lông quạ bay đi rồi quay về, gây sát thương cả hai lượt', v5: 'Lông quay về gọi sét đánh theo', color: '#e6d64a' },
  { name: 'Gai Máu', desc: 'Gai nhọn đâm lên thành hàng, ghim chân quái', v5: 'Cuối hàng nở một đoá gai khổng lồ', color: '#c81a44' },
  { name: 'Thiên Thạch Băng Hỏa', desc: 'Gọi thiên thạch lửa và băng rơi xuống đầu quái', v5: 'Mỗi loạt kèm một thiên thạch khổng lồ', color: '#ff9ad5', leg: true, a: 12, b: 13, can: 'area' },
  { name: 'Bầy Quạ Huyết Lôi', desc: 'Thả bầy quạ đuổi theo quái, cắn xé và giật sét', v5: 'Bầy quạ tan thành mưa lông máu', color: '#ff6a8a', leg: true, a: 4, b: 14, can: 'speed' },
  { name: 'Khiên Thánh', desc: 'Khiên bay quanh húc quái, định kỳ dựng lớp chắn vài giây, đỡ trọn một đòn', v5: 'Lớp chắn tắt hay vỡ đều nổ sóng thánh', color: '#4fb8ff' },
  { name: 'Trống Da Quỷ', desc: 'Nện trống đẩy lùi quái xung quanh, nhịp thứ ba mạnh nhất và gây choáng', v5: 'Nhịp thứ ba dội thêm hai vòng sóng', color: '#ff7d6a' },
  { name: 'Sương Ôn Dịch', desc: 'Quái nhiễm bệnh mất máu dần, chết thì lây sang con bên cạnh', v5: 'Quái chết vì nhiễm bệnh thì nổ độc', color: '#b4e04a' },
  { name: 'Đầu Lâu Cười', desc: 'Ném đầu lâu nảy từ con này sang con khác, càng nảy nổ càng to', v5: 'Cú nảy cuối tách thành ba đầu lâu nhỏ', color: '#7dffb0' },
  { name: "Susano'o Giáng Thế", desc: 'Chiến thần samurai chém quái bằng trường đao, đỡ đòn thay bạn', v5: 'Cứ ba đao bồi một nhát chữ thập', color: '#8f7bff', leg: true, a: 18, b: 19, can: 'armor' },
  { name: 'Cốt Long Ôn Dịch', desc: 'Gọi rồng xương lượn xuyên đám đông, gieo dịch bệnh khắp nơi', v5: 'Rồng tan thì long châu nổ, gieo dịch cả vùng', color: '#9dff6a', leg: true, a: 20, b: 21, can: 'xp' },
];
/** Tên và mảnh bay thẳng: tốc độ theo loại (1 nỏ, 4 tên băng, 5 lông quạ, 7 mảnh băng, 8 kiếm khí lửa, 9 đại tiễn máu, 10 lông máu). Hình và luật dùng chung. */
export const V_TEN = { 1: 27, 4: 17, 5: 15, 7: 13, 8: 16, 9: 30, 10: 17 };
/** Lông quạ: bay đi chừng này giây rồi quay về. */
export const VONG_VE = 0.42;
/** Đạn bay nhanh theo tốc đánh, có chặn hai đầu. */
export const bayNhanh = (nhip) => Math.max(0.8, Math.min(1.8, nhip));
/** Lính xương theo bậc sách: số con tối đa, số giây tồn tại, số giây giữa hai lần gọi. Sống ngắn hơn nhịp gọi nên luôn có lúc vắng xương. Mỗi người không bao giờ quá ba con. */
export const XUONG = { con: [0, 1, 1, 2, 2, 3], song: [0, 3, 3.5, 4, 4.5, 5], nhip: [6, 5, 4.6, 3.4, 3.1, 2.5], max: 3 };
export const WEAPON_MAX = 5; // vũ khí thường và huyền thoại đều có 5 bậc
export const O_VK = 6, O_TT = 6; // sáu ô vũ khí, sáu ô thuộc tính
/** Sáu nhân vật: vũ khí khởi đầu và điểm riêng, theo bản Godot. */
/** dac: đặc tính riêng của từng người, hiện ở màn chọn nhân vật. Số liệu nằm ngay cạnh: power sát thương, rate tốc đánh, area tầm đánh, xuong sát thương lính xương, chiu phần sát thương phải nhận. */
export const HEROES = [
  { id: 'kael', name: 'Kael', title: 'Kiếm Sĩ Tro Tàn', weapon: 0, hp: 50, speed: 1, power: 1.25, rate: -0.1, dac: ['Đòn Nặng', '+25% sát thương, chậm tay hơn 10%'], truyen: 'Bảy lần xuống vực, bảy lần bò lên từ tro. Lần này hắn xuống để đòi nợ.', color: '#ff8a3d' },
  { id: 'seraphine', name: 'Seraphine', title: 'Pháp Sư Hư Không', weapon: 2, hp: 42, speed: 1.02, area: 0.2, orb: 1, no: 0.9, dac: ['Phép Lan', '+20% tầm đánh, thêm một cầu phép và cầu nổ lan'], truyen: 'Nàng bán chiếc bóng của mình cho Hư Không, đổi lấy thứ quyền năng không ai dám gọi tên.', color: '#a45cff' },
  { id: 'vesna', name: 'Vesna', title: 'Thợ Săn Huyết Nguyệt', weapon: 4, hp: 44, speed: 1.06, crit: 0.05, power: 0.88, rate: 0.2, dac: ['Nhanh Tay', '+20% tốc đánh, chạy nhanh, mỗi đòn nhẹ hơn 12%'], truyen: 'Người sống sót cuối cùng của ngôi làng dưới trăng máu. Nàng chưa từng bắn trượt hai lần.', color: '#e0304a' },
  { id: 'morthis', name: 'Morthis', title: 'Kẻ Gọi Hồn', weapon: 6, hp: 48, speed: 1, noXac: 0.3, dac: ['Nổ Xác', 'Quái chết bởi mọi vũ khí có 30% nổ tung, gây sát thương quanh xác'], truyen: 'Ông đổi mạng sống lấy một cái nhìn vào vực thẳm. Vực thẳm đã nhìn lại.', color: '#d9d2c0' },
  { id: 'aldric', name: 'Aldric', title: 'Hiệp Sĩ Thánh Sa Ngã', weapon: 18, hp: 58, speed: 0.92, stats: { armor: 1 }, chiu: 0.94, dac: ['Thành Lũy', 'Nhiều máu nhất, nhận ít hơn 6% sát thương, đi chậm'], truyen: 'Vị thánh bị trục xuất, vẫn giơ khiên che cho những kẻ đã nguyền rủa mình.', color: '#ffe9a8' },
  { id: 'khongten', name: 'Vô Danh', title: 'Kẻ Gặt Vực Thẳm', weapon: 21, hp: 42, speed: 1.02, reap: true, dac: ['Gặt Hồn', 'Mỗi quái hạ được, mọi vũ khí +0,3% sát thương, tối đa 50%'], truyen: 'Không ai còn nhớ tên hắn, kể cả những kẻ hắn đã gặt.', color: '#7dffb0' },
];
export const STATS = [
  { id: 'dmg', name: 'Lưỡi Tế', desc: '+14% sát thương', max: 5 },
  { id: 'rate', name: 'Nhịp Trống Trận', desc: '+10% tốc đánh', max: 5 },
  { id: 'hp', name: 'Tim Đá', desc: '+20 máu tối đa', max: 5 },
  { id: 'speed', name: 'Gót Quạ', desc: '+6% tốc chạy', max: 5 },
  { id: 'armor', name: 'Da Sắt', desc: 'Giảm 2 sát thương mỗi đòn', max: 5 },
  { id: 'reach', name: 'Tay Dài', desc: '+25% tầm nhặt', max: 5 },
  { id: 'crit', name: 'Ấn Sát Thủ', desc: '+5% chí mạng', max: 5 },
  { id: 'area', name: 'Nhẫn Khổng Lồ', desc: '+6% tầm đánh', max: 5 },
  { id: 'xp', name: 'Hũ Linh Hồn', desc: '+8% kinh nghiệm', max: 5 },
  { id: 'gai', name: 'Tim Gai Sắt', desc: 'Bị đánh thì phản 12 sát thương', max: 5 },
  { id: 'trum', name: 'Sừng Diệt Chúa', desc: '+9% sát thương lên trùm và quái to', max: 5 },
  { id: 'day', name: 'Mặt Nạ Điên', desc: '+15% lực đẩy lùi', max: 5 },
];

/** Vũ khí bậc I chỉ có chừng này sức, từ bậc II trở đi mới đủ. */
export const BAC_1 = 0.8;
/** Máu tối đa thêm theo cấp trong trận: tới cấp 25 (khoảng đợt 7) chưa được gì, sau đó mỗi cấp thêm 0,8. Đầu trận yếu, về sau cứng dần. */
export const mauCap = (lv) => Math.floor(Math.max(0, lv - 25) * 0.8);
/** Vật phẩm rơi trên sân: 0 hồn, 1 tim, 2–5 là bốn món hiếm chỉ có trong nến xanh. ti: tỉ lệ giữa bốn món; dai: giây tác dụng. */
export const MON = [null, null,
  { ten: 'Hồn Triệu', mo: 'Hút hết hồn trên sân', mau: '#6ff5cf', ti: 40, dai: 0 },
  { ten: 'Chuông Diệt Hồn', mo: 'Giết sạch quái trong màn hình', mau: '#ffc85a', ti: 15, dai: 0 },
  { ten: 'Đồng Hồ Ngưng', mo: 'Quái đứng im 4 giây', mau: '#a8ecff', ti: 20, dai: 4 },
  { ten: 'Hơi Thở Rồng', mo: 'Phun lửa thật xa trong 6 giây', mau: '#ff8a2a', ti: 25, dai: 6 },
];
/** Trạng thái của người chơi, mỗi cái một bit trong gói tin. xau: có hại; dai: giây tác dụng (0 là không đếm). */
export const TT = [
  { ten: 'Chậm', hinh: 'tt0', mau: '#b9a2ff', xau: true, dai: 0 }, { ten: 'Ghim chân', hinh: 'tt1', mau: '#ff8a6a', xau: true, dai: 0 }, { ten: 'Cháy', hinh: 'tt2', mau: '#ff9a3a', xau: true, dai: 0 },
  { ten: 'Bất tử', hinh: 'tt3', mau: '#ffd76a', dai: 0 }, { ten: 'Lửa rồng', hinh: 'mon5', mau: '#ff8a2a', dai: 6 }, { ten: 'Ngưng thời gian', hinh: 'mon4', mau: '#a8ecff', dai: 4 },
];
/** Hơi Thở Rồng phun xa chừng này mét. */
export const LUA_XA = 9;
/** Nến xanh: số ngọn mỗi đợt, và mỗi ngọn vỡ ra món hiếm hay tim với tỉ lệ nào; còn lại là hồn. */
export const NEN = { dot: 4, trum: 2, hiem: 0.28, tim: 0.1 };
/** Hướng máy quay nhìn xuống sân (radian), để biết con nào đang ở trong màn hình. */
export const HUONG_MAY = Math.PI / 4;
export const xpNeed = (lv) => Math.floor(4 + lv * 1.4 + Math.max(0, lv - 8) * CAP_CHAM);
/** Vũ khí huyền thoại dùng vũ khí i làm nguyên liệu. */
export const ghepVoi = (i) => { const k = WEAPONS.findIndex((w) => w.leg && (w.a === i || w.b === i)); return k < 0 ? null : { k, ban: WEAPONS[k].a === i ? WEAPONS[k].b : WEAPONS[k].a, can: STATS.findIndex((s) => s.id === WEAPONS[k].can) }; };
export const waveTime = (w) => Math.min(24 + w * 6, 50);
/** Tỉ lệ từng loại quái: [đợt bắt đầu, { loại: tỉ lệ }]. Mỗi khu có dàn quái riêng, loài mới vào từ từ. */
const DAN = [
  [1, { 0: 8, 1: 2, 25: 3 }], [2, { 0: 5, 1: 3, 2: 1, 5: 3, 25: 1, 20: 1 }], [3, { 0: 5, 1: 2, 2: 2, 3: 1, 5: 3, 20: 1 }], [4, { 0: 4, 1: 3, 2: 1.5, 3: 1, 5: 4, 20: 1, 21: 1.2 }], [5, { 0: 4, 1: 2, 5: 3 }], [6, { 0: 3, 1: 2, 2: 1.5, 3: 1, 5: 3, 20: 0.8, 22: 1.5, 26: 1 }], [7, { 0: 3, 1: 2, 2: 1.5, 3: 1.5, 5: 3, 21: 1, 24: 1.3, 26: 1 }],
  [9, { 5: 4, 1: 3, 7: 1, 3: 2, 22: 1.6, 21: 1 }], [10, { 5: 3, 1: 3, 7: 1, 3: 1.5, 11: 2, 24: 1.2, 20: 0.7 }], [12, { 5: 4, 1: 3, 11: 1 }], [13, { 5: 3, 11: 3, 7: 1.2, 3: 2, 2: 1, 23: 1, 22: 1.3 }], [15, { 1: 5, 11: 3 }],
  [16, { 6: 6, 8: 3, 2: 1, 26: 1.6, 23: 0.8 }], [17, { 6: 5, 8: 3, 7: 1.2, 21: 1.5, 24: 1.4 }], [18, { 6: 4, 8: 3, 7: 1, 9: 1.4, 26: 1.2, 20: 0.7 }], [19, { 6: 5, 8: 2 }], [20, { 6: 4, 8: 3, 9: 2, 7: 1.2, 23: 1, 22: 1.4 }], [22, { 6: 4, 8: 3, 9: 1.5, 21: 1.4, 24: 1.6, 26: 1.3 }], [23, { 6: 6, 8: 2 }],
  [24, { 11: 4, 10: 3, 5: 3, 24: 1.4, 25: 2 }], [25, { 11: 3, 10: 3, 9: 1.5, 2: 1.5, 5: 2, 22: 1.6, 23: 0.9 }], [27, { 11: 4, 10: 2, 8: 2 }], [28, { 11: 3, 10: 3, 9: 2, 7: 1.2, 6: 2, 21: 1.2, 26: 1.4, 24: 1.2 }], [30, { 11: 3, 10: 1, 5: 4 }],
];
export const dan = (w) => Object.entries(DAN.filter((d) => d[0] <= w).at(-1)[1]).map(([k, v]) => [+k, v]);
export const hpScale = (w, n) => (1 + (w - 1) * 0.55 + Math.max(0, w - 7) ** 2 * 0.36 + Math.max(0, w - 14) ** 2 * 1.0) * (1 + (n - 1) * 0.55);
/** CH.donCuoi: từ đợt 17 mỗi đợt quái đánh đau thêm chừng này. CH.danDon: sức của đạn so với cú đánh gần. CH.sung: số quái biết bắn đứng cùng lúc, mỗi đồng đội thêm 2. */
export const dmgScale = (w) => 1 + Math.min(w - 1, 8) * 0.085 + Math.max(0, w - 9) * 0.125 + Math.max(0, w - 16) * CH.donCuoi;
/** Đạn của quái thường: từ đợt 13 đạn bay kín sân nên mỗi viên nhẹ hơn cú đánh gần. */
export const danScale = (w) => dmgScale(w) * (w >= 13 ? CH.danDon : 1);
/** Hồn rơi ra đáng giá hơn ở đợt sau, để cuối ván đủ cấp hoàn thành bộ đồ. */
export const xpScale = (w) => 1 + Math.max(0, w - 4) * 0.045;
export const spawnRate = (w, n) => Math.min(1.05 + w * 0.2, 3.2) * (1 + (n - 1) * 0.65) * CH.ra;
export const maxAlive = (w, n) => Math.round((Math.min(16 + w * 5, 64) + (n - 1) * 16) * CH.dong); // một người 64 con, bốn người 112 con

/** Chiêu đặc biệt của sáu nhân vật, cùng thứ tự với HEROES. nap: giây nạp đầy; dai: thời gian diễn ra; r: bán kính. */
export const CHIEU = [
  { ten: 'Món Nợ Tro Tàn', mo: 'Thủ thế chặn mọi đòn, rồi nổ lửa trả lại', nap: 40, dai: 1.2, r: 3.4 },
  { ten: 'Giếng Hư Không', mo: 'Mở giếng hút quái lại rồi sập', nap: 44, dai: 1.8, r: 3.6 },
  { ten: 'Huyết Nguyệt Giáng', mo: 'Gọi trăng máu, tên máu trút xuống con mồi', nap: 40, dai: 3, r: 9 },
  { ten: 'Lễ Thế Mạng', mo: 'Lính xương dụ quái rồi phát nổ', nap: 48, dai: 3.5, r: 8 },
  { ten: 'Thánh Luân Giáng Thế', mo: 'Vòng thánh chặn quái và đạn', nap: 50, dai: 4, r: 2.3 },
  { ten: 'Giờ Gặt', mo: 'Bốn nhát hái rộng dần, gặt con sắp chết để nhát sau mạnh hơn', nap: 44, dai: 2.2, r: 5.4 },
];

/** Sự kiện gửi kèm ảnh chụp trạng thái: số thứ tự dùng chung hai đầu. Mỗi số trong gói tin tối đa 327, nên sát thương lên quái (HURT_E) gửi đi đã chia 100. */
export const EV = {
  SWING: 1, HURT_E: 2, KILL: 3, HURT_P: 4, DROP: 6, TAKE: 7, SHOT: 8, SHOT_END: 9, RING: 10, WARN: 11, BOLT: 12, ZAP: 13,
  LEVEL: 14, WAVE: 15, DOWN: 16, REVIVE: 17, SLAM: 18, BOSS: 19, CLEAR: 20, BOLT_END: 21, BLOCK: 22, HEAL: 23, LINE: 24, CAST: 25, CALL: 27, KHE: 28, BURST: 29, FUSE: 30, ZONE: 31, SPIKE: 32, METEOR: 33,
  CHIEU: 34, CHIEU_NO: 35, DAU: 36, TEN_MAU: 37, TIA: 38, HO: 39, AN: 40, LO: 41, KEO: 42, HOA: 43, KHU: 44, RUONG: 45, RUONG_MO: 46, CONG: 47, QUA: 48, DO: 49, HON: 50, PHAN: 51, NEN: 52, MON: 53, ROI: 54, DONG: 55, GAT: 56, MAT: 57, BAYQUA: 58, CHAY: 59, BANG: 60, TRIEU: 61, DENTAT: 62, KHIEN: 63, TRONG: 64, BENH: 65, DAULAU: 66, DAM: 67, RONG: 68, XAC: 69, V5: 70,
};
