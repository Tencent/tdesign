import assert from 'node:assert/strict';
import { test } from 'node:test';

import vitePluginTdoc from '../dist/index.js';

function createPlugin(options = {}) {
  const plugins = vitePluginTdoc(options);
  assert.ok(Array.isArray(plugins), 'the plugin factory returns a list of vite plugins');
  const markdownPlugin = plugins.find((plugin) => plugin.name === 'vite-plugin-tdoc');
  assert.ok(markdownPlugin, 'the markdown plugin is present');
  assert.equal(markdownPlugin.enforce, 'pre');
  return { plugins, markdownPlugin };
}

test('transforms markdown files and keeps other files untouched', () => {
  const { markdownPlugin } = createPlugin();
  const result = markdownPlugin.transform('# Hello\n\nSome text.\n', '/docs/hello.md');

  assert.equal(typeof result, 'object');
  assert.match(result.html, /<h1 id="hello"/);
  assert.match(result.html, /<p>Some text\.<\/p>/);
  assert.equal(markdownPlugin.transform('const a = 1;', '/src/a.js'), null);
});

test('renders a TOC, emoji and highlighted code blocks', () => {
  const { markdownPlugin } = createPlugin();
  const source = ['[[toc]]', '', '## Title :smile:', '', '```js {1}', 'const a = 1;', '```'].join('\n');

  const { html } = markdownPlugin.transform(source, '/docs/toc.md');

  assert.match(html, /class="table-of-contents"/);
  assert.match(html, /😄/);
  assert.match(html, /class="highlighted"/);
  assert.match(html, /token keyword/);
});

test('runs before/render/after transforms in order', () => {
  const calls = [];
  const { markdownPlugin } = createPlugin({
    transforms: {
      before({ source }) {
        calls.push('before');
        return `${source}\n\nExtra paragraph.`;
      },
      render({ source, file, md }) {
        calls.push('render');
        assert.ok(file.endsWith('.md'));
        assert.equal(typeof md.render, 'function');
        return md.render(source).html.toUpperCase();
      },
      after({ result, source }) {
        calls.push('after');
        assert.match(source, /Extra paragraph/);
        return `<div>${result}</div>`;
      },
    },
  });

  const result = markdownPlugin.transform('# Hi', '/docs/hi.md');
  assert.deepEqual(calls, ['before', 'render', 'after']);
  assert.match(result, /^<div><H1/);
  assert.match(result, /EXTRA PARAGRAPH/);
});

test('supports custom markdown-it configuration and init hook', () => {
  let initialized = false;
  const { markdownPlugin } = createPlugin({
    markdown: {
      config(md) {
        md.renderer.rules.text = (tokens, idx) => tokens[idx].content.replace('foo', 'bar');
      },
      init({ md }) {
        initialized = true;
        assert.equal(typeof md.render, 'function');
      },
    },
  });

  assert.ok(initialized);
  const { html } = markdownPlugin.transform('foo', '/docs/config.md');
  assert.match(html, /bar/);
});

test('includes additional vite plugins before the markdown plugin', () => {
  const extra = { name: 'extra-plugin' };
  const { plugins } = createPlugin({ plugins: [extra] });

  assert.deepEqual(
    plugins.map((plugin) => plugin.name),
    ['extra-plugin', 'vite-plugin-tdoc'],
  );
});

test('parses inline markdown inside HTML blocks (issue #2)', () => {
  const { markdownPlugin } = createPlugin();
  const source = [
    '<div class="tip">',
    '请检查安装的图标库`tdesign-icons-vue-next`的版本。',
    '欢迎到 [图标仓库](https://github.com/Tencent/tdesign-icons) 提交 PR。',
    '</div>',
  ].join('\n');

  const { html } = markdownPlugin.transform(source, '/docs/html-block.md');

  assert.match(html, /<code>tdesign-icons-vue-next<\/code>/);
  assert.match(html, /<a href="https:\/\/github.com\/Tencent\/tdesign-icons"/);
  assert.match(html, /^<div class="tip">/);
});

