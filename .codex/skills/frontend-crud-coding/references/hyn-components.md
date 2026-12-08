# HYN 组件 AI 编码规则

本文是 `$frontend-crud-coding` 命中公司级表格、弹窗、树表、实体选择或 HYN 组件封装任务时加载的决策矩阵。

## 命名空间与导入边界

- HYN 根目录固定为 `src/components/Hyn`，公共组件入口固定为 `src/components/Hyn/HynXxx/index.vue`。不要再新建根级 HYN 组件目录。
- 公共 HYN 组件由 `unplugin-vue-components` 按需自动导入。页面、生成模板和文档示例只写 `<hyn-crud-page>`、`<hyn-table>`、`<hyn-form>`、`<hyn-dialog>`、`<hyn-cron-expression>`、`<hyn-table-dialog>`、`<hyn-virtual-table>`、`<hyn-virtual-tree-table>`、`<hyn-remote-select>`、`<hyn-entity-picker>`，不要写组件默认 import。
- 公共类型唯一入口是 `@/components/Hyn/types`。页面统一从这里导入 `HynCrudSchema`、`HynCrudColumnConfig`、`HynCrudFormFieldConfig`、`HynCrudDetailField`、`HynTableColumn`、`HynTableKey`、`HynDialogField`、`HynDialogExpose`、`HynFormField`、`HynVirtualTableColumn`、`HynEntityAdapter` 等类型。
- HYN adapter 显式从 `@/components/Hyn/adapters/*` 导入，HYN composable 显式从 `@/components/Hyn/composables/*` 导入，已文档化的 HYN 运行时工具从 `@/components/Hyn/*` 公共入口导入。类型、adapter、业务 API、i18n 不做自动导入。
- `internal/`、`renderers/`、私有子组件和非入口 `.vue` 文件不是公共 API。页面、生成模板、业务组件和文档示例不得直接 import；HYN 内部实现可以用相对路径引用。
- 不保留旧 HYN 路径兼容 barrel。发现根级 HYN 旧路径时，直接迁移到新边界，不新增临时兼容。

## 选型矩阵

| 场景 | 默认选择 | 禁止或谨慎事项 |
| --- | --- | --- |
| 标准平铺 CRUD、后端标准六端点、生成器新页面 | `HynCrudPage` schema | 不再生成业务 `index.vue`，不重复写通用 API |
| 需要自定义整页、树表、主从、看板或复杂插槽 | `HynTable` / `HynVirtualTreeTable` / `HynDialog` | 不要把非标准页硬塞进 `HynCrudPage` |
| 非弹窗普通 label/value 表单、抽屉内普通配置表单 | `HynForm` | 不手写 `el-row/el-col/el-form-item` 表单网格 |
| 用户、角色、日志、审计、授权弹窗等可能超过几百行的平铺列表 | `HynVirtualTable` | 不把虚拟表当普通表格万能替代品 |
| 返回数组且有 `id/parentId`、`treeCode/treeParentCode`、`children` 等树关系 | `HynVirtualTreeTable` + `useHynVirtualTreeTable` | 不生成 `el-table tree-props + default-expand-all` |
| Swagger 同时有 `hasChildren`、`leaf`、`childCount`、`childrenCount`、`isParent` 和按父节点查询接口 | `useHynVirtualTreeTable.lazy` | 不静默吞掉懒加载失败 |
| 用户、角色、岗位、部门、应用、租户、接口权限、负责人等实体多选、远程搜索、分页回显 | `HynRemoteSelect` 或 `HynEntityPicker` | 不新增普通 `el-select multiple` 堆满标签 |
| 部门、组织、区域、分类、菜单、权限等树选择 | 已有 HYN 树选择组件优先；没有成品时评估基于 `HynVirtualTreeTable` 沉淀 | 只有小型、稳定、非多选、无远程回显需求时才暂用 `el-tree-select` |
| 普通按钮、输入框、卡片、视觉容器 | 继续用 Element Plus 和现有样式壳 | 不创建 `HynButton`、`HynInput`、普通 `HynFormItem` |

## HynCrudPage 生成规则

