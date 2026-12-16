import path from 'node:path';
import sea from 'node:sea';
import { fileURLToPath } from 'node:url';

export function isSingleExecutable() {
  return sea.isSea();
}

export function getAppRootDir() {
  if (sea.isSea()) {
    return path.dirname(process.execPath);
  }
  if (typeof import.meta?.url === 'string') {
    return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  }
  return process.cwd();
}
