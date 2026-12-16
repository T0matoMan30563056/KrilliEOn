import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inject } from 'postject';
import esbuild from '../client/node_modules/esbuild/lib/main.js';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXE_NAME = process.platform === 'win32' ? 'KrilliEOn.exe' : 'KrilliEOn';
const OUTPUT_EXE = path.join(ROOT_DIR, EXE_NAME);
const VERSIONS_DIR = path.join(ROOT_DIR, 'versions');
const SEA_FUSE = 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2';

function formatTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const min = pad(date.getMinutes());
  const ss = pad(date.getSeconds());
  return `${yyyy}-${mm}-${dd}_${hh}-${min}-${ss}`;
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function buildExe() {
  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'krillieon-sea-'));
  const bundlePath = path.join(workDir, 'server.cjs');
  const blobPath = path.join(workDir, 'sea-prep.blob');
  const configPath = path.join(workDir, 'sea-config.json');
  const stagedExePath = path.join(workDir, EXE_NAME);

  try {
    console.log('[build:odg] Bundling server/index.js -> CommonJS...');
    await esbuild.build({
      entryPoints: [path.join(ROOT_DIR, 'server', 'index.js')],
      bundle: true,
      platform: 'node',
      format: 'cjs',
      target: `node${process.versions.node.split('.')[0]}`,
      outfile: bundlePath,
      logLevel: 'info',
    });

    await fs.writeFile(
      configPath,
      JSON.stringify(
        {
          main: bundlePath,
          output: blobPath,
          disableExperimentalSEAWarning: true,
          useCodeCache: false,
        },
        null,
        2
      ),
      'utf-8'
    );

    console.log('[build:odg] Generating SEA prep blob...');
    execFileSync(process.execPath, ['--experimental-sea-config', configPath], {
      stdio: 'inherit',
    });

    console.log('[build:odg] Injecting SEA blob into Node binary...');
    await fs.copyFile(process.execPath, stagedExePath);
    const blob = await fs.readFile(blobPath);
    await inject(stagedExePath, 'NODE_SEA_BLOB', blob, {
      sentinelFuse: SEA_FUSE,
      overwrite: true,
    });

    let backupFolder = null;
    if (await fileExists(OUTPUT_EXE)) {
      const exeStat = await fs.stat(OUTPUT_EXE);
      const stamp = formatTimestamp(exeStat.mtime);
      backupFolder = path.join(VERSIONS_DIR, stamp);
      let suffix = 1;
      while (await fileExists(backupFolder)) {
        backupFolder = path.join(VERSIONS_DIR, `${stamp}_${suffix}`);
        suffix += 1;
      }
      await fs.mkdir(backupFolder, { recursive: true });
      const backupPath = path.join(backupFolder, EXE_NAME);
      await fs.copyFile(OUTPUT_EXE, backupPath);
      console.log(`[build:odg] Archived previous ${EXE_NAME} -> ${path.relative(ROOT_DIR, backupPath)}`);
    }

    try {
      await fs.copyFile(stagedExePath, OUTPUT_EXE);
    } catch (err) {
      if ((err.code === 'EBUSY' || err.code === 'EPERM') && process.platform === 'win32') {
        console.log(`[build:odg] Stopping running ${EXE_NAME} before overwriting...`);
        try {
          execFileSync('taskkill', ['/IM', EXE_NAME, '/F'], { stdio: 'ignore' });
          await new Promise((resolve) => setTimeout(resolve, 400));
        } catch {
          // Process may have exited between copy attempt and taskkill
        }
        try {
          await fs.copyFile(stagedExePath, OUTPUT_EXE);
        } catch (retryErr) {
          if (backupFolder) {
            await fs.rm(backupFolder, { recursive: true, force: true }).catch(() => {});
          }
          throw retryErr;
        }
      } else {
        if (backupFolder) {
          await fs.rm(backupFolder, { recursive: true, force: true }).catch(() => {});
        }
        throw err;
      }
    }

    const stat = await fs.stat(OUTPUT_EXE);
    console.log(`[build:odg] Built ${OUTPUT_EXE} (${(stat.size / (1024 * 1024)).toFixed(1)} MB)`);
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

buildExe().catch((err) => {
  console.error(`[build:odg] Failed: ${err.message}`);
  process.exit(1);
});
