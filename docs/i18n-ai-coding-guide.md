# 前端多语言 AI Coding 判断指南

本文是后续 AI coding 在 plus-ui 中执行前端任务时的多语言判断护栏，不是固定页面模板，也不是要求所有任务按同一套步骤机械执行。`docs/i18n-migration.md` 记录迁移契约；本文只回答一个问题：面对不同功能、不同界面和不同后端契约时，AI 怎样自然地把中英文多语言纳入实现、验证和交付。

## 一句话原则

先判断文本归属，再决定翻译责任。固定 UI 文案归前端 i18n；业务数据、用户输入、后端字段值、菜单、字典和后端错误归后端契约。没有确认的 key 或 localized 字段时，前端只能展示原始业务值，不得从中文猜英文。

## 当前强制链路

后续 AI coding 已经会从以下位置接收到多语言约束：

- `AGENTS.md`：项目级硬规则，要求新增或修改用户可见文本必须补齐 `src/lang/modules/zh_CN` 与 `src/lang/modules/en_US`，并禁止翻译无后端契约的业务数据。
- `.codex/skills/frontend-crud-coding/references/frontend.md`：前端实现参考，明确页面、公共组件、路由标题、弹窗、消息、校验、空状态、aria、上传下载提示和生成模板都属于用户可见文本。
- `.codex/skills/frontend-crud-coding/references/examples.md`：示例文件开头已经声明旧示例里的中文 label/placeholder 不能被照抄到新代码。
- `gen/*.vm`：生成模板的通用 UI 文案已使用 `t('app.*')`，字段 label 仍来自后端字段注释，直到后端提供字段 key。
- `tools/i18n-audit.mjs` 与 `pnpm i18n:audit`：检查语言包结构、Vue 模板文本、常见 UI 属性、脚本 UI 文案和生成模板文案。

因此，常规任务不需要再改 `AGENTS.md`。只有当上述链路漏掉新的入口、模板、公共组件体系或验证命令时，才需要提出修改规则文件的意图并等待批准。

## 任务中的判断点

这些判断点按需使用，不代表所有任务都要完整走一遍。没有 UI 文案的纯类型、纯样式修复或接口契约修正，只需要确认没有新增用户可见文本；有 UI 文案、公共组件、生成模板或后端展示内容时，再进入对应判断。

### 1. 先分拣文本

开始改代码前，先把会出现的文本分为四类：

- 前端固定 UI：按钮、标题、placeholder、弹窗、Toast、表单校验、空状态、表格 empty 文案、aria、上传下载提示、路由标题。
- 前端本地示例内容：HYN 文档页、演示数据、开发者可见但会出现在页面里的示例。
- 后端业务内容：部门名、角色名、岗位名、应用名、字典 label、菜单名、业务错误消息、用户输入和业务字段值。
- 开发文本：注释、TSDoc、类型说明、console、throw 的开发诊断。

只有前两类由前端直接补 `zh_CN` 和 `en_US`。第三类必须等后端提供 key 或 localized 字段。第四类不按 UI 文案迁移，继续遵守项目注释和错误处理规则。

### 2. 前端固定 UI 必须 key 化

新增或修改用户可见文本时：

- 在目标页面或组件中使用 `useAppI18n()`，模板可继续使用已有的 `$t` 模式。
- 把文案放入 `src/lang/modules/zh_CN/<namespace>.ts` 和 `src/lang/modules/en_US/<namespace>.ts`。
- 两个语言文件必须保持完全一致的 key 结构。
- key 命名按领域聚合，优先复用已有 `app.*`、`hynDocs.*`、组件已有 namespace，不为一个页面临时制造散乱 key。
- 含动态值的句子使用插值，例如 `t('app.systemDept.deleteConfirm', { name })`，不要拼接中英文句子。

示例：

```ts
await modal.confirm(t('app.systemDept.deleteConfirm', { name: row.deptName ?? '' }));
```

这里 `deleteConfirm` 是前端固定句式，`row.deptName` 是后端业务值，只做插值展示，不由前端翻译。

### 3. 后端业务内容不猜译

如果页面出现部门树、菜单、字典、角色、岗位、应用等后端业务数据：

- 只展示当前接口返回的真实字段，例如 `deptName`、`menuName`、`dictLabel`、`roleName`、`postName`、`appName`。
- 不新增中文值到英文值的前端映射表。
- 不从中文标题推断英文。
- 交付时说明缺少的后端契约字段。

可接受的后端契约形态：

```ts
{
  code: 'apple',
  labelKey: 'dict.fruit.apple'
}
```

或：

```ts
{
  code: 'apple',
  labels: {
    zh_CN: '苹果',
    en_US: 'Apple'
  }
}
```

