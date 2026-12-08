# 前端约定

## 优先参考的代码来源

- 当前目标目录下最近似页面、API、types。
- 适配 RuoYi.Net 后端时，先读 `ruoyi-net-api-contract.md`；如果需要后端细节，以 Swagger/OpenAPI 或用户提供的接口说明为准，不假设存在本地后端源码。
- 标准平铺 CRUD：`docs/crud/README.md`、`docs/crud/reference.md`、`docs/crud/cookbook.md`、`src/views/system/post/schema.ts`；post 已无业务 `index.vue`。
- HYN 公司级组件：先读 `hyn-components.md`，再看 `src/views/system/dept/index.vue`、`src/views/system/user/index.vue`、`src/views/system/role/selectUser.vue`、`src/components/Hyn/HynCrudPage`、`src/components/Hyn/HynTable`、`src/components/Hyn/HynForm`、`src/components/Hyn/HynDialog`、`src/components/Hyn/HynCronExpression`、`src/components/Hyn/HynVirtualTable`、`src/components/Hyn/HynVirtualTreeTable`、`src/components/Hyn/HynEntityPicker`、`src/components/Hyn/HynRemoteSelect`。
- 小型树表：`src/views/system/menu/index.vue`。
- 复杂系统页：`src/views/system/user/index.vue`、`src/views/system/role/index.vue`、`src/views/system/config/index.vue`。
- 工具页：`src/views/tool/gen/*`、`src/api/tool/gen/*`。
- 监控页：`src/views/monitor/*`、`src/api/monitor/*`。
- 公共 hooks：`src/hooks/async/useLoading.ts`、`src/hooks/dialog/*`、`src/hooks/form/*`、`src/hooks/table/*`、`src/hooks/tree/*`。
- 项目内 generator 模板：
  `gen/api.ts.vm`
  `gen/types.ts.vm`
  `gen/index.vue.vm`
  `gen/index-tree.vue.vm`

## 基础栈与格式

- 技术栈是 Vue 3 + TypeScript + Element Plus + Vite + Pinia。
- 包管理按仓库现状使用 pnpm。
- `.editorconfig` 要求 UTF-8、LF、2 空格缩进。
- 当前仓库没有 `.prettierrc`；格式化使用 `pnpm run fmt`，lint 使用 `pnpm lint`。
- 不要在一个页面里混入与仓库不一致的格式和写法。

## API 文件规则

- 标准 API 文件放在 `src/api/<module>/<business>/index.ts`，同目录维护 `types.ts`。
- import 顺序优先跟随附近文件，标准生成页常见形式：
  `import type { XxxForm, XxxQuery, XxxVO } from '@/api/<module>/<business>/types';`
  `import type { PageResult } from '@/api/types';`
  `import type { AxiosPromise } from '@/utils/api-types';`
  `import request from '@/utils/request';`
- 不要从 `axios` 引入 `AxiosPromise`。
- 列表分页接口通常返回 `AxiosPromise<PageResult<XxxVO>>`。
- 树表列表接口通常返回 `AxiosPromise<XxxVO[]>`。
- 标准平铺 CRUD 默认使用 `HynCrudPage` schema，不生成业务 `index.vue`；只有需要自定义整页、树表、主从或复杂插槽时才用 `HynTable` + `HynDialog` 手写页面。高数据量平铺表、树表、实体选择和 HYN 组件封装先读 `hyn-components.md`。
- 详情接口返回 `AxiosPromise<XxxVO>`；复杂详情返回单独的 `InfoVO`。
- 标准函数命名：
  `listXxx` -> `GET /<module>/<business>/list`
  `getXxx` -> `GET /<module>/<business>/{id}`
  `addXxx` -> `POST /<module>/<business>`
  `updateXxx` -> `PUT /<module>/<business>`
  `delXxx` -> `DELETE /<module>/<business>/{id or ids}`
  `changeXxxStatus` -> `PUT /<module>/<business>/changeStatus`
- query string 用 `params`，请求体用 `data`。
- 加密、防重复提交等 headers 直接写在请求配置里，例如用户重置密码中的 `isEncrypt`、`repeatSubmit`。
- RuoYi.Net 后端任务以 `ruoyi-net-api-contract.md` 和任务提供的 Swagger/OpenAPI 或接口说明为接口契约；不要默认套用 RuoYi-Vue-Plus 后端的 `/auth/*`、`access_token`、`clientId/grantType`、`isEncrypt`、`optionselect`、多数据源 generator 等约定。
- 当前仓库有些 API 使用 `export const`，有些使用 `export function`；新增标准 CRUD 优先跟随 `gen/api.ts.vm` 和相邻模块。
- 只有相邻模块已有 `export default { ... }` 聚合时才新增默认导出。

