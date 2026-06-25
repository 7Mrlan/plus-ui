import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseVueSfc } from '@vue/compiler-sfc';
import ts from 'typescript';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '..');
const defaultScopes = ['src'];
const scanExtensions = new Set(['.ts', '.tsx', '.vue']);
const ignoredSuffixes = ['src/types/auto-imports.d.ts', 'src/types/components.d.ts'];
const weakPatterns = [
  { id: 'generic-list', regex: /^查询.+列表$/ },
  { id: 'generic-detail', regex: /^查询.+详细$/ },
  { id: 'generic-add', regex: /^新增.+$/ },
  { id: 'generic-update', regex: /^修改.+$/ },
  { id: 'generic-delete', regex: /^删除.+$/ },
  { id: 'generic-param', regex: /@param\s+(data|query|params|value)\s*(?:\r?\n|$)/ },
  { id: 'generic-return', regex: /@returns\s+\{\*\}/ },
  { id: 'todo-placeholder', regex: /(TODO|待补充|后续补充|请求参数)/ }
];
const contractFieldPattern =
  /(status|type|scope|tenant|permission|auth|token|secret|password|redirect|callback|params|queryParam|formParam|dataScope|grant|source|dict|cache|route|menu|role|dept|user|app|client|oauth|sso)/i;

/**
 * 解析命令行参数，保持脚本在 Windows PowerShell 和 CI 中都可直接使用。
 */
function parseArgs(argv) {
  const scopes = [];
  let strict = false;
  let json = false;
  let maxIssues = 120;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--scope') {
      const value = argv[index + 1];
      if (!value) {
        throw new Error('--scope 需要跟一个文件或目录路径');
      }
      scopes.push(value);
      index += 1;
      continue;
    }
    if (arg.startsWith('--scope=')) {
      scopes.push(arg.slice('--scope='.length));
      continue;
    }
    if (arg === '--strict') {
      strict = true;
      continue;
    }
    if (arg === '--json') {
      json = true;
      continue;
    }
    if (arg === '--max-issues') {
      const value = Number(argv[index + 1]);
      if (!Number.isFinite(value) || value < 1) {
        throw new Error('--max-issues 需要正整数');
      }
      maxIssues = value;
      index += 1;
      continue;
    }
    if (arg.startsWith('--max-issues=')) {
      const value = Number(arg.slice('--max-issues='.length));
      if (!Number.isFinite(value) || value < 1) {
        throw new Error('--max-issues 需要正整数');
      }
      maxIssues = value;
    }
  }

  return {
    scopes: scopes.length > 0 ? scopes : defaultScopes,
    strict,
    json,
    maxIssues
  };
}

/**
 * 转成跨平台稳定的项目相对路径，便于报告和 allowlist 对齐。
 */
function toProjectPath(filePath) {
  return relative(repoRoot, filePath).split(sep).join('/');
}

/**
 * 递归收集本次审计范围内的 TS/Vue 文件。
 */
function collectFiles(scope) {
  const absoluteScope = resolve(repoRoot, scope);
  if (!existsSync(absoluteScope)) {
    throw new Error(`审计范围不存在：${scope}`);
  }

  const stats = statSync(absoluteScope);
  if (stats.isFile()) {
    return scanExtensions.has(extname(absoluteScope)) ? [absoluteScope] : [];
  }

  const entries = readdirSync(absoluteScope, { withFileTypes: true });
  return entries.flatMap(entry => {
    const entryPath = join(absoluteScope, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', 'dist', '.git'].includes(entry.name)) {
        return [];
      }
      return collectFiles(toProjectPath(entryPath));
    }
    return scanExtensions.has(extname(entry.name)) ? [entryPath] : [];
  });
}

/**
 * 判断路径是否为生成类型文件或自动导入声明文件，避免把工具产物算入人工注释债。
 */
function isIgnoredFile(filePath) {
  const projectPath = toProjectPath(filePath);
  return ignoredSuffixes.some(suffix => projectPath.endsWith(suffix));
}

