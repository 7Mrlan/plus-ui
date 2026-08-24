#!/usr/bin/env node
/**
 * 一键部署 Git 提交规范化配置到任意项目
 * 使用方法: node install-commit-setup.mjs [项目路径]
 * 
 * 部署内容:
 *   1. .czrc              - Commitizen 适配器配置
 *   2. .cz-config.json    - 中文交互式提交配置
 *   3. commitlint.config.js - commit-msg 校验规则
 *   4. tools/install-git-hooks.mjs - Git hooks 安装脚本
 *   5. package.json 更新   - 添加 lint-staged 和相关脚本
 */

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sourceDir = __dirname;
const projectDir = process.argv[2] || process.cwd();

const filesToCopy = [
  { source: '.czrc', required: true },
  { source: '.cz-config.json', required: true },
  { source: 'commitlint.config.js', required: true }
];

const scriptsToAdd = {
  'commitlint': 'commitlint --edit',
  'commitlint:install-hook': 'node tools/install-git-hooks.mjs',
  'lint:lint-staged': 'lint-staged'
};

const lintStagedConfig = {
  '*.{ts,tsx,vue,js,jsx}': ['oxlint --fix']
};

function copyFile(source, target) {
  if (!existsSync(source)) {
    console.error(`Source not found: ${source}`);
    process.exit(1);
  }
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(source, target);
  console.log(`  ✅ ${target}`);
}

function updatePackageJson(pkgPath) {
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  let changed = false;

  if (!pkg.scripts) pkg.scripts = {};
  for (const [name, cmd] of Object.entries(scriptsToAdd)) {
    if (!pkg.scripts[name]) {
      pkg.scripts[name] = cmd;
      console.log(`  ✅ Added script: ${name}`);
      changed = true;
    }
  }

  if (!pkg.devDependencies) pkg.devDependencies = {};
  const depsToAdd = {
    'cz-customizable': '^7.0.0',
    'lint-staged': '^17.0.0',
    '@commitlint/cli': '^21.0.0',
    '@commitlint/config-conventional': '^21.0.0'
  };
  for (const [pkgName, version] of Object.entries(depsToAdd)) {
    if (!pkg.devDependencies[pkgName]) {
      pkg.devDependencies[pkgName] = version;
      console.log(`  ✅ Added dep: ${pkgName}`);
      changed = true;
    }
  }

  if (!pkg['lint-staged']) {
    pkg['lint-staged'] = lintStagedConfig;
    console.log(`  ✅ Added lint-staged config`);
    changed = true;
  }

  if (changed) {
    writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
    console.log('  ✅ package.json updated');
  }
  return changed;
}

console.log(`\n🚀 Deploying commit conventions to: ${projectDir}\n`);

for (const file of filesToCopy) {
  const sourcePath = join(sourceDir, file.source);
  const targetPath = join(projectDir, file.source);
  copyFile(sourcePath, targetPath);
}

const toolsDir = join(projectDir, 'tools');
mkdirSync(toolsDir, { recursive: true });

const installScriptPath = join(sourceDir, 'install-git-hooks.mjs');
const installScriptTarget = join(toolsDir, 'install-git-hooks.mjs');
if (existsSync(installScriptPath)) {
  copyFile(installScriptPath, installScriptTarget);
}

const pkgPath = join(projectDir, 'package.json');
if (existsSync(pkgPath)) {
  updatePackageJson(pkgPath);
  console.log('\n📦 Installing dependencies...');
  try {
    execFileSync('pnpm', ['install'], { cwd: projectDir, stdio: 'inherit' });
  } catch {
    console.log('⚠️  pnpm install failed, please run manually');
  }
  console.log('\n🔧 Installing git hooks...');
  try {
    execFileSync('node', ['tools/install-git-hooks.mjs'], { cwd: projectDir, stdio: 'inherit' });
  } catch {
    console.log('⚠️  Hook installation failed, run: node tools/install-git-hooks.mjs');
  }
} else {
  console.log('⚠️  No package.json found, skipped dependency installation');
}

console.log('\n✨ Done! Git commit conventions have been deployed.\n');
console.log('Usage:');
console.log('  git cz          - Interactive commit (Chinese UI)');
console.log('  git commit -m "feat(scope): description (#123)"  - Direct commit');
console.log('');
console.log('Types: feat | fix | docs | refactor | chore | style | perf | test | build | revert\n');