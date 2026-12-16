import type MarkdownIt from 'markdown-it';

import type { MarkdownData } from '../../types';

// hoist <script> and <style> tags out of the returned html
// so that they can be placed outside as SFC blocks.
export const hoistPlugin = (md: MarkdownIt): void => {
  const RE = /^<(script|style)(?=(\s|>|$))/i;

  // Compose with an earlier html_block rule (e.g. componentPlugin's inline
  // markdown parsing) instead of replacing it outright.
  const previous = md.renderer.rules.html_block;
  md.renderer.rules.html_block = (tokens, idx, options, env, self) => {
    const content = tokens[idx].content;
    // Read __data at render time: the wrapper resets it for every `render()` call.
    const data = (md as MarkdownIt & { __data: MarkdownData }).__data;
    if (data && RE.test(content.trim())) {
      (data.hoistedTags ??= []).push(content);
      return '';
    }
    return previous?.(tokens, idx, options, env, self) ?? content;
  };
};
