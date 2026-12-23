import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {createServer, defineConfig, type Plugin} from 'vite';
import {SITE_URL, type PageMeta} from './src/seo';

const escapeHtml = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * After the build, renders every public page to its own HTML file (for example
 * dist/about.html) with its text, title, description, canonical and schema, so
 * crawlers and LLMs that don't run JavaScript see the real page. vercel.json
 * rewrites each clean URL to its file, and everything else (blog posts, admin,
 * unknown addresses) to app.html, which is the same page without content.
 */
function prerenderPlugin(): Plugin {
  let dist = '';
  return {
    name: 'prerender',
    apply: 'build',
    configResolved(config) {
      dist = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const base = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
      const root = '<div id="root"></div>';
      if (!base.includes(root)) throw new Error('prerender: index.html has no empty #root');

      const server = await createServer({
        configFile: false,
        root: __dirname,
        mode: 'production',
        appType: 'custom',
        envPrefix,
        logLevel: 'error',
        plugins: [react()],
        server: { middlewareMode: true, hmr: false, watch: null },
        optimizeDeps: { noDiscovery: true },
      });
      try {
        const { renderPages } = await server.ssrLoadModule('/src/prerender.tsx') as typeof import('./src/prerender');
        for (const { meta, body, schema } of renderPages()) {
          const file = path.join(dist, meta.path === '/' ? 'index.html' : `${meta.path.slice(1)}.html`);
          fs.mkdirSync(path.dirname(file), { recursive: true });
          const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': schema }).replace(/</g, '\\u003c');
          // Replacements are functions so "$" in page text is never treated as a pattern.
          fs.writeFileSync(file, withMeta(base, meta)
            .replace('</head>', () => `  <script type="application/ld+json">${ld}</script>\n  </head>`)
            .replace(root, () => `<div id="root">${body}</div>`));
        }
      } finally {
        await server.close();
      }
      fs.writeFileSync(path.join(dist, 'app.html'), base.replace(/\s*<link rel="canonical"[^>]*>/, ''));
    },
  };
}

function withMeta(html: string, meta: PageMeta) {
  const url = `${SITE_URL}${meta.path}`;
  const title = escapeHtml(meta.title);
  const desc = escapeHtml(meta.description);
  const set = (re: RegExp, value: string) => {
    if (!re.test(html)) throw new Error(`prerender: nothing in index.html matches ${re}`);
    html = html.replace(re, (_m, before: string, after: string) => before + value + after);
  };
  set(/(<title>)[^<]*(<\/title>)/, title);
  set(/(<meta name="description" content=")[^"]*(")/, desc);
  set(/(<meta property="og:title" content=")[^"]*(")/, title);
  set(/(<meta property="og:description" content=")[^"]*(")/, desc);
  set(/(<meta property="og:url" content=")[^"]*(")/, url);
  set(/(<meta name="twitter:title" content=")[^"]*(")/, title);
  set(/(<meta name="twitter:description" content=")[^"]*(")/, desc);
  set(/(<link rel="canonical" href=")[^"]*(")/, url);
  set(/("@id": "https:\/\/www\.aceinnovationnexus\.com\/#webpage",\s*"url": ")[^"]*(")/, url);
  set(/("url": "[^"]*",\s*"name": ")[^"]*(",\s*"isPartOf")/, title);
  return html;
}

const envPrefix = ['VITE_', 'NEXT_PUBLIC_'];

export default defineConfig(() => {
  return {
    envPrefix,
    plugins: [react(), tailwindcss(), prerenderPlugin()],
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
  };
});
