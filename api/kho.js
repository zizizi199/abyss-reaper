// Nối cơ sở dữ liệu. Có DATABASE_URL thì dùng PostgreSQL (Neon); không có thì chạy PGlite ngay trong máy để thử.
import { readFile } from 'node:fs/promises';

const BANG = await readFile(new URL('./bang.sql', import.meta.url), 'utf8');

export async function moKho(url = process.env.DATABASE_URL, noi = process.env.PGLITE_DIR) {
  if (!url && process.env.NODE_ENV === 'production') throw new Error('Thiếu biến DATABASE_URL (chuỗi kết nối Neon)');
  const kho = url ? await quaPg(url) : await quaPglite(noi); return kho;
}

async function quaPg(url) {
  const { default: pg } = await import('pg');
  // Neon tự ngủ sau vài phút không ai dùng: giữ ít kết nối, bỏ sớm, và chờ được lúc nó thức dậy
  const pool = new pg.Pool({ connectionString: url.replace(/sslmode=(require|prefer)\b/, 'sslmode=verify-full'), max: 5, idleTimeoutMillis: 20_000, connectionTimeoutMillis: 15_000, statement_timeout: 10_000 });
  pool.on('error', (e) => console.error('Kết nối CSDL bị ngắt:', e.message)); // không có dòng này thì một kết nối rớt làm sập cả máy chủ
  const giao = async (fn) => {
    const c = await pool.connect(); let hong = null;
    try { await c.query('BEGIN'); const kq = await fn((q, p) => c.query(q, p)); await c.query('COMMIT'); return kq; } catch (e) { try { await c.query('ROLLBACK'); } catch (e2) { hong = e2; } throw e; } finally { c.release(hong || undefined); }
  };
  return { hoi: (q, p) => pool.query(q, p), giao, dungBang: () => giao(async (hoi) => { await hoi('SELECT pg_advisory_xact_lock(7204501)'); await hoi(BANG); }), dong: () => pool.end() };
}

async function quaPglite(noi) {
  const { PGlite } = await import('@electric-sql/pglite'), db = await PGlite.create(noi || undefined);
  return { hoi: (q, p) => db.query(q, p), giao: (fn) => db.transaction((tx) => fn((q, p) => tx.query(q, p))), dungBang: () => db.exec(BANG), dong: () => db.close() };
}
