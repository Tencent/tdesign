import type MarkdownIt from 'markdown-it';
import type Renderer from 'markdown-it/lib/renderer';
import type Token from 'markdown-it/lib/token';

export interface MarkdownRenderResult {
  html: string;
  data: Record<string, unknown>;
}

export interface MarkdownData extends Record<string, unknown> {
  headers?: Array<{ level: number; title: string; slug: string }>;
  hoistedTags?: string[];
  links?: string[];
}

/**
 * The markdown-it instance used by the plugin. Consumers may call `render()` with
 * the standard markdown-it signature (returning a string); the plugin's own wrapper
 * returns `{ html, data }` at runtime.
 */
/** The markdown renderer passed to transform hooks. */
export interface MarkdownRenderer {
  /** `render()` returns `{ html }`; other fields are markdown-it internals. */
  render(this: unknown, src: string): { html: string };
  [key: string]: unknown;
}

/** The full internal renderer type (markdown-it wrapped with data helpers). */
export type InternalMarkdownRenderer = Omit<MarkdownIt, 'render'> & {
  __data?: MarkdownData;
  loader?: { addDependency(src: string): void };
  render: (src: string) => MarkdownRenderResult;
  use: MarkdownIt['use'];
  linkify: MarkdownIt['linkify'];
};

export type RendererRule = (
  tokens: Token[],
  idx: number,
  options: MarkdownIt.Options,
  env: unknown,
  self: Renderer,
) => string;

export interface TransformContext {
  source: string;
  file: string;
  md: MarkdownRenderer;
}

export interface RenderTransformContext extends TransformContext {
  result: string | MarkdownRenderResult;
}

export interface AnchorPlugin {
  permalink: {
    linkInsideHeader: (options: { symbol: string }) => Record<string, unknown>;
  };
}

export interface MarkdownOptions extends MarkdownIt.Options {
  /** Register custom containers via markdown-it-container */
  container?: (md: MarkdownIt, container: unknown) => void;
  /** markdown-it-attrs options */
  attrs?: Record<string, unknown>;
  /** markdown-it-anchor options */
  anchor?: Record<string, unknown> & {
    config?: (anchor: AnchorPlugin) => Record<string, unknown>;
  };
  /** markdown-it-toc-done-right options */
  toc?: Record<string, unknown>;
  /** Attributes added to external links */
  externalLinks?: Record<string, string>;
  /** Custom markdown-it configuration hook */
  config?: (md: MarkdownRenderer) => void;
  /** Enable line numbers in code blocks */
  lineNumbers?: boolean;
  /** Hook called after the markdown renderer is created */
  init?: (context: { md: MarkdownRenderer }) => void;
}

export interface VitePluginTdocOptions {
  markdown?: MarkdownOptions;
  /** Additional plugins returned before the markdown transform plugin */
  plugins?: unknown[];
  transforms?: {
    before?: (context: TransformContext) => string | { code: string };
    render?: (context: TransformContext) => string | MarkdownRenderResult;
    after?: (context: RenderTransformContext) => string | MarkdownRenderResult;
  };
}

export interface TdocPlugin {
  name: string;
  enforce: 'pre';
  transform(raw: string, id: string): string | null;
}

export type { Token };
