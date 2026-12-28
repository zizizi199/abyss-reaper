// Khởi động API: mở cơ sở dữ liệu, dựng bảng, nghe cổng. Render đặt PORT và NODE_ENV=production.
import { moKho } from './kho.js';
import { donDep, taoUngDung } from './ung-dung.js';

const kho = await moKho(), cong = +process.env.PORT || 5220; await kho.dungBang(); donDep(kho).catch((e) => console.error('Dọn sổ thao tác:', e.message));
const may = taoUngDung(kho).listen(cong, '0.0.0.0', () => console.log(`API chạy ở cổng ${cong}, dữ liệu: ${process.env.DATABASE_URL ? 'PostgreSQL' : 'PGlite trong bộ nhớ (chỉ để thử)'}`));
// Render báo SIGTERM trước khi tắt: trả lời nốt rồi mới nghỉ
for (const s of ['SIGTERM', 'SIGINT']) process.once(s, () => { may.close(async () => { await kho.dong(); process.exit(0); }); setTimeout(() => process.exit(0), 8000).unref(); });