- 标准平铺 CRUD 先读 `docs/crud/README.md`、`docs/crud/reference.md`、`docs/crud/cookbook.md` 和 `src/views/system/post/schema.ts`；页面只写 `src/views/<module>/<resource>/schema.ts`，不生成业务 `index.vue`。
- schema 声明 `HynCrudSchema<XxxVO>`，`code`、`resource`、`rowKey`、`columns` 必须有；`rowKey`、搜索、列、表单和查看字段的 `prop` 由泛型约束到 VO，写错字段名应触发 typecheck。
- `search`、`columns`、`form` 只描述数据；列表、分页、选择、弹窗、提交、删除、导出和权限由渲染器接管，不在页面重复写胶水。
- `select` / `radio` / `checkbox` 的 `dict` 和 `options` 二选一；复杂控件必须给 `config`，且 `config.type` 必须等于字段 `type`。
- 标准动作是 `add` / `edit` / `delete` / `export` / `detail`；`detail` 只能放在 `rowActions`，查看字段默认复用列，`fetch: true` 时详情接口必须返回完整对象。
- 自定义单元格用 `slot: '<name>'` 并接收 `#cell:<name>`；表单 slot 用 `type: 'slot'` 并接收 `#field:<prop>`；整体替换查看内容用 `#detail`。插槽撑不住才写 wrapper 页面。
- 菜单必须指向 `component = crud/index`，`query = {"pageCode":"<code>"}`；不要为每个标准页恢复手写业务 `index.vue`。
- 新增或修改 schema 后运行 `pnpm verify`（含 typecheck、oxlint、scoped i18n 和 `lint:crud`）；不要用假测试或无关改动凑校验。

## HynTable 生成规则

- 普通业务页只声明 `rows`、`columns`、`rowKey`、slot、选择事件和分页。
- `HynTableColumn` 使用 `label/prop/type/width/minWidth/slot/tooltip/formatter/sortable/sortOrders/actions`，不要再堆 `el-table-column`。
- 文本列默认开启溢出省略和 tooltip；时间列默认用 `type: 'date'` 或稳定宽度，不能出现截断后无 tooltip。
- 标准操作列优先使用 `columns.actions` 或 `actions` prop，权限写在 `permissions` 数组，由 HYN 内部使用 `checkPermi` 判断。
- 字典、状态开关、图片、复杂组合列使用 slot；slot 如果单行省略，必须显式 `tooltip: true` 或自行保证 tooltip。
- 选择状态用 `v-model:selected-row-keys` 和 `@selection-change`，再同步到 `useTableSelection`，不要直接复用 `el-table` 的 selection 数组事件。
- 后端排序列表继续使用 `:default-sort`、列级 `sortable: 'custom'`、`sortOrders` 和 `@sort-change`，并复用 `useTableSortQuery`；迁移时不能丢掉重置后恢复默认排序的行为。
- 需要固定最大高度的内联编辑表或弹窗表格使用 `maxHeight`，不要因为迁移成 `HynTable` 改变原页面滚动边界。

## HynForm 生成规则

- 非弹窗普通表单使用 `HynForm + fields`，字段类型优先复用 HynDialog recipes 中的 `input/select/number/radio/checkbox/date/treeSelect/remoteSelect/editor/upload/display/slot`。
- 页面声明 `model`、`fields`、`rules`，非弹窗表单字段类型使用 `HynFormField<Form>`；HynDialog 调用方使用 `HynDialogField<Form>` 表达弹窗字段协议。
- `HynForm` 负责 label 宽度、字段栅格、控件宽度、select 多选 tag、input-number 右侧按钮、错误滚动和移动端单列。
- HynForm 不是 Element Plus 替代品；普通按钮、输入框、表单项、卡片继续直接使用 Element Plus。
- 复杂 slot 内容必须抽成业务子组件，并遵守 HYN 行级样式协议，不在页面 deep 覆盖 `.el-form-item` 或 `.el-input-number`。

## HynDialog 生成规则

- 普通新增、编辑弹窗使用 `HynDialog + fields` 配置化表单，不在页面里手写 `el-form/el-row/el-col/el-form-item` 布局。
- 页面声明 `model`、`fields`、`rules`，字段类型使用 `HynDialogField<Form>`，不要用 `any` 或巨大的 `componentProps` 兜底。
- 提交按钮 loading 同时传 `formLoading` 和 `confirmLoading`；提交动作走 `@submit`，因为 `HynDialog` 内部组合 `HynForm` 并先执行 `validate()`。
- 关闭后需要重置表单时用 `@closed="reset"` 或现有页面清理函数；页面通过弹窗 ref 暴露的 `resetFields/clearValidate/scrollToField/getFormRef` 支持少量复杂逻辑。
- 输入、选择、数字、日期、树选择、远程实体选择、图标、富文本、图片/文件上传等普通字段通过 `type` 渲染；`textarea/editor/imageUpload/fileUpload/treeSelect` 默认整行。
- label 提示用字段 `tooltip`，不要在页面写 `QuestionFilled` label slot。
- 宽预览、日志详情、导入、权限树、代码预览等非标准表单可以继续用 slot 模式；这类内容应抽成业务子组件，不覆盖 `.hyn-dialog`、`.hyn-table`、`.data-table`。
- Cron 可视化配置、规则编辑器、权限树等复杂选项编辑器不能硬塞进 `fields`；它们保留 `HynDialog` 壳，内部抽业务组件，radio label 和输入/选择控件保持清晰分离。
- 复杂实体选择继续用 `HynRemoteSelect` 或 `HynEntityPicker`；用户、角色、岗位等远程多选在表单内优先用 `remoteSelect` field。
- 页面不得新增 `.dialog-form`、`.dialog-grid-form`、`.permission-dialog-form`，也不得写影响 HYN 全局组件的 `:deep(.el-form-item)`、`:deep(.el-input-number)`、`:deep(.el-table...)` 覆盖。

### HynDialog 字段 recipes

普通表单字段必须优先从下面的 type 选择，不要新增页面级表单网格：

```ts
const formFields = computed<HynDialogField<PostForm>[]>(() => [
  { key: 'postName', label: '岗位名称', prop: 'postName', type: 'input', placeholder: '请输入岗位名称', maxlength: 30 },
  { key: 'postSort', label: '显示排序', prop: 'postSort', type: 'number', min: 0, step: 1 },
  {
    key: 'status',
    label: '状态',
    prop: 'status',
    type: 'radio',
    options: sys_normal_disable.value.map(item => ({ label: item.label, value: item.value }))
  },
  { key: 'remark', label: '备注', prop: 'remark', type: 'textarea', rows: 4, maxlength: 200, showWordLimit: true }
]);
```

字段类型选择：

| type | 用途 | 默认边界 |
| --- | --- | --- |
| `input` | 名称、编码、邮箱、手机号、短文本 | 默认一列 |
| `textarea` | 备注、说明、摘要 | 默认整行 |
| `number` | 排序、阈值、数量 | HYN 统一数字框右边框和 controls |
| `select` | 小枚举、字典状态 | 不用于用户、角色、岗位等实体 |
| `radio` | 少量互斥选项 | 2 到 4 个选项优先 |
| `checkbox` | 小集合多选 | 大实体多选改用 remoteSelect |
| `switch` | 是否启用、是否缓存、是否外链 | 可映射字符串值 |
| `date` / `dateRange` | 时间点或时间范围 | 统一 valueFormat |
| `treeSelect` | 小型树选择 | 大树选择需评估 HYN 树选择能力 |
| `remoteSelect` | 用户、角色、岗位等远程实体 | adapter 必须提供 fetchByKeys |
| `iconSelect` | 菜单图标 | 不手写图标弹窗 |
| `editor` | 公告内容、富文本 | 默认整行 |
| `imageUpload` / `fileUpload` | 图片或附件上传 | 导入流程继续 slot |
| `display` | 详情只读字段 | 可用 formatter |
| `slot` | 受控逃生口 | 权限树、复杂内容抽业务子组件 |

## HynVirtualTable 生成规则

- 只用于客户可感知的大数据平铺列表、选择器弹窗、日志审计页。
- 业务页声明 `rows`、`columns`、`rowKey`、slot 和选择事件。
- 默认显示 10 行：不传 `height` 时由 `visibleRowCount` 生成稳定 viewport；弹窗或嵌入容器可显式传 `:visible-row-count="6"`、`:visible-row-count="12"` 或 `height="100%"`。
- 操作列复用 `columns.actions`，权限写在 `permissions` 数组。
- 操作列宽度优先由 `actions.length` 推导；特殊场景用 `width`、`minWidth` 显式表达，不在业务页手写按钮样式。
- 不把排序、合并单元格、复杂原生 table 能力强塞进虚拟表。

## HynVirtualTreeTable 生成规则

- 树表 `Query` 通常不继承 `PageQuery`，列表 API 通常返回 `AxiosPromise<XxxVO[]>`。
- `getRowKey` 和 `getParentKey` 必须映射稳定字段；懒加载子节点必须能通过 `getParentKey` 归到父节点。
- 默认显示 10 行：不传 `height` 时由 `visibleRowCount` 生成稳定 viewport；标准 `.table-panel` 页面仍可由页面壳控制 `height: 100%`。
- 展开按钮默认语义是“展开一级/收起全部”，不要默认深度展开几千节点。
- 全量模式只减少 DOM 渲染压力，不减少接口传输体和前端内存。
- 懒加载失败要保留行内错误状态并继续抛出异常，不能隐藏后端问题。

## 实体选择生成规则

