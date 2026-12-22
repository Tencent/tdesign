// VuePress 需要从 Markdown 源文件提取标题并显示在侧边栏或页面标题中（#238），
// 这里简单地移除一些多余元素，让标题在侧边栏和标题处显示得更合适。
//
// 正文中标题的解析由基于 markdown-it 的 loader 完成。markdown-it 会保留标题中的 HTML，
// 因此在 VuePress 中，经 markdown loader 解析后，标题里的原始 HTML 最终会由 Vue-loader 解析，
// 这样就能在标题中使用 HTML/Vue。唯一的例外是被 <code>（markdown 的 '`' token）包裹的 HTML。
import emojiData from 'markdown-it-emoji/lib/data/full.json';

const parseEmojis = (str: string): string => {
  return String(str).replace(/:(.+?):/g, (placeholder, key) => emojiData[key] || placeholder);
};

const unescapeHtml = (html: string): string =>
  String(html)
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x3A;/g, ':')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

const removeMarkdownTokens = (str: string): string =>
  String(str)
    .replace(/(\[(.[^\]]+)\]\((.[^)]+)\))/g, '$2') // []()
    .replace(/(`|\*{1,3}|_)(.*?[^\\])\1/g, '$2') // `{t}` | *{t}* | **{t}** | ***{t}*** | _{t}_
    .replace(/(\\)(\*|_|`|\!|<|\$)/g, '$2'); // 移除转义符 '\'

const trim = (str: string): string => str.trim();

// 该方法移除原始 HTML，但保留被 `<code>` 包裹的 HTML。
// 例如：
// 输入 "<a> b"   输出 "b"
// 输入 "`<a>` b" 输出 "`<a>` b"
export const removeNonCodeWrappedHTML = (str: string): string => {
  return String(str).replace(/(^|[^><`\\])<.*>([^><`]|$)/g, '$1$2');
};

type Processor = (str: string) => string;

const compose =
  (...processors: Processor[]): Processor =>
  (input: string): string => {
    if (processors.length === 0) return input;
    return processors.reduce<string>((str, processor) => processor(str), input);
  };

// 反转义 HTML、解析 emoji 并移除部分 Markdown 标记。
export const parseHeader = compose(unescapeHtml, parseEmojis, removeMarkdownTokens, trim);

// 同时清理未被 code 包裹的 HTML，
// 因为我们希望支持在标题中使用 Vue 组件。
// 参见：https://vuepress.vuejs.org/guide/using-vue.html#badge
export const deeplyParseHeader = compose(removeNonCodeWrappedHTML, parseHeader);
