# vite-plugin-tdoc 迁移与问题修复说明

## 问题一：HTML 元素内的 Markdown 语法不被解析（issue #2）

### 现象

Vue 项目中，写在 HTML 元素（如 `<div class="tip">`）内的行内代码 `` `tdesign-icons-vue-next` `` 和链接 `[图标仓库](url)` 原样显示反引号/方括号，不被解析；React 项目中却正常。

### 根因

- `componentPlugin` 为支持顶层自定义组件替换了 markdown-it 的 `html_block` 规则，而 markdown-it 默认把 HTML 块内所有内容当作原始 HTML，不解析其中的行内 Markdown。
- `hoistPlugin` 又直接覆盖了 `html_block` 渲染规则，把其他处理整个丢弃。

### 修复

- `src/markdown/plugins/component.ts`：新增 `html_block` 渲染规则，对非原始文本元素把标签之间的文本按行内 Markdown 解析，标签本身原样保留（对齐 VitePress/VuePress 行为）；`<script>/<pre>/<style>/<textarea>` 等保持原样。
- `src/markdown/plugins/hoist.ts`：改为组合前一个 `html_block` 规则，而非直接覆盖。

## 问题二：`<code>{ ... }</code>` 中的花括号导致构建崩溃

### 现象

API 文档表格里 `<td>...<code>{ 0: 2, 640: 3, 1024: 4 }</code>...<code>number | Record&lt;number, number&gt;</code></td>` 报 `Unexpected token, expected "}"`，构建失败。

### 根因

修复问题一时对整块内容调用 `md.parseInline()`，而 `markdown-it-attrs` 会把 `{ ... }` 当属性语法处理，抛出 `Cannot read properties of undefined (reading 'type')`。

### 修复

- 跟踪 `<code>/<pre>/<script>/<style>/<textarea>/<kbd>/<samp>` 标签，其内部文本跳过 `parseInline`，直接原样输出。
- 对行内解析加 `try/catch` 兜底：第三方插件异常时保留原始文本，不再中断构建。

## 验证

- 新增回归测试（共 9 项，全部通过）
- 公共示例文档 `example/shared/guide.md` 中包含两个问题的可视化验证场景
- 包 typecheck / lint / build / test 全过；全仓 build / lint / test 全过