/**
 * 提取 Vue SFC 中可由 TypeScript AST 分析的 script 内容。
 */
function getScriptBlocks(filePath, content) {
  if (extname(filePath) !== '.vue') {
    return [{ content, lineOffset: 0 }];
  }

  const { descriptor } = parseVueSfc(content, { filename: filePath });
  return [descriptor.script, descriptor.scriptSetup]
    .filter(Boolean)
    .map(block => ({
      content: block.content,
      lineOffset: Math.max(0, block.loc.start.line - 1)
    }));
}

/**
 * 获取声明前最近的 TSDoc 注释；普通 `//` 不计入公共契约注释。
 */
function getLeadingTSDoc(sourceText, node) {
  const ranges = ts.getLeadingCommentRanges(sourceText, node.pos) ?? [];
  const jsDocRange = ranges.filter(range => sourceText.slice(range.pos, range.pos + 3) === '/**').at(-1);
  return jsDocRange ? sourceText.slice(jsDocRange.pos, jsDocRange.end) : '';
}

/**
 * 将 TSDoc 文本清洗为便于弱注释检测的纯文本。
 */
function normalizeDocText(docText) {
  return docText
    .replace(/^\/\*\*/, '')
    .replace(/\*\/$/, '')
    .split(/\r?\n/)
    .map(line => line.replace(/^\s*\*\s?/, '').trim())
    .filter(Boolean)
    .join('\n')
    .trim();
}

/**
 * 判断声明是否有导出修饰符。
 */
function isExported(node) {
  return Boolean(ts.getCombinedModifierFlags(node) & ts.ModifierFlags.Export);
}

/**
 * 判断文件内声明是否属于公共契约，避免页面本地小类型产生过多噪音。
 */
function isPublicTypeDeclaration(node, projectPath) {
  const declarationName = getNodeName(node);
  return (
    isExported(node) ||
    projectPath.startsWith('src/api/') ||
    projectPath.startsWith('src/types/') ||
    projectPath.endsWith('/types.ts') ||
    declarationName === 'Props' ||
    declarationName === 'Emits'
  );
}

/**
 * 判断函数是否需要公共注释。
 */
function isPublicFunctionDeclaration(node, projectPath) {
  const declarationName = getNodeName(node);
  return isExported(node) || (projectPath.includes('/composables/') && declarationName.startsWith('use'));
}

/**
 * 获取声明在源码中的稳定名称，匿名节点用于报告时退回 kind。
 */
function getNodeName(node) {
  if (node.name && ts.isIdentifier(node.name)) {
    return node.name.text;
  }
  if (node.name && ts.isStringLiteral(node.name)) {
    return node.name.text;
  }
  return ts.SyntaxKind[node.kind];
}

/**
 * 判断注释是否中文且包含足够业务信息。
 */
