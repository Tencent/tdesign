import type MarkdownIt from 'markdown-it';

import type { MarkdownData } from '../../types';
import { deeplyParseHeader } from '../../utils/parseHeader';
import { slugify } from './slugify';

export const extractHeaderPlugin = (md: MarkdownIt, include: string[] = ['h2', 'h3']): void => {
  md.renderer.rules.heading_open = (tokens, i, options, _env, self) => {
    const token = tokens[i];
    if (include.includes(token.tag)) {
      const title = tokens[i + 1].content;
      const idAttr = token.attrs?.find(([name]) => name === 'id');
      const slug = idAttr && idAttr[1];
      const data = (md as MarkdownIt & { __data: MarkdownData }).__data;
      const headers = (data.headers ??= []);
      headers.push({
        level: Number.parseInt(token.tag.slice(1), 10),
        title: deeplyParseHeader(title),
        slug: slug || slugify(title),
      });
    }
    return self.renderToken(tokens, i, options);
  };
};
