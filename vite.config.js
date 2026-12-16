import {defineConfig} from 'vite';

export default defineConfig({
  root: 'dist',
  appType: 'mpa',
  server: {
    host: 'localhost',
    port: 8080,
    strictPort: true
  },
  // dist contient les sources publiées telles quelles par Nginx.
  build: {outDir: '../build', emptyOutDir: false}
});