function getWeakReason(docText) {
  const normalized = normalizeDocText(docText);
  if (!/[\u4e00-\u9fff]/.test(normalized)) {
    return '缺少中文说明';
  }
  const compact = normalized.replace(/[`*_]/g, '').trim();
  const chineseChars = compact.match(/[\u4e00-\u9fff]/g)?.length ?? 0;
  if (chineseChars > 0 && chineseChars < 4) {
    return '中文信息量过低';
  }
  const matchedPattern = weakPatterns.find(pattern => pattern.regex.test(compact));
  if (!matchedPattern) {
    return '';
  }
  const alwaysWeak = ['generic-param', 'generic-return', 'todo-placeholder'].includes(matchedPattern.id);
  return alwaysWeak || chineseChars <= 10 ? `弱模板：${matchedPattern.id}` : '';
}

/**
 * 生成统一格式的问题记录。
 */
function createIssue(category, projectPath, sourceFile, node, lineOffset, message) {
  const position = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
  return {
    category,
    file: projectPath,
    line: position.line + 1 + lineOffset,
    name: getNodeName(node),
    message
  };
}

/**
 * 审计单个 TypeScript 语法树。
 */
function auditSource(projectPath, content, lineOffset) {
  const sourceFile = ts.createSourceFile(projectPath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const issues = [];

  const addDocIssue = (node, declarationKind) => {
    const docText = getLeadingTSDoc(content, node);
    if (!docText) {
      issues.push(createIssue('missing', projectPath, sourceFile, node, lineOffset, `${declarationKind} 缺少中文 TSDoc`));
      if (projectPath.startsWith('src/api/') && contractFieldPattern.test(getNodeName(node))) {
        issues.push(
          createIssue('needs-contract', projectPath, sourceFile, node, lineOffset, `${declarationKind} 涉及接口契约，需要说明来源或空值语义`)
        );
      }
      return;
    }
    const weakReason = getWeakReason(docText);
    if (weakReason) {
      issues.push(createIssue('weak', projectPath, sourceFile, node, lineOffset, `${declarationKind} 注释过弱：${weakReason}`));
    }
  };

  const visitPublicMembers = node => {
    if (!ts.isInterfaceDeclaration(node) && !ts.isTypeLiteralNode(node)) {
      return;
    }
    node.members.forEach(member => {
      if (ts.isPropertySignature(member) || ts.isMethodSignature(member)) {
        addDocIssue(member, '公共字段或方法');
      }
    });
  };

  const visit = node => {
    if (ts.isFunctionDeclaration(node) && node.name && isPublicFunctionDeclaration(node, projectPath)) {
      addDocIssue(node, '函数');
    }
    if (ts.isInterfaceDeclaration(node) && isPublicTypeDeclaration(node, projectPath)) {
      addDocIssue(node, '接口');
      visitPublicMembers(node);
    }
    if (ts.isTypeAliasDeclaration(node) && isPublicTypeDeclaration(node, projectPath)) {
      addDocIssue(node, '类型别名');
      if (ts.isTypeLiteralNode(node.type)) {
        visitPublicMembers(node.type);
      }
    }
    if (ts.isEnumDeclaration(node) && isPublicTypeDeclaration(node, projectPath)) {
      addDocIssue(node, '枚举');
    }
    if (ts.isVariableStatement(node) && isExported(node)) {
      addDocIssue(node, '导出常量');
    }
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return issues;
}

/**
 * 审计单个文件，Vue 文件会拆出 script 和 script setup。
 */
function auditFile(filePath) {
  if (isIgnoredFile(filePath)) {
    return [];
  }
  const projectPath = toProjectPath(filePath);
  const content = readFileSync(filePath, 'utf8');
  return getScriptBlocks(filePath, content).flatMap(block => auditSource(projectPath, block.content, block.lineOffset));
}

/**
 * 输出人类可读的审计摘要。
 */
function printTextReport(issues, maxIssues) {
  const counts = issues.reduce(
    (accumulator, issue) => {
      accumulator[issue.category] = (accumulator[issue.category] ?? 0) + 1;
      return accumulator;
    },
    { missing: 0, weak: 0, needsContract: 0 }
  );
  console.log(
    `Comment audit: ${issues.length} issue(s), missing=${counts.missing ?? 0}, weak=${counts.weak ?? 0}, needs-contract=${counts['needs-contract'] ?? 0}`
  );
  issues.slice(0, maxIssues).forEach(issue => {
    console.log(`${issue.file}:${issue.line} [${issue.category}] ${issue.name} - ${issue.message}`);
  });
  if (issues.length > maxIssues) {
    console.log(`... ${issues.length - maxIssues} more issue(s). Use --max-issues to show more.`);
  }
}

/**
 * 主入口：收集范围、扫描问题，并在 strict 模式下用退出码接入 CI。
 */
function run() {
  const options = parseArgs(process.argv.slice(2));
  const files = Array.from(new Set(options.scopes.flatMap(scope => collectFiles(scope)))).sort();
  const issues = files.flatMap(filePath => auditFile(filePath));

  if (options.json) {
    console.log(JSON.stringify({ files: files.map(toProjectPath), issues }, null, 2));
  } else {
    printTextReport(issues, options.maxIssues);
  }

  if (options.strict && issues.length > 0) {
    process.exitCode = 1;
  }
}

run();
