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
const localHelperPathPatterns = [/^src\/views\/.+\/(?:composables|utils|hooks|shared)\//];
const viewComposableFilePattern = /^src\/views\/.+\/composables\//;
const viewPageScriptFilePattern = /^src\/views\/.+\.vue$/;
const hynComponentScriptFilePattern = /^src\/components\/Hyn\/.+\.vue$/;
const vueChildComponentScriptFilePattern = /^(src\/components\/.+|src\/views\/.+\/components\/.+)\.vue$/;
const localHelperStandaloneFiles = ['src/main.ts', 'src/permission.ts', 'src/settings.ts'];
const localHelperNamePattern =
  /^(assert|build|collect|create|disconnect|dispose|extract|format|get|guard|handle|is|load|merge|normalize|observe|parse|resolve|schedule|set|sync|validate|to[A-Z])/;
const viewPageHelperNamePattern =
  /^(apply|build|clear|continue|fetch|get|handle|load|prepare|query|read|resolve|restore|run|save|show|submit|sync|validate)/;
const localHelperRiskPattern =
  /(import\.meta\.glob|Object\.entries|Object\.fromEntries|\.reduce\(|requestAnimationFrame|cancelAnimationFrame|ResizeObserver|addEventListener|removeEventListener|setTimeout|setInterval|clearTimeout|clearInterval|localStorage|sessionStorage|useStorage|createI18n|setLocaleMessage|getLocaleMessage|nextTick|throw new Error|new Error|document\.|window\.|router\.|KeepAlive|activated|deactivated|permission|token|cache|route|locale|i18n)/;
const localStateNamePattern =
  /(active|cache|cached|config|delay|endpoint|glob|key|listener|map|module|promise|queue|queued|reported|route|scheduled|state|storage|timer|whiteList)/i;
const viewPageStateNamePattern =
  /(authorization|binding|callback|captcha|code|columns?|dateRange|dialog|error|fields?|form|identity|keys|list|model|oauth|options?|permission|preload|query|redirect|rules|scan|selected|selection|source|stage|success|table|token|tree)$/i;
const viewPageStateExactNames = new Set([
  'data',
  'form',
  'rules',
  'queryParams',
  'dateRange',
  'dialog',
  'dialogLoading',
  'initFormData',
  'selectedRowKeys'
]);
const lowValueViewPageStateNames = new Set(['loading', 'total', 'showSearch']);
const localStateInitializerPattern =
  /(new Set|new Map|import\.meta\.glob|useStorage|createI18n|setTimeout|setInterval|requestAnimationFrame|localStorage|sessionStorage)/;
const viewPageStateInitializerPattern =
  /\b(ref|computed|reactive|shallowRef|toRefs)\s*(?:<|\()|use(?:Dict|FormDialog|DateRangeQuery|SearchReset|SearchToggle|TableSelection|TreeCollapsed|Loading)\s*\(/;
const localTypeNamePattern = /(Api|Config|Context|Map|Message|Options|Payload|Record|Result|Snapshot|Source|State|Task|Target|View)$/;
const implementationCommentRiskPattern =
  /(Object\.entries|Object\.fromEntries|\.reduce\(|\.map\(|\.filter\(|forEach\(|for\s*\(|try\s*{|catch\s*\(|requestAnimationFrame|setTimeout|setInterval|throw new Error|new Promise|return\s*{)/;
const frameworkCallbackPatterns = [
  /^router\.(beforeEach|afterEach|onError)$/,
  /^(watch|watchEffect|onMounted|onBeforeUnmount|onActivated|onDeactivated|onUnmounted)$/,
  /\.addEventListener$/
];
const frameworkCallbackRiskPattern =
  /(NProgress|ElMessage|token|session|logout|permission|route|router|redirect|window\.location|requestAnimationFrame|setTimeout|nextTick|ResizeObserver|disconnect|dispose|clear|try\s*{|catch\s*\(|return\s+[{/]|path:|replace:)/;
const vueMacroNames = new Set(['defineProps', 'defineEmits']);
const instanceRefInitializerPattern = /ref\s*<[^>]*(?:Instance|HTMLElement|Element)[^>]*>\s*\(/;
const vueDerivedStateNamePattern =
  /(active|busy|cache|cached|columns?|config|current|data|default|display|dropdown|element|fields?|form|grid|header|height|label|layout|loading|map|measured|model|node|options?|overflow|page|query|request|resolved|normalized|rules|scroll|selection|selected|signature|state|style|table|tags?|timer|token|total|visible|width)/i;
const vueDerivedStateInitializerPattern =
  /\b(computed|ref|shallowRef|reactive|useVirtualizer)\s*(?:<|\()|new Map|new Set|ResizeObserver|requestAnimationFrame|setTimeout/;
const ignorableVueStateNames = new Set(['props', 'emit', 'route', 'router', 't']);
const weakPatterns = [
  { id: 'generic-list', regex: /^查询.+列表$/ },
  { id: 'generic-detail', regex: /^查询.+详细$/ },
  { id: 'generic-add', regex: /^新增.+$/ },
  { id: 'generic-update', regex: /^修改.+$/ },
  { id: 'generic-delete', regex: /^删除.+$/ },
  { id: 'generic-search', regex: /^(搜索|查询)按钮操作$/ },
  { id: 'generic-submit', regex: /^提交按钮(?:（.+）)?$/ },
  { id: 'generic-cancel', regex: /^(取消|关闭|返回)(按钮|窗口|弹窗|操作)?$/ },
  { id: 'generic-action', regex: /按钮操作$/ },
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
 * 获取声明前最近的块注释或行注释，用于审计实现内部变量说明。
 */
function getLeadingComment(sourceText, node) {
  const ranges = ts.getLeadingCommentRanges(sourceText, node.pos) ?? [];
  const range = ranges.at(-1);
  return range ? sourceText.slice(range.pos, range.end) : '';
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
  return (
    localHelperFilePrefixes.some(prefix => projectPath.startsWith(prefix)) ||
    localHelperPathPatterns.some(pattern => pattern.test(projectPath)) ||
    localHelperStandaloneFiles.includes(projectPath)
  );
}

/**
 * 判断当前文件是否是页面级组合式函数。
 *
 * @remarks
 * 登录、扫码、工作台这类页面 composable 经常把关键流程拆成内部 helper；只审顶层声明会漏掉真实维护风险。
 */
function isViewComposableAuditFile(projectPath) {
  return viewComposableFilePattern.test(projectPath);
}

/**
 * 判断当前文件是否是业务页面的 Vue SFC。
 *
 * @remarks
 * 模板和样式仍不参与注释率判断；这里只审计 `<script>` / `<script setup>` 中承载业务流程的代码。
 */
function isViewPageScriptAuditFile(projectPath) {
  return viewPageScriptFilePattern.test(projectPath) && !projectPath.startsWith('src/views/component/hyn/');
}

/**
 * 判断当前文件是否是需要审计响应式状态的 Vue 组件脚本。
 *
 * @remarks
 * HYN 公共组件和页面拆分子组件经常把业务契约压在 props 之外的 `ref/computed/reactive` 链条里；这些变量若无说明，调用方和后续 AI 很难知道状态层级和副作用边界。
 */
function isVueComponentStateAuditFile(projectPath) {
  return (
    hynComponentScriptFilePattern.test(projectPath) ||
    vueChildComponentScriptFilePattern.test(projectPath)
  );
}

/**
 * 判断变量声明是否是组合式函数内部的直接 helper。
 *
 * @remarks
 * 只检查 `useXxx` 主体第一层的 helper，避免深入模板回调、Promise 回调和一次性闭包造成审计噪音。
 */
function isDirectViewComposableHelper(node) {
  const block = node.parent;
  const owner = block?.parent;
  if (!block || !ts.isBlock(block) || !owner || !ts.isFunctionDeclaration(owner) || !owner.name?.text.startsWith('use')) {
    return false;
  }
  return true;
}

/**
 * 判断函数节点是否来自脚本顶层声明。
 */
function isTopLevelFunctionLike(node, sourceFile) {
  if (node.parent === sourceFile) {
    return true;
  }
  const declaration = node.parent;
  const declarationList = declaration?.parent;
  const variableStatement = declarationList?.parent;
  return Boolean(
    declaration &&
      ts.isVariableDeclaration(declaration) &&
      declarationList &&
      ts.isVariableDeclarationList(declarationList) &&
      variableStatement &&
      ts.isVariableStatement(variableStatement) &&
      variableStatement.parent === sourceFile
  );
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
 * 判断 Vue 页面脚本中的本地 helper 是否需要注释。
 *
 * @remarks
 * 页面 handler 往往承载登录、授权、提交、缓存清理等业务流程；规则只抓顶层流程函数和复杂 helper，避免模板小回调噪音。
 */
function shouldAuditViewPageHelper(node, projectPath, sourceFile, content, declarationName = getNodeName(node)) {
  if (!isViewPageScriptAuditFile(projectPath) || !isTopLevelFunctionLike(node, sourceFile)) {
    return false;
  }

  const bodyText = getFunctionBodyText(content, node);
  const lineCount = getNodeLineCount(sourceFile, node);
  return (
    hasTypePredicateReturn(node) ||
    localHelperRiskPattern.test(bodyText) ||
    lineCount >= 6 ||
    viewPageHelperNamePattern.test(declarationName)
  );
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
 * 判断 Vue 页面脚本中的本地类型是否需要说明业务契约。
 */
function shouldAuditViewPageTypeDeclaration(node, projectPath, sourceFile) {
  if (!isViewPageScriptAuditFile(projectPath) || node.parent !== sourceFile) {
    return false;
  }
  if (ts.isInterfaceDeclaration(node)) {
    return true;
  }
  return ts.isTypeAliasDeclaration(node) && ts.isTypeLiteralNode(node.type);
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
 * 判断 Vue 页面脚本中的顶层业务状态是否需要解释用途。
 *
 * @remarks
 * 只抓会影响授权、登录、表单、回调、加载态和阶段切换的状态；模板展示常量和普通组件引用不强制注释。
 */
function shouldAuditViewPageStateVariable(node, projectPath, sourceFile, content) {
  if (!isViewPageScriptAuditFile(projectPath) || node.parent !== sourceFile || isExported(node)) {
    return false;
  }
  if (getVariableFunctionInitializer(node)) {
    return false;
  }
  const declaration = node.declarationList.declarations.length === 1 ? node.declarationList.declarations[0] : undefined;
  if (!declaration || !ts.isIdentifier(declaration.name)) {
    return false;
  }
  const initializerText = declaration.initializer ? content.slice(declaration.initializer.pos, declaration.initializer.end) : '';
  const variableName = declaration.name.text;
  if (ignorableVueStateNames.has(variableName) || lowValueViewPageStateNames.has(variableName)) {
    return false;
  }
  const hasBusinessStateName = viewPageStateExactNames.has(variableName) || viewPageStateNamePattern.test(variableName);
  const hasBusinessStateInitializer = viewPageStateInitializerPattern.test(initializerText);
  const isBusinessInstanceRef =
    variableName.endsWith('Ref') &&
    instanceRefInitializerPattern.test(initializerText) &&
    /(Dialog|Editor|Form|Table|Tree|Upload)/.test(variableName);
  return (hasBusinessStateName && hasBusinessStateInitializer) || isBusinessInstanceRef;
}

/**
 * 判断复杂 helper 体内是否已有实现层注释。
 */
function hasImplementationComment(content, node) {
  return /(^|\n)\s*(\/\/|\/\*)/.test(getFunctionBodyText(content, node));
}

/**
 * 统计函数体里的有效实现注释数量。
 *
 * @remarks
 * 复杂路由守卫和生命周期回调不能只靠函数头说明；这里要求关键分支附近有中文实现注释，防止“外面一句话、里面一团流程”的漏判。
 */
function getMeaningfulImplementationCommentCount(content, node) {
  const bodyText = getFunctionBodyText(content, node);
  const commentMatches = bodyText.match(/^\s*\/\/.*$|\/\*[\s\S]*?\*\//gm) ?? [];
  return commentMatches.filter(commentText => {
    const normalized = normalizeDocText(commentText.replace(/^\s*\/\//, ''));
    const chineseChars = normalized.match(/[\u4e00-\u9fff]/g)?.length ?? 0;
    return chineseChars >= 6 && !getWeakReason(commentText);
  }).length;
}

/**
 * 估算复杂回调中的控制流节点数量，用于判断内部注释是否足够覆盖关键分支。
 */
function countControlFlowNodes(node) {
  let count = 0;
  const visit = child => {
    if (
      ts.isIfStatement(child) ||
      ts.isSwitchStatement(child) ||
      ts.isTryStatement(child) ||
      ts.isCatchClause(child) ||
      ts.isForStatement(child) ||
      ts.isForOfStatement(child) ||
      ts.isForInStatement(child) ||
      ts.isWhileStatement(child) ||
      ts.isDoStatement(child) ||
      ts.isConditionalExpression(child)
    ) {
      count += 1;
    }
    ts.forEachChild(child, visit);
  };
  ts.forEachChild(node, visit);
  return count;
}

/**
 * 获取调用表达式的稳定文本，用于识别 `router.beforeEach`、`watch`、`addEventListener` 等框架边界。
 */
function getCallExpressionName(node, sourceFile) {
  return node.expression.getText(sourceFile).replace(/\s+/g, '');
}

/**
 * 判断调用是否属于需要审计的框架回调边界。
 */
function isAuditedFrameworkCallbackCall(node, sourceFile) {
  const callName = getCallExpressionName(node, sourceFile);
  return frameworkCallbackPatterns.some(pattern => pattern.test(callName));
}

/**
 * 判断框架回调是否复杂到需要函数体内的关键步骤注释。
 *
 * @remarks
 * 规则只覆盖路由守卫、生命周期、监听器这类容易产生权限、缓存、加载态和资源释放副作用的入口；普通模板事件不纳入，避免注释噪音。
 */
function shouldAuditFrameworkCallback(node, callback, projectPath, sourceFile, content) {
  if (!isLocalHelperAuditFile(projectPath) && !isViewPageScriptAuditFile(projectPath)) {
    return false;
  }
  if (!isAuditedFrameworkCallbackCall(node, sourceFile)) {
    return false;
  }
  const bodyText = getFunctionBodyText(content, callback);
  return getNodeLineCount(sourceFile, callback) >= 10 && frameworkCallbackRiskPattern.test(bodyText) && countControlFlowNodes(callback) >= 2;
}

/**
 * 计算复杂框架回调需要的最低实现注释数。
 */
function getRequiredFrameworkCallbackCommentCount(sourceFile, callback) {
  const lineCount = getNodeLineCount(sourceFile, callback);
  const flowCount = countControlFlowNodes(callback);
  return Math.min(8, Math.max(2, Math.ceil(lineCount / 15), Math.ceil(flowCount / 3)));
}

/**
 * 判断 helper 是否需要在函数体内补关键步骤注释。
 *
 * @remarks
 * 函数外 TSDoc 解释契约，函数体注释解释递归合并、异步竞态、DOM 副作用等关键步骤；简单分支不强制。
 */
function shouldRequireImplementationComment(node, projectPath, sourceFile, content, declarationName = getNodeName(node)) {
  if (
    !shouldAuditLocalHelper(node, projectPath, sourceFile, content, declarationName) &&
    !shouldAuditViewPageHelper(node, projectPath, sourceFile, content, declarationName)
  ) {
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
 * 判断变量是否是 Vue 组件对外暴露能力依赖的实例引用或布局常量。
 */
function shouldAuditVueComponentStateVariable(node, projectPath, sourceFile, content) {
  if (!isVueComponentStateAuditFile(projectPath) || node.parent !== sourceFile || !content.includes('defineExpose')) {
    return false;
  }
  if (getVariableFunctionInitializer(node)) {
    return false;
  }
  const declaration = node.declarationList.declarations.length === 1 ? node.declarationList.declarations[0] : undefined;
  if (!declaration || !ts.isIdentifier(declaration.name) || !declaration.initializer) {
    return false;
  }
  const variableName = declaration.name.text;
  const initializerText = content.slice(declaration.initializer.pos, declaration.initializer.end);
  const isInstanceRef = variableName.endsWith('Ref') && instanceRefInitializerPattern.test(initializerText);
  const isLayoutConstant = /^[A-Z][A-Z0-9_]+$/.test(variableName) && /^(?:\s*)(?:\d+|'[^']+'|"[^"]+")/.test(initializerText);
  return isInstanceRef || isLayoutConstant;
}

/**
 * 判断 Vue 顶层变量是否属于需要解释的派生状态或生命周期资源。
 *
 * @remarks
 * 规则不追求“每个变量都有注释”，只抓跨渲染周期存在、参与布局/选择/请求/缓存/权限等推导链条的状态。临时变量和纯模板展示值仍交给命名表达。
 */
function shouldAuditVueDerivedStateVariable(node, projectPath, sourceFile, content) {
  if (!isVueComponentStateAuditFile(projectPath) || node.parent !== sourceFile || isExported(node)) {
    return false;
  }
  if (getVariableFunctionInitializer(node)) {
    return false;
  }
  const declaration = node.declarationList.declarations.length === 1 ? node.declarationList.declarations[0] : undefined;
  if (!declaration || !ts.isIdentifier(declaration.name) || !declaration.initializer) {
    return false;
  }
  const variableName = declaration.name.text;
  if (ignorableVueStateNames.has(variableName)) {
    return false;
  }
  const initializerText = content.slice(declaration.initializer.pos, declaration.initializer.end);
  const isMutable = (ts.getCombinedNodeFlags(node.declarationList) & ts.NodeFlags.Let) !== 0;
  const isComponentBoundaryState = instanceRefInitializerPattern.test(initializerText) || vueDerivedStateInitializerPattern.test(initializerText);
  const isHighSignalName = vueDerivedStateNamePattern.test(variableName);
  const isLayoutConstant = /^[A-Z][A-Z0-9_]+$/.test(variableName) && /^(?:\s*)(?:\d+|'[^']+'|"[^"]+")/.test(initializerText);
  return (isComponentBoundaryState && isHighSignalName) || isMutable || isLayoutConstant;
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

  const addVariableIssue = (node, declarationKind) => {
    const commentText = getLeadingComment(content, node);
    if (!commentText) {
      issues.push(createIssue('missing', projectPath, sourceFile, node, lineOffset, `${declarationKind} 缺少中文说明`));
      return;
    }
    const weakReason = getWeakReason(commentText);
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

  const visitVueMacroContract = node => {
    const macroName = getCallExpressionName(node, sourceFile);
    if (!vueMacroNames.has(macroName)) {
      return;
    }
    const typeArgument = node.typeArguments?.[0];
    if (!typeArgument || !ts.isTypeLiteralNode(typeArgument)) {
      return;
    }
    const declarationKind = macroName === 'defineProps' ? '组件 prop' : '组件事件';
    typeArgument.members.forEach(member => {
      if (ts.isPropertySignature(member) || ts.isMethodSignature(member)) {
        addDocIssue(member, declarationKind);
      }
    });
  };

  const visit = node => {
    if (ts.isFunctionDeclaration(node) && node.name) {
      if (isPublicFunctionDeclaration(node, projectPath)) {
        addDocIssue(node, '函数');
      } else if (node.parent === sourceFile && shouldAuditLocalHelper(node, projectPath, sourceFile, content)) {
        addDocIssue(node, '本地复杂 helper');
      } else if (shouldAuditViewPageHelper(node, projectPath, sourceFile, content)) {
        addDocIssue(node, '页面业务 helper');
      }
      if (
        node.parent === sourceFile &&
        shouldRequireImplementationComment(node, projectPath, sourceFile, content)
      ) {
        issues.push(createIssue('missing', projectPath, sourceFile, node, lineOffset, '本地复杂 helper 缺少函数体关键步骤注释'));
      }
    }
    if (ts.isInterfaceDeclaration(node) && isPublicTypeDeclaration(node, projectPath)) {
      addDocIssue(node, '接口');
      visitPublicMembers(node);
    } else if (ts.isInterfaceDeclaration(node) && shouldAuditLocalTypeDeclaration(node, projectPath, sourceFile)) {
      addDocIssue(node, '本地复杂类型');
    } else if (ts.isInterfaceDeclaration(node) && shouldAuditViewPageTypeDeclaration(node, projectPath, sourceFile)) {
      addDocIssue(node, '页面业务类型');
    }
    if (ts.isTypeAliasDeclaration(node) && isPublicTypeDeclaration(node, projectPath)) {
      addDocIssue(node, '类型别名');
      if (ts.isTypeLiteralNode(node.type)) {
        visitPublicMembers(node.type);
      }
    } else if (ts.isTypeAliasDeclaration(node) && shouldAuditLocalTypeDeclaration(node, projectPath, sourceFile)) {
      addDocIssue(node, '本地复杂类型');
    } else if (ts.isTypeAliasDeclaration(node) && shouldAuditViewPageTypeDeclaration(node, projectPath, sourceFile)) {
      addDocIssue(node, '页面业务类型');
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
      } else if (
        functionInitializer &&
        shouldAuditViewPageHelper(functionInitializer, projectPath, sourceFile, content, getNodeName(node))
      ) {
        addDocIssue(node, '页面业务 helper');
        if (shouldRequireImplementationComment(functionInitializer, projectPath, sourceFile, content, getNodeName(node))) {
          issues.push(createIssue('missing', projectPath, sourceFile, node, lineOffset, '页面业务 helper 缺少函数体关键步骤注释'));
        }
      } else if (
        isViewComposableAuditFile(projectPath) &&
        isDirectViewComposableHelper(node) &&
        functionInitializer &&
        shouldAuditLocalHelper(functionInitializer, projectPath, sourceFile, content, getNodeName(node))
      ) {
        addDocIssue(node, '组合式内部复杂 helper');
        if (shouldRequireImplementationComment(functionInitializer, projectPath, sourceFile, content, getNodeName(node))) {
          issues.push(createIssue('missing', projectPath, sourceFile, node, lineOffset, '组合式内部复杂 helper 缺少函数体关键步骤注释'));
        }
      } else if (shouldAuditLocalStateVariable(node, projectPath, sourceFile, content)) {
        addDocIssue(node, '本地关键变量');
      } else if (shouldAuditVueComponentStateVariable(node, projectPath, sourceFile, content)) {
        addVariableIssue(node, '组件关键变量');
      } else if (shouldAuditVueDerivedStateVariable(node, projectPath, sourceFile, content)) {
        addVariableIssue(node, '组件派生状态变量');
      } else if (shouldAuditViewPageStateVariable(node, projectPath, sourceFile, content)) {
        addVariableIssue(node, '页面业务状态变量');
      }
    }
    if (ts.isCallExpression(node)) {
      visitVueMacroContract(node);
      const callback = node.arguments.find(argument => ts.isArrowFunction(argument) || ts.isFunctionExpression(argument));
      if (callback && shouldAuditFrameworkCallback(node, callback, projectPath, sourceFile, content)) {
        const requiredCommentCount = getRequiredFrameworkCallbackCommentCount(sourceFile, callback);
        const actualCommentCount = getMeaningfulImplementationCommentCount(content, callback);
        if (actualCommentCount < requiredCommentCount) {
          const callName = getCallExpressionName(node, sourceFile);
          issues.push(
            createIssue(
              'missing',
              projectPath,
              sourceFile,
              node,
              lineOffset,
              `复杂框架回调 ${callName} 需要更多关键步骤注释：当前 ${actualCommentCount}，至少 ${requiredCommentCount}`
            )
          );
        }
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
