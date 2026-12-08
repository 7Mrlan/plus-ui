# 通用 CRUD 页面

一张 schema 描述页面，渲染器负责查询、分页、勾选、弹窗、校验、权限和查看。

## 四层边界

按成本从低到高，能停在前一层就别往下走。

| 层 | 放什么 | 例子 |
| --- | --- | --- |
| 默认 | 所有页面都一样的 | 加载状态、分页、弹窗壳、提交后刷新 |
| schema | 只靠数据能说清的 | 列、搜索项、表单字段、按钮、查看字段 |
| 插槽 | 需要组件、异步或局部状态的 | 自定义单元格、特殊控件、完全不同的查看内容 |
| 独立页面 | 表格不再是主交互 | 树表、主从表、看板、流程 |

一句话：能用数据说清就别写代码；需要代码先插槽；插槽撑不住才另做。

## 文件地图

| 文件 | 作用 |
| --- | --- |
| `src/components/Hyn/HynCrudPage/` | 渲染器、schema 类型、查看内容组件 |
| `src/api/resource.ts` | 按 resource 拼出 list / get / add / update / remove / export |
| `src/crud/registry.ts` | 扫描 `src/views/**/schema.ts`，注册并隔离错误 |
| `src/views/crud/index.vue` | 通用路由，按 pageCode 找 schema |
| `src/views/<module>/<resource>/schema.ts` | 一个页面一张 schema |

菜单配置：`component = crud/index`，`query = {"pageCode":"system_post"}`。

## 什么时候用

- 平铺表格，后端分页，返回 `rows + total`。
- 标准增删改查、批量删除、导出。
- 字段能用 schema 描述，或者少数几个字段能用插槽接管。

## 什么时候不用

- 树表、主从表、看板、流程、报表。
- 列表接口不是 `rows + total`。
- 需要替换整页布局，而不是只换表格、弹窗或某一格。
- 后端不遵循 `/{resource}/list`、`/{resource}/{id}` 这套路径。

这些页面继续手写，但可以继续用 `HynTable`、`HynDialog`、`HynForm`，样式不会跑偏。

## 校验

```bash
pnpm verify
```

`pnpm verify` 会跑 typecheck、oxlint、CRUD 相关范围的 i18n 审计和 `lint:crud`。

全仓 `pnpm lint` 还包含 HYN 表单守卫，目前会被既有的 `src/views/system/role/RoleSelectUserDialog.vue` 挡住，和 CRUD 改动无关。

## 文档分工

- 本文件：边界和使用场景。
- [reference.md](./reference.md)：schema 字段、默认值、插槽协议。
- [cookbook.md](./cookbook.md)：常见需求的写法。
- [ai-prompt.md](./ai-prompt.md)：交给 AI 的提示词和拒绝清单。
- [wrapper-template.vue](./wrapper-template.vue)：需要插槽时复制的壳。
