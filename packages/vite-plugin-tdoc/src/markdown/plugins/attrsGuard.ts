import type MarkdownIt from 'markdown-it';
import type Token from 'markdown-it/lib/token';

/**
 * 防止 markdown-it-attrs 把文档中的花括号字面量误判为属性。
 *
 * markdown-it-attrs 的 `curly_attributes` 核心规则会扫描所有 token，把
 * `{ a: 1 }`、`{ 0: 8, 640: 12 }` 等数据字面量当成属性语法，生成 `<p a:1="">`
 * 这类非法 HTML/JSX，导致下游 Vue/React 站点构建失败。
 *
 * 本插件包装 `curly_attributes`：在规则执行前，临时把正文中「看起来像数据字面量」
 * 的花括号替换为占位符，规则执行后还原。这样：
 * - 合法的 attrs 语法（`{.class}`、`{#id}`、带冒号值的 `{style="color:red"}`、
 *   代码块行高亮 `{1,3}`）仍然生效；
 * - 数据字面量（如 `{ a: 1 }`、`{ 0: 8, 640: 12 }`、`{ a: { b: 2 } }`）原样保留。
 *
 * 是否为数据字面量依据冒号是否出现在「属性键」的位置（见 hasKeyPositionColon），
 * 而不是简单判断块内是否含有冒号，避免误伤属性值中的冒号。
 */

// 占位符使用普通可见字符，避免 \u0000 被 markdown-it 当作特殊字符处理。
// 选取极不可能与真实文档冲突的前缀。
const PLACEHOLDER_PREFIX = '__TDOC_ATTRS_GUARD_';
const PLACEHOLDER_RE = new RegExp(`${PLACEHOLDER_PREFIX}\\d+__`, 'g');

type AttrsState = { tokens: Token[] };
type AttrsRule = { name: string; fn: (state: AttrsState) => void };

/**
 * 判断一个花括号块内是否存在「位于键位置的冒号」。
 *
 * 对齐 markdown-it-attrs 的 getAttrs 语义：只有处于属性键中的冒号（如 `{ a: 1 }`、
 * `{ 0: 8 }`）才会生成非法属性；出现在属性值（如 `{style="color:red"}`）或
 * `.class` / `#id` 名称中的冒号不属于键位置，应当保留给 attrs 正常解析。
 *
 * 逐字符模拟 getAttrs 的状态：
 * - 引号内（`"..."`）属于值，跳过其中的冒号；
 * - `=`、`.`（class）、`#`（id）会把后续内容切换为值；
 * - 空格表示一个键/值对结束，回到键状态；
 * - 其余字符若处于解析键状态，则继续累积键，冒号即键位置冒号。
 */
const hasKeyPositionColon = (block: string): boolean => {
  let parsingKey = true;
  let valueInsideQuotes = false;
  let key = '';

  // 跳过左右花括号，只解析内部内容。
  for (let i = 1; i < block.length - 1; i += 1) {
    const char = block[i];

    if (char === '"') {
      if (valueInsideQuotes) {
        valueInsideQuotes = false;
      } else if (key === '') {
        // 值以引号开始（如 {title="a:b"}），进入引用值状态。
        valueInsideQuotes = true;
      }
      continue;
    }
    if (valueInsideQuotes) continue;

    if (char === '=') {
      parsingKey = false;
      key = '';
      continue;
    }
    if (char === '.' || char === '#') {
      if (key === '') {
        // 快捷 class / id 语法，后续内容均为值。
        parsingKey = false;
      }
      continue;
    }
    if (char === ' ') {
      parsingKey = true;
      key = '';
      continue;
    }
    if (char === ':' && parsingKey && key !== '') {
      return true;
    }
    if (parsingKey) key += char;
  }
  return false;
};

/**
 * 扫描出内容形似数据字面量的平衡花括号块（如 `{ a: 1 }`、`{ a: { b: 2 } }`）并替换。
 * 不使用正则，以支持嵌套花括号。
 */
const hideDataLiterals = (content: string, restore: Map<string, string>): string => {
  let result = '';
  let i = 0;
  while (i < content.length) {
    if (content[i] !== '{') {
      result += content[i];
      i += 1;
      continue;
    }

    // 从 '{' 开始扫描，找到与之匹配的 '}'（支持嵌套）。
    let depth = 0;
    let end = -1;
    for (let j = i; j < content.length; j += 1) {
      if (content[j] === '{') depth += 1;
      else if (content[j] === '}') {
        depth -= 1;
        if (depth === 0) {
          end = j;
          break;
        }
      }
    }
    const block = end === -1 ? null : content.slice(i, end + 1);
    // 只屏蔽键位置含冒号的数据字面量；合法 attrs（含冒号值的属性、.class/#id、
    // 行号）保持原样。
    if (block && hasKeyPositionColon(block)) {
      const placeholder = `${PLACEHOLDER_PREFIX}${restore.size}__`;
      restore.set(placeholder, block);
      result += placeholder;
      i = end + 1;
    } else {
      result += content[i];
      i += 1;
    }
  }
  return result;
};

export const attrsGuardPlugin = (md: MarkdownIt): void => {
  const rules = (md.core.ruler as unknown as { __rules__?: AttrsRule[] }).__rules__;
  const rule = rules?.find((item) => item.name === 'curly_attributes');
  if (!rule || typeof rule.fn !== 'function') return;

  const original = rule.fn;
  rule.fn = (state: AttrsState) => {
    const restore = new Map<string, string>();

    // 临时屏蔽正文 inline token 中的数据字面量花括号。
    // fence token 的 info（如 ```js {1,3}）不处理，保留行高亮。
    for (const token of state.tokens) {
      if (token.type === 'fence') continue;
      if (token.content) {
        token.content = hideDataLiterals(token.content, restore);
      }
      for (const child of token.children ?? []) {
        if (child.type === 'text' && child.content) {
          child.content = hideDataLiterals(child.content, restore);
        }
      }
    }

    try {
      original(state);
    } finally {
      // attrs 可能 splice 掉持有占位符的 text token，因此从整棵 token 树还原。
      const reveal = (content: string): string => content.replace(PLACEHOLDER_RE, (p) => restore.get(p) ?? p);

      for (const token of state.tokens) {
        if (token.type === 'fence') continue;
        if (token.content) token.content = reveal(token.content);
        for (const child of token.children ?? []) {
          if (child.type === 'text' && child.content) {
            child.content = reveal(child.content);
          }
        }
      }
    }
  };
};