## RuoYi.Net 适配规则

- 接到 RuoYi.Net 后端适配、系统管理、监控、工具或代码生成相关任务时，先读 `ruoyi-net-api-contract.md`，再读取任务提供的 Swagger/OpenAPI 或接口说明。
- 日常业务 CRUD 如果接口由公司后端明确提供，以用户给出的接口契约为准；RuoYi.Net 只作为若依后台管理范围的参考。
- 不复制 RuoYi.Net Vue 2 页面进 Plus UI；保留本项目 Vue 3、TypeScript、Element Plus、hooks 和页面壳。
- RuoYi.Net 没有的 Plus-only 接口不要为了维持旧组件而继续调用。优先改成 RuoYi.Net 已存在的详情/列表接口；不在当前后端契约内的 Plus-only 页面、API、路由或登录入口不要作为新功能参考。
- 代码生成页面和 `gen/*.vm` 模板必须保持当前 Plus UI Vue 3/TS/hooks 风格；只把 RuoYi.Net generator 的 endpoint、参数名和响应字段作为后端契约参考。

## 类型文件规则

- 标准类型定义 `VO`、`Form`、`Query`，必要时补 `InfoVO`、`TreeVO`、`ResetPwdForm` 等扩展类型。
- `Form` 通常继承 `BaseEntity`。
- 非树表 `Query` 通常继承 `PageQuery`。
- 树表 `Query` 通常不继承 `PageQuery`。
- ID 字段通常使用 `string | number`，批量删除参数使用 `string | number | Array<string | number>`。
- Java 数值类型映射为 `number`，Boolean 映射为 `boolean`，日期/文本默认 `string`。
- 日期范围查询使用 `params?: Record<string, unknown>`。不要在新代码或新模板中新增 `any`；只有旧组件库、历史全局类型或第三方回调无法合理收窄时才保留既有 `any`。
- 列表对象、表单对象、查询对象职责分开；字段不一致时不要强行复用一个接口。
- 能明确写出类型时不要用 `any`；组件库、字典或历史接口确实无法收窄时再保留。

## Vue 页面结构规则

- 页面优先使用 `<script setup name="Xxx" lang="ts">`。
- 标准根节点使用 `class="p-2 app-container <module>-<business>-page"`；已有页面是特殊布局时保持原样。
- 标准平铺 CRUD 用 `HynCrudPage` schema，不写页面壳；以下结构仅用于需要自定义整页、树表或复杂插槽的例外页面。
- 例外页面结构：
  搜索卡片 `search-panel`
  表格卡片 `table-panel`
  工具栏 `toolbar-shell`
  表格 `HynTable` + `data-table`
  `right-toolbar`
  `pagination`
  新增/编辑 `HynDialog + fields`
- 搜索区通过 `useSearchToggle` 控制 `showSearch`，头部点击切换。
- 列表 loading 通过 `useLoading(true)` 和 `withLoading`。
- 选择状态通过 `useTableSelection<XxxVO>(item => item.id)` 返回 `ids`、`single`、`multiple`、`handleSelectionChange`。
- 表单弹窗优先使用 `useFormDialog({ form, formRef, initialFormData })`，返回 `dialog`、`resetForm`、`openDialog`、`showDialog`、`closeDialog`。
- 仅需要简单弹窗状态或一个页面多个弹窗时使用 `useDialogState`。
- 日期范围查询优先使用 `useDateRangeQuery()`；带后端参数名时使用 `useDateRangeQuery('CreateTime')` 等相邻页面模式。
- 查询和表单状态通常放在 `reactive<PageData<Form, Query>>({ form, queryParams, rules })`，再 `toRefs(data)`。

## 页面行为规则

