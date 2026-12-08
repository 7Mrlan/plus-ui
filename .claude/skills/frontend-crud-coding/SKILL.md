---
name: frontend-crud-coding
description: 在 plus-ui 中生成或修改前端页面。标准平铺 CRUD 默认写 HynCrudPage schema，不生成业务 index.vue；树表、主从、看板、复杂插槽用 HynTable/HynVirtualTreeTable/HynDialog；先读 docs/crud 和 references，再按真实代码实现。
---

<!-- canonical: .claude/skills/frontend-crud-coding；.codex 目录是同步镜像。修改时先改 canonical，再同步镜像。 -->

# 前端编码

先判断页面类型，再读资料。能用 schema 说清的标准页面不要写整页代码；需要代码时先插槽，插槽撑不住才写独立页面。

## 1. 先做选择

| 场景 | 默认做法 | 不要做 |
| --- | --- | --- |
| 标准平铺表格 + 后端标准 `list/get/add/update/remove/export` | `HynCrudSchema<XxxVO>`，写 `src/views/<module>/<resource>/schema.ts` | 生成业务 `index.vue`；重复写六个通用接口 |
| 少量自定义单元格/字段/查看内容 | schema + `cell:` / `field:` / `#detail` 插槽，必要时 wrapper | 为了几个插槽重写整页 |
| 树表、主从、看板、流程、报表、批量导入预览 | `HynTable` / `HynVirtualTable` / `HynVirtualTreeTable` / `HynDialog` 手写 | 硬塞进 `HynCrudPage` |
| 列表不是 `rows + total`，或后端不是标准资源路径 | 先停下确认契约，再按真实接口实现 | 猜接口、套模板 |

已有复杂业务页只做增量修改，不要为了“标准化”整体重写。

## 2. 标准 CRUD 执行顺序

1. 读 `docs/crud/README.md`、`docs/crud/reference.md`、`src/views/system/post/schema.ts`；需要写法示例再看 `docs/crud/cookbook.md`。
2. 确认后端是标准六端点、列表返回 `rows + total`；不满足就停。
3. 只写 `src/views/<module>/<resource>/schema.ts`，声明 `HynCrudSchema<XxxVO>`；API 用 `src/api/resource.ts`，不要新增重复 API。
4. 菜单指向 `component = crud/index`，`query = {"pageCode":"<code>"}`；补齐中英文 i18n key。
5. 跑 `pnpm verify` 和 `pnpm lint:crud`；改公共组件或大范围再跑 `pnpm build:dev`。

### 最小 schema

```ts
import type { NoticeVO } from '@/api/system/notice/types';
import type { HynCrudSchema } from '@/components/Hyn/types';

const schema: HynCrudSchema<NoticeVO> = {
  code: 'system_notice',
  title: 'app.systemNotice.listTitle',
  resource: 'system/notice',
  rowKey: 'noticeId',
  selection: true,
  search: [
    { prop: 'noticeTitle', label: 'app.systemNotice.field.noticeTitle' },
    { prop: 'status', label: 'app.systemNotice.field.status', type: 'select', dict: 'sys_normal_disable' }
  ],
  columns: [
    { prop: 'noticeTitle', label: 'app.systemNotice.field.noticeTitle', minWidth: 220 },
    { prop: 'status', label: 'app.systemNotice.field.status', dict: 'sys_normal_disable', width: 100 },
    { prop: 'createTime', label: 'app.systemNotice.field.createTime', type: 'date', width: 180 }
  ],
  form: {
    fields: [
      { prop: 'noticeTitle', label: 'app.systemNotice.field.noticeTitle', type: 'input', required: true },
      { prop: 'status', label: 'app.systemNotice.field.status', type: 'radio', dict: 'sys_normal_disable' }
    ]
  },
  rowActions: [{ key: 'edit' }, { key: 'delete' }, { key: 'detail' }]
};

export default schema;
```

### 反例

```text
不要为标准 CRUD 生成 src/views/system/notice/index.vue
不要复制 list/get/add/update/remove/export
不要把 detail 放进 toolbar；detail 只能放 rowActions
不要在 select/radio/checkbox 同时写 dict 和 options
不要给高级控件写和字段 type 不一致的 config.type
```

## 3. 非标准页面

- HYN 表格、弹窗、树表、实体选择：先读 `references/hyn-components.md`，再读 `src/components/Hyn/...` 和附近真实页面。
- 页面壳、API/types、hooks、字典、权限、下载、验证：读 `references/frontend.md`。
- 非标准页面可用 `gen/api.ts.vm`、`gen/types.ts.vm`、`gen/index.vue.vm`、`gen/index-tree.vue.vm` 做骨架，但必须按真实页面改写。
- 后端契约不明确时先问或读 Swagger/OpenAPI；不要猜字段、权限或路径。
- 新增/修改公共类型或导出符号前读 `references/commenting.md`。
- 需要完整正例或例外页示例时读 `references/examples.md`；官方 6.X 框架细节按 `references/official-plus-ui-docs.md` 的触发条件再读。

## 4. 交付检查

- 标准 CRUD 只新增 `schema.ts`，没有业务 `index.vue` 和重复通用 API。
- `code` 等于目录路径（`system/post` → `system_post`），菜单 pageCode 一致。
- `rowKey`、搜索、列、表单、查看字段的 `prop` 都来自 VO。
- 选择类字段 `dict` / `options` 二选一；高级控件 `config.type` 与字段 `type` 一致。
- `detail` 只在 `rowActions`；自定义动作有 handlers 或 wrapper `@action`。
- 插槽前缀：`cell:`、`field:`；字典列不要再写 `slot`。
- 运行并报告 `pnpm verify`、`pnpm lint:crud`；未验证说明原因。

## 5. 参考文件

- `docs/crud/`：CRUD 边界、schema 字段、写法示例。
- `references/frontend.md`：API/types/页面壳/hooks/字典/权限。
- `references/hyn-components.md`：HYN 组件选型、HynTable/HynForm/HynDialog/虚拟表/树表。
- `references/examples.md`：正例和例外页示例。
- `references/commenting.md`：公共注释规范。
- `references/official-plus-ui-docs.md`：官方 6.X 文档镜像入口。
