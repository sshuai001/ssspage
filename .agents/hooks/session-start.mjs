import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function readStdin() {
  try {
    const raw = readFileSync(0, 'utf8').trim();
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function runGit(cwd, args) {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 2000,
    }).trim();
  } catch {
    return '';
  }
}

const payload = readStdin();
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = payload.cwd || path.resolve(scriptDir, '../..');

const branch = runGit(repoRoot, ['rev-parse', '--abbrev-ref', 'HEAD']) || 'unknown';
const dirtyFiles = runGit(repoRoot, ['status', '--porcelain']).split('\n').filter(Boolean).length;

const parts = [`branch=${branch}`, `dirtyFiles=${dirtyFiles}`];
const pkgPath = path.join(repoRoot, 'package.json');
if (existsSync(pkgPath)) {
  try {
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    if (pkg.dependencies?.expo) parts.push(`expo=${pkg.dependencies.expo}`);
    if (pkg.dependencies?.['react-native']) parts.push(`react-native=${pkg.dependencies['react-native']}`);
    if (pkg.dependencies?.next) parts.push(`next=${pkg.dependencies.next}`);
  } catch {
    // ignore malformed package.json
  }
}

process.stdout.write(
  JSON.stringify({
    injectSteps: [
      {
        systemMessage: {
          systemMessage: `Workspace snapshot: ${parts.join(', ')}`,
        },
      },
    ],
  }) + '\n',
);