字段命名建议：稳定机器标识用 `code` 或 `key`；翻译 key 用 `labelKey`、`nameKey`、`messageKey`；后端直接持有多语值时使用 `labels.zh_CN` 和 `labels.en_US`。不要把 `zh_key`、`en_key` 当作中英文显示值。

### 4. 路由和菜单分开处理

本地静态路由：

- 优先使用 `meta.i18nKey`。
- `meta.title` 可保留稳定英文或框架兼容值，但展示层应通过 `translateRouteTitle(title, i18nKey)`。

后端动态菜单：

- 长期目标是后端下发稳定菜单 `i18nKey`。
- 在后端未提供 key 前，只能显示后端菜单标题或使用已明确标记的短期桥接。
- 不允许为了英文环境新增大规模中文菜单标题猜译表。

### 5. 公共组件和生成模板优先处理

凡是会被多页面复用的默认文案，优先在公共层修：

- HYN 公共组件默认空状态、按钮、弹窗和校验文案。
- `src/plugins`、`src/utils` 中会弹给用户看的消息。
- `gen/*.vm` 中会生成到新页面的通用 UI 文案。
- 布局、导航、搜索、页签、面包屑、上传、下载、分页、工具栏。

公共组件的 props/default/message 不应写中文或英文默认 UI 文案，默认值应来自 key 或由调用方传入已翻译文案。

### 6. 修改后必须验证

只要任务涉及前端 UI 文案、路由标题、公共组件、生成模板或语言包，就运行：

```bash
pnpm i18n:audit
```

常规功能改动还应按风险运行最小验证：

```bash
pnpm exec vue-tsc --noEmit
pnpm lint
pnpm build:dev
```

如果只是新增或修改文档，不需要跑构建；但可以运行 `pnpm i18n:audit` 确认当前 i18n 基线仍为 0。

## 交付说明模板

涉及多语言的任务，最终回复至少说明：

- 前端固定 UI 文案是否已补齐 `zh_CN` 和 `en_US`。
- 是否触碰后端业务内容；如果触碰，是否只展示原始值或消费了确认的 key/localized 字段。
- 是否存在后端契约阻塞项，例如菜单 `i18nKey`、字典 `labelKey`、错误 `messageKey`、部门 `nameKey`。
- 已运行的验证命令和结果。

示例：

```text
多语言处理：本次新增按钮、弹窗和校验文案已补齐 zh_CN/en_US；部门名称仍按后端 deptName 原样展示，未做前端猜译。后端如需英文部门树，需要补 nameKey 或 labels.zh_CN/en_US。
验证：pnpm i18n:audit 通过。
```

## 对抗性审查清单

提交或交付前逐项自查：

- 有没有任何用户可见的中文或英文硬编码留在 Vue 模板、属性、表单配置、表格列、弹窗、Toast、校验、empty 文案或 aria 中？
- 是否把注释、TSDoc、类型说明或开发诊断误当成 UI 文案迁移了？
- 是否把部门名、角色名、岗位名、应用名、字典 label、菜单名或后端错误消息从中文猜成英文了？
- 是否新增了前端业务翻译映射表，试图绕过后端 key/localized 字段？
- `zh_CN` 与 `en_US` 的对象结构是否完全一致？
- 动态插值是否使用 i18n 参数，而不是字符串拼接？
- 英文长文案是否可能造成按钮、表格列、弹窗或侧栏溢出？
- 是否修改了 `gen/*.vm`、公共组件或 AI 示例但忘记同步语言包和审计？
- `pnpm i18n:audit` 是否通过，allowlist 是否仍为 0 或有明确原因和移除条件？

## 任务决策表

| 场景 | 前端动作 | 后端要求 |
| --- | --- | --- |
| 新增按钮、提示、校验、空状态 | 新增稳定 i18n key，补 zh/en | 无 |
| 新增本地静态路由 | 增加 `meta.i18nKey` 和语言包文案 | 无 |
| 后端菜单英文显示 | 消费后端 `i18nKey`；无 key 时显示原标题并标记阻塞 | 下发稳定菜单 key |
| 字典项英文显示 | 消费 `labelKey` 或 localized 字段；无契约时显示 `dictLabel` | 下发字典 label key 或 localized label |
| 部门树/组织树英文显示 | 消费 `nameKey` 或 localized 字段；无契约时显示 `deptName` | 下发实体 name key 或 localized name |
| 后端业务错误英文显示 | 使用稳定错误 code/messageKey 翻译；无契约时按错误处理策略展示原消息 | 下发 message key 或稳定错误 code |
| HYN 文档/本地 demo | 使用 `hynDocs.*` 等本地 key | 无 |
| 代码生成模板 | 通用 UI 用 key；字段 label 暂按后端字段注释 | 字段级 key 是后续契约优化项 |
