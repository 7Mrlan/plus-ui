---
name: frontend-crud-coding
description: 在当前 plus-ui-new 前端项目中按真实 Vue 3 + TypeScript + Element Plus + oxlint/oxfmt 代码风格生成或修改页面、API、types、hooks 接入和样式壳。标准平铺 CRUD 默认使用 HynCrudPage schema，不再生成业务 index.vue；树表页、系统管理页、监控页、工具页和公司业务页仍按真实代码实现。触发后应先读取适用 references 和 docs/crud，再阅读目标模块真实代码，只有非标准页面才参考项目内 gen 代码生成模板。
---

# 前端编码规范

先对齐当前前端项目里的真实实现，再参考项目内 `gen` 目录下的代码生成模板。不要只套通用 Vue 模板，也不要把 generator 模板原样复制进来而忽略当前项目已经演进出的 hooks、页面壳、类型入口和下载方式。

## 组件选型硬规则

- 标准平铺表格 + 后端标准 `list/get/add/update/remove/export`：必须使用 `HynCrudPage` schema，不再生成业务 `index.vue`。先读 `docs/crud/README.md`、`docs/crud/reference.md`、`docs/crud/cookbook.md` 和 `src/views/system/post/schema.ts`。
- 页面需要树表、主从、看板、流程、报表、批量导入预览，或整页布局不是“搜索 + 表格 + 分页”：不用 `HynCrudPage`；按 `HynTable` / `HynVirtualTable` / `HynVirtualTreeTable` / `HynDialog` 手写。
- 标准 CRUD 的少量自定义单元格、表单控件或查看内容：先用 `cell:` / `field:` / `#detail` 插槽；插槽撑不住才写 wrapper，不要退回手写整页。
- 已有复杂业务页不要为了“标准化”整体重写；只把标准平铺 CRUD 迁到 schema，其他能力保留。
- 新增或修改 HYN 公共组件时，先读 `references/hyn-components.md` 和 `HYN_COMPONENT_SYSTEM.md`，再决定是否真的需要新组件。

## 执行流程

1. 判断任务类型：新增标准 CRUD、树表、已有页面增强、复杂业务页、只补 API/types。
2. 按“文档读取规则”读取必要 reference，不一次性展开所有资料。
3. 阅读目标目录下最近似的真实代码：
   - 标准平铺 CRUD：先读 `docs/crud/README.md`、`docs/crud/reference.md`、`docs/crud/cookbook.md` 和 `src/views/system/post/schema.ts`；post 已经没有业务 `index.vue`。
   - 需要自定义整页、树表、主从、看板或复杂插槽时，再读 `src/views/system/notice/index.vue`、`src/components/Hyn/HynTable/index.vue`、`src/components/Hyn/HynDialog/index.vue`。
   - 高数据量平铺表和树表优先看 `src/components/Hyn/HynVirtualTable/index.vue`、`src/views/system/dept/index.vue`、`src/components/Hyn/HynVirtualTreeTable/index.vue`、`src/components/Hyn/composables/useHynVirtualTreeTable.ts`。
   - 小型菜单类树表可参考 `src/views/system/menu/index.vue`，但不得把 Element 树表作为部门、组织、区域、分类、权限等大树默认方案。
   - 系统复杂页优先看 `src/views/system/user/index.vue`、`system/role`、`system/config`。
   - 工具页优先看 `src/views/tool/gen/*` 和 RuoYi.Net generator 契约。
4. 新增标准页面前，先确认页面类型：
   - 标准平铺 CRUD：只写 `src/views/<module>/<resource>/schema.ts`，不生成业务 `index.vue`；API 由 `src/api/resource.ts` 的通用接口覆盖。
   - 非标准页面：再对照 `gen/api.ts.vm`、`gen/types.ts.vm`、`gen/index.vue.vm`、`gen/index-tree.vue.vm` 和附近真实页面。
5. 标准 CRUD 默认只新增 schema.ts，并确认菜单 `component = crud/index`、`query = {"pageCode":"<code>"}`；只有非标准接口或复杂页面才补 `src/api/<module>/<business>/index.ts`、`types.ts`、`index.vue`。
6. 增强已有页面时只做增量修改，保留原页面的树筛选、导入导出、列显隐、权限、字典、弹窗和路由跳转能力。
7. 修改完成后按影响范围运行验证：标准 CRUD 先跑 `pnpm verify`（typecheck + oxlint + scoped i18n + lint:crud），涉及构建或大范围再跑 `pnpm build:dev`；非 CRUD 页面优先 `pnpm exec vue-tsc --noEmit`，改动页面或导入时再跑 `pnpm lint`。

## 文档读取规则

