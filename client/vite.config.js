import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  // Load env from the project root (one level up) when a .env exists there.
  // Falls back to client/ so `cd client && npm run dev` works without a root .env.
  const rootDir = path.resolve(__dirname, '..');
  const envDir  = fs.existsSync(path.join(rootDir, '.env')) ? rootDir : __dirname;
  const env     = loadEnv(mode, envDir, '');

  const apiPort    = env.API_PORT    || '3001';
  const clientPort = env.CLIENT_PORT || '5000';

  return {
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port: parseInt(clientPort, 10),
      // Allow all hosts — required for proxied environments (Replit, ngrok, etc.)
      allowedHosts: 'all',
      proxy: {
        '/api': {
          target:       `http://localhost:${apiPort}`,
          changeOrigin: true,
        },
        '/ws': {
          target:  `ws://localhost:${apiPort}`,
          ws:      true,
          rewriteWsOrigin: true,
        },
      },
    },
    // Make env vars available in the browser (only VITE_ prefixed are exposed by default;
    // we expose API_PORT explicitly so the WS helper can use it at runtime).
    define: {
      __API_PORT__: JSON.stringify(apiPort),
    },
  };
});
