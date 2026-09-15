import { execFileSync } from 'node:child_process';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '..');
const emptyTreeObjectId = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
const sourceExtensions = new Set(['.ts', '.tsx', '.vue']);
const zeroObjectIdPattern = /^0+$/;

/** 读取 Git pre-push 通过标准输入传入的 ref 更新列表。 */
const readPushInput = () =>
  new Promise((resolveInput, rejectInput) => {
    let input = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', chunk => {
      input += chunk;
    });
    process.stdin.on('end', () => resolveInput(input));
    process.stdin.on('error', rejectInput);
  });

/** 执行仓库内 Git 查询并保留完整错误，避免把远端引用问题误报成注释问题。 */
const runGit = args => execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8' }).trim();

/** 解析 Git hook 的单条 ref 更新记录。 */
const parsePushUpdate = line => {
  const parts = line.trim().split(/\s+/);
  if (parts.length !== 4) {
    throw new Error(`无法解析 pre-push ref：${line}`);
  }

  const [localRef, localObjectId, remoteRef, remoteObjectId] = parts;
  return { localRef, localObjectId, remoteRef, remoteObjectId };
};

/** 收集单条 ref 更新中真正会进入远端的 TS/Vue 文件。 */
const getChangedSourceFiles = update => {
  if (zeroObjectIdPattern.test(update.localObjectId)) {
    return [];
  }

  const baseObjectId = zeroObjectIdPattern.test(update.remoteObjectId)
    ? emptyTreeObjectId
    : update.remoteObjectId;
  const changedFiles = runGit(['diff', '--name-only', '--diff-filter=ACMR', baseObjectId, update.localObjectId])
    .split(/\r?\n/)
    .filter(Boolean)
    .filter(filePath => sourceExtensions.has(extname(filePath)));

  return changedFiles;
};

/** 按文件去重多个 ref 更新，避免同一文件重复审计。 */
const collectChangedSourceFiles = input => {
  const updates = input
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(parsePushUpdate);
  const files = updates.flatMap(getChangedSourceFiles);
  return Array.from(new Set(files)).sort();
};

/** 只对本次 push 的文件执行项目级严格注释审计。 */
const runCommentAudit = files => {
  if (files.length === 0) {
    console.log('Pre-push comment audit: no changed TS/Vue files.');
    return;
  }

  // 严格模式会让任一变更 TS/Vue 文件的缺失注释阻断推送，确保本地门禁与远端检查使用同一规则。
  const auditArgs = [join(scriptDir, 'comment-audit.mjs'), '--strict'];
  files.forEach(filePath => {
    auditArgs.push('--scope', filePath);
  });

  console.log(`Pre-push comment audit: checking ${files.length} changed TS/Vue file(s).`);
  execFileSync(process.execPath, auditArgs, { cwd: repoRoot, stdio: 'inherit' });
};

/** 读取本次 push 的 ref 更新，并在远端接收前完成严格注释审计。 */
const main = async () => {
  const input = await readPushInput();
  const files = collectChangedSourceFiles(input);
  runCommentAudit(files);
};

main().catch(error => {
  console.error(`Pre-push comment audit failed: ${error.message}`);
  process.exitCode = 1;
});
