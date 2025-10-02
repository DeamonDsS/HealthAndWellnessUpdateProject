import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import * as path from 'path'


export default defineConfig(({  mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const port = parseInt(process.env.VITE_PORT || '') || 5173
  
  return {
    plugins: [react()],
    define: {
      __API_URL__: JSON.stringify(env.VITE_API_URL ),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      
      host: true,
      port: port, 
    }
  }
})