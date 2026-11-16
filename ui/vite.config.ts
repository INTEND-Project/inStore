import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from "vite-tsconfig-paths"

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Not prefixed with VITE_, so it is only used by the dev server and never included in the UI
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env }
  return {
    plugins: [react(), tsconfigPaths()],
    server: {
      proxy: {
        "/api": env.INTENT_MANAGER_URL || "http://localhost:5001",
      },
    },
  }
})
