import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse as parseVueSfc } from '@vue/compiler-sfc';
import ts from 'typescript';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '..');
const allowlistPath = resolve(repoRoot, 'tools/i18n-audit.allowlist.json');
const defaultScopes = ['src', 'gen'];
const scanExtensions = new Set(['.ts', '.tsx', '.js', '.mjs', '.vue', '.vm']);
const rootLocalePair = ['src/lang/zh_CN.ts', 'src/lang/en_US.ts'];
const localeModuleRoot = 'src/lang/modules';
const sourceLocale = 'zh_CN';
const targetLocale = 'en_US';
const ignoredPathPrefixes = ['src/lang/', 'src/types/auto-imports.d.ts', 'src/types/components.d.ts'];
const cjkPattern = /[\u3400-\u9fff\uf900-\ufaff]/;
const latinUiPattern = /(?:[A-Z][a-z]{2,}|[a-z]{2,}\s+[a-z]{2,})/;
const templateUiAttributes = new Set([
  'aria-label',
  'empty-text',
  'end-placeholder',
  'label',
  'placeholder',
  'start-placeholder',
  'title'
]);
const scriptUiProperties = new Set([
  'ariaLabel',
  'busyText',
  'cancelButtonText',
  'confirmButtonText',
  'content',
  'emptyText',
  'label',
  'message',
  'placeholder',
  'text',
  'title'
]);
const scriptUiCalls = new Set([
  'alert',
  'confirm',
  'error',
  'info',
  'loading',
  'msgError',
  'msgSuccess',
  'msgWarning',
  'notify',
  'openDialog',
  'showDialog',
  'success',
  'warning'
]);
const defaultAllowReason = 'Existing runtime UI text captured before the full module migration batch.';
const defaultRemoveWhen = 'Remove this entry when the owning file is migrated to stable zh/en i18n keys.';

function parseArgs(argv) {
  const scopes = [];
  let updateAllowlist = false;
  let json = false;
  let maxIssues = 120;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--scope') {
      const value = argv[index + 1];
      if (!value) {
        throw new Error('--scope requires a file or directory path');
      }
      scopes.push(value);
      index += 1;
      continue;
    }
    if (arg.startsWith('--scope=')) {
      scopes.push(arg.slice('--scope='.length));
      continue;
    }
    if (arg === '--update-allowlist') {
      updateAllowlist = true;
      continue;
    }
    if (arg === '--json') {
      json = true;
      continue;
    }
    if (arg === '--max-issues') {
      const value = Number(argv[index + 1]);
      if (!Number.isFinite(value) || value < 1) {
        throw new Error('--max-issues requires a positive integer');
      }
      maxIssues = value;
      index += 1;
      continue;
    }
    if (arg.startsWith('--max-issues=')) {
      const value = Number(arg.slice('--max-issues='.length));
      if (!Number.isFinite(value) || value < 1) {
        throw new Error('--max-issues requires a positive integer');
      }
      maxIssues = value;
    }
  }

  return {
    scopes: scopes.length > 0 ? scopes : defaultScopes,
    updateAllowlist,
    json,
    maxIssues
  };
}

function toProjectPath(filePath) {
  return relative(repoRoot, filePath).split(sep).join('/');
}

function collectFiles(scope) {
  const absoluteScope = resolve(repoRoot, scope);
  if (!existsSync(absoluteScope)) {
    throw new Error(`Audit scope does not exist: ${scope}`);
  }

  const stats = statSync(absoluteScope);
  if (stats.isFile()) {
    return scanExtensions.has(extname(absoluteScope)) ? [absoluteScope] : [];
  }

  return readdirSync(absoluteScope, { withFileTypes: true }).flatMap(entry => {
    const entryPath = join(absoluteScope, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', 'dist', '.git', '.vite'].includes(entry.name)) {
        return [];
      }
      return collectFiles(toProjectPath(entryPath));
    }
    return scanExtensions.has(extname(entry.name)) ? [entryPath] : [];
  });
}

function isIgnoredFile(projectPath) {
  return ignoredPathPrefixes.some(prefix => projectPath.startsWith(prefix));
}

function lineNumberAt(content, index) {
  return content.slice(0, index).split(/\r?\n/).length;
}

