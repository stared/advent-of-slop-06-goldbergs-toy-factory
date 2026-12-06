import { defineConfig } from 'vite';

export default defineConfig({
  // Relative links, so the build works under https://<you>.github.io/<repository>/ whatever the repository is called.
  base: './',
  build: {
    rollupOptions: {
      input: { main: 'index.html', a: 'a/index.html', b: 'b/index.html', c: 'c/index.html' },
    },
  },
});
