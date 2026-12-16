declare module 'markdown-it/lib/common/html_blocks.js' {
  const blockNames: string[];
  export = blockNames;
}

declare module 'markdown-it/lib/common/html_re.js' {
  export const HTML_OPEN_CLOSE_TAG_RE: RegExp;
}

declare module 'markdown-it-anchor' {
  import type MarkdownIt from 'markdown-it';

  interface PermalinkRenderer {
    (options?: Record<string, unknown>): Record<string, unknown>;
  }

  interface AnchorPlugin {
    (md: MarkdownIt, options?: Record<string, unknown>): void;
    permalink: {
      ariaHidden: PermalinkRenderer;
      linkInsideHeader: PermalinkRenderer;
      [key: string]: PermalinkRenderer;
    };
  }

  const anchor: AnchorPlugin;
  export = anchor;
}

declare module 'markdown-it-attrs' {
  import type MarkdownIt from 'markdown-it';

  const attrs: MarkdownIt.PluginWithOptions<Record<string, unknown>>;
  export = attrs;
}

declare module 'markdown-it-container' {
  import type MarkdownIt from 'markdown-it';

  const container: MarkdownIt.PluginWithParams;
  export = container;
}

declare module 'markdown-it-emoji' {
  import type MarkdownIt from 'markdown-it';

  const emoji: MarkdownIt.PluginSimple;
  export = emoji;
}

declare module 'markdown-it-emoji/lib/data/full.json' {
  const data: Record<string, string>;
  export default data;
}

declare module 'markdown-it-toc-done-right' {
  import type MarkdownIt from 'markdown-it';

  const toc: MarkdownIt.PluginWithOptions<Record<string, unknown>>;
  export = toc;
}

declare module 'diacritics' {
  export function remove(str: string): string;
}

declare module 'escape-html' {
  function escapeHtml(str: string): string;
  export = escapeHtml;
}

declare module 'prismjs/components/*';
