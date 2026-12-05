import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 백엔드 주소 — 기본은 로컬 서버. 다른 서버에 붙으려면
//   EG_API_TARGET=https://evergarden-api.space npm run dev
const apiTarget = process.env.EG_API_TARGET ?? 'http://localhost:8080'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // 웹과 API를 같은 주소에서 내보내서 CORS 없이 붙어요.
    // /api/admin/dashboard → {apiTarget}/admin/dashboard (운영에서는 Caddy가 같은 일을 해요)
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
