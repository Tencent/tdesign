import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: 'src/index.ts',
  format: ['esm', 'cjs'],
  platform: 'node',
  dts: true,
  clean: true,
  outExtensions: ({ format }) => ({ js: format === 'cjs' ? '.cjs' : '.js' }),
  // 把 emoji 数据 JSON 打包进产物，避免 ESM 输出需要 import 属性。
  deps: {
    alwaysBundle: ['markdown-it-emoji/lib/data/full.json'],
    onlyBundle: false,
  },
});