- 前端 API、types、页面、hooks、样式和验证规则，先读 [references/frontend.md](references/frontend.md)。
- 修改导出符号、公共类型、API 字段、HYN 公共边界或补注释时，读取 [references/commenting.md](references/commenting.md)。
- 不确定任务边界、需要标准用例或提问方式时，再读 [references/examples.md](references/examples.md)。
- 命中高数据量表格、树表、实体选择、HYN 组件封装或 HYN 替换旧组件时，读取 [references/hyn-components.md](references/hyn-components.md)。
- 日常 CRUD 字段、API、types、页面布局调整和常规 hooks 使用，通常只需要 `frontend.md`、附近真实源码和必要的 `gen/*.vm` 模板。
- 只有在 `frontend.md` 与当前源码不足以确定框架细节、用户要求官方/事实依据、或任务会修改/排查共享框架行为时，再读 [references/official-plus-ui-docs.md](references/official-plus-ui-docs.md) 和 `references/plus-ui-docs/6.X/` 下匹配主题的具体文档。
- 官方文档触发场景包括：路由/菜单/页签缓存、权限或角色显隐、请求/下载/加密/重复提交、组件 props/events、字典、参数、图标、异常处理、内容复制，以及共享 hooks/组件/工具的行为边界。
- 常见映射：权限读 `plus-ui-docs/6.X/permissions_use.md`；页签缓存读 `plus-ui-docs/6.X/page_cache.md`；路由读 `plus-ui-docs/6.X/router_use.md`；请求和下载读 `plus-ui-docs/6.X/request_process.md`；组件细节读 `plus-ui-docs/6.X/component_use.md` 与 `plus-ui-docs/6.X/component_doc.md`；列表页和 hooks 的疑难细节读 `plus-ui-docs/6.X/crud_page.md` 与 `plus-ui-docs/6.X/hooks_use.md`。
- reference 只约束实现方式和自检范围；发生冲突时，以当前模块真实代码和实际调用点为准。

## 优先级规则

发生冲突时按下面顺序决策：

1. 目标目录下最近似页面、API、types 的真实实现。
2. 当前项目公共 hooks、组件、工具和样式约定。
3. 项目内 `gen` 代码生成模板。
4. 通用 Vue 3 / Element Plus 习惯。

也就是说：

- 同模块已有页面怎么写，优先怎么写。
- 没有现成页面时，使用项目内 `gen` 模板作为骨架，再改成当前项目风格。
- 复杂模块不能为了“标准 CRUD”退化成裸模板页。

## 仓库通用规则

- 遵循 [`.editorconfig`](../../../.editorconfig)：UTF-8、LF、2 空格缩进；Markdown 例外。
- 当前仓库没有 `.prettierrc`，格式脚本是 `pnpm run fmt` 调用 `oxfmt .`，lint 脚本是 `pnpm lint` 调用 `oxlint src`。
- 页面优先使用 `<script setup name="Xxx" lang="ts">`。
- API 返回类型优先从 `@/utils/api-types` 引入 `AxiosPromise`，分页结果从 `@/api/types` 引入 `PageResult`。
- 请求统一通过 `@/utils/request`，导出下载使用 `import { download as requestDownload } from '@/utils/request';`。
- 标准列表页优先复用 `useLoading`、`useSearchToggle`、`useSearchReset`、`useTableSelection`、`useFormDialog`、`useDateRangeQuery`。
- 页面壳优先使用 `p-2 app-container <module>-<business>-page`、`search-panel`、`toolbar-shell`、`data-table`、`right-toolbar`、`pagination`。
- 新页面不要无故引入另一套状态管理、请求封装、样式体系或权限写法。

## 目录映射规则

通常按下面关系组织代码：

- 后端 `/system/user/*` 对应 `src/api/system/user/*` 与 `src/views/system/user/*`
- 后端 `/monitor/xxx/*` 对应 `src/api/monitor/xxx/*` 与 `src/views/monitor/xxx/*`
- 后端 `/tool/xxx/*` 对应 `src/api/tool/xxx/*` 与 `src/views/tool/xxx/*`
- 公司业务 `/sso/xxx/*` 对应 `src/api/sso/xxx/*` 与 `src/views/sso/xxx/*`，但必须以已确认后端契约为准。

标准新增通常至少包含：

- `src/api/<module>/<business>/index.ts`
- `src/api/<module>/<business>/types.ts`
- `src/views/<module>/<business>/index.vue`

按业务复杂度，可能继续补：

- 导入弹窗
- 详情抽屉或详情页
- 树筛选面板
- 列显隐配置
- 分配/授权子页面
- 自定义 SCSS 样式

## 任务分型

### 1. 标准平铺 CRUD

默认使用 `HynCrudPage` schema，不生成业务 `index.vue`。先读 `docs/crud/README.md`、`docs/crud/reference.md`、`docs/crud/cookbook.md` 和 `src/views/system/post/schema.ts`，在 `src/views/<module>/<resource>/schema.ts` 写 `HynCrudSchema<XxxVO>`，菜单指向 `crud/index` 并传 pageCode。

