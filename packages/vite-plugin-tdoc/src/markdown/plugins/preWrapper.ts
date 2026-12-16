import type MarkdownIt from 'markdown-it';

// 用于包裹 <pre> ... </pre> 的 markdown-it 插件。
//
// 如果插件在 preWrapper 之前链式调用，可以直接添加额外元素。
// 如果插件在 preWrapper 之后调用，可以使用以下插槽：
//   1. <!--beforebegin-->
//   2. <!--afterbegin-->
//   3. <!--beforeend-->
//   4. <!--afterend-->

export const preWrapperPlugin = (md: MarkdownIt): void => {
  const fence = md.renderer.rules.fence!;
  md.renderer.rules.fence = (...args) => {
    const [tokens, idx] = args;
    const token = tokens[idx];
    const rawCode = fence(...args);
    return `<div class="language-${token.info.trim()}">${rawCode}</div>`;
  };
};
