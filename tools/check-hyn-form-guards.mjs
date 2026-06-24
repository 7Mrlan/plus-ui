import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '..');
const scanRoots = ['src/views'];
const scanExtensions = new Set(['.vue', '.scss']);

const ignoredPrefixes = ['src/views/component/hyn/'];

const allowedPatterns = new Map([
  ['src/views/login/styles/_auth-layout.scss', new Set(['deep-form-item'])],
  ['src/views/system/user/authRole.vue', new Set(['deep-form-item'])],
  ['src/views/system/user/profile/resetPwd.vue', new Set(['deep-form-item-content'])],
  ['src/views/system/user/profile/userInfo.vue', new Set(['deep-form-item-content'])],
  ['src/views/system/user/profile/userAvatar.vue', new Set(['view-el-dialog'])]
]);

const guardedPatterns = [
  {
    id: 'deep-form-item',
    regex: /:deep\(\s*\.el-form-item\b/,
    message: '普通表单布局不要在页面层 deep 覆盖 el-form-item，请使用 HynForm 或 HynDialog fields。'
  },
  {
    id: 'deep-form-item-content',
    regex: /:deep\(\s*\.el-form-item__content\b/,
    message: '表单内容区对齐不要在页面层覆盖，请把能力收敛到 HynForm 协议。'
  },
  {
    id: 'deep-input-number',
    regex: /:deep\(\s*\.el-input-number\b/,
    message: '数字框尺寸和右侧 controls 不要在业务页散落覆盖，请使用 HynForm 协议或登记明确例外。'
  },
  {
    id: 'legacy-dialog-form-class',
    regex: /\.(dialog-form|dialog-grid-form|permission-dialog-form)\b/,
    message: '不要新增旧式弹窗表单 class，请使用 HynForm 或 HynDialog fields。'
  },
  {
    id: 'view-el-dialog',
    regex: /<el-dialog\b/,
    message: '普通业务页不要直接手写 el-dialog，新增/编辑弹窗优先使用 HynDialog。'
  },
  {
    id: 'view-cron-slot',
    regex: /(#cronExpression|cron-expression-field|<QuartzCronDialog\b)/,
    message: 'Cron 表达式字段不要在业务页手写 slot 或独立弹窗，请使用 HynForm 的 cron 字段。'
  },
  {
    id: 'view-dialog-body-override',
    regex: /(:deep\(\s*\.el-dialog__body\b|\.el-dialog__body\b)/,
    message: '业务页不要覆盖 el-dialog__body 滚动和高度，请使用 HynDialog 的 bodyClass/scrollMode。'
  },
  {
    id: 'view-hyn-dialog-override',
    regex: /(:deep\(\s*\.hyn-dialog\b|\.hyn-dialog\b)/,
    message: '业务页不要覆盖 HynDialog 壳样式，请把能力收敛到 HynDialog 或专属 HYN 组件。'
  }
];

/** 转成跨平台稳定的项目相对路径，供输出和 allowlist 匹配。 */
function toProjectPath(filePath) {
  return relative(repoRoot, filePath).split(sep).join('/');
}

/** 递归收集需要扫描的 Vue 和样式文件。 */
function collectFiles(directory) {
  const entries = readdirSync(directory, { withFileTypes: true });
  return entries.flatMap(entry => {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      return collectFiles(entryPath);
    }
    return scanExtensions.has(extname(entry.name)) ? [entryPath] : [];
  });
}

/** 判断文档示例等开发资产是否应跳过业务守卫。 */
function isIgnoredFile(projectPath) {
  return ignoredPrefixes.some(prefix => projectPath.startsWith(prefix));
}

/** 判断当前命中是否属于已经登记的历史或专属组件例外。 */
function isAllowedPattern(projectPath, patternId) {
  const allowedIds = allowedPatterns.get(projectPath);
  if (!allowedIds) {
    return false;
  }
  return allowedIds.has(patternId) || allowedIds.has('*');
}

/** 扫描单个文件并返回危险样式命中记录。 */
function scanFile(filePath) {
  const projectPath = toProjectPath(filePath);
  if (isIgnoredFile(projectPath)) {
    return [];
  }
  const content = readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);
  return lines.flatMap((line, lineIndex) =>
    guardedPatterns
      .filter(pattern => pattern.regex.test(line) && !isAllowedPattern(projectPath, pattern.id))
      .map(pattern => ({
        file: projectPath,
        line: lineIndex + 1,
        id: pattern.id,
        message: pattern.message
      }))
  );
}

/** 扫描配置的业务目录并输出可执行的整改信息。 */
function runGuard() {
  const files = scanRoots.flatMap(root => {
    const absoluteRoot = join(repoRoot, root);
    return existsSync(absoluteRoot) ? collectFiles(absoluteRoot) : [];
  });
  const violations = files.flatMap(filePath => scanFile(filePath));
  if (violations.length === 0) {
    console.log('HYN form guard passed.');
    return;
  }
  console.error('HYN form guard failed. Please use HynForm/HynDialog or register a narrow exception:');
  violations.forEach(violation => {
    console.error(`${violation.file}:${violation.line} [${violation.id}] ${violation.message}`);
  });
  process.exitCode = 1;
}

runGuard();
