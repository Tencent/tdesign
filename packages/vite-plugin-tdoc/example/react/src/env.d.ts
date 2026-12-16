/// <reference types="vite/client" />

declare module '*.md' {
  import type { ComponentType } from 'react';

  export const meta: Record<string, unknown>;
  const Doc: ComponentType;
  export default Doc;
}
