import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Load env from the project root (one level up from /client)
  const env = loadEnv(mode, '../', '');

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
