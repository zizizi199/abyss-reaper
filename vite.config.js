import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';

/** Mã phiên bản của từng tệp trong public/nv và public/art, tính từ nội dung. Trình duyệt giữ các tệp này cả ngày:
 *  không có mã thì sau khi cập nhật, người từng chơi sẽ chạy mã mới với hình và động tác cũ. */
const banTep = () => Object.fromEntries(['nv', 'art'].flatMap((d) => readdirSync(`public/${d}`).map((f) => [`${d}/${f}`, createHash('sha256').update(readFileSync(`public/${d}/${f}`)).digest('hex').slice(0, 8)])));

// Ba kiểu dựng:
//   vite                  chạy thử trên máy: trang game và phòng chơi chung cùng một cổng
//   vite build --mode render   trang tĩnh cho Render; địa chỉ API và phòng chơi lấy từ VITE_API_URL, VITE_ONLINE_URL
//   vite build --mode tinh     chỉ phần chơi một mình, mở ở đâu cũng được
export default defineConfig(async ({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_'), tinh = mode === 'tinh', render = mode === 'render', online = !tinh && (!render || !!env.VITE_ONLINE_URL);
  if (render && command === 'build') for (const k of ['VITE_API_URL', 'VITE_ONLINE_URL']) if (!env[k]) console.warn(`Chưa có ${k}: bản này sẽ thiếu ${k === 'VITE_API_URL' ? 'phần lưu lên máy chủ' : 'phần chơi chung'}`);
  const ban = render && command === 'build' ? banTep() : {}, htmlBan = { name: 'ban-tep-html', enforce: 'post', generateBundle: { order: 'post', handler: (_, tep) => { const h = tep['index.html']; if (h) h.source = String(h.source).replace(/\/((?:art|nv)\/[\w.-]+)(?=[" ])/g, (m, f) => (ban[f] ? `${m}?v=${ban[f]}` : m)); } } };
  return {
    base: tinh ? './' : '/',
    define: { __ONLINE__: JSON.stringify(online), __BAN__: JSON.stringify(ban) },
    plugins: tinh || render ? [htmlBan] : [(await import('@cloudflare/vite-plugin')).cloudflare()],
    server: { port: 5210 }, // cổng riêng: 5173 hay bị dự án khác trên máy (V04) chiếm
    build: { chunkSizeWarningLimit: 900, ...(tinh ? { outDir: 'dist-tinh' } : render ? { outDir: 'dist-web' } : {}) },
  };
});
