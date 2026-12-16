import path from 'node:path';

import tdoc from '@tdesign/vite-plugin-tdoc';
import react from '@vitejs/plugin-react';
import { transformSync } from '@babel/core';
import matter from 'gray-matter';
import { defineConfig } from 'vite';

const shared = path.resolve(import.meta.dirname, '../shared');

export default defineConfig({
  root: __dirname,
  resolve: {
    alias: {
      '@shared': shared,
    },
  },
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist'),
    emptyOutDir: true,
  },
  server: {
    fs: {
      allow: [path.resolve(import.meta.dirname, '..', '..')],
    },
    host: '0.0.0.0',
    port: 10011,
    allowedHosts: true,
  },
  plugins: [
    ...tdoc({
      markdown: {
        anchor: { tabIndex: false },
        toc: {
          containerClass: 'tdoc-toc',
          listClass: 'tdoc-toc-list',
          itemClass: 'tdoc-toc-item',
          linkClass: 'tdoc-toc-link',
        },
      },
      transforms: {
        // Turn markdown into a React component module. `after` receives the
        // default render result ({ html }) when no custom `render` is defined.
        after({ result, source }) {
          const { data } = matter(source);
          const html = typeof result === 'string' ? result : result.html;
          const jsx = [
            `export const meta = ${JSON.stringify(data)};`,
            'export default function Doc() {',
            `  return <article className="doc" dangerouslySetInnerHTML={{ __html: ${JSON.stringify(html)} }} />;`,
            '}',
          ].join('\n');
          // Compile JSX to plain JS here: Vite/esbuild does not treat `.md` as JSX.
          const compiled = transformSync(jsx, {
            babelrc: false,
            configFile: false,
            presets: [['@babel/preset-react', { runtime: 'automatic' }]],
          });
          return compiled?.code ?? '';
        },
      },
    }),
    // `@vitejs/plugin-react` must not process `.md`: tdoc already compiles the
    // generated JSX to plain JS with Babel, and running React Fast Refresh on
    // the result produces a broken `var _c;` hoist that crashes at runtime.
    react({
      include: /\.(jsx|tsx|js|ts)$/,
    }),
  ],
});
