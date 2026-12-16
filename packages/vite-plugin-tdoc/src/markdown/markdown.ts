import MarkdownIt from 'markdown-it';
import anchor from 'markdown-it-anchor';
import attrs from 'markdown-it-attrs';
import emoji from 'markdown-it-emoji';
import toc from 'markdown-it-toc-done-right';

import type { InternalMarkdownRenderer, MarkdownOptions, MarkdownRenderResult } from '../types';
import { parseHeader } from '../utils/parseHeader';
import { componentPlugin } from './plugins/component';
import { containerPlugin } from './plugins/containers';
import { extractHeaderPlugin } from './plugins/header';
import { highlight } from './plugins/highlight';
import { highlightLinePlugin } from './plugins/highlightLines';
import { hoistPlugin } from './plugins/hoist';
import { lineNumberPlugin } from './plugins/lineNumbers';
import { linkPlugin } from './plugins/link';
import { preWrapperPlugin } from './plugins/preWrapper';
import { slugify } from './plugins/slugify';
import { snippetPlugin } from './plugins/snippet';

export const createMarkdownRenderer = (options: MarkdownOptions = {}): InternalMarkdownRenderer => {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    highlight,
    ...options,
  }) as unknown as InternalMarkdownRenderer;

  // disable info domain
  md.linkify.tlds('.info', false);

  // custom plugins
  md.use(componentPlugin)
    .use(highlightLinePlugin)
    .use(preWrapperPlugin)
    .use(snippetPlugin)
    .use(hoistPlugin)
    .use(containerPlugin, options.container)
    .use(extractHeaderPlugin)
    .use(linkPlugin, {
      target: '_blank',
      rel: 'noopener noreferrer',
      ...options.externalLinks,
    })
    // 3rd party plugins
    .use(attrs, options.attrs)
    .use(anchor, {
      slugify,
      permalink: anchor.permalink.ariaHidden({}),
      ...(options.anchor || {}),
      ...(options.anchor?.config ? options.anchor.config(anchor) : {}),
    })
    .use(toc, {
      slugify,
      level: [2, 3],
      format: parseHeader,
      ...options.toc,
    })
    .use(emoji);

  // apply user config
  options.config?.(md);

  if (options.lineNumbers) {
    md.use(lineNumberPlugin);
  }

  // wrap render so that we can return both the html and extracted data.
  const render = md.render;
  const wrappedRender = (src: string): MarkdownRenderResult => {
    md.__data = {};
    const html = render.call(md, src) as unknown as string;
    return { html, data: md.__data };
  };
  return Object.assign(md, { render: wrappedRender }) as unknown as InternalMarkdownRenderer;
};