function normalizeExcerpt(value) {
  return value.replace(/\s+/g, ' ').trim().slice(0, 160);
}

function hasCjkText(value) {
  return cjkPattern.test(value);
}

function hasLatinUiText(value) {
  const normalized = normalizeExcerpt(value);
  if (/^[a-z][a-z0-9]*(?:[._:/@#-][a-z0-9]+)+$/i.test(normalized)) {
    return false;
  }
  if (/^[a-z][A-Za-z0-9]*$/.test(normalized)) {
    return false;
  }
  return latinUiPattern.test(normalized);
}

function hasUserVisibleText(value) {
  return hasCjkText(value) || hasLatinUiText(value);
}

function isPureTemplateI18nExpression(value) {
  return /^\s*(?:\$t|t)\s*\([\s\S]*\)\s*$/.test(value);
}

function extractTemplateStringLiterals(value) {
  return Array.from(value.matchAll(/(['"`])((?:\\.|(?!\1)[\s\S])*)\1/g), match => match[2]);
}

function hasBoundTemplateHardcodedText(value) {
  return extractTemplateStringLiterals(value).some(literal => hasUserVisibleText(literal));
}

function stripTemplateTags(content) {
  let stripped = '';
  let inTag = false;
  let quote = '';

  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    if (!inTag && char === '<') {
      inTag = true;
      stripped += '\n';
      continue;
    }
    if (inTag) {
      if (quote) {
        if (char === quote && content[index - 1] !== '\\') {
          quote = '';
        }
      } else if (char === '"' || char === "'" || char === '`') {
        quote = char;
      } else if (char === '>') {
        inTag = false;
      }
      stripped += char === '\n' ? '\n' : ' ';
      continue;
    }
    stripped += char;
  }

  return stripped;
}

function signatureFor(issue) {
  return createHash('sha1')
    .update([issue.file, issue.kind, issue.excerpt].join('\n'))
    .digest('hex');
}

function createIssue(kind, file, line, excerpt) {
  const issue = {
    kind,
    file,
    line,
    excerpt: normalizeExcerpt(excerpt)
  };
  return {
    ...issue,
    signature: signatureFor(issue)
  };
}

function stripGenericComments(content) {
  return content
    .replace(/<!--[\s\S]*?-->/g, match => '\n'.repeat(match.split(/\r?\n/).length - 1))
    .replace(/\/\*[\s\S]*?\*\//g, match => '\n'.repeat(match.split(/\r?\n/).length - 1))
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function scanTemplate(templateContent, file, lineOffset) {
  const issues = [];
  const content = templateContent.replace(/<!--[\s\S]*?-->/g, match => '\n'.repeat(match.split(/\r?\n/).length - 1));
  const attrPattern = /\s([:@A-Za-z0-9_-]+)="([^"]*)"/g;
  let attrMatch;
  while ((attrMatch = attrPattern.exec(content))) {
    const rawAttrName = attrMatch[1];
    const attrName = rawAttrName.replace(/^:/, '').replace(/^v-bind:/, '');
    if (['class', 'style', 'id', 'ref', 'key'].includes(attrName)) {
      continue;
    }
    const attrValue = attrMatch[2];
    if (!templateUiAttributes.has(attrName)) {
      continue;
    }
    if (rawAttrName.startsWith(':') || rawAttrName.startsWith('v-bind:')) {
      if (isPureTemplateI18nExpression(attrValue) || !hasBoundTemplateHardcodedText(attrValue)) {
        continue;
      }
    } else if (!hasUserVisibleText(attrValue)) {
      continue;
    }
    issues.push(createIssue('vue-template-attribute', file, lineOffset + lineNumberAt(content, attrMatch.index), attrMatch[0]));
  }

  const textContent = stripTemplateTags(content)
    .replace(/\{\{[\s\S]*?\}\}/g, match => (cjkPattern.test(match) ? match : '\n'));
  textContent.split(/\r?\n/).forEach((line, index) => {
    if (hasUserVisibleText(line)) {
      issues.push(createIssue('vue-template-text', file, lineOffset + index + 1, line));
    }
  });

  return issues;
}

function getNodeText(node) {
  if (ts.isStringLiteralLike(node)) {
    return node.text;
  }
  if (ts.isTemplateExpression(node)) {
    return [node.head.text, ...node.templateSpans.map(span => span.literal.text)].join('${}');
  }
  return '';
}

function hasAncestor(node, predicate) {
  let current = node.parent;
  while (current) {
    if (predicate(current)) {
      return true;
    }
    current = current.parent;
  }
  return false;
}

function isConsoleCall(node) {
  return (
    ts.isCallExpression(node) &&
    ts.isPropertyAccessExpression(node.expression) &&
    node.expression.expression.getText() === 'console'
  );
}

function isDevOnlyString(node) {
  return hasAncestor(node, ancestor => {
    return (
      ts.isImportDeclaration(ancestor) ||
      ts.isExportDeclaration(ancestor) ||
      ts.isThrowStatement(ancestor) ||
      isConsoleCall(ancestor)
    );
  });
}

function getPropertyNameText(name) {
  if (!name) {
    return '';
  }
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) {
    return name.text;
  }
  return '';
}

function getCallName(expression) {
  if (ts.isIdentifier(expression)) {
    return expression.text;
  }
  if (ts.isPropertyAccessExpression(expression)) {
    return expression.name.text;
  }
  return '';
}

function isUiStringContext(node) {
  const parent = node.parent;
  if (parent && ts.isPropertyAssignment(parent)) {
    return scriptUiProperties.has(getPropertyNameText(parent.name));
  }
  if (parent && ts.isCallExpression(parent)) {
    return scriptUiCalls.has(getCallName(parent.expression));
  }
  if (parent?.parent && ts.isCallExpression(parent.parent)) {
    return scriptUiCalls.has(getCallName(parent.parent.expression));
  }
  return false;
}

function scanTypeScript(content, file, lineOffset) {
  const sourceFile = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const issues = [];

  const visit = node => {
    const text = getNodeText(node);
    const hasHardcodedText = hasCjkText(text) || (hasLatinUiText(text) && isUiStringContext(node));
    if (text && hasHardcodedText && !isDevOnlyString(node)) {
      const position = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
      issues.push(createIssue('script-string', file, lineOffset + position.line + 1, text));
    }
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return issues;
}

function getVueBlocks(content, absolutePath) {
  const { descriptor } = parseVueSfc(content, { filename: absolutePath });
  const scriptBlocks = [descriptor.script, descriptor.scriptSetup]
    .filter(Boolean)
    .map(block => ({
      content: block.content,
      lineOffset: Math.max(0, block.loc.start.line - 1)
    }));

  return {
    template: descriptor.template
      ? {
          content: descriptor.template.content,
          lineOffset: Math.max(0, descriptor.template.loc.start.line - 1)
        }
      : undefined,
    scriptBlocks
  };
}

function scanGenericTemplate(content, file) {
  const stripped = stripGenericComments(content);
  const issues = [];
  stripped.split(/\r?\n/).forEach((line, index) => {
    if (cjkPattern.test(line)) {
      issues.push(createIssue('velocity-template-text', file, index + 1, line));
    }
  });
  return issues;
}

function auditRuntimeFile(absolutePath) {
  const projectPath = toProjectPath(absolutePath);
  if (isIgnoredFile(projectPath)) {
    return [];
  }
  const content = readFileSync(absolutePath, 'utf8');
  const extension = extname(absolutePath);

  if (extension === '.vue') {
    const blocks = getVueBlocks(content, absolutePath);
    return [
      ...(blocks.template ? scanTemplate(blocks.template.content, projectPath, blocks.template.lineOffset) : []),
      ...blocks.scriptBlocks.flatMap(block => scanTypeScript(block.content, projectPath, block.lineOffset))
    ];
  }

  if (extension === '.vm') {
    return scanGenericTemplate(content, projectPath);
  }

  return scanTypeScript(stripGenericComments(content), projectPath, 0);
}

function getDefaultExportExpression(sourceFile) {
  const exportNode = sourceFile.statements.find(statement => ts.isExportAssignment(statement));
  return exportNode && ts.isExportAssignment(exportNode) ? exportNode.expression : undefined;
}

function collectObjectKeys(node, prefix = '') {
  if (!node || !ts.isObjectLiteralExpression(node)) {
    return [];
  }
  return node.properties.flatMap(property => {
    if (!ts.isPropertyAssignment(property)) {
      return [];
    }
    const name = property.name;
    const key = ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name) ? name.text : undefined;
    if (!key) {
      return [];
    }
    const nextKey = prefix ? `${prefix}.${key}` : key;
    if (ts.isObjectLiteralExpression(property.initializer)) {
      return [nextKey, ...collectObjectKeys(property.initializer, nextKey)];
    }
    return [nextKey];
  });
}

function collectLocaleKeys(projectPath) {
  const absolutePath = resolve(repoRoot, projectPath);
  const sourceText = readFileSync(absolutePath, 'utf8');
  const sourceFile = ts.createSourceFile(projectPath, sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  return new Set(collectObjectKeys(getDefaultExportExpression(sourceFile)));
}

function collectLocaleModuleFiles(language) {
  const absoluteDir = resolve(repoRoot, localeModuleRoot, language);
  if (!existsSync(absoluteDir)) {
    return [];
  }
  return readdirSync(absoluteDir)
    .filter(fileName => extname(fileName) === '.ts')
    .toSorted();
}

function collectLocalePairs() {
  const moduleFiles = new Set([
    ...collectLocaleModuleFiles(sourceLocale),
    ...collectLocaleModuleFiles(targetLocale)
  ]);
  const modulePairs = [...moduleFiles].map(fileName => [
    `${localeModuleRoot}/${sourceLocale}/${fileName}`,
    `${localeModuleRoot}/${targetLocale}/${fileName}`
  ]);
  return [rootLocalePair, ...modulePairs];
}

function auditLocalePair(sourcePath, targetPath) {
  const sourceExists = existsSync(resolve(repoRoot, sourcePath));
  const targetExists = existsSync(resolve(repoRoot, targetPath));
  if (!sourceExists && targetExists) {
    return [
      createIssue('locale-file-extra', targetPath, 1, `${targetPath} has no matching source locale file ${sourcePath}`)
    ];
  }
  if (sourceExists && !targetExists) {
    return [
      createIssue('locale-file-missing', targetPath, 1, `${targetPath} is missing matching locale file for ${sourcePath}`)
    ];
  }
  if (!sourceExists && !targetExists) {
    return [];
  }

  const sourceKeys = collectLocaleKeys(sourcePath);
  const targetKeys = collectLocaleKeys(targetPath);
  const missingInTarget = [...sourceKeys].filter(key => !targetKeys.has(key));
  const extraInTarget = [...targetKeys].filter(key => !sourceKeys.has(key));

  return [
    ...missingInTarget.map(key =>
      createIssue('locale-key-missing', targetPath, 1, `${targetPath} is missing key from ${sourcePath}: ${key}`)
    ),
    ...extraInTarget.map(key =>
      createIssue('locale-key-extra', targetPath, 1, `${targetPath} has extra key not present in ${sourcePath}: ${key}`)
    )
  ];
}

function auditLocaleStructure() {
  return collectLocalePairs().flatMap(([sourcePath, targetPath]) => auditLocalePair(sourcePath, targetPath));
}

function loadAllowlist() {
  if (!existsSync(allowlistPath)) {
    return { version: 1, entries: [] };
  }
  return JSON.parse(readFileSync(allowlistPath, 'utf8'));
}

function writeAllowlist(issues) {
  const existingEntries = loadAllowlist().entries ?? [];
  const existingEntryByFile = new Map(existingEntries.map(entry => [entry.file, entry]));
  const entries = [...groupIssuesByFile(issues).entries()]
    .map(([file, fileIssues]) => {
      const fingerprint = fingerprintIssues(fileIssues);
      const existingEntry = existingEntryByFile.get(file);
      const canReuseMetadata = existingEntry?.fingerprint === fingerprint;
      return {
        file,
        fingerprint,
        issueCount: fileIssues.length,
        reason: canReuseMetadata ? existingEntry.reason : defaultAllowReason,
        removeWhen: canReuseMetadata ? existingEntry.removeWhen : defaultRemoveWhen
      };
    })
    .sort((left, right) => left.file.localeCompare(right.file));

  mkdirSync(dirname(allowlistPath), { recursive: true });
  writeFileSync(
    allowlistPath,
    `${JSON.stringify(
      {
        version: 1,
        entries
      },
      null,
      2
    )}\n`,
    'utf8'
  );
}

function validateAllowlist(allowlist) {
  return allowlist.entries.filter(entry => !entry.file || !entry.fingerprint || !entry.reason || !entry.removeWhen);
}

function groupIssuesByFile(issues) {
  return issues.reduce((groups, issue) => {
    const fileIssues = groups.get(issue.file) ?? [];
    fileIssues.push(issue);
    groups.set(issue.file, fileIssues);
    return groups;
  }, new Map());
}

function fingerprintIssues(issues) {
  return createHash('sha1')
    .update(issues.map(issue => issue.signature).sort().join('\n'))
    .digest('hex');
}

function summarizeIssues(issues) {
  return issues.reduce((counts, issue) => {
    counts[issue.kind] = (counts[issue.kind] ?? 0) + 1;
    return counts;
  }, {});
}

function printReport(result, maxIssues) {
  console.log(
    `I18n audit: ${result.unapproved.length} unapproved issue(s), ${result.approved.length} approved baseline issue(s), ${result.localeIssues.length} locale issue(s), ${result.staleEntries.length} stale allowlist entrie(s), ${result.mismatchedEntries.length} changed baseline file(s)`
  );
  console.log(`Issue counts: ${JSON.stringify(summarizeIssues([...result.unapproved, ...result.localeIssues]))}`);
  [...result.localeIssues, ...result.unapproved].slice(0, maxIssues).forEach(issue => {
    console.log(`${issue.file}:${issue.line} [${issue.kind}] ${issue.excerpt}`);
  });
  if (result.allowlistMetadataIssues.length > 0) {
    console.log(`${result.allowlistMetadataIssues.length} allowlist entrie(s) are missing reason/removeWhen metadata.`);
  }
  if (result.staleEntries.length > 0) {
    console.log(`${result.staleEntries.length} allowlist entrie(s) no longer match current code and should be removed.`);
  }
  if (result.mismatchedEntries.length > 0) {
    console.log(`${result.mismatchedEntries.length} baseline file(s) changed. Migrate the file or refresh the allowlist after review.`);
  }
}

function run() {
  const options = parseArgs(process.argv.slice(2));
  const files = Array.from(new Set(options.scopes.flatMap(scope => collectFiles(scope)))).sort();
  const runtimeIssues = files.flatMap(auditRuntimeFile);

  if (options.updateAllowlist) {
    writeAllowlist(runtimeIssues);
    console.log(`Updated ${toProjectPath(allowlistPath)} with ${runtimeIssues.length} baseline issue(s).`);
    return;
  }

  const allowlist = loadAllowlist();
  const allowlistMetadataIssues = validateAllowlist(allowlist);
  const issuesByFile = groupIssuesByFile(runtimeIssues);
  const allowlistByFile = new Map(allowlist.entries.map(entry => [entry.file, entry]));
  const approved = [];
  const unapproved = [];
  const mismatchedEntries = [];

  issuesByFile.forEach((fileIssues, file) => {
    const entry = allowlistByFile.get(file);
    const currentFingerprint = fingerprintIssues(fileIssues);
    if (entry && entry.fingerprint === currentFingerprint) {
      approved.push(...fileIssues);
      return;
    }
    unapproved.push(...fileIssues);
    if (entry) {
      mismatchedEntries.push({
        ...entry,
        currentFingerprint,
        currentIssueCount: fileIssues.length
      });
    }
  });
  const staleEntries = allowlist.entries.filter(entry => !issuesByFile.has(entry.file));
  const localeIssues = auditLocaleStructure();
  const result = {
    files: files.map(toProjectPath),
    approved,
    unapproved,
    localeIssues,
    staleEntries,
    mismatchedEntries,
    allowlistMetadataIssues
  };

  if (options.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    printReport(result, options.maxIssues);
  }

  if (
    unapproved.length > 0 ||
    localeIssues.length > 0 ||
    staleEntries.length > 0 ||
    mismatchedEntries.length > 0 ||
    allowlistMetadataIssues.length > 0
  ) {
    process.exitCode = 1;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  run();
}
