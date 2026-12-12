import { execFileSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';

function codeCommit(): string | null {
  const sha = process.env.VITE_CODE_COMMIT || process.env.GITHUB_SHA;
  if (sha && /^[0-9a-f]{40}$/i.test(sha)) return sha;
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

export default defineConfig(({ command }) => ({
  base: './',
  define: { 'import.meta.env.VITE_CODE_COMMIT': JSON.stringify(command === 'build' ? codeCommit() : null) },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
}));
