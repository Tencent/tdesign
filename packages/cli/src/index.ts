#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { help } from './help.js';
import { reportComponentAdd } from './telemetry.js';
import { detectFramework, loadRegistry, type RegistryItem } from './registry.js';
import { target } from './target.js';

interface Config {
  path: string;
  framework?: string;
  version?: string;
}

interface ProjectPackage {
  packageManager?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

const json = <T>(path: string | URL): T => JSON.parse(readFileSync(path, 'utf8'));

function printLine(...parts: string[]) {
  process.stdout.write(parts.join(' ') + '\n');
}

async function main() {
  const {
    values,
    positionals: [command, ...names],
  } = parseArgs({
    allowPositionals: true,
    options: {
      framework: { type: 'string', short: 'f' },
      tag: { type: 'string' },
      source: { type: 'string' },
      cwd: { type: 'string', short: 'c', default: '.' },
      path: { type: 'string', short: 'p' },
      all: { type: 'boolean' },
      overwrite: { type: 'boolean', short: 'o' },
      'dry-run': { type: 'boolean' },
      'no-telemetry': { type: 'boolean' },
      'no-install': { type: 'boolean' },
      version: { type: 'boolean', short: 'v' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const cliVersion = json<{ version: string }>(new URL('../package.json', import.meta.url)).version;
  if (values.version) return printLine(cliVersion);
  if (values.help || !command) return printLine(help);
  if (
    !['init', 'list', 'add'].includes(command) ||
    (command !== 'add' && (names.length || values.all)) ||
    (command === 'add' && Boolean(names.length) === Boolean(values.all))
  )
    throw new Error(help);
  const root = realpathSync(values.cwd);
  const manifest = join(root, 'package.json');
  if (!existsSync(manifest) && command !== 'list') throw new Error('Run in a project or use --cwd <dir>.');
  const pkg: ProjectPackage = existsSync(manifest) ? json<ProjectPackage>(manifest) : {};
  const installed = { ...pkg.dependencies, ...pkg.devDependencies };
  const config = target(root, 'tdesign.json');
  const previous = existsSync(config) ? json<Config>(config) : undefined;
  const framework = detectFramework(values.framework ?? previous?.framework, installed);
  if (previous?.framework && previous.framework !== framework) throw new Error('Framework conflicts with tdesign.json');
  const path = previous?.path ?? values.path ?? 'src/tdesign';
  if (typeof path !== 'string' || !path.trim() || isAbsolute(path) || !relative(root, resolve(root, path))) {
    throw new Error('Expected a project-relative directory in tdesign.json');
  }
  if (values.path && values.path !== path) throw new Error('Change the existing path in tdesign.json first.');
  const registry = loadRegistry(root, framework, values.tag ?? previous?.version ?? 'latest', values.source);
  try {
    const items = new Map(registry.items.map((item) => [item.name, item]));
    const components = registry.items.filter((item) => item.type === 'component').map((item) => item.name);
    if (command === 'list') return printLine(components.join('\n'));
    const selected = new Map<string, RegistryItem>();
    const include = (name: string) => {
      if (selected.has(name)) return;
      const item = items.get(name);
      if (!item) throw new Error(`Missing registry dependency: ${name}`);
      selected.set(name, item);
      for (const dep of item.registryDependencies) include(dep);
    };
    const requested = new Set(values.all ? components : names);
    for (const name of requested) {
      if (!components.includes(name))
        throw new Error(`Unknown component "${name}". Available: ${components.join(', ')}`);
      include(name);
    }

    const files = new Map<string, string>();
    if (!previous?.framework || !previous.version || previous.version !== registry.version) {
      files.set(config, JSON.stringify({ ...previous, framework, version: registry.version, path }, null, 2) + '\n');
    }
    const css = target(root, join(path, 'style.css'));
    if (!existsSync(css))
      files.set(css, "@import 'tailwindcss';\n@import '@tdesign/preset-tailwind/v4.css';\n@source './components';\n");
    const deps = new Set(registry.styles);
    const conflicts: string[] = [];
    const changed = new Set<string>();
    for (const item of selected.values()) {
      for (const dep of item.dependencies) deps.add(dep);
      for (const file of item.files) {
        const content = registry.readSource(file);
        const dest = target(root, join(path, file));
        if (existsSync(dest)) {
          if (readFileSync(dest, 'utf8') === content) continue;
          if (!values.overwrite) conflicts.push(relative(root, dest));
        }
        files.set(dest, content);
        if (requested.has(item.name)) changed.add(item.name);
      }
    }
    if (conflicts.length) throw new Error(`Modified files (use --overwrite to replace):\n${conflicts.join('\n')}`);

    const missing = [...deps].filter((spec) => !Object.hasOwn(installed, spec.slice(0, spec.lastIndexOf('@'))));
    const pm = packageManager(root, pkg);
    const args = [pm === 'npm' ? 'install' : 'add', ...missing];
    for (const file of files.keys()) printLine(existsSync(file) ? 'replace' : 'create', relative(root, file));
    if (missing.length) printLine(pm, ...args);
    if (values['dry-run']) return;
    if (missing.length && !values['no-install']) {
      execFileSync(pm, args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
    }
    for (const [file, content] of files) {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content);
    }
    printLine(`Wrote ${files.size} files. Import ${relative(root, css)} once in your app.`);
    if (command === 'add' && !values.source && !values['no-telemetry']) {
      await reportComponentAdd({
        framework,
        cliVersion,
        packageVersion: registry.version,
        components: [...changed],
        all: Boolean(values.all),
      });
    }
  } finally {
    registry.cleanup();
  }
}

function packageManager(root: string, pkg: ProjectPackage) {
  const locks: Record<string, string> = {
    pnpm: 'pnpm-lock.yaml',
    yarn: 'yarn.lock',
    bun: 'bun.lock',
    npm: 'package-lock.json',
  };
  const name = pkg.packageManager?.split('@')[0];
  if (name && Object.hasOwn(locks, name)) return name;
  return Object.keys(locks).find((pm) => existsSync(join(root, locks[pm]))) ?? 'npm';
}

try {
  await main();
} catch (error) {
  console.error('tdesign:', error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