- `getList` 负责设置 loading、调用列表接口、回填列表和 `total`。
- `handleQuery` 先把 `queryParams.value.pageNum = 1`，再调用 `getList()`；树表无分页时只调用 `getList()`。
- `resetQuery` 使用 `useSearchReset`，分页页传 `pageNumKey: 'pageNum'`，需要时传 `pageSizeKey` 和 `resetExtras`。
- `handleAdd` 使用 `openDialog('添加xxx')`；如果有树/联动选项，打开前后按现有页面加载选项。
- `handleUpdate` 先 `reset()`，再按行或 `ids.value[0]` 查详情，`Object.assign(form.value, res.data)`，最后 `showDialog('修改xxx')`。
- `submitForm` 由 `HynDialog` 内部校验通过后触发，业务函数只负责设置 `buttonLoading`、根据主键判断新增或修改，成功后 `modal.msgSuccess('操作成功')`、关闭弹窗、刷新列表。
- `handleDelete` 使用 `modal.confirm(...)` 二次确认，再调用删除接口，成功提示并刷新。
- `handleExport` 使用 `requestDownload('<module>/<business>/export', { ...queryParams.value }, '<business>_<timestamp>.xlsx')`。
- 状态切换失败时要把 switch 值回滚，参考 generator 模板和现有 `system/user`、`system/role`。
- 导入上传使用 `globalHeaders()`、`import.meta.env.VITE_APP_BASE_API`、`ElUpload`，优先参考 `system/user`。

## 字典、权限与公共工具

- 字典使用 `useDict`：
  `const { sys_normal_disable } = toRefs(useDict('sys_normal_disable'));`
- 新增代码默认使用当前项目主流 `v-hasPermi`。
- 如果正在修改的文件已经混用或使用 `v-has-permi`，保持同文件现状，不为统一写法而重排无关代码。
- `el-dropdown-item` 延迟加载导致权限指令不可靠时，使用 `v-if="checkPermi([...])"`，参考 `system/user`。
- 常用工具：
  `modal` from `@/plugins/modal`
  `download as requestDownload` from `@/utils/request`
  `useDict` from `@/utils/dict`
  `checkPermi` from `@/utils/permission`
  `handleTree`、`parseStrEmpty` from `@/utils/ruoyi`

## 组件与样式规则

- 优先复用公共组件：`right-toolbar`、`pagination`、`DictTag` / `dict-tag`、`ImageUpload` / `image-upload`、`ImagePreview` / `image-preview`、`FileUpload` / `file-upload`、`Editor` / `editor`、`TreePanel`。
- HYN 根目录是 `src/components/Hyn`，公共组件入口只允许 `src/components/Hyn/HynXxx/index.vue`。业务页面和生成模板直接使用 `<hyn-table>`、`<hyn-form>`、`<hyn-dialog>`、`<hyn-cron-expression>` 等标签，不写 `import HynTable from ...` 或 `import HynDialog from ...`。
- HYN 公共类型统一从 `@/components/Hyn/types` 导入。页面不得从具体 HYN 组件目录下的 `types.ts` 导入，也不得使用组件值的 `InstanceType` ref 写法；弹窗 ref 使用 `ref<HynDialogExpose>()`。
- HYN adapter 显式从 `@/components/Hyn/adapters/*` 导入，HYN composable 显式从 `@/components/Hyn/composables/*` 导入，已文档化的 HYN 运行时工具从 `@/components/Hyn/*` 公共入口导入。不要把类型、adapter、业务 API、i18n 做自动导入。
- `src/components/Hyn/**/internal`、`renderers`、私有子组件和非入口 `.vue` 文件是 HYN 内部实现，页面、生成模板和文档示例不得直接 import。新增公共 HYN 组件时必须同步 `vite/plugins/components.ts` 自动导入边界、`@/components/Hyn/types` 公共类型出口和本地组件文档。
- HYN 组件文档统一维护在独立仓库 `hyn-doc`（`apps/docs/src/docs/pages/*.vue` + `catalog.ts`）；plus-ui 的 CRUD 文档在 `docs/crud/`，公共组件边界在 `HYN_COMPONENT_SYSTEM.md`，不再依赖本地 `/component/hyn` 路由。
- 普通 `el-input` 和小数据 `el-select` 不是需要移除的老组件；普通新增/编辑弹窗必须优先使用 `HynDialog + fields`，非标准弹窗、搜索区、个人资料和复杂业务子组件仍可按场景使用 Element Plus 表单能力。
- 实体选择、多选回显、远程搜索、跨页选择、可能增长的大树选择，按 `hyn-components.md` 的矩阵选择 `HynRemoteSelect`、`HynEntityPicker` 或树选择方向。
- HYN 替换旧组件时，必须先阅读旧组件和底层 Element Plus/HYN 实现，并用本地浏览器或 Playwright 自查关键视觉状态；性能提升不能以视觉退化为代价。
- 标准页面尽量使用已有页面壳类，不堆大量内联样式。
- 复杂页面需要 scoped SCSS 时优先复用：
  `@use '@/assets/styles/components/page-shell' as pageShell;`
  再按现有 mixin 使用。
