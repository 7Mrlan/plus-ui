import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

/**
 * 通用 CRUD schema 的静态检查。
 *
 * @remarks
 * 只做 AST 级检查，不执行 schema：文案 key 是否双语言存在、code 是否与目录一致、
 * 自定义动作与 handlers 是否对得上、slot 是否有 wrapper 接收。
 */
const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '..');
const viewsRoot = resolve(repoRoot, 'src/views');
/** 需要同时校验的两份语言文件。 */
const localeFiles = {
  /** 中文源语言。 */
  zh_CN: resolve(repoRoot, 'src/lang/modules/zh_CN/app.ts'),
  /** 英文目标语言。 */
  en_US: resolve(repoRoot, 'src/lang/modules/en_US/app.ts')
};
const standardActionKeys = new Set(['add', 'edit', 'delete', 'export', 'detail']);
const cellSlotPrefix = 'cell:';
const fieldSlotPrefix = 'field:';

/** 收集所有 schema 文件。 */
function findSchemaFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...findSchemaFiles(fullPath));
    } else if (entry === 'schema.ts') {
      files.push(fullPath);
    }
  }
  return files;
}

/** 解析文件为 TypeScript AST。 */
function parseFile(filePath) {
  return ts.createSourceFile(filePath, readFileSync(filePath, 'utf8'), ts.ScriptTarget.Latest, true);
}

/** 去掉 as、satisfies、括号等包装，拿到真实表达式。 */
function unwrapExpression(expression) {
  let current = expression;
  while (
    current &&
    (ts.isAsExpression(current) ||
      ts.isParenthesizedExpression(current) ||
      current.kind === ts.SyntaxKind.SatisfiesExpression)
  ) {
    current = current.expression;
  }
  return current;
}

/** 读取属性名。 */
function getPropertyName(name) {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) {
    return name.text;
  }
  return undefined;
}

/** 在对象字面量里按名字取属性初始化表达式。 */
function getObjectProperty(objectNode, name) {
  if (!objectNode || !ts.isObjectLiteralExpression(objectNode)) {
    return undefined;
  }
  for (const property of objectNode.properties) {
    if (ts.isPropertyAssignment(property) && getPropertyName(property.name) === name) {
      return unwrapExpression(property.initializer);
    }
  }
  return undefined;
}

/** 在对象字面量里按名字取数组元素。 */
function getObjectArray(objectNode, name) {
  const value = getObjectProperty(objectNode, name);
  return value && ts.isArrayLiteralExpression(value) ? value.elements : [];
}

/** 在对象字面量里按名字取字符串属性。 */
function getObjectString(objectNode, name) {
  const value = getObjectProperty(objectNode, name);
  return value && ts.isStringLiteral(value) ? value.text : undefined;
}

/** 解析 export default 指向的对象字面量。 */
function resolveDefaultObject(sourceFile) {
  const exportAssignment = sourceFile.statements.find(
    statement => ts.isExportAssignment(statement) && !statement.isExportEquals
  );
  let expression = exportAssignment?.expression;
  if (expression && ts.isIdentifier(expression)) {
    const exportName = expression.text;
    for (const statement of sourceFile.statements) {
      if (!ts.isVariableStatement(statement)) {
        continue;
      }
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name) && declaration.name.text === exportName && declaration.initializer) {
          expression = declaration.initializer;
        }
      }
    }
  }
  const resolved = unwrapExpression(expression);
  return resolved && ts.isObjectLiteralExpression(resolved) ? resolved : undefined;
}

/** 递归收集对象字面量里的叶子 key 路径。 */
function collectLocaleKeys(objectNode, prefix, keys) {
  for (const property of objectNode.properties) {
    if (!ts.isPropertyAssignment(property)) {
      continue;
    }
    const name = getPropertyName(property.name);
    if (!name) {
      continue;
    }
    const fullName = prefix ? `${prefix}.${name}` : name;
    const value = unwrapExpression(property.initializer);
    if (value && ts.isObjectLiteralExpression(value)) {
      collectLocaleKeys(value, fullName, keys);
    } else {
      keys.add(fullName);
    }
  }
}

