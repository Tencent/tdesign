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
        // 把 Markdown 转成 React 组件模块。未定义自定义 `render` 时，
        // `after` 收到的是默认渲染结果（{ html }）。
        after({ result, source }) {
          const { data } = matter(source);
          const html = typeof result === 'string' ? result : result.html;
          const jsx = [
            `export const meta = ${JSON.stringify(data)};`,
            'export default function Doc() {',
            `  return <article className="doc" dangerouslySetInnerHTML={{ __html: ${JSON.stringify(html)} }} />;`,
            '}',
          ].join('\n');
          // 在这里把 JSX 编译为普通 JS：Vite/esbuild 不会把 `.md` 当作 JSX 处理。
          const compiled = transformSync(jsx, {
            babelrc: false,
            configFile: false,
            presets: [['@babel/preset-react', { runtime: 'automatic' }]],
          });
          return compiled?.code ?? '';
        },
      },
    }),
    // `@vitejs/plugin-react` 不能处理 `.md`：tdoc 已用 Babel 把生成的 JSX 编译成普通 JS，
    // 再对结果执行 React Fast Refresh 会产生错误的 `var _c;` 变量提升，导致运行时崩溃。
    react({
      include: /\.(jsx|tsx|js|ts)$/,
    }),
  ],
});