- 不要为了单页需求修改全局组件样式。
- 类名保持模块语义：`system-post-page`、`system-dept-page`、`sso-application-page`。

## 树表规则

- 树表列表接口通常返回数组，`Query` 通常不继承 `PageQuery`。
- Swagger/OpenAPI 返回数组且包含 `id`/`parentId`、`treeCode`/`treeParentCode`、`parentId`/`children` 时，默认使用 `HynVirtualTreeTable` / `<hyn-virtual-tree-table>`。
- 部门、组织、区域、分类、目录、权限等可能超过几百节点的树表，必须使用 `HynVirtualTreeTable` 与 `useHynVirtualTreeTable`。
- 懒加载、平铺大表、操作列和树选择细节统一按 `hyn-components.md`。
- 展开按钮默认语义是“展开一级/收起全部”，禁止默认全量深度展开几千节点。
- 只有明确是小型树且需要 Element Plus 内置树表行为时，才允许使用 `el-table tree-props`。
- 表单中上级节点只有在小型稳定树时才允许使用 `el-tree-select`；可能增长的大树选择默认使用或新增 HYN 树选择能力。
- 新增子节点时从当前行回填 `parentId`。
- 删除确认文案优先使用业务名称，而不是批量 ID 文案。

## 与 gen 模板的关系

- `gen` 是当前前端项目内的生成模板，优先于外部后端工程拷贝的模板。
- 新增标准平铺 CRUD 时读 `docs/crud/*` 和 `src/views/system/post/schema.ts`，不再用 `gen/index.vue.vm` 生成整页；`gen` 只保留非标准页面和 API/types 契约参考。
- 新增树表页面时优先读取 `src/views/system/dept/index.vue`、`src/components/Hyn/HynVirtualTreeTable/index.vue`、`src/components/Hyn/composables/useHynVirtualTreeTable.ts`，再按需读取 `gen/index-tree.vue.vm`、`gen/api.ts.vm`、`gen/types.ts.vm`。
- `gen` 模板是标准骨架，不是最终答案；落地时仍要对照目标模块真实页面和公共 hooks。
- 当前前端项目已经把生成页升级为 hooks 版：`useLoading`、`useFormDialog`、`useSearchReset`、`useTableSelection`、`useDateRangeQuery`。
- 新增标准 CRUD 时，先从 `docs/crud/reference.md` 确认字段、搜索、列、表单、动作和权限，再落成 schema；不再回到 `gen` 整页模板。
- 修改已有页面时，不要把现有强业务逻辑替换回 `gen` 的简化逻辑。

## 验证规则

- 只改文档或 skill：运行 skill 基础校验即可。
- 改标准 CRUD schema：先运行 `pnpm verify`（typecheck + oxlint + scoped i18n + lint:crud），再按需要跑 `pnpm build:dev`。
- 改非标准前端 TS/Vue/API/types：优先运行 `pnpm exec vue-tsc --noEmit`。
- 改页面模板、import、权限或较多文件：再运行 `pnpm lint`。
- 改公共 hooks、组件、构建相关或大范围页面：再运行 `pnpm build`。
- 如果验证因为环境、依赖或权限失败，交付时说明失败命令和原因。

## 避免事项

- 不要从 `axios` 引入 `AxiosPromise`。
- 不要绕开 `request` 或 `requestDownload` 自造请求/下载封装。
- 不要跳过 `types.ts`，把类型全写在页面里。
- 不要删除日期范围 `params`、权限指令、导出、导入、树筛选、列显隐等现有能力。
- 不要为了“更整洁”重写复杂页面的大块业务逻辑。
- 不要在新增标准页里使用与仓库不一致的 UI 壳或状态管理方式。
- 不要在标准平铺 CRUD 里生成业务 `index.vue`，也不要为每页重复写通用六端点。
- 不要把树表、主从、看板、复杂插槽硬塞进 `HynCrudPage`；这些页面继续用 `HynTable` / `HynVirtualTreeTable` 手写。
- 不要在岗位、角色、用户、部门、应用等实体多选字段上新增普通 `el-select multiple`；如果确实是固定小枚举，必须能从字典或静态选项确认不是实体关系。
- 不要为可能增长的部门、组织、区域、分类、菜单、权限选择树新增普通 `el-tree-select`；如果暂用，必须在交付说明中写明数据量小、后端无远程/懒加载契约。