/** 收集文件里所有以 app. 开头的字符串字面量。 */
function collectAppKeys(node, keys) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    if (node.text.startsWith('app.')) {
      keys.add(node.text);
    }
  }
  ts.forEachChild(node, child => collectAppKeys(child, keys));
}

/** 读取动作数组里的 key 和 permission。 */
function collectActions(objectNode, name, result) {
  for (const element of getObjectArray(objectNode, name)) {
    if (!ts.isObjectLiteralExpression(element)) {
      continue;
    }
    const key = getObjectString(element, 'key');
    if (key) {
      result.push({ key, permission: getObjectString(element, 'permission') });
    }
  }
}

/** 读取 handlers 的属性名。 */
function collectHandlerKeys(objectNode) {
  const handlers = getObjectProperty(objectNode, 'handlers');
  if (!handlers || !ts.isObjectLiteralExpression(handlers)) {
    return [];
  }
  return handlers.properties
    .filter(property => ts.isPropertyAssignment(property))
    .map(property => getPropertyName(property.name))
    .filter(Boolean);
}

/** 收集某类插槽名，并检查同目录 .vue 是否接收。 */
function collectSlots(schemaPath, names, prefix, issues) {
  if (names.length === 0) {
    return;
  }
  const dir = dirname(schemaPath);
  const vueFiles = readdirSync(dir).filter(file => file.endsWith('.vue'));
  const sources = vueFiles.map(file => readFileSync(join(dir, file), 'utf8'));
  for (const name of names) {
    const slotName = `${prefix}${name}`;
    const hasReceiver = sources.some(
      source => source.includes(`#${slotName}`) || source.includes(`v-slot:${slotName}`)
    );
    if (!hasReceiver) {
      issues.push({
        level: 'warn',
        message: `${relative(repoRoot, schemaPath)} 的插槽 ${slotName} 没有 wrapper 接收，需要 <template #${slotName}>`
      });
    }
  }
}

