// markdown-it 插件：
// 1. 给外部链接添加 target="_blank"
// 2. 把内部链接规范化为以 `.html` 结尾

import type MarkdownIt from 'markdown-it';

const EXTERNAL_URL_RE = /^https?:/i;

const indexRE = /(^|.*\/)index.md(#?.*)$/i;

export const linkPlugin = (md: MarkdownIt, externalAttrs: Record<string, string> = {}): void => {
  md.renderer.rules.link_open = (tokens, idx, options, _env, self) => {
    const token = tokens[idx];
    const hrefIndex = token.attrIndex('href');
    if (hrefIndex >= 0) {
      const hrefAttr = token.attrs![hrefIndex];
      const url = hrefAttr[1];
      const isExternal = EXTERNAL_URL_RE.test(url);
      if (isExternal) {
        Object.entries(externalAttrs).forEach(([key, val]) => {
          token.attrSet(key, val);
        });
      } else if (
        // 内部锚点链接
        !url.startsWith('#') &&
        // 邮件链接
        !url.startsWith('mailto:')
      ) {
        // _normalizeHref(hrefAttr);
      }

      // 对 URL 中 Vite 特有的替换字符串做编码，避免构建时被替换注入 <wbr/> 而破坏链接
      hrefAttr[1] = hrefAttr[1].replace(/\bimport\.meta/g, 'import%2Emeta').replace(/\bprocess\.env/g, 'process%2Eenv');
    }
    return self.renderToken(tokens, idx, options);
  };

  function _normalizeHref(hrefAttr: [string, string]): void {
    let url = hrefAttr[1];

    const indexMatch = url.match(indexRE);
    if (indexMatch) {
      const [, path, hash] = indexMatch;
      url = path + hash;
    } else {
      let cleanUrl = url.replace(/\#.*$/, '').replace(/\?.*$/, '');
      // .md -> .html
      if (cleanUrl.endsWith('.md')) {
        cleanUrl = cleanUrl.replace(/\.md$/, '.html');
      }
      // ./foo -> ./foo.html
      if (!cleanUrl.endsWith('.html') && !cleanUrl.endsWith('/')) {
        cleanUrl += '.html';
      }
      const parsed = new URL(url, 'http://a.com');
      url = cleanUrl + parsed.search + parsed.hash;
    }

    // 相对路径确保以 . 开头
    if (!url.startsWith('/') && !/^\.\//.test(url)) {
      url = './' + url;
    }

    // 导出以进行存在性检查
    const data = (md as MarkdownIt & { __data: { links?: string[] } }).__data;
    const links = (data.links ??= []);
    links.push(url.replace(/\.html$/, ''));

    // markdown-it 会对 URI 编码
    hrefAttr[1] = decodeURI(url);
  }
};
