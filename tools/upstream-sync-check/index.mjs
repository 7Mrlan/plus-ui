#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../..');
const remoteName = 'upstream';
const upstreamBranch = 'future/6.X';
const upstreamRef = `${remoteName}/${upstreamBranch}`;
const decisionsPath = path.join(repoRoot, '.codex', 'upstream-sync', 'decisions.json');

const skipRules = [
  ['src/api/workflow/', '旧 Plus 工作流接口，需等待新契约'],
  ['src/views/workflow/', '旧 Plus 工作流页面，需等待新契约'],
  ['src/components/process/', '旧 Plus 工作流组件，需等待新契约'],
  ['src/api/system/message/', '旧 Plus 消息推送接口，需等待新契约'],
  ['src/layout/components/notice/', '旧 Plus 消息通知入口，需等待新契约'],
  ['src/store/modules/notice', '旧 Plus 消息状态，需等待新契约'],
  ['src/utils/push', '旧 Plus 推送通道，需等待新契约'],
  ['src/api/system/oss', '旧 Plus OSS 管理接口，需等待新契约'],
  ['src/views/system/oss', '旧 Plus OSS 管理页面，需等待新契约'],
  ['src/utils/oss', '旧 Plus OSS 工具，需等待新契约'],
  ['src/api/ai/', 'AI 模块当前无后端契约'],
  ['src/views/ai/', 'AI 页面当前无后端契约'],
  ['src/api/demo/', 'demo 模块不属于当前业务基础能力'],
  ['src/views/demo/', 'demo 页面不属于当前业务基础能力'],
  ['snailjob', 'SnailJob iframe/admin 模块当前无后端契约']
];

const carefulRules = [
  ['src/api/', '接口契约必须对齐 RuoYi.Net/公司后端'],
  ['src/store/', '状态结构会影响登录、权限或全局行为'],
  ['src/router/', '路由和隐藏页会影响菜单、权限、缓存'],
  ['src/permission', '权限守卫会影响全站访问控制'],
  ['src/utils/request', '请求封装会影响所有接口'],
  ['src/api/login', '登录契约以当前 RuoYi.Net 适配为准'],
  ['src/views/login', '登录页和认证流程以当前后端为准'],
  ['src/views/tool/gen', '生成器需保持 .NET/RuoYi.Net 语义'],
  ['gen/', '生成模板会影响后续代码输出'],
  ['vite.config', '构建和代理配置需结合本地环境'],
  ['package.json', '依赖升级需单独验证'],
  ['pnpm-lock.yaml', '依赖锁变更需单独验证'],
  ['.env', '环境变量不能覆盖当前 GitLab/SSO 配置']
];

const portableRules = [
  ['src/components/', '共享组件改进通常可人工移植'],
  ['src/hooks/', '组合式函数改进通常可人工移植'],
  ['src/assets/styles/', '样式体系改进通常可人工移植'],
  ['src/layout/', '布局体验改进通常可人工移植'],
  ['src/directive/', '指令改进通常可人工移植'],
  ['src/plugins/', '前端插件改进通常可人工移植'],
  ['src/utils/', '纯前端工具改进通常可人工移植']
];

const runGit = args => {
  try {
    return execFileSync('git', args, {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    }).trim();
  } catch (error) {
    const stderr = error.stderr?.toString().trim();
    const stdout = error.stdout?.toString().trim();
    const detail = [stderr, stdout].filter(Boolean).join('\n');
    throw new Error(`git ${args.join(' ')} failed${detail ? `:\n${detail}` : ''}`);
  }
};

const readDecisions = () => {
  if (!existsSync(decisionsPath)) {
    return { handled: {}, skipped: {}, pending: {} };
  }
  const raw = readFileSync(decisionsPath, 'utf8');
  const parsed = JSON.parse(raw);
  return {
    handled: parsed.handled ?? {},
    skipped: parsed.skipped ?? {},
    pending: parsed.pending ?? {}
  };
};

const findDecision = (sha, decisions) => {
  for (const key of ['handled', 'skipped', 'pending']) {
    const decisionGroup = decisions[key];
    if (Array.isArray(decisionGroup) && decisionGroup.includes(sha)) {
      return { state: key, note: '' };
    }
    if (decisionGroup && typeof decisionGroup === 'object' && Object.hasOwn(decisionGroup, sha)) {
      return { state: key, note: String(decisionGroup[sha] ?? '') };
    }
  }
  return { state: 'unrecorded', note: '' };
};

const normalizeFilePath = filePath => filePath.replace(/\\/g, '/').toLowerCase();

const matchRule = (filePath, rules) => {
  const normalizedPath = normalizeFilePath(filePath);
  return rules.find(([pattern]) => normalizedPath.includes(pattern));
};

const classifyFile = filePath => {
  const skipped = matchRule(filePath, skipRules);
  if (skipped) {
    return { level: 'skip-or-contract-needed', reason: skipped[1] };
  }
  const careful = matchRule(filePath, carefulRules);
  if (careful) {
    return { level: 'adapt-carefully', reason: careful[1] };
  }
  const portable = matchRule(filePath, portableRules);
  if (portable) {
    return { level: 'likely-portable', reason: portable[1] };
  }
  return { level: 'review', reason: '未命中固定规则，需要人工判断' };
};

const classifyCommit = files => {
  const fileResults = files.map(filePath => ({ filePath, ...classifyFile(filePath) }));
  const levels = new Set(fileResults.map(item => item.level));
  let level = 'review';
  let suggestion = '人工查看补丁内容后再决定是否适配。';

  if (levels.has('skip-or-contract-needed')) {
    level = 'skip-or-contract-needed';
    suggestion = '默认跳过，除非已有新的公司/后端契约。';
  } else if (levels.has('adapt-carefully')) {
    level = 'adapt-carefully';
    suggestion = '只手工移植可用片段，并对照 RuoYi.Net/公司后端契约验证。';
  } else if (levels.size > 0 && [...levels].every(item => item === 'likely-portable')) {
    level = 'likely-portable';
    suggestion = '优先考虑手工移植，但仍需阅读当前项目同名文件差异。';
  }

  return { level, suggestion, files: fileResults };
};

const parseCommits = logOutput => {
  if (!logOutput) {
    return [];
  }
  return logOutput.split('\n').map(line => {
    const [sha, shortSha, date, author, subject] = line.split('\x1f');
    return { sha, shortSha, date, author, subject };
  });
};

const getCommitFiles = sha => {
  const output = runGit(['show', '--name-only', '--format=', '--diff-filter=ACMRTUXB', sha]);
  return output ? output.split('\n').filter(Boolean) : [];
};

const countBy = (items, key) =>
  items.reduce((result, item) => {
    result[item[key]] = (result[item[key]] ?? 0) + 1;
    return result;
  }, {});

const formatCounts = counts => {
  const entries = Object.entries(counts);
  return entries.length ? entries.map(([key, value]) => `${key}: ${value}`).join(', ') : 'none';
};

const main = () => {
  const status = runGit(['status', '--short', '--branch']);
  const branch = runGit(['branch', '--show-current']) || '(detached)';
  const remoteUrl = runGit(['remote', 'get-url', remoteName]);

  runGit(['fetch', remoteName, upstreamBranch]);

  const base = runGit(['merge-base', 'HEAD', upstreamRef]);
  const head = runGit(['rev-parse', '--short', 'HEAD']);
  const upstreamHead = runGit(['rev-parse', '--short', upstreamRef]);
  const logOutput = runGit(['log', '--reverse', '--format=%H%x1f%h%x1f%aI%x1f%an%x1f%s', `${base}..${upstreamRef}`]);
  const decisions = readDecisions();
  const commits = parseCommits(logOutput).map(commit => {
    const files = getCommitFiles(commit.sha);
    const classification = classifyCommit(files);
    const decision = findDecision(commit.sha, decisions);
    return { ...commit, files, classification, decision };
  });

  const riskCounts = countBy(
    commits.map(commit => ({ level: commit.classification.level })),
    'level'
  );
  const decisionCounts = countBy(
    commits.map(commit => ({ state: commit.decision.state })),
    'state'
  );

  console.log('# Upstream Sync Scan');
  console.log('');
  console.log(`- Repository: ${repoRoot}`);
  console.log(`- Current branch: ${branch}`);
  console.log(`- HEAD: ${head}`);
  console.log(`- Upstream: ${remoteName} ${remoteUrl}`);
  console.log(`- Upstream ref: ${upstreamRef} (${upstreamHead})`);
  console.log(`- Merge base: ${base.slice(0, 12)}`);
  console.log(`- Worktree status: ${status.split('\n')[0]}`);
  console.log(`- New upstream commits: ${commits.length}`);
  console.log(`- Risk summary: ${formatCounts(riskCounts)}`);
  console.log(`- Decision summary: ${formatCounts(decisionCounts)}`);
  console.log('');

  if (commits.length === 0) {
    console.log('No upstream commits are ahead of the current branch.');
    return;
  }

  console.log('## Commits');
  console.log('');
  for (const commit of commits) {
    console.log(`### ${commit.shortSha} ${commit.subject}`);
    console.log('');
    console.log(`- SHA: ${commit.sha}`);
    console.log(`- Date: ${commit.date}`);
    console.log(`- Author: ${commit.author}`);
    console.log(`- Risk: ${commit.classification.level}`);
    console.log(`- Decision: ${commit.decision.state}${commit.decision.note ? ` - ${commit.decision.note}` : ''}`);
    console.log(`- Suggested action: ${commit.classification.suggestion}`);
    console.log('- Files:');
    for (const file of commit.classification.files) {
      console.log(`  - ${file.filePath} [${file.level}] ${file.reason}`);
    }
    console.log('');
  }
};

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
