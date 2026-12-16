import { createMarkdownRenderer } from './markdown/markdown';
import type { MarkdownRenderResult, TdocPlugin, VitePluginTdocOptions } from './types';

function createMarkdown(options: VitePluginTdocOptions) {
  const markdown: VitePluginTdocOptions['markdown'] = options.markdown ?? {};
  const md = createMarkdownRenderer(markdown);
  markdown.init?.({ md });

  return (source: string, file: string): string | MarkdownRenderResult => {
    const { transforms = {} } = options;
    let result: string | MarkdownRenderResult = source;

    if (transforms.before) {
      const beforeResult = transforms.before({ source, file, md });
      source = typeof beforeResult === 'string' ? beforeResult : beforeResult.code;
    }

    if (transforms.render) {
      result = transforms.render({ source, file, md });
    } else {
      result = md.render(source) as unknown as MarkdownRenderResult;
    }

    if (transforms.after) {
      result = transforms.after({ result, source, file, md });
    }

    return result;
  };
}

function markdownPlugin(options: VitePluginTdocOptions): TdocPlugin {
  const mdRender = createMarkdown(options);

  return {
    name: 'vite-plugin-tdoc',
    enforce: 'pre',
    transform(raw: string, id: string) {
      if (!id.endsWith('.md')) return null;
      return mdRender(raw, id) as string;
    },
  };
}

/** Returns the optional extra plugins followed by the markdown transform plugin. */
export default function vitePluginTdoc(options: VitePluginTdocOptions = {}): TdocPlugin[] {
  const { plugins = [] } = options;
  return [...(plugins as TdocPlugin[]), markdownPlugin(options)];
}
