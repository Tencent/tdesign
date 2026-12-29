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
 * 插件使用的 markdown-it 实例。调用方可以按标准 markdown-it 签名调用 `render()`（返回字符串），
 * 插件自己的包装器在运行时返回 `{ html, data }`。
 */
/** 传给 transform 钩子的 markdown 渲染器。 */
export interface MarkdownRenderer {
  /** `render()` 返回 `{ html }`；其他字段是 markdown-it 内部成员。 */
  render(this: unknown, src: string): { html: string };
  [key: string]: unknown;
}

/** 完整的内部渲染器类型（markdown-it 加上数据辅助字段）。 */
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
  /** 通过 markdown-it-container 注册自定义容器 */
  container?: (md: MarkdownIt, container: unknown) => void;
  /** markdown-it-attrs 选项 */
  attrs?: Record<string, unknown>;
  /** markdown-it-anchor 选项 */
  anchor?: Record<string, unknown> & {
    config?: (anchor: AnchorPlugin) => Record<string, unknown>;
  };
  /** markdown-it-toc-done-right 选项 */
  toc?: Record<string, unknown>;
  /** 添加到外部链接上的属性 */
  externalLinks?: Record<string, string>;
  /** 自定义 markdown-it 配置钩子 */
  config?: (md: MarkdownRenderer) => void;
  /** 在代码块中显示行号 */
  lineNumbers?: boolean;
  /** markdown 渲染器创建后调用的钩子 */
  init?: (context: { md: MarkdownRenderer }) => void;
}

export interface VitePluginTdocOptions {
  markdown?: MarkdownOptions;
  /** 在 markdown 转换插件之前返回的其他插件 */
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
