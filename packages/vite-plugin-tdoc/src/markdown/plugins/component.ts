import type StateBlock from 'markdown-it/lib/rules_block/state_block';

import blockNames from 'markdown-it/lib/common/html_blocks.js';
import { HTML_OPEN_CLOSE_TAG_RE } from 'markdown-it/lib/common/html_re.js';

import type MarkdownIt from 'markdown-it';

// Replacing the default htmlBlock rule to allow using custom components at
// root level

// An array of opening and corresponding closing sequences for html tags,
// last argument defines whether it can terminate a paragraph or not
const HTML_SEQUENCES: Array<[RegExp, RegExp, boolean]> = [
  [/^<(script|pre|style)(?=(\s|>|$))/i, /<\/(script|pre|style)>/i, true],
  [/^<!--/, /-->/, true],
  [/^<\?/, /\?>/, true],
  [/^<![A-Z]/, />/, true],
  [/^<!\[CDATA\[/, /\]\]>/, true],
  // PascalCase Components
  [/^<[A-Z]/, />/, true],
  // custom elements with hyphens
  [/^<\w+\-/, />/, true],
  [new RegExp('^</?(' + blockNames.join('|') + ')(?=(\\s|/?>|$))', 'i'), /^$/, true],
  [new RegExp(HTML_OPEN_CLOSE_TAG_RE.source + '\\s*$'), /^$/, false],
];

// Raw-text elements must never have their content parsed as markdown.
const RAW_TEXT_ELEMENT_RE = /^<(script|pre|style|textarea)(?=[\s>])/i;
// Inline tags whose text content is literal (e.g. `<code>{ a: 1 }</code>`).
const RAW_INLINE_TAGS = new Set(['code', 'pre', 'script', 'style', 'textarea', 'kbd', 'samp']);

export const componentPlugin = (md: MarkdownIt): void => {
  md.block.ruler.at('html_block', htmlBlock);

  const defaultHtmlBlock = md.renderer.rules.html_block;
  md.renderer.rules.html_block = (tokens, idx, options, env, self) => {
    const content = tokens[idx].content;
    if (RAW_TEXT_ELEMENT_RE.test(content.trim())) {
      return defaultHtmlBlock?.(tokens, idx, options, env, self) ?? content;
    }

    // Parse text between the tags as inline markdown, preserving tags verbatim.
    // This mirrors the behavior of VitePress/VuePress so that code spans, links
    // and emphasis inside component HTML work in Vue SFC templates.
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
          // A third-party inline plugin (e.g. markdown-it-attrs) can choke on
          // `{ ... }` sequences. Keep the original text rather than breaking the build.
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

  // if it's indented more than 3 spaces, it should be a code block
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
    // true if this sequence can be a terminator, false otherwise
    return HTML_SEQUENCES[i][2];
  }

  nextLine = startLine + 1;

  // If we are here - we detected HTML block.
  // Let's roll down till block end.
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
