import path from 'node:path';

import tdoc from '@tdesign/vite-plugin-tdoc';
import vue from '@vitejs/plugin-vue';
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
    port: 10010,
    allowedHosts: true,
  },
  plugins: [
    vue({
      include: /(\.md|\.vue)$/,
    }),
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
        // Turn markdown into a Vue SFC template. In a real docs site you would
        // inject demo components here as well (see the site/plugins/tdoc plugin).
        render({ source, md }) {
          const { content, data } = matter(source);
          const { html } = md.render(`${data.toc === false ? '' : '[toc]\n'}${content}`);
          return `<template><article class="doc">${html}</article></template>`;
        },
      },
    }),
  ],
});
