import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import {ROUTE_META, SITE_URL, TAB_PATHS} from './src/seo';

const escapeHtml = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * After the build, writes one HTML file per SPA route (e.g. dist/about.html)
 * with that route's own <title>, description, canonical, social tags and H1,
 * so crawlers and LLMs that don't run JavaScript see the right metadata.
 * vercel.json rewrites each clean URL to its file.
 */
function routeHtmlPlugin(): Plugin {
  return {
    name: 'route-html',
    apply: 'build',
    closeBundle() {
      const dist = path.resolve(__dirname, 'dist');
      const base = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
      for (const [tab, routePath] of Object.entries(TAB_PATHS)) {
        if (routePath === '/' || tab === 'admin') continue;
        const meta = ROUTE_META[tab];
        if (!meta) continue;
        const url = `${SITE_URL}${routePath}`;
        const title = escapeHtml(meta.title);
        const desc = escapeHtml(meta.description);
        let html = base
          .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
          .replace(/(<meta name="description" content=")[^"]*(")/, `$1${desc}$2`)
          .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${title}$2`)
          .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${desc}$2`)
          .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${title}$2`)
          .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${desc}$2`)
          .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
          .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
          .replace(/("@id": "https:\/\/www\.aceinnovationnexus\.com\/#webpage",\s*"url": ")[^"]*(",\s*"name": ")[^"]*(")/, `$1${url}$2${title}$3`)
          // The hero image is only on the home page
          .replace(/\s*<link rel="preload" as="image"[^>]*>/, '');
        if (meta.heading) {
          html = html.replace(
            /<h1>[\s\S]*?<\/h1>/,
            `<h1>${escapeHtml(meta.heading)}</h1>\n          <p>${desc}</p>`,
          );
        }
        fs.writeFileSync(path.join(dist, `${routePath.slice(1)}.html`), html);
      }
    },
  };
}

export default defineConfig(() => {
  return {
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    plugins: [react(), tailwindcss(), routeHtmlPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâ€”file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          work: path.resolve(__dirname, 'work.html'),
        },
      },
    },
  };
});