- 用户表单岗位和角色选择以 `src/views/system/user/index.vue` 为准，使用 `HynRemoteSelect` + `postEntityAdapter` / `roleEntityAdapter`。
- `HynRemoteSelect` 依赖 `adapter.fetchPage` 和 `adapter.fetchByKeys`，`fetchByKeys` 是已选 key 稳定回显的必需能力。
- 角色授权用户等弹窗式跨页选择优先使用 `HynEntityPicker`，参考 `src/views/system/role/selectUser.vue`。
- 实体选择统一使用 `HynRemoteSelect` 或 `HynEntityPicker`；需要大列表弹窗时基于 `HynVirtualTable` 组织选择体验。
- 选择弹窗默认中等宽度，例如 `min(800px, calc(100vw - 32px))`；只有树选择、双栏布局或字段很多时由调用方显式放宽。
- 已选项默认通过复选框、统计文案和确认按钮表达；跨页可移除标签必须由显式 prop 打开。

标准 adapter 形状：

```ts
export const roleEntityAdapter: HynEntityAdapter<RoleVO, RoleQuery> = {
  async fetchPage(query) {
    const res = await listRole(query);
    return { total: res.total ?? 0, rows: res.rows ?? [] };
  },
  async fetchByKeys(keys) {
    if (keys.length === 0) {
      return [];
    }
    const res = await listRoleByIds(keys);
    return res.data ?? [];
  },
  getKey: row => row.roleId,
  getLabel: row => row.roleName,
  getDisabled: row => row.status === '1',
  createInitialQuery: () => ({ pageNum: 1, pageSize: 10, roleName: '' })
};
```

## 视觉契约

- `HynTable`、`HynVirtualTable`、`HynVirtualTreeTable` 必须共享 `data-table` 视觉协议：字体、行高、表头、hover、current row、checkbox、空态、loading、边框和圆角一致。
- 操作列按钮必须复用 `HynTableActionCell`，不要在业务页手写按钮宽高、hover、focus 或 tooltip。
- 所有被省略的文本必须有 tooltip；未溢出的内容不应无意义弹 tooltip。
- `HynDialog` 必须继承全局 `el-dialog` 视觉：header、body、footer、关闭按钮、最大高度和滚动区域一致；配置化表单的字段网格、label、tooltip、控件宽度、select 多选 tag、数字输入框右侧按钮和错误滚动只能在 `HynForm` 层维护。
- `HynEntityPicker` 必须复用 `search-panel`、`table-panel`、`query-form`、`selector-card`、`selector-table` 和 `@/assets/styles/components/selector-dialog`。

## 新增 HYN 组件要求

- 只有命中普通 CRUD 标准化、客户可感知性能、复杂交互稳定性或 AI 生成一致性时，才新增全局 HYN 组件。
- 新公共组件必须放在 `src/components/Hyn/HynXxx/index.vue`，公共类型通过 `src/components/Hyn/types.ts` 导出，并确认 `vite/plugins/components.ts` 的 HYN globs 只覆盖公共入口。
- 新组件必须提供严格类型的 props、emits、slots、expose；复杂数据结构要定义专用类型。
- 必须同步维护独立文档仓库 `hyn-doc` 的 `apps/docs/src/docs/pages/*.vue` 和 `apps/docs/src/docs/catalog.ts`；plus-ui 的 CRUD 文档在 `docs/crud/`，公共组件边界在 `HYN_COMPONENT_SYSTEM.md`。
- 必须在本文或 `examples.md` 增加一个 AI 可直接照抄的真实用例，并说明不适用场景。
- 必须写清验证方式：至少包含类型检查；涉及 UI 的组件还要用本地浏览器或 Playwright 截图/DOM 自查关键状态。

### HYN 组件文档维护要求

- 组件文档页不是 demo 陈列，必须能让人和 AI 独立完成后续开发；至少包含适用边界、字段配置或 props/emits/slots/expose、关键代码、内部关键组件或函数职责、AI 可复制示例、Do/Don’t、视觉协议和验证方式。
- 私有子组件不需要进入 catalog，但必须在所属组件文档页说明职责和禁用边界，避免 AI 误把私有实现当成业务页可直接引用的公共组件。
- 字段配置说明必须来自真实 TypeScript 类型；新增 prop、删除 prop、改默认行为时同步改文档，不允许保留过期示例。
- 文档只记录当前事实和规则，不写“本次新增”“之前问题”这类历史流水账。
- 新增或调整全局 HYN 组件时，`HYN_COMPONENT_SYSTEM.md`、本文、本地组件文档页三处都要同步；缺任一处视为未完成。

## 本地文档隔离

