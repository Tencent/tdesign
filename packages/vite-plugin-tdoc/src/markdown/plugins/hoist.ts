import type MarkdownIt from 'markdown-it';

import type { MarkdownData } from '../../types';

// 把 <script> 和 <style> 标签从返回的 html 中提取出来，
// 以便作为 SFC 的独立块放到外面。
export const hoistPlugin = (md: MarkdownIt): void => {
  const RE = /^<(script|style)(?=(\s|>|$))/i;

  // 与之前的 html_block 规则（如 componentPlugin 的行内 Markdown 解析）组合，
  // 而不是直接覆盖它。
  const previous = md.renderer.rules.html_block;
  md.renderer.rules.html_block = (tokens, idx, options, env, self) => {
    const content = tokens[idx].content;
    // 在渲染时读取 __data：包装器会在每次 `render()` 调用时重置它。
    const data = (md as MarkdownIt & { __data: MarkdownData }).__data;
    if (data && RE.test(content.trim())) {
      (data.hoistedTags ??= []).push(content);
      return '';
    }
    return previous?.(tokens, idx, options, env, self) ?? content;
  };
};
