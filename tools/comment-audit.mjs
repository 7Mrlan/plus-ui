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
const localHelperFilePrefixes = [
  'src/api/',
  'src/components/Hyn/composables/',
  'src/components/Hyn/shared/',
  'src/directive/',
  'src/hooks/',
  'src/lang/',
  'src/plugins/',
  'src/router/',
  'src/store/',
  'src/utils/'
];
const localHelperStandaloneFiles = ['src/main.ts', 'src/permission.ts', 'src/settings.ts'];
const localHelperNamePattern =
  /^(assert|build|collect|create|disconnect|dispose|extract|format|get|guard|handle|is|load|merge|normalize|observe|parse|resolve|schedule|set|sync|to|validate)/;
const localHelperRiskPattern =
  /(import\.meta\.glob|Object\.entries|Object\.fromEntries|\.reduce\(|requestAnimationFrame|cancelAnimationFrame|ResizeObserver|addEventListener|removeEventListener|setTimeout|setInterval|clearTimeout|clearInterval|localStorage|sessionStorage|useStorage|createI18n|setLocaleMessage|getLocaleMessage|nextTick|throw new Error|new Error|document\.|window\.|router\.|KeepAlive|activated|deactivated|permission|token|cache|route|locale|i18n)/;
const localStateNamePattern =
  /(active|cache|cached|config|delay|endpoint|glob|key|listener|map|module|promise|queue|queued|reported|route|scheduled|state|storage|timer|whiteList)/i;
const localStateInitializerPattern =
  /(new Set|new Map|import\.meta\.glob|useStorage|createI18n|setTimeout|setInterval|requestAnimationFrame|localStorage|sessionStorage)/;
const localTypeNamePattern = /(Api|Config|Context|Map|Message|Options|Payload|Record|Result|Snapshot|Source|State|Task|Target|View)$/;
const implementationCommentRiskPattern =
  /(Object\.entries|Object\.fromEntries|\.reduce\(|\.map\(|\.filter\(|forEach\(|for\s*\(|try\s*{|catch\s*\(|requestAnimationFrame|setTimeout|setInterval|throw new Error|new Promise|return\s*{)/;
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
 * 判断当前文件是否属于注释审计的高信号实现区。
 *
 * @remarks
 * 页面内部一行点击回调不应被强制注释；框架、HYN、i18n、路由、请求和 store helper 一旦隐藏复杂约束，后续维护成本更高。
 */
function isLocalHelperAuditFile(projectPath) {
  return localHelperFilePrefixes.some(prefix => projectPath.startsWith(prefix)) || localHelperStandaloneFiles.includes(projectPath);
}

/**
 * 计算节点覆盖的源码行数，用于区分简单 getter 和需要解释边界的本地 helper。
 */
function getNodeLineCount(sourceFile, node) {
  const start = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line;
  const end = sourceFile.getLineAndCharacterOfPosition(node.getEnd()).line;
  return end - start + 1;
}

/**
 * 读取函数体源码，供启发式规则识别递归、异步边界、DOM listener 和运行时契约处理。
 */
function getFunctionBodyText(content, node) {
  return node.body ? content.slice(node.body.pos, node.body.end) : '';
}

/**
 * 判断函数是否是 TypeScript 类型守卫；这类 helper 通常承接 unknown 到业务结构的安全边界。
 */
function hasTypePredicateReturn(node) {
  return Boolean(node.type && ts.isTypePredicateNode(node.type));
}

/**
 * 判断顶层本地函数是否需要实现注释。
 *
 * @remarks
 * 规则来源于 Google/TypeScript 对“解释非显而易见约束”的要求：只抓顶层复杂 helper，避免把匿名回调和模板事件都变成注释噪音。
 */
function shouldAuditLocalHelper(node, projectPath, sourceFile, content, declarationName = getNodeName(node)) {
  if (!isLocalHelperAuditFile(projectPath)) {
    return false;
  }

  const bodyText = getFunctionBodyText(content, node);
  const lineCount = getNodeLineCount(sourceFile, node);
  const hasRiskyBoundary = localHelperRiskPattern.test(bodyText);
  const hasHelperName = localHelperNamePattern.test(declarationName);

  return hasTypePredicateReturn(node) || hasRiskyBoundary || lineCount >= 8 || (hasHelperName && lineCount >= 2);
}

/**
 * 判断本地类型是否承载复杂实现契约。
 *
 * @remarks
 * 只审计高信号目录里的顶层对象类型，避免给一次性泛型别名制造噪音，同时覆盖导航任务、运行时 schema、缓存快照等关键 type。
 */
function shouldAuditLocalTypeDeclaration(node, projectPath, sourceFile) {
  if (!isLocalHelperAuditFile(projectPath) || node.parent !== sourceFile) {
    return false;
  }
  if (ts.isInterfaceDeclaration(node)) {
    return true;
  }
  if (!ts.isTypeAliasDeclaration(node)) {
    return false;
  }
  return ts.isTypeLiteralNode(node.type) || localTypeNamePattern.test(getNodeName(node));
}

/**
 * 判断顶层变量是否需要解释用途。
 *
 * @remarks
 * 只抓会跨调用保留状态、影响路由/缓存/语言包/请求行为的变量；函数内部临时变量仍由代码命名承担解释责任。
 */
function shouldAuditLocalStateVariable(node, projectPath, sourceFile, content) {
  if (!isLocalHelperAuditFile(projectPath) || node.parent !== sourceFile || isExported(node)) {
    return false;
  }
  if (getVariableFunctionInitializer(node)) {
    return false;
  }
  const declaration = node.declarationList.declarations.length === 1 ? node.declarationList.declarations[0] : undefined;
  if (!declaration || !ts.isIdentifier(declaration.name)) {
    return false;
  }
  const isMutable = (ts.getCombinedNodeFlags(node.declarationList) & ts.NodeFlags.Let) !== 0;
  const initializerText = declaration.initializer ? content.slice(declaration.initializer.pos, declaration.initializer.end) : '';
  return isMutable || localStateNamePattern.test(declaration.name.text) || localStateInitializerPattern.test(initializerText);
}

/**
 * 判断复杂 helper 体内是否已有实现层注释。
 */
function hasImplementationComment(content, node) {
  return /(^|\n)\s*(\/\/|\/\*)/.test(getFunctionBodyText(content, node));
}

/**
 * 判断 helper 是否需要在函数体内补关键步骤注释。
 *
 * @remarks
 * 函数外 TSDoc 解释契约，函数体注释解释递归合并、异步竞态、DOM 副作用等关键步骤；简单分支不强制。
 */
function shouldRequireImplementationComment(node, projectPath, sourceFile, content, declarationName = getNodeName(node)) {
  if (!shouldAuditLocalHelper(node, projectPath, sourceFile, content, declarationName)) {
    return false;
  }
  const bodyText = getFunctionBodyText(content, node);
  return getNodeLineCount(sourceFile, node) >= 8 && implementationCommentRiskPattern.test(bodyText) && !hasImplementationComment(content, node);
}

/**
 * 从顶层变量声明中取出箭头函数或函数表达式，用于审计 `const helper = () => {}` 写法。
 */
function getVariableFunctionInitializer(node) {
  const declaration = node.declarationList.declarations.length === 1 ? node.declarationList.declarations[0] : undefined;
  if (!declaration || !declaration.initializer) {
    return undefined;
  }
  return ts.isArrowFunction(declaration.initializer) || ts.isFunctionExpression(declaration.initializer) ? declaration.initializer : undefined;
}

/**
 * 获取声明在源码中的稳定名称，匿名节点用于报告时退回 kind。
 */
function getNodeName(node) {
  if (ts.isVariableStatement(node)) {
    const declaration = node.declarationList.declarations.length === 1 ? node.declarationList.declarations[0] : undefined;
    if (declaration?.name && ts.isIdentifier(declaration.name)) {
      return declaration.name.text;
    }
  }
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
    return node.name.text;
  }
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
    if (ts.isFunctionDeclaration(node) && node.name) {
      if (isPublicFunctionDeclaration(node, projectPath)) {
        addDocIssue(node, '函数');
      } else if (node.parent === sourceFile && shouldAuditLocalHelper(node, projectPath, sourceFile, content)) {
        addDocIssue(node, '本地复杂 helper');
      }
      if (node.parent === sourceFile && shouldRequireImplementationComment(node, projectPath, sourceFile, content)) {
        issues.push(createIssue('missing', projectPath, sourceFile, node, lineOffset, '本地复杂 helper 缺少函数体关键步骤注释'));
      }
    }
    if (ts.isInterfaceDeclaration(node) && isPublicTypeDeclaration(node, projectPath)) {
      addDocIssue(node, '接口');
      visitPublicMembers(node);
    } else if (ts.isInterfaceDeclaration(node) && shouldAuditLocalTypeDeclaration(node, projectPath, sourceFile)) {
      addDocIssue(node, '本地复杂类型');
    }
    if (ts.isTypeAliasDeclaration(node) && isPublicTypeDeclaration(node, projectPath)) {
      addDocIssue(node, '类型别名');
      if (ts.isTypeLiteralNode(node.type)) {
        visitPublicMembers(node.type);
      }
    } else if (ts.isTypeAliasDeclaration(node) && shouldAuditLocalTypeDeclaration(node, projectPath, sourceFile)) {
      addDocIssue(node, '本地复杂类型');
    }
    if (ts.isEnumDeclaration(node) && isPublicTypeDeclaration(node, projectPath)) {
      addDocIssue(node, '枚举');
    }
    if (ts.isVariableStatement(node)) {
      const functionInitializer = getVariableFunctionInitializer(node);
      if (isExported(node)) {
        addDocIssue(node, '导出常量');
      } else if (
        node.parent === sourceFile &&
        functionInitializer &&
        shouldAuditLocalHelper(functionInitializer, projectPath, sourceFile, content, getNodeName(node))
      ) {
        addDocIssue(node, '本地复杂 helper');
        if (shouldRequireImplementationComment(functionInitializer, projectPath, sourceFile, content, getNodeName(node))) {
          issues.push(createIssue('missing', projectPath, sourceFile, node, lineOffset, '本地复杂 helper 缺少函数体关键步骤注释'));
        }
      } else if (shouldAuditLocalStateVariable(node, projectPath, sourceFile, content)) {
        addDocIssue(node, '本地关键变量');
      }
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