- CRUD 文档在 `docs/crud/`；独立组件文档站是 `hyn-doc` 仓库（`apps/docs/src/docs/pages/*.vue` + `catalog.ts`）；`HYN_COMPONENT_SYSTEM.md` 和本文维护 plus-ui 的公共边界。
- plus-ui 不再维护本地 `/component/hyn` 文档路由；新增公共组件时同步 hyn-doc 文档页，不在生产页面静态 import 文档。

## 事实依据

- Vue 组件注册文档明确提醒：全局注册会阻止构建系统移除未使用组件，并让大型项目依赖关系不清；局部注册依赖更显式，也更利于 tree-shaking。https://vuejs.org/guide/components/registration.html
- Vue 性能文档把更小的 bundle、tree-shaking 和 code splitting 列为页面加载优化重点。HYN 自动按需导入的目标是让构建工具只导入真实使用的公共组件入口，不是运行时粗暴全局注册。https://vuejs.org/guide/best-practices/performance.html
- Element Plus 官方快速开始推荐 `unplugin-vue-components` 和 `unplugin-auto-import` 做按需导入，说明自动按需是 Vue 3/Vite 生态主流实践。https://element-plus.org/en-US/guide/quickstart.html
- `unplugin-vue-components` 支持按需组件自动导入，并提供 `dirs`、`globs`、negative globs 控制扫描边界；本项目用 globs 限定 HYN 只暴露公共 `index.vue` 入口。https://github.com/unplugin/unplugin-vue-components
- `unplugin-auto-import` 定位是 on-demand transform、tree-shakable、no global population，适合 Vue API 和 Element Plus service API；HYN 类型、adapter、composable 和公共运行时工具仍保持显式 import。https://github.com/unplugin/unplugin-auto-import
- OpenAI Codex AGENTS.md 文档：根部规则应承载项目约束，细节通过项目文件分层维护。https://developers.openai.com/codex/guides/agents-md
- Vue 性能指南：大列表应使用虚拟化，减少大量 DOM 节点带来的渲染压力。https://vuejs.org/guide/best-practices/performance.html
- web.dev 虚拟列表说明：虚拟化只渲染当前可见窗口附近的列表项。https://web.dev/articles/virtualize-long-lists-react-window
- TanStack Virtual：headless 虚拟化适合把性能内核和项目 UI 解耦。https://tanstack.com/virtual/latest/docs/introduction
- Element Plus Select V2 / Tree V2 / Table V2：官方也提供虚拟化方向，但本项目只把它们作为比较和评估依据。https://element-plus.org/en-US/component/select-v2.html
- Diátaxis：教程、How-to、Reference、Explanation 应分层，避免把不同目的的文档堆在一起。https://docs.divio.com/documentation-system/
- Vite `import.meta.glob` 与 Vue Router lazy loading：适合当前 HYN 文档页按约定收集和懒加载。https://vite.dev/guide/features.html#glob-import

## HynCronExpression 生成规则

- Quartz Cron 表达式字段统一使用 `HynForm` 的 `type: 'cron'`，不要在业务页手写 `#cronExpression` slot、`.cron-expression-field` 或独立 Cron 弹窗。
- `HynFormCronField<TModel>` 只额外支持 `placeholder` 和 `buttonText`；布局使用 HynForm 基础字段的 `span`、`contentLayout`、`disabled`、`rules`。
- `HynCronExpression` 表单内只负责表达式输入和打开生成器；`HynCronExpressionDialog`、可视化编辑器、`croner` 和 `cronstrue` 必须保持独立 chunk，并允许 Cron 字段挂载后空闲预加载以降低点击等待。
- Cron 可视化编辑器不是普通 label/value 表单，内部不要再嵌套 `HynForm`；用固定 radio 列、内容列和稳定控件宽度的行级协议。
- Cron 行级协议固定为 `radio 24px / 选项标题 156px / 参数区 minmax(0, 1fr)`；参数区只能放带可见短标签的控件，例如“间隔 5 分钟”“起始日期 1 日”。
- “指定秒/分/时/日期/星期/月/年”必须使用网格 picker，触发器固定宽度并用摘要展示选中数量；不要再使用长 `el-select multiple`。
- 内部组件边界：`CronOptionRow` 管三列行协议，`CronNumberUnit` 管短标签数字参数，`CronValuePicker` 管固定宽度网格多选；这些都是 `HynCronExpression` 私有实现，业务页不得直接引用。
- 提交前需要最终校验时，动态导入 `@/components/Hyn/cron` 的 `getQuartzCronSummary`，并把规范化后的表达式写回表单。
