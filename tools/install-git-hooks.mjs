import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const hookMarker = '# managed by tools/install-git-hooks.mjs';
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ciEnvironmentKeys = ['CI', 'JENKINS_URL', 'JENKINS_HOME', 'BUILD_ID', 'BUILD_NUMBER'];

const commitMsgHook = `#!/bin/sh
${hookMarker}

if ! command -v pnpm >/dev/null 2>&1; then
  echo "Blocked: pnpm is required to run commitlint." >&2
  exit 1
fi

pnpm exec commitlint --edit "$1"
`;

const preCommitHook = `#!/bin/sh
${hookMarker}

if ! command -v pnpm >/dev/null 2>&1; then
  echo "Blocked: pnpm is required to run lint-staged." >&2
  exit 1
fi

pnpm run lint:lint-staged
`;

// pre-push 必须审计本次提交的变更文件，避免把仓库历史遗留问题混入每次推送检查。
const prePushHook = `#!/bin/sh
${hookMarker}

if ! command -v node >/dev/null 2>&1; then
  echo "Blocked: node is required to run the pre-push comment audit." >&2
  exit 1
fi

node tools/pre-push-comment-audit.mjs
`;

/**
 * 判断当前是否运行在 CI 环境，CI 构建只需要校验代码，不应该安装本地 Git 钩子。
 */
const isCiEnvironment = () => ciEnvironmentKeys.some((key) => Boolean(process.env[key]));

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
 * 判断 hooks 路径是否指向系统空设备，避免在 Jenkins 等环境里对 /dev/null 或 NUL 执行目录写入。
 */
const isNullDevicePath = (hookPath) => {
  const normalizedPath = hookPath.replaceAll('\\', '/').toLowerCase();
  const pathSegments = normalizedPath.split('/').filter(Boolean);

  return normalizedPath === '/dev/null' || normalizedPath.startsWith('/dev/null/') || pathSegments.includes('nul');
};

/**
 * 安装由本脚本托管的 commit-msg 钩子；若已存在人工钩子则显式报错，避免静默覆盖。
 */
const installManagedHook = (hookPath, content) => {
  if (isNullDevicePath(hookPath)) {
    console.log(`Skip Git hook installation because hook path is not writable: ${hookPath}`);
    return;
  }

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

if (isCiEnvironment()) {
  console.log('Skip Git hook installation in CI.');
  process.exit(0);
}

installManagedHook(resolveHookPath('commit-msg'), commitMsgHook);
installManagedHook(resolveHookPath('pre-commit'), preCommitHook);
installManagedHook(resolveHookPath('pre-push'), prePushHook);
