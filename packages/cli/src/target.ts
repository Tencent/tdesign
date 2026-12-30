import { lstatSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

// Check every existing ancestor, including dangling links, before installing or writing anything.
export function target(root: string, path: string) {
  const dest = resolve(root, path);
  const local = relative(root, dest);
  const parts = local.split(sep);
  if (isAbsolute(local) || parts[0] === '..' || parts.includes('.git') || parts.includes('node_modules')) {
    throw new Error(`Invalid project path: ${path}`);
  }
  let current = root;
  for (const part of parts) {
    current = join(current, part);
    const stat = lstatSync(current, { throwIfNoEntry: false });
    if (!stat) break;
    if (current === dest ? !stat.isFile() : !stat.isDirectory()) throw new Error(`Unsafe file path: ${current}`);
  }
  return dest;
}
