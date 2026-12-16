import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: 'src/index.ts',
  format: ['esm', 'cjs'],
  platform: 'node',
  dts: true,
  clean: true,
  outExtensions: ({ format }) => ({ js: format === 'cjs' ? '.cjs' : '.js' }),
  // Bundle the emoji data JSON so the ESM output doesn't need import attributes.
  deps: {
    alwaysBundle: ['markdown-it-emoji/lib/data/full.json'],
    onlyBundle: false,
  },
});