test('keeps raw text elements and hoisted tags untouched', () => {
  const { markdownPlugin } = createPlugin();
  const source = ['<pre><code>`literal`</code></pre>', '', '<script>', 'const x = `foo`;', '</script>'].join('\n');

  const { html, data } = markdownPlugin.transform(source, '/docs/raw.md');

  assert.match(html, /<pre><code>`literal`<\/code><\/pre>/);
  assert.equal(html.includes('const x'), false);
  assert.ok(data.hoistedTags?.some((tag) => tag.includes('const x')));
});

test('does not break on braces inside <code> in HTML blocks', () => {
  const { markdownPlugin } = createPlugin();
  const source = [
    '<table>',
    '<tr>',
    '<td>列数，配置如 <code>{ 0: 2, 640: 3 }</code>）。TS 类型：<code>number | Record&lt;number, number&gt;</code></td>',
    '</tr>',
    '</table>',
  ].join('\n');

  const { html } = markdownPlugin.transform(source, '/docs/api.md');

  assert.match(html, /<code>\{ 0: 2, 640: 3 \}<\/code>/);
  assert.match(html, /Record&lt;number, number&gt;/);
});

test('renders markdown table cells with inline code containing braces and pipes', () => {
  const { markdownPlugin } = createPlugin();
  const source = [
    '| 名称 | 类型 | 默认值 | 说明 | 必传 |',
    '| --- | --- | --- | --- | --- |',
    '| column | Number / Object | 2 | 列数，可传入固定数值或按容器宽度断点配置（如 `{ 0: 2, 640: 3, 1024: 4 }`）。TS 类型：`number \\| Record<number, number>` | N |',
  ].join('\n');

  const { html } = markdownPlugin.transform(source, '/docs/api-table.md');

  assert.match(html, /<table>/);
  assert.ok(html.includes('<code>{ 0: 2, 640: 3, 1024: 4 }</code>'));
  assert.ok(html.includes('<code>number | Record&lt;number, number&gt;</code>'));
});

test('does not treat brace literals in text as markdown-it-attrs attributes', () => {
  const { markdownPlugin } = createPlugin();
  const source = [
    '普通文本 `{ a:1}`，以及 { 0: 8, 640: 12, 1024: 16 } 这样的字面量。',
    '',
    '合法的 class attrs 仍然生效：{.custom-class}',
    '',
    '合法的 id attrs 仍然生效：{#custom-id}',
    '',
    '```js {1,3}',
    'const a = 1;',
    'const b = 2;',
    '```',
  ].join('\n');

  const { html } = markdownPlugin.transform(source, '/docs/attrs.md');

  // 花括号字面量不应变成属性（否则会生成 <p a:1=""> 导致 JSX 构建失败）
  assert.ok(!html.includes('a:1=""'));
  assert.ok(!html.includes('0:=""'));
  assert.ok(html.includes('<code>{ a:1}</code>'));
  // 合法 attrs 与代码块行高亮仍然保留
  assert.match(html, /class="custom-class"/);
  assert.match(html, /id="custom-id"/);
  assert.match(html, /highlight-lines/);
});

test('keeps legitimate attrs whose values contain colons', () => {
  const { markdownPlugin } = createPlugin();
  const source = [
    '样式 {style="color:red"}',
    '',
    '带冒号值的 title {title="a:b"}',
    '',
    '嵌套数据字面量 { a: { b: 2 }, c: 3 } 原样保留',
  ].join('\n');

  const { html } = markdownPlugin.transform(source, '/docs/attrs-colons.md');

  // 属性值中的冒号不应被误判为数据字面量，attrs 仍然生效
  assert.match(html, /style="color:red"/);
  assert.match(html, /title="a:b"/);
  assert.ok(!html.includes('{style=&quot;'));
  assert.ok(!html.includes('{title=&quot;'));
  // 嵌套的数据字面量仍原样保留，不生成非法属性
  assert.ok(html.includes('{ a: { b: 2 }, c: 3 }'));
  assert.ok(!html.includes('a:=""'));
});
