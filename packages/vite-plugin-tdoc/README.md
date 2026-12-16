# @tdesign/vite-plugin-tdoc

Transform Markdown into Vue SFCs (or any other output) in Vite.

This package is maintained in the [TDesign](https://github.com/Tencent/tdesign) monorepo. It was migrated from [`vite-plugin-tdoc`](https://github.com/honkinglin/vite-plugin-tdoc) (v2.0.4, MIT © kyrielin) and is used by the TDesign documentation site.

## Getting started

```js
// vite.config.js
import tdoc from '@tdesign/vite-plugin-tdoc';

export default {
  plugins: [
    ...tdoc({
      markdown: {
        container(md, container) {}, // markdown-it-container
        attrs: {}, // markdown-it-attrs
        anchor: {}, // markdown-it-anchor
        toc: {}, // markdown-it-toc-done-right
        config(md) {}, // custom markdown-it config
        lineNumbers: false, // show line numbers in code blocks
      },
      plugins: [], // other vite plugins to include
      transforms: {
        before({ source, file, md }) {}, // before transformation
        render({ source, file, md }) {}, // custom render (otherwise markdown-it is used)
        after({ result, source, file, md }) {}, // post-process the render result
      },
    }),
  ],
};
```

`vitePluginTdoc()` returns an array of Vite plugins (the optional `plugins` entries followed by the markdown plugin, which runs with `enforce: 'pre'`). Markdown files are transformed by the first plugin that handles them; the default renderer returns `{ html, data }`.

### Markdown features

- Vue components and custom elements at the root level of Markdown
- Syntax highlighting via Prism.js, with line highlighting (`{1,3-5}`) and line numbers
- Code snippets (`<<< @/path/to/file.js#region`)
- `tip` / `info` / `warning` / `danger` / `v-pre` containers
- Header anchors, TOC (`[[toc]]`), emoji, attributes and external link attributes

## Development

```bash
pnpm --filter @tdesign/vite-plugin-tdoc typecheck
pnpm --filter @tdesign/vite-plugin-tdoc build
pnpm --filter @tdesign/vite-plugin-tdoc test
```

The package is written in TypeScript and bundled with [tsdown](https://tsdown.dev).

## Examples

Two minimal Vite apps demonstrate the plugin with different frameworks. Both render the same
[`example/shared/guide.md`](./example/shared/guide.md) file, so you can compare the outputs and
use them as a starting point for debugging your own transforms.

```bash
# Vue 3 (http://localhost:10010)
pnpm --filter @tdesign/vite-plugin-tdoc dev:vue

# React (http://localhost:10011)
pnpm --filter @tdesign/vite-plugin-tdoc dev:react
```

To verify without starting a dev server:

```bash
pnpm --filter @tdesign/vite-plugin-tdoc build:vue
pnpm --filter @tdesign/vite-plugin-tdoc build:react
```

- **Vue** ([`example/vue`](./example/vue)) uses `transforms.render` to turn Markdown into a Vue SFC
  template, paired with `@vitejs/plugin-vue`.
- **React** ([`example/react`](./example/react)) uses `transforms.after` to wrap the default
  `{ html }` render result in a React component. Since Vite does not treat `.md` as JSX, the
  example compiles the generated JSX with Babel in the transform hook.

Edit `example/shared/guide.md` or either `vite.config.ts` to experiment with markdown options,
containers, highlighting and transform hooks.

## License

[MIT](LICENSE).
