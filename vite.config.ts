import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const ROBOTS_TXT = `User-agent: *
Allow: /

Disallow: /admin/
Disallow: /account/
Disallow: /api/
Disallow: /vehicle-lookup?
Disallow: /challan-check?

Sitemap: __SITE_URL__/sitemap.xml
`;

/** Inject environment-specific URLs into index.html and robots.txt, and strip
 *  the GA blocks entirely when no measurement id is configured. */
function siteMetaPlugin(siteUrl: string, gaId: string): Plugin {
  const robots = ROBOTS_TXT.replace(/__SITE_URL__/g, siteUrl);

  return {
    name: 'site-meta',
    transformIndexHtml(html: string) {
      const withSiteUrl = html.replace(/__SITE_URL__/g, siteUrl);
      if (!gaId) {
        return withSiteUrl.replace(
          /<!-- Google Analytics[\s\S]*?-->\s*<script[\s\S]*?<\/script>\s*<script>[\s\S]*?<\/script>/,
          '',
        );
      }
      return withSiteUrl.replace(/__GA_ID__/g, gaId);
    },
    configureServer(server) {
      server.middlewares.use('/robots.txt', (_req, res, next) => {
        if (!siteUrl) return next();
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end(robots);
      });
    },
    generateBundle() {
      if (!siteUrl) return;
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, './environments', 'APP_');
  const siteUrl = (env.APP_SITE_URL || '').replace(/\/+$/, '');
  const gaId = env.APP_GA_MEASUREMENT_ID?.trim() || '';
  const apiUrl = env.APP_API_URL || 'http://localhost:4000';

  return {
    plugins: [react(), siteMetaPlugin(siteUrl, gaId)],
    envDir: './environments',
    envPrefix: 'APP_',
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      target: 'es2020',
      sourcemap: false,
      cssCodeSplit: true,
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (/node_modules[\\/](react-dom|react|scheduler)[\\/]/.test(id)) return 'react';
            if (/node_modules[\\/]react-router/.test(id)) return 'router';
            if (/node_modules[\\/](@reduxjs|react-redux|redux)[\\/]/.test(id)) return 'redux';
            if (/node_modules[\\/]@tanstack[\\/]/.test(id)) return 'query';
            if (/node_modules[\\/](socket.io-client|engine.io-client|socket.io-parser)[\\/]/.test(id)) return 'realtime';
            if (/node_modules[\\/](apexcharts|react-apexcharts)[\\/]/.test(id)) return 'charts';
            if (/node_modules[\\/](lucide-react)[\\/]/.test(id)) return 'icons';
          },
        },
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      proxy: {
        '/api': {
          target: apiUrl,
          changeOrigin: true,
        },
        '/socket.io': {
          target: apiUrl,
          changeOrigin: true,
          ws: true,
        },
      },
    },
  };
});
