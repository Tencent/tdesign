import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { target } from './target.js';

export type Framework = 'vue' | 'react';

export interface RegistryItem {
  name: string;
  type: 'component' | 'shared';
  files: string[];
  dependencies: string[];
  registryDependencies: string[];
}

interface Registry {
  version: string;
  styles: string[];
  items: RegistryItem[];
}

export function detectFramework(requested: unknown, installed: Record<string, string>): Framework {
  if (requested === 'vue' || requested === 'react') return requested;
  if (requested !== undefined) throw new Error('Expected --framework vue or react.');
  if (Boolean(installed.vue) === Boolean(installed.react)) {
    throw new Error('Specify --framework vue or react to select a component package.');
  }
  return installed.vue ? 'vue' : 'react';
}

// Only accept package names and versions, never flags, URLs or shell fragments.
const versionPattern = /^[a-zA-Z0-9][a-zA-Z0-9.+_-]*$/;
const dependencyPattern = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*@(?:[~^]?[a-z0-9][a-z0-9.+_-]*)$/i;

function readRegistry(dir: string, framework: Framework) {
  const manifest = target(dir, 'registry.json');
  const registry: Registry = JSON.parse(readFileSync(manifest, 'utf8'));
  if (
    typeof registry.version !== 'string' ||
    !versionPattern.test(registry.version) ||
    !Array.isArray(registry.items) ||
    !Array.isArray(registry.styles)
  ) {
    throw new Error(`Invalid @tdesign/${framework} registry`);
  }
  const names = new Set<string>();
  for (const item of registry.items) {
    if (
      !item ||
      typeof item.name !== 'string' ||
      names.has(item.name) ||
      !['component', 'shared'].includes(item.type) ||
      !Array.isArray(item.files) ||
      !Array.isArray(item.registryDependencies) ||
      !Array.isArray(item.dependencies)
    ) {
      throw new Error('Invalid registry item');
    }
    names.add(item.name);
    for (const file of item.files) {
      if (
        typeof file !== 'string' ||
        !/^[a-zA-Z0-9_-][a-zA-Z0-9._/-]*\.(?:tsx?|vue|css)$/.test(file) ||
        file.split('/').some((part) => !part || part.startsWith('.'))
      ) {
        throw new Error(`Invalid registry path: ${file}`);
      }
    }
  }
  for (const spec of [...registry.styles, ...registry.items.flatMap((item) => item.dependencies)]) {
    if (typeof spec !== 'string' || !dependencyPattern.test(spec)) throw new Error(`Invalid package spec: ${spec}`);
  }
  return {
    ...registry,
    readSource: (file: string) => readFileSync(target(dir, join('source', file)), 'utf8'),
  };
}

export function loadRegistry(root: string, framework: Framework, version: string, source?: string) {
  if (source) return { ...readRegistry(resolve(source), framework), cleanup: () => undefined };
  if (typeof version !== 'string' || !versionPattern.test(version)) throw new Error('Invalid component version');
  const temp = mkdtempSync(join(tmpdir(), 'tdesign-registry-'));
  const cleanup = () => rmSync(temp, { recursive: true, force: true });
  try {
    const spec = `@tdesign/${framework}@${version}`;
    // npm handles authentication, mirrors and its download cache. Never run package lifecycle scripts.
    execFileSync('npm', ['pack', spec, '--ignore-scripts', '--silent', '--pack-destination', temp], {
      cwd: root,
      shell: process.platform === 'win32',
    });
    const archive = readdirSync(temp).find((name) => name.endsWith('.tgz'));
    if (!archive) throw new Error(`No package returned for ${spec}`);
    execFileSync('tar', ['-xzf', archive, 'package/dist/registry.json', 'package/dist/source'], { cwd: temp });
    return { ...readRegistry(join(temp, 'package/dist'), framework), cleanup };
  } catch (error) {
    cleanup();
    throw error;
  }
}
