import { createRequire } from 'node:module';

import escapeHtml from 'escape-html';
import prism from 'prismjs';

// 预加载 TDesign 文档使用的语言，保证嵌入代码高亮可用。
// 直接引入语言组件文件，而不是 `prismjs/components/index`：后者与 ESM 构建不兼容，
// 且依赖共享的全局 Prism 实例。
import 'prismjs/components/prism-markup.js';
import 'prismjs/components/prism-css.js';
import 'prismjs/components/prism-javascript.js';
import 'prismjs/components/prism-jsx.js';
import 'prismjs/components/prism-bash.js';
import 'prismjs/components/prism-python.js';
import 'prismjs/components/prism-go.js';

// 代码块用到其他语言时按需加载。
const loadLanguage = (lang: string): void => {
  // `prismjs/components/index` 需要 CommonJS 环境。这里延迟使用 createRequire，
  // 既保持 ESM 产物有效，也避免 Vite 尝试打包该加载器。
  const require = createRequire(import.meta.url);
  require('prismjs/components/index')([lang]);
};

function wrap(code: string, lang: string): string {
  if (lang === 'text') {
    code = escapeHtml(code);
  }
  return `<pre v-pre><code>${code}</code></pre>`;
}

export const highlight = (str: string, language?: string): string => {
  if (!language) {
    return wrap(str, 'text');
  }
  let lang = language.toLowerCase();
  const rawLang = lang;
  if (lang === 'vue' || lang === 'html') {
    lang = 'markup';
  }
  if (lang === 'md') {
    lang = 'markdown';
  }
  if (lang === 'ts') {
    lang = 'typescript';
  }
  if (lang === 'py') {
    lang = 'python';
  }
  if (!prism.languages[lang]) {
    try {
      loadLanguage(lang);
    } catch (error) {
      console.warn(`Syntax highlight for language "${lang}" is not supported.`);
    }
  }
  if (prism.languages[lang]) {
    const code = prism.highlight(str, prism.languages[lang], lang);
    return wrap(code, rawLang);
  }
  return wrap(str, 'text');
};
