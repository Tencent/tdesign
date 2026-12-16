import type MarkdownIt from 'markdown-it';
import type Token from 'markdown-it/lib/token';
import container from 'markdown-it-container';

export type ContainerOption = (md: MarkdownIt, container: unknown) => void;

export const containerPlugin = (md: MarkdownIt, userContainerOption?: ContainerOption): void => {
  md.use(...createContainer('tip', 'TIP'))
    .use(...createContainer('info', 'INFO'))
    .use(...createContainer('warning', 'WARNING'))
    .use(...createContainer('danger', 'WARNING'))
    // explicitly escape Vue syntax
    .use(container, 'v-pre', {
      render: (tokens: Token[], idx: number) => (tokens[idx].nesting === 1 ? `<div v-pre>\n` : `</div>\n`),
    });
  // custom container render
  userContainerOption?.(md, container);
};

function createContainer(klass: string, defaultTitle: string) {
  return [
    container,
    klass,
    {
      render(tokens: Token[], idx: number) {
        const token = tokens[idx];
        const info = token.info.trim().slice(klass.length).trim();
        if (token.nesting === 1) {
          return `<div class="${klass} custom-block"><p class="custom-block-title">${info || defaultTitle}</p>\n`;
        }
        return `</div>\n`;
      },
    },
  ] as const;
}
