import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STACK = "web-ts";

function readStdin() {
  try {
    const raw = readFileSync(0, 'utf8').trim();
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function emit(result) {
  process.stdout.write(JSON.stringify(result) + '\n');
}

function truncate(text, maxChars = 1200) {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return `${trimmed.slice(0, maxChars)}\n... (truncated)`;
}

function getChangedFiles(repoRoot) {
  try {
    const raw = execFileSync('git', ['status', '--porcelain', '-uall'], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 3000,
    });
    const files = [];
    for (const line of raw.split('\n')) {
      if (!line || line.length < 4) continue;
      if (line.slice(0, 2).includes('D')) continue;
      let filePath = line.slice(3).trim();
      if (filePath.includes(' -> ')) filePath = filePath.split(' -> ').pop().trim();
      if (filePath.startsWith('"') && filePath.endsWith('"')) filePath = filePath.slice(1, -1);
      if (
        filePath.startsWith('.agents/') ||
        filePath.startsWith('.claude/') ||
        filePath.startsWith('.codex/') ||
        filePath.startsWith('node_modules/')
      ) {
        continue;
      }
      if (existsSync(path.join(repoRoot, filePath))) files.push(filePath);
    }
    return files;
  } catch {
    return [];
  }
}

function hasEslintConfig(repoRoot) {
  const candidates = [
    'eslint.config.js',
    'eslint.config.mjs',
    'eslint.config.cjs',
    'eslint.config.ts',
    '.eslintrc',
    '.eslintrc.js',
    '.eslintrc.cjs',
    '.eslintrc.json',
  ];
  return candidates.some((name) => existsSync(path.join(repoRoot, name)));
}

function isImpeccableHookEnabled(repoRoot) {
  if (process.env.IMPECCABLE_HOOK_DISABLED === '1') return false;
  const configPath = path.join(repoRoot, '.impeccable', 'config.json');
  if (!existsSync(configPath)) return true;
  try {
    const cfg = JSON.parse(readFileSync(configPath, 'utf8'));
    return cfg?.hook?.enabled !== false;
  } catch {
    return true;
  }
}

const payload = readStdin();
if (
  (payload.terminationReason && payload.terminationReason !== 'NO_TOOL_CALL') ||
  payload.continuationActive === true
) {
  emit({ decision: '' });
  process.exit(0);
}

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = payload.cwd || path.resolve(scriptDir, '../..');
const changedFiles = getChangedFiles(repoRoot);
if (changedFiles.length === 0) {
  emit({ decision: '' });
  process.exit(0);
}

const failures = [];

const tsFiles = changedFiles.filter((f) => /\.(?:ts|tsx)$/.test(f));
const jsCodeFiles = changedFiles.filter((f) => /\.(?:ts|tsx|js|jsx|mjs|cjs)$/.test(f));
const uiFiles = changedFiles.filter((f) => /\.(?:tsx|jsx|css|scss|sass|less|html|vue|svelte|astro)$/.test(f));
const pyFiles = changedFiles.filter((f) => f.endsWith('.py'));
const goFiles = changedFiles.filter((f) => f.endsWith('.go'));
const rsFiles = changedFiles.filter((f) => f.endsWith('.rs'));

const tscBin = path.join(repoRoot, 'node_modules', '.bin', 'tsc');
if (tsFiles.length > 0 && existsSync(tscBin)) {
  const res = spawnSync(tscBin, ['--noEmit'], { cwd: repoRoot, encoding: 'utf8', timeout: 15000 });
  if (res.status !== 0) {
    failures.push(`[tsc --noEmit failed]\n${truncate([res.stdout, res.stderr].filter(Boolean).join('\n'))}`);
  }
}

const eslintBin = path.join(repoRoot, 'node_modules', '.bin', 'eslint');
if (jsCodeFiles.length > 0 && existsSync(eslintBin) && hasEslintConfig(repoRoot)) {
  const res = spawnSync(eslintBin, ['--no-warn-ignored', ...jsCodeFiles], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 12000,
  });
  if (res.status !== 0) {
    failures.push(`[eslint failed]\n${truncate([res.stdout, res.stderr].filter(Boolean).join('\n'))}`);
  }
}

const impeccableBin = path.join(repoRoot, '.agents', 'skills', 'impeccable', 'scripts', 'impeccable');
if (uiFiles.length > 0 && existsSync(impeccableBin) && isImpeccableHookEnabled(repoRoot)) {
  const res = spawnSync(impeccableBin, ['detect', '--no-advisory', ...uiFiles], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 10000,
  });
  if (res.status === 2) {
    failures.push(`[impeccable detect findings]\n${truncate([res.stderr, res.stdout].filter(Boolean).join('\n'))}`);
  }
}

if (STACK === 'python' && pyFiles.length > 0) {
  const res = spawnSync('ruff', ['check', ...pyFiles], { cwd: repoRoot, encoding: 'utf8', timeout: 10000 });
  if (!res.error && res.status !== 0) {
    failures.push(`[ruff check failed]\n${truncate([res.stdout, res.stderr].filter(Boolean).join('\n'))}`);
  }
}

if (STACK === 'go' && goFiles.length > 0) {
  const res = spawnSync('go', ['vet', './...'], { cwd: repoRoot, encoding: 'utf8', timeout: 15000 });
  if (!res.error && res.status !== 0) {
    failures.push(`[go vet failed]\n${truncate([res.stdout, res.stderr].filter(Boolean).join('\n'))}`);
  }
}

if (STACK === 'rust' && rsFiles.length > 0) {
  const res = spawnSync('cargo', ['check', '--quiet'], { cwd: repoRoot, encoding: 'utf8', timeout: 25000 });
  if (!res.error && res.status !== 0) {
    failures.push(`[cargo check failed]\n${truncate([res.stdout, res.stderr].filter(Boolean).join('\n'))}`);
  }
}

if (failures.length > 0) {
  emit({
    decision: 'continue',
    reason: `Stop gate found issues before finishing:\n\n${failures.join('\n\n')}`,
  });
} else {
  emit({ decision: '' });
}
