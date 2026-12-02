import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { viteSingleFile } from "vite-plugin-singlefile"
import { inspectAttr } from 'kimi-plugin-inspect-react'

// SINGLE_FILE=1 时打成一个独立 HTML（用于交付防篡改单文件版本）
const singleFile = process.env.SINGLE_FILE === '1'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: singleFile ? [react(), viteSingleFile()] : [inspectAttr(), react()],
  build: singleFile
    ? { assetsInlineLimit: 1024 * 1024 * 20, chunkSizeWarningLimit: 100000 }
    : undefined,
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