列表、搜索、分页、新增、编辑、删除、导出、权限由渲染器接管；只有自定义单元格、表单控件或查看内容才用 `cell:` / `field:` / `#detail` 插槽，插槽撑不住才写 wrapper。`src/api/resource.ts` 已提供通用六端点，不要为每页重复写一套 list/get/add/update/remove/export。

### 2. HYN 表格和树表

标准平铺 CRUD 默认使用 `HynCrudPage` schema；只有需要自定义整页、树表、懒加载树或大树选择时才用 `HynTable` / `HynDialog` 手写。命中高数据量平铺表、树表、懒加载树或大树选择时，读取 `references/hyn-components.md`。高数据量实现起点优先看 `src/components/Hyn/HynVirtualTable`、`src/views/system/dept/index.vue`、`src/components/Hyn/HynVirtualTreeTable` 和 `src/components/Hyn/composables/useHynVirtualTreeTable.ts`。

### 3. 实体选择字段

表单字段命中用户、角色、岗位、部门、应用、租户、接口权限、负责人等实体关系，且存在多选、远程搜索、分页回显或跨页选择需求时，读取 `references/hyn-components.md`，优先使用 `HynRemoteSelect` 或 `HynEntityPicker`。普通 `el-dialog`、`el-form`、`el-input` 和小数据字典 `el-select` 不是需要移除的老组件。

### 4. 强业务页面

如果页面包含树筛选、导入导出、更多菜单、状态切换、角色分配、详情抽屉、复杂校验、联动选择或独立路由，优先增量修改现有页面。不要重写成简单 CRUD。

### 5. 未确认后端契约的旧模块

不要新增或恢复旧 Plus 的 workflow、AI、OSS、demo、消息推送、客户端管理、社交绑定等模块。若用户提出相关需求，先要求或读取当前后端契约，再按新的模块边界实现。

### 6. 只补 API 和 types

只维护 `src/api/<module>/<business>/index.ts` 与 `types.ts`，但仍要与后端路由、返回结构、当前模块导入方式和类型入口一致。

## 输出要求

使用本 skill 时，默认期望产出应满足：

- 类型完整，不把页面逻辑大量写成 `any`。
- API 路径、函数名、权限标识与后端接口保持一致。
- 标准平铺 CRUD 只输出 schema.ts，不生成业务 index.vue，也不重复写通用 API。
- 标准页查询、重置、分页、弹窗、提交、删除、导出流程闭环完整。
- 复杂页面保留原有交互能力和业务约束。
- 代码体现当前项目 hooks、页面壳和下载方式，而不是 `gen` 模板裸输出。
- 使用本地官方 6.X 文档时，交付前列出实际读取的本地文档路径；如果没有读取，说明是按 `frontend.md` 与当前源码即可确认的常规改动。
- 交付前说明运行过的验证命令；如果无法验证，说明原因。

## 快速检查清单

- 标准平铺 CRUD 是否只新增了 schema.ts，没有生成业务 index.vue 和重复的通用 API？
- schema 的 `code` 是否等于目录路径（`system/post` → `system_post`），菜单 pageCode 是否一致？
- `rowKey`、搜索、列、表单的 `prop` 是否都来自 VO？
- 选择类字段是否只在 `dict` / `options` 中二选一，高级控件 `config.type` 是否和字段 `type` 一致？
- 是否运行了 `pnpm verify` 和 `pnpm lint:crud`？
- `AxiosPromise` 是否来自 `@/utils/api-types`（非标准页面）。
- `PageResult` 是否来自 `@/api/types`（非标准页面）。
- API `params` 和 `data` 是否与后端方法一致。
- 日期范围是否通过 `useDateRangeQuery` 或附近页面现有方式处理。
- 列表 loading 是否通过 `useLoading` 或原页面方式维护。
- 弹窗是否通过 `useFormDialog` 或原页面方式维护。
- 多选状态是否通过 `useTableSelection` 或原页面方式维护。
- 权限指令是否保持同文件一致，默认使用当前项目主流 `v-hasPermi`。
- 导出是否使用 `requestDownload('<module>/<business>/export', { ...queryParams.value }, '<name>_<time>.xlsx')`（非标准页面）。
- 页面壳是否保留 `search-panel`、`table-panel`、`toolbar-shell`、`data-table`、`right-toolbar`、`pagination`（非标准页面）。

## 推荐提问方式

推荐把请求描述到下面粒度：

- 目标模块和业务名
- 后端接口前缀
- 是新增页面、修改页面，还是只补 API/types
- 是否需要导入、导出、树筛选、树表、状态切换、字典、权限按钮
- 希望参考哪个现有页面

例如：

- 使用 `$frontend-crud-coding` 为 `/system/notice` 补一套标准 CRUD 页面，参考 `gen` 模板、`system/post` 和 `system/notice`。
- 使用 `$frontend-crud-coding` 修改 `system/dept` 树表页，增加后端已确认的字段筛选，保持当前系统管理风格。