/** 校验单个 schema 文件。 */
function checkSchema(schemaPath, localeKeySets, issues) {
  const sourceFile = parseFile(schemaPath);
  const root = resolveDefaultObject(sourceFile);
  const label = relative(repoRoot, schemaPath);
  if (!root) {
    issues.push({ level: 'error', message: `${label} 无法解析默认导出的 schema 对象` });
    return;
  }

  const appKeys = new Set();
  collectAppKeys(sourceFile, appKeys);
  for (const key of appKeys) {
    for (const [locale, keys] of Object.entries(localeKeySets)) {
      if (!keys.has(key)) {
        issues.push({ level: 'error', message: `${label} 的文案 key ${key} 在 ${locale} 不存在` });
      }
    }
  }

  const code = getObjectString(root, 'code');
  const expectedCode = relative(viewsRoot, schemaPath).split(sep).join('/').replace(/\/schema\.ts$/, '').replace(/\//g, '_');
  if (!code) {
    issues.push({ level: 'error', message: `${label} 缺少 code` });
  } else if (code !== expectedCode) {
    issues.push({ level: 'warn', message: `${label} 的 code 建议为 ${expectedCode}，当前为 ${code}` });
  }

  const toolbarActions = [];
  const rowActions = [];
  collectActions(root, 'toolbar', toolbarActions);
  collectActions(root, 'rowActions', rowActions);
  const actions = [...toolbarActions, ...rowActions];
  const handlerKeys = collectHandlerKeys(root);
  const actionKeys = new Set(actions.map(action => action.key));
  // 详情需要行数据，渲染器会过滤工具栏里的 detail；静态检查直接判错。
  for (const action of toolbarActions) {
    if (action.key === 'detail') {
      issues.push({ level: 'error', message: `${label} 的 detail 只能放在 rowActions，不能放在 toolbar` });
    }
  }
  for (const action of actions) {
    if (!standardActionKeys.has(action.key) && !handlerKeys.includes(action.key)) {
      issues.push({
        level: 'warn',
        message: `${label} 的自定义动作 ${action.key} 没有对应 handlers（wrapper 用 @action 处理可忽略）`
      });
    }
  }
  for (const key of handlerKeys) {
    if (!actionKeys.has(key)) {
      issues.push({ level: 'warn', message: `${label} 的 handlers.${key} 没有对应动作` });
    }
  }

  const columns = getObjectArray(root, 'columns').filter(column => ts.isObjectLiteralExpression(column));
  for (const column of columns) {
    if (getObjectString(column, 'dict') && getObjectString(column, 'slot')) {
      issues.push({
        level: 'warn',
        message: `${label} 的列 ${getObjectString(column, 'prop')} 同时配置 dict 和 slot，dict 优先，slot 不会生效`
      });
    }
  }
  const columnSlots = columns
    .filter(column => !getObjectString(column, 'dict'))
    .map(column => getObjectString(column, 'slot'))
    .filter(Boolean);
  collectSlots(schemaPath, columnSlots, cellSlotPrefix, issues);

  const form = getObjectProperty(root, 'form');
  const detail = getObjectProperty(root, 'detail');
  const configuredDetailMode = getObjectString(detail, 'mode');
  const hasForm = getObjectArray(form, 'fields').length > 0;
  if (configuredDetailMode && !['form', 'descriptions'].includes(configuredDetailMode)) {
    issues.push({ level: 'error', message: `${label} 的 detail.mode 只能是 form 或 descriptions` });
  }
  if (configuredDetailMode === 'form' && !hasForm) {
    issues.push({ level: 'error', message: `${label} 的 detail.mode 为 form，但 form.fields 为空` });
  }
  if (configuredDetailMode !== 'descriptions' && hasForm && getObjectArray(detail, 'fields').length > 0) {
    issues.push({
      level: 'warn',
      message: `${label} 的 detail.fields 在表单模式不生效；需要描述列表请写 detail.mode: 'descriptions'`
    });
  }
  const formSlots = getObjectArray(form, 'fields')
    .filter(field => ts.isObjectLiteralExpression(field) && getObjectString(field, 'type') === 'slot')
    .map(field => getObjectString(field, 'prop'))
    .filter(Boolean);
  collectSlots(schemaPath, formSlots, fieldSlotPrefix, issues);
}

/** 读取一个语言文件里 app.* 的全部 key。 */
function loadLocaleKeys(filePath) {
  const keys = new Set();
  const root = resolveDefaultObject(parseFile(filePath));
  if (root) {
    collectLocaleKeys(root, '', keys);
  }
  return new Set([...keys].map(key => `app.${key}`));
}

/** 主流程。 */
function main() {
  const schemaFiles = findSchemaFiles(viewsRoot);
  const localeKeySets = Object.fromEntries(
    Object.entries(localeFiles).map(([locale, filePath]) => [locale, loadLocaleKeys(filePath)])
  );
  const issues = [];
  for (const schemaPath of schemaFiles) {
    checkSchema(schemaPath, localeKeySets, issues);
  }

  const errors = issues.filter(issue => issue.level === 'error');
  const warnings = issues.filter(issue => issue.level === 'warn');
  for (const issue of errors) {
    console.error(`ERROR ${issue.message}`);
  }
  for (const issue of warnings) {
    console.warn(`WARN  ${issue.message}`);
  }
  console.log(`[crud] 检查 ${schemaFiles.length} 个 schema，${errors.length} 个错误，${warnings.length} 个警告`);
  if (errors.length > 0) {
    process.exitCode = 1;
  }
}

if (!existsSync(viewsRoot)) {
  console.error(`[crud] 找不到 views 目录: ${viewsRoot}`);
  process.exitCode = 1;
} else {
  main();
}
