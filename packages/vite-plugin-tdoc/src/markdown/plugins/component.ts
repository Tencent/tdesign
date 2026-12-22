import type StateBlock from 'markdown-it/lib/rules_block/state_block';

import blockNames from 'markdown-it/lib/common/html_blocks.js';
import { HTML_OPEN_CLOSE_TAG_RE } from 'markdown-it/lib/common/html_re.js';

import type MarkdownIt from 'markdown-it';

// 替换默认的 htmlBlock 规则，使自定义组件可以出现在 Markdown 顶层

// HTML 标签的开始与结束序列数组，第三个参数表示是否能终止段落
const HTML_SEQUENCES: Array<[RegExp, RegExp, boolean]> = [
  [/^<(script|pre|style)(?=(\s|>|$))/i, /<\/(script|pre|style)>/i, true],
  [/^<!--/, /-->/, true],
  [/^<\?/, /\?>/, true],
  [/^<![A-Z]/, />/, true],
  [/^<!\[CDATA\[/, /\]\]>/, true],
  // PascalCase 组件
  [/^<[A-Z]/, />/, true],
  // 带连字符的自定义元素
  [/^<\w+\-/, />/, true],
  [new RegExp('^</?(' + blockNames.join('|') + ')(?=(\\s|/?>|$))', 'i'), /^$/, true],
  [new RegExp(HTML_OPEN_CLOSE_TAG_RE.source + '\\s*$'), /^$/, false],
];

// 原始文本元素的内容不能被解析为 Markdown。
const RAW_TEXT_ELEMENT_RE = /^<(script|pre|style|textarea)(?=[\s>])/i;
// 文本内容为字面量的行内标签（如 `<code>{ a: 1 }</code>`）。
const RAW_INLINE_TAGS = new Set(['code', 'pre', 'script', 'style', 'textarea', 'kbd', 'samp']);

export const componentPlugin = (md: MarkdownIt): void => {
  md.block.ruler.at('html_block', htmlBlock);

  const defaultHtmlBlock = md.renderer.rules.html_block;
  md.renderer.rules.html_block = (tokens, idx, options, env, self) => {
    const content = tokens[idx].content;
    if (RAW_TEXT_ELEMENT_RE.test(content.trim())) {
      return defaultHtmlBlock?.(tokens, idx, options, env, self) ?? content;
    }

    // 把标签之间的文本按行内 Markdown 解析，标签本身原样保留。
    // 与 VitePress/VuePress 行为一致，让组件 HTML 内的行内代码、链接和强调
    // 在 Vue SFC 模板中也能正常工作。
    const parts = content.split(/(<[^>]*>)/g);
    let rawDepth = 0;
    return parts
      .map((part) => {
        if (!part) return part;
        if (part.startsWith('<')) {
          const match = /^<(\/?)([a-zA-Z][\w-]*)/.exec(part);
          if (match && RAW_INLINE_TAGS.has(match[2].toLowerCase())) {
            rawDepth += match[1] ? -1 : 1;
          }
          return part;
        }
        if (rawDepth > 0) return part;
        try {
          const inlineTokens = md.parseInline(part, env)[0];
          return inlineTokens?.children ? md.renderer.renderInline(inlineTokens.children, options, env) : part;
        } catch {
          // 第三方行内插件（如 markdown-it-attrs）可能无法处理 `{ ... }`，
          // 此处保留原始文本，避免整个构建失败。
          return part;
        }
      })
      .join('');
  };
};

const htmlBlock = (state: StateBlock, startLine: number, endLine: number, silent: boolean): boolean => {
  let i: number;
  let nextLine: number;
  let lineText: string;
  let pos = state.bMarks[startLine] + state.tShift[startLine];
  let max = state.eMarks[startLine];

  // 缩进超过 3 个空格视为代码块
  if (state.sCount[startLine] - state.blkIndent >= 4) {
    return false;
  }

  if (!state.md.options.html) {
    return false;
  }

  if (state.src.charCodeAt(pos) !== 0x3c /* < */) {
    return false;
  }

  lineText = state.src.slice(pos, max);

  for (i = 0; i < HTML_SEQUENCES.length; i++) {
    if (HTML_SEQUENCES[i][0].test(lineText)) {
      break;
    }
  }

  if (i === HTML_SEQUENCES.length) {
    return false;
  }

  if (silent) {
    // 该序列能否作为结束标记，能则返回 true
    return HTML_SEQUENCES[i][2];
  }

  nextLine = startLine + 1;

  // 走到这里说明检测到了 HTML 块，继续向下扫描直到块结束。
  if (!HTML_SEQUENCES[i][1].test(lineText)) {
    for (; nextLine < endLine; nextLine++) {
      if (state.sCount[nextLine] < state.blkIndent) {
        break;
      }

      pos = state.bMarks[nextLine] + state.tShift[nextLine];
      max = state.eMarks[nextLine];
      lineText = state.src.slice(pos, max);

      if (HTML_SEQUENCES[i][1].test(lineText)) {
        if (lineText.length !== 0) {
          nextLine++;
        }
        break;
      }
    }
  }

  state.line = nextLine;

  const token = state.push('html_block', '', 0);
  token.map = [startLine, nextLine];
  token.content = state.getLines(startLine, nextLine, state.blkIndent, true);

  return true;
};
