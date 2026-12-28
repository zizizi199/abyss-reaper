import { defineConfig, loadEnv } from 'vite';

// Ba kiểu dựng:
//   vite                  chạy thử trên máy: trang game và phòng chơi chung cùng một cổng
//   vite build --mode render   trang tĩnh cho Render; địa chỉ API và phòng chơi lấy từ VITE_API_URL, VITE_ONLINE_URL
//   vite build --mode tinh     chỉ phần chơi một mình, mở ở đâu cũng được
export default defineConfig(async ({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_'), tinh = mode === 'tinh', render = mode === 'render', online = !tinh && (!render || !!env.VITE_ONLINE_URL);
  if (render && command === 'build') for (const k of ['VITE_API_URL', 'VITE_ONLINE_URL']) if (!env[k]) console.warn(`Chưa có ${k}: bản này sẽ thiếu ${k === 'VITE_API_URL' ? 'phần lưu lên máy chủ' : 'phần chơi chung'}`);
  return {
    base: tinh ? './' : '/',
    define: { __ONLINE__: JSON.stringify(online) },
    plugins: tinh || render ? [] : [(await import('@cloudflare/vite-plugin')).cloudflare()],
    server: { port: 5210 }, // cổng riêng: 5173 hay bị dự án khác trên máy (V04) chiếm
    build: { chunkSizeWarningLimit: 900, ...(tinh ? { outDir: 'dist-tinh' } : render ? { outDir: 'dist-web' } : {}) },
  };
});
