import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';

function project(t: TestContext, framework = 'vue') {
  const source = mkdtempSync(join(tmpdir(), 'tdesign-source-'));
  t.after(() => rmSync(source, { recursive: true, force: true }));
  const items = [
    {
      name: 'button',
      files: [framework === 'vue' ? 'components/button/button.vue' : 'components/button/button.tsx'],
      dependencies: ['reka-ui@^2', '@vueuse/core@10.7.0'],
      registryDependencies: ['spinner'],
    },
    { name: 'spinner', files: ['components/spinner/spinner.vue'], dependencies: [], registryDependencies: [] },
    {
      name: 'tag',
      files: ['components/tag/index.ts'],
      dependencies: ['tdesign-icons-vue-next@^0.4.0'],
      registryDependencies: [],
    },
  ].map((item) => ({ ...item, type: 'component' }));
  for (const item of items) {
    const file = join(source, 'source', item.files[0]);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, item.name === 'spinner' ? 'TSpinner' : "import type { Props } from '../../atomic-shared';");
  }
  writeFileSync(join(source, 'registry.json'), JSON.stringify({ version: '1.2.3', styles: ['tailwindcss@^4'], items }));
  const root = mkdtempSync(join(tmpdir(), 'tdesign-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = (file: string) => join(root, file);
  writeFileSync(
    path('package.json'),
    JSON.stringify({ packageManager: 'pnpm@10', dependencies: { [framework]: '*', 'reka-ui': '^2' } }),
  );
  function run(...args: string[]) {
    return spawnSync(
      process.execPath,
      [join(import.meta.dirname, 'dist/index.js'), '--cwd', root, '--no-install', '--source', source, ...args],
      {
        encoding: 'utf8',
      },
    );
  }
  function ok(...args: string[]) {
    const result = run(...args);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  }
  return { path, run, ok, source };
}

test('preview resolves transitive dependencies and skips installed packages without writing', (t) => {
  const { path, ok, run } = project(t);
  const preview = ok('add', 'button', 'spinner', '--dry-run');
  assert.match(preview, /pnpm add .*@vueuse\/core@10.7.0/);
  assert.doesNotMatch(preview, /reka-ui|icons-vue-next|catalog:|file:/);
  assert.equal(preview.match(/spinner\.vue/g)?.length, 1);
  assert.match(run('add', 'button', 'unknown').stderr, /Unknown component/);
  assert.deepEqual(readdirSync(path('.')), ['package.json']);
});

test('custom path persists, spinner is standalone and repeated add preserves edits', (t) => {
  const { path, ok, run } = project(t);
  ok('init', '-p', 'ui');
  ok('add', 'spinner');
  assert.deepEqual(readdirSync(path('ui')).sort(), ['components', 'style.css']);
  assert.match(ok('add', 'spinner'), /Wrote 0 files/);
  const spinner = path('ui/components/spinner/spinner.vue');
  writeFileSync(spinner, 'custom');
  assert.match(run('add', 'button').stderr, /Modified files/);
  assert.equal(readFileSync(spinner, 'utf8'), 'custom');
  assert.equal(existsSync(path('ui/components/button')), false);
  ok('add', 'button', '--overwrite');
  assert.match(readFileSync(spinner, 'utf8'), /TSpinner/);
  assert.match(readFileSync(path('ui/components/button/button.vue'), 'utf8'), /from '..\/..\/atomic-shared'/);
});

test('all installs only portable sources for listed components', (t) => {
  const { path, ok } = project(t);
  const list = ok('list').trim().split('\n');
  assert.ok(list.includes('button') && !list.includes('shared'));
  assert.match(ok('add', '--all'), /tdesign-icons-vue-next@/);
  assert.deepEqual(readdirSync(path('src/tdesign/components')).sort(), list);
  for (const file of readdirSync(path('src/tdesign'), { recursive: true, encoding: 'utf8' })) {
    assert.doesNotMatch(file, /_example|__test__|\.test\./);
    if (/\.(vue|ts)$/.test(file))
      assert.doesNotMatch(readFileSync(path('src/tdesign/' + file), 'utf8'), /@tdesign\/atomic-shared/);
  }
});

test('refuses parent traversal and symlinks even with overwrite', (t) => {
  const { path, run } = project(t);
  assert.match(run('init', '-p', '../outside').stderr, /Invalid project path/);
  symlinkSync(path('.'), path('src'), 'junction');
  assert.match(run('add', 'spinner', '-o').stderr, /Unsafe file path/);
  assert.equal(existsSync(path('tdesign.json')), false);
});

test('detects React, saves package version and rejects conflicting framework', (t) => {
  const { path, ok, run } = project(t, 'react');
  ok('add', 'button');
  assert.ok(existsSync(path('src/tdesign/components/button/button.tsx')));
  assert.deepEqual(JSON.parse(readFileSync(path('tdesign.json'), 'utf8')), {
    framework: 'react',
    version: '1.2.3',
    path: 'src/tdesign',
  });
  assert.match(run('add', 'button', '-f', 'vue').stderr, /conflicts/);
});

test('rejects unsafe registry paths and dependency arguments before writing', (t) => {
  const { path, source, run } = project(t);
  const file = join(source, 'registry.json');
  const registry = JSON.parse(readFileSync(file, 'utf8'));
  registry.items[0].files = ['../other.ts'];
  writeFileSync(file, JSON.stringify(registry));
  assert.match(run('add', 'button').stderr, /Invalid registry path/);
  registry.items[0].files = ['components/button/button.vue'];
  registry.styles = ['--flag'];
  writeFileSync(file, JSON.stringify(registry));
  assert.match(run('add', 'button').stderr, /Invalid package spec/);
  assert.deepEqual(readdirSync(path('.')), ['package.json']);
});

test('help documents the optional telemetry switch', (t) => {
  const { ok } = project(t);
  assert.match(ok('--help'), /--no-telemetry/);
  assert.match(ok('--help'), /TDESIGN_CLI_CLS_TOPIC_ID/);
});

test('telemetry is opt-in, skips empty changes and isolates network failures', async (t) => {
  const { reportComponentAdd } = await import('./src/telemetry.js');
  const event = {
    framework: 'vue' as const,
    cliVersion: '1.0.0',
    packageVersion: '2.0.0',
    components: ['button'],
    all: false,
  };
  const env = { TDESIGN_CLI_CLS_TOPIC_ID: '00000000-0000-4000-8000-000000000000' };
  const requests: URL[] = [];
  t.mock.method(global, 'fetch', async (url: URL) => {
    requests.push(url);
    throw new Error('offline');
  });
  await reportComponentAdd(event, {});
  await reportComponentAdd(event, { ...env, DO_NOT_TRACK: '1' });
  await reportComponentAdd({ ...event, components: [] }, env);
  await reportComponentAdd(event, { TDESIGN_CLI_CLS_TOPIC_ID: 'invalid' });
  assert.equal(requests.length, 0);
  await reportComponentAdd(event, env);
  assert.equal(requests.length, 1);
  const params = requests[0].searchParams;
  assert.equal(params.get('d'), 'tdesign-cli');
  assert.equal(params.get('el'), 'component_add');
  assert.deepEqual(JSON.parse(params.get('ev')!), event);
});
