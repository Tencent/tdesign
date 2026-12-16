import type MarkdownIt from 'markdown-it';

// 修改自 https://github.com/egoist/markdown-it-highlight-lines

const wrapperRE = /^<pre .*?><code>/;

export const highlightLinePlugin = (md: MarkdownIt): void => {
  const fence = md.renderer.rules.fence!;
  md.renderer.rules.fence = (...args) => {
    const [tokens, idx, options] = args;
    const token = tokens[idx];

    // 由于使用了 markdown-it-attrs，`{0}` 语法已被转换为 token 上的属性
    const attr = token.attrs?.[0];
    if (!attr) {
      return fence(...args);
    }

    const lines = attr[0];
    if (!lines || !/[\d,-]+/.test(lines)) {
      return fence(...args);
    }

    const lineNumbers = lines.split(',').map((v) => v.split('-').map((v) => Number.parseInt(v, 10)));

    const code = options.highlight ? options.highlight(token.content, token.info, '') : token.content;

    const rawCode = code.replace(wrapperRE, '');
    const highlightLinesCode = rawCode
      .split('\n')
      .map((_split, index) => {
        const lineNumber = index + 1;
        const inRange = lineNumbers.some(([start, end]) => {
          if (start && end) {
            return lineNumber >= start && lineNumber <= end;
          }
          return lineNumber === start;
        });
        if (inRange) {
          return `<div class="highlighted">&nbsp;</div>`;
        }
        return '<br>';
      })
      .join('');

    const highlightLinesWrapperCode = `<div class="highlight-lines">${highlightLinesCode}</div>`;

    return highlightLinesWrapperCode + code;
  };
};
