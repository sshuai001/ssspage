import { readFileSync } from 'node:fs';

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

function splitSegments(cmd) {
  return cmd
    .split(/(?:&&|\|\||;|\||\n)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const DESTRUCTIVE_GIT_PATTERNS = [
  { regex: /\bgit\s+push\b[^\n]*(?:\s--force(?:-with-lease)?\b|\s-f\b)/, label: 'git push --force' },
  { regex: /\bgit\s+reset\b[^\n]*\s--hard\b/, label: 'git reset --hard' },
  { regex: /\bgit\s+clean\b[^\n]*\s-[a-zA-Z]*f/, label: 'git clean -f' },
  { regex: /\bgit\s+branch\b[^\n]*\s-D\b/, label: 'git branch -D' },
  { regex: /\bgit\s+checkout\s+--\s+\.\s*$/, label: 'git checkout -- .' },
  { regex: /\bgit\s+restore\b[^\n]*\s\.\s*$/, label: 'git restore .' },
];

const payload = readStdin();
const commandLine = payload?.toolCall?.args?.CommandLine ?? payload?.toolCall?.args?.commandLine ?? '';

if (typeof commandLine === 'string' && commandLine.trim()) {
  for (const segment of splitSegments(commandLine)) {
    for (const pattern of DESTRUCTIVE_GIT_PATTERNS) {
      if (pattern.regex.test(segment)) {
        emit({
          decision: 'force_ask',
          reason: `Destructive git operation detected (${pattern.label}). Explicit confirmation required.`,
        });
        process.exit(0);
      }
    }
  }
}

emit({ decision: 'allow' });
