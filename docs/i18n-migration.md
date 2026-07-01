# 多语言迁移契约

本文记录当前前端多语言迁移的执行契约，供人工开发、代码生成和 AI coding 使用。日常开发中的任务判断、交付说明和对抗性审查见 `docs/i18n-ai-coding-guide.md`。

## 第一性原则

所有用户会看到的固定文本必须来自稳定 i18n key，并同时提供中文和英文文案。注释、TSDoc、类型说明、开发诊断不是 UI 文案，继续按项目注释规则保留中文。

业务数据、用户输入、后端字段值、菜单、字典和后端错误消息默认按原数据展示；只有后端提供确认的 `i18nKey`、`labelKey`、`messageKey` 或 localized 字段时才翻译。前端不得从中文标题、中文字典项或中文错误消息推断英文。

## 语言包结构

- 旧语言包仍保留在 `src/lang/zh_CN.ts` 和 `src/lang/en_US.ts`。
- 新增共享文案放在 `src/lang/modules/<locale>/*.ts`。
- 模块文件名就是 namespace，例如 `src/lang/modules/zh_CN/app.ts` 聚合为 `app.*`。
- `zh_CN` 是结构基准；`en_US` 必须拥有完全一致的 key 结构。

## 当前迁移状态

- `src/views/login`、`src/views/register.vue`、`src/views/index.vue`、`src/views/workspace`、`src/views/sso/application`、`src/views/sso/applicationCenter`、`src/views/system/user`、`src/views/system/post`、`src/views/system/config`、`src/views/system/dept`、`src/views/system/menu`、`src/views/system/notice`、`src/views/system/dict`、`src/views/system/role`、`src/views/monitor/druid`、`src/views/monitor/online`、`src/views/monitor/cache`、`src/views/monitor/server`、`src/views/monitor/logininfo`、`src/views/monitor/operlog`、`src/views/monitor/job` 和 `src/views/tool/gen` 已迁入 `app.*` 语言包。
- `src/views/system/user`、`src/views/system/post`、`src/views/system/config`、`src/views/system/dept`、`src/views/system/menu`、`src/views/system/notice`、`src/views/system/dict`、`src/views/system/role`、`src/views/monitor/druid`、`src/views/monitor/online`、`src/views/monitor/cache`、`src/views/monitor/server`、`src/views/monitor/logininfo`、`src/views/monitor/operlog`、`src/views/monitor/job` 和 `src/views/tool/gen` 不应再进入 `tools/i18n-audit.allowlist.json`；后续修改这些模块时必须保持用户可见文本 key 化。
- `src/lang/zh_CN.ts` 和 `src/lang/en_US.ts` 已为已知后端中文菜单标题保留短期映射桥接；最终方案仍是后端下发稳定菜单 `i18nKey`。
- 监控模块、代码生成页面、公共布局壳、全局弹窗/下载插件、错误页和基础选择组件 allowlist 已清零；其余工具、工具函数和 HYN 文档页面仍以 `tools/i18n-audit.allowlist.json` 作为迁移债务基线，按模块逐批清零。

## 新代码规则

- 新增或修改按钮、placeholder、弹窗、消息、表单校验、空状态、aria 文案、上传/下载提示、路由标题和生成模板文案时，必须新增稳定 i18n key。
- 公共组件默认文案必须使用 i18n key，不允许把中文或英文默认值写在 props/default/message 中。
- 路由标题优先使用 `meta.i18nKey`；动态菜单最终应由后端下发稳定 key。
- API 适配器只处理接口契约，不翻译后端业务内容。
- `gen/*.vm` 生成的通用 UI 文案必须使用 i18n key；字段 label 仍来自后端契约，直到后端提供字段 key。

## 审计命令

```bash
pnpm i18n:audit
```

审计会检查：

- `zh_CN` 与 `en_US` 语言包结构是否一致。
- `src` 和 `gen` 中新增的中文或英文 UI 硬编码。
- Vue 模板文本、常用 UI 属性、脚本中的 UI 消息上下文和生成模板文本。

当前系统 i18n 审计已无历史文件级基线；`tools/i18n-audit.allowlist.json` 当前为 0 条已批准历史问题。迁移某个文件后如果审计提示 stale allowlist entry，应运行：

```bash
pnpm i18n:audit:update
```

刷新前必须人工确认该文件硬编码债务确实减少或已迁移，不得用 allowlist 掩盖新增 UI 文案。

## 后端契约阻塞项

全英文环境彻底无中文漏出依赖后端提供以下稳定字段或等价契约：

- 菜单标题 key。
- 字典项 label key。
- 后端业务错误 message key 或稳定错误 code。
- 需要本地化展示的业务枚举 key。
- 部门树、组织树、岗位、角色、应用等业务实体显示名的 `nameKey`、localized 字段或等价契约；没有这些字段时，前端只能展示后端返回的真实业务名称，不能从中文名称猜译。

在这些契约未确认前，前端只能保留原始后端文本，并在交付说明中标记阻塞项。
