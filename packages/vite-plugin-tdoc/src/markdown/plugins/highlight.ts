import { createRequire } from 'node:module';

import escapeHtml from 'escape-html';
import prism from 'prismjs';

// Load the languages used by TDesign docs up front so that embedded highlighting works.
// Import the component files directly (instead of `prismjs/components/index`), which is
// incompatible with ESM builds and relies on a shared global Prism instance.
import 'prismjs/components/prism-markup.js';
import 'prismjs/components/prism-css.js';
import 'prismjs/components/prism-javascript.js';
import 'prismjs/components/prism-jsx.js';
import 'prismjs/components/prism-bash.js';
import 'prismjs/components/prism-python.js';
import 'prismjs/components/prism-go.js';

// Extra languages are loaded on demand when a code block uses them.
const loadLanguage = (lang: string): void => {
  // `prismjs/components/index` requires a CommonJS environment. Use createRequire
  // lazily so the ESM bundle stays valid and Vite doesn't try to bundle the loader.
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
