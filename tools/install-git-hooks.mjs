import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const hookMarker = '# managed by tools/install-git-hooks.mjs';
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const commitMsgHook = `#!/bin/sh
${hookMarker}

if ! command -v pnpm >/dev/null 2>&1; then
  echo "Blocked: pnpm is required to run commitlint." >&2
  exit 1
fi

pnpm exec commitlint --edit "$1"
`;

/**
 * 执行 Git 命令并返回标准输出，失败时携带命令和错误输出便于定位环境问题。
 */
const runGit = (args) => {
  try {
    return execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (error) {
    const stderr = error.stderr?.toString().trim();
    throw new Error(`git ${args.join(' ')} failed${stderr ? `\n${stderr}` : ''}`);
  }
};

/**
 * 解析当前工作区真实的 hooks 目录，兼容普通仓库和 Git worktree。
 */
const resolveHookPath = (hookName) => resolve(repoRoot, runGit(['rev-parse', '--git-path', `hooks/${hookName}`]));

/**
 * 安装由本脚本托管的 commit-msg 钩子；若已存在人工钩子则显式报错，避免静默覆盖。
 */
const installManagedHook = (hookPath, content) => {
  if (existsSync(hookPath)) {
    const existing = readFileSync(hookPath, 'utf8');
    if (!existing.includes(hookMarker)) {
      throw new Error(`Refusing to overwrite unmanaged Git hook: ${hookPath}`);
    }
  }

  mkdirSync(dirname(hookPath), { recursive: true });
  writeFileSync(hookPath, content, { encoding: 'utf8' });
  chmodSync(hookPath, 0o755);
};

installManagedHook(resolveHookPath('commit-msg'), commitMsgHook);
