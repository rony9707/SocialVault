import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { getEnvFiles, loadEnvFiles } = require('@expo/env');
const { defaultApiUrl: DEFAULT_API_URL, localHostnames } = require('../src/config/envDefaults.json');

const LOCAL_HOSTNAMES = new Set(localHostnames);
const [, , mode, ...expoArgs] = process.argv;

if ((mode !== 'development' && mode !== 'production') || expoArgs.length === 0) {
  console.error('Usage: node scripts/run-expo.mjs <development|production> <expo args...>');
  process.exit(1);
}

const projectRoot = process.cwd();

function inspectEnv(targetMode) {
  const candidates = getEnvFiles({ mode: targetMode, silent: true });
  const existingFiles = candidates.filter((file) =>
    fs.existsSync(path.join(projectRoot, file)),
  );
  const existingPaths = existingFiles.map((file) => path.join(projectRoot, file));

  // Load all candidate files together once for the exact final value @expo/env produces
  // (including cross-file variable expansion), without mutating process.env.
  const previewEnv = { ...process.env, NODE_ENV: targetMode };
  loadEnvFiles(existingPaths, { mode: targetMode, systemEnv: previewEnv, silent: true });

  // Identify the highest-precedence source defining EXPO_PUBLIC_API_URL using a fresh
  // env object per file so @expo/env's __EXPO_ENV_LOADED guard never skips later files.
  let definedBy = Object.prototype.hasOwnProperty.call(process.env, 'EXPO_PUBLIC_API_URL')
    ? 'shell environment (EXPO_PUBLIC_API_URL)'
    : null;

  if (!definedBy) {
    for (const file of existingFiles) {
      const fileEnv = { ...process.env, NODE_ENV: targetMode };
      loadEnvFiles([path.join(projectRoot, file)], {
        mode: targetMode,
        systemEnv: fileEnv,
        silent: true,
      });

      if (Object.prototype.hasOwnProperty.call(fileEnv, 'EXPO_PUBLIC_API_URL')) {
        definedBy = file;
        break;
      }
    }
  }

  const configuredUrl = previewEnv.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') || '';
  const apiUrl = configuredUrl || DEFAULT_API_URL;
  const source = configuredUrl
    ? definedBy
    : definedBy
      ? `default fallback (empty in ${definedBy})`
      : 'default fallback (EXPO_PUBLIC_API_URL unset)';

  return { existingFiles, configuredUrl, apiUrl, source };
}

function isLocalUrl(url) {
  try {
    return LOCAL_HOSTNAMES.has(new URL(url).hostname);
  } catch {
    return false;
  }
}

const { existingFiles, apiUrl, source } = inspectEnv(mode);

console.log('');
console.log('┌──────────────────────────────────────────────────────────');
console.log('│ SocialVault Mobile');
console.log(`│ Mode:        ${mode}`);
console.log(`│ Env files:   ${existingFiles.length > 0 ? existingFiles.join(', ') : '(none)'}`);
console.log(`│ Backend URL: ${apiUrl}`);
console.log(`│ URL source:  ${source}`);
if (mode === 'development' && isLocalUrl(apiUrl)) {
  console.log('│ Tip:         On a physical phone, localhost is auto-swapped');
  console.log('│              for your Expo host LAN IP at runtime.');
  console.log('│              Android emulator: http://10.0.2.2:4000');
}
if (mode === 'production') {
  console.log('│ Note:        Verbose runtime API logs are disabled in prod.');
}
console.log(`│ Command:     expo ${expoArgs.join(' ')}`);
console.log('└──────────────────────────────────────────────────────────');
console.log('');

const expoCli = require.resolve('expo/bin/cli');
const child = spawn(process.execPath, [expoCli, ...expoArgs], {
  cwd: projectRoot,
  env: { ...process.env },
  stdio: 'inherit',
});

child.on('error', (error) => {
  console.error('[SocialVault] Failed to start Expo CLI:', error.message);
  process.exit(1);
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
