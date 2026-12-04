import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  optimizeDeps: { include: ['@react-three/drei', '@react-three/fiber', 'three', 'three/addons/utils/BufferGeometryUtils.js', 'cannon-es'] },
})
