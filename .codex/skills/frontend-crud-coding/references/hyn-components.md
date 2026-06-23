# HYN 组件 AI 编码规则

本文是 `$frontend-crud-coding` 命中公司级表格、弹窗、树表、实体选择或 HYN 组件封装任务时加载的决策矩阵。

## 选型矩阵

| 场景 | 默认选择 | 禁止或谨慎事项 |
| --- | --- | --- |
| 普通分页 CRUD、标准单表、生成器新页面 | `HynTable` + `HynDialog` | 不再新增裸 `el-table` 主表或裸 `el-dialog` 表单弹窗 |
| 用户、角色、日志、审计、授权弹窗等可能超过几百行的平铺列表 | `HynVirtualTable` | 不把虚拟表当普通表格万能替代品 |
| 返回数组且有 `id/parentId`、`treeCode/treeParentCode`、`children` 等树关系 | `HynVirtualTreeTable` + `useHynVirtualTreeTable` | 不生成 `el-table tree-props + default-expand-all` |
| Swagger 同时有 `hasChildren`、`leaf`、`childCount`、`childrenCount`、`isParent` 和按父节点查询接口 | `useHynVirtualTreeTable.lazy` | 不静默吞掉懒加载失败 |
| 用户、角色、岗位、部门、应用、租户、接口权限、负责人等实体多选、远程搜索、分页回显 | `HynRemoteSelect` 或 `HynEntityPicker` | 不新增普通 `el-select multiple` 堆满标签 |
| 部门、组织、区域、分类、菜单、权限等树选择 | 已有 HYN 树选择组件优先；没有成品时评估基于 `HynVirtualTreeTable` 沉淀 | 只有小型、稳定、非多选、无远程回显需求时才暂用 `el-tree-select` |
| 普通按钮、输入框、卡片、视觉容器 | 继续用 Element Plus 和现有样式壳 | 不创建 `HynButton`、`HynInput`、普通 `HynFormItem` |

## HynTable 生成规则

- 普通业务页只声明 `rows`、`columns`、`rowKey`、slot、选择事件和分页。
- `HynTableColumn` 使用 `label/prop/type/width/minWidth/slot/tooltip/formatter/sortable/sortOrders/actions`，不要再堆 `el-table-column`。
- 文本列默认开启溢出省略和 tooltip；时间列默认用 `type: 'date'` 或稳定宽度，不能出现截断后无 tooltip。
- 标准操作列优先使用 `columns.actions` 或 `actions` prop，权限写在 `permissions` 数组，由 HYN 内部使用 `checkPermi` 判断。
- 字典、状态开关、图片、复杂组合列使用 slot；slot 如果单行省略，必须显式 `tooltip: true` 或自行保证 tooltip。
- 选择状态用 `v-model:selected-row-keys` 和 `@selection-change`，再同步到 `useTableSelection`，不要直接复用 `el-table` 的 selection 数组事件。
- 后端排序列表继续使用 `:default-sort`、列级 `sortable: 'custom'`、`sortOrders` 和 `@sort-change`，并复用 `useTableSortQuery`；迁移时不能丢掉重置后恢复默认排序的行为。
- 需要固定最大高度的内联编辑表或弹窗表格使用 `maxHeight`，不要因为迁移成 `HynTable` 改变原页面滚动边界。

## HynDialog 生成规则

- 普通新增、编辑弹窗使用 `HynDialog + fields` 配置化表单，不在页面里手写 `el-form/el-row/el-col/el-form-item` 布局。
- 页面声明 `model`、`fields`、`rules`，字段类型使用 `HynDialogField<Form>`，不要用 `any` 或巨大的 `componentProps` 兜底。
- 提交按钮 loading 同时传 `formLoading` 和 `confirmLoading`；提交动作走 `@submit`，因为 `HynDialog` 内部已经先执行 `validate()`。
- 关闭后需要重置表单时用 `@closed="reset"` 或现有页面清理函数；页面通过弹窗 ref 暴露的 `resetFields/clearValidate/scrollToField/getFormRef` 兼容少量复杂逻辑。
- 输入、选择、数字、日期、树选择、远程实体选择、图标、富文本、图片/文件上传等普通字段通过 `type` 渲染；`textarea/editor/imageUpload/fileUpload/treeSelect` 默认整行。
- label 提示用字段 `tooltip`，不要在页面写 `QuestionFilled` label slot。
- 宽预览、日志详情、导入、权限树、代码预览等非标准表单可以继续用 slot 模式；这类内容应抽成业务子组件，不覆盖 `.hyn-dialog`、`.hyn-table`、`.data-table`。
- 复杂实体选择继续用 `HynRemoteSelect` 或 `HynEntityPicker`；用户、角色、岗位等远程多选在表单内优先用 `remoteSelect` field。
- 页面不得新增 `.dialog-form`、`.dialog-grid-form`、`.permission-dialog-form`，也不得写影响 HYN 全局组件的 `:deep(.el-form-item)`、`:deep(.el-input-number)`、`:deep(.el-table...)` 覆盖。

## HynVirtualTable 生成规则

- 只用于客户可感知的大数据平铺列表、选择器弹窗、日志审计页。
- 业务页声明 `rows`、`columns`、`rowKey`、slot 和选择事件。
- 操作列复用 `columns.actions`，权限写在 `permissions` 数组。
- 列宽优先用 `width`、`minWidth`、`actionCount` 表达，不在业务页手写按钮样式。
- 不把排序、合并单元格、复杂原生 table 能力强塞进虚拟表。

## HynVirtualTreeTable 生成规则

- 树表 `Query` 通常不继承 `PageQuery`，列表 API 通常返回 `AxiosPromise<XxxVO[]>`。
- `getRowKey` 和 `getParentKey` 必须映射稳定字段；懒加载子节点必须能通过 `getParentKey` 归到父节点。
- 展开按钮默认语义是“展开一级/收起全部”，不要默认深度展开几千节点。
- 全量模式只减少 DOM 渲染压力，不减少接口传输体和前端内存。
- 懒加载失败要保留行内错误状态并继续抛出异常，不能隐藏后端问题。

## 实体选择生成规则

- 用户表单岗位和角色选择以 `src/views/system/user/index.vue` 为准，使用 `HynRemoteSelect` + `postEntityAdapter` / `roleEntityAdapter`。
- `HynRemoteSelect` 依赖 `adapter.fetchPage` 和 `adapter.fetchByKeys`，`fetchByKeys` 是已选 key 稳定回显的必需能力。
- 角色授权用户等弹窗式跨页选择优先使用 `HynEntityPicker`，参考 `src/views/system/role/selectUser.vue`。
- `UserSelect`、`RoleSelect` 已迁移到 `HynVirtualTable`，可兼容保留；确认无外部 API 使用前不要直接删除。
- 选择弹窗默认中等宽度，例如 `min(800px, calc(100vw - 32px))`；只有树选择、双栏布局或字段很多时由调用方显式放宽。
- 已选项默认通过复选框、统计文案和确认按钮表达；跨页可移除标签必须由显式 prop 打开。

## 视觉契约

- `HynTable`、`HynVirtualTable`、`HynVirtualTreeTable` 必须共享 `data-table` 视觉协议：字体、行高、表头、hover、current row、checkbox、空态、loading、边框和圆角一致。
- 操作列按钮必须复用 `HynTableActionCell`，不要在业务页手写按钮宽高、hover、focus 或 tooltip。
- 所有被省略的文本必须有 tooltip；未溢出的内容不应无意义弹 tooltip。
- `HynDialog` 必须继承全局 `el-dialog` 视觉：header、body、footer、关闭按钮、最大高度和滚动区域一致；配置化表单的字段网格、label、tooltip、控件宽度、数字输入框边框和错误滚动只能在 HYN 层维护。
- `HynEntityPicker` 必须复用 `search-panel`、`table-panel`、`query-form`、`selector-card`、`selector-table` 和 `@/assets/styles/components/selector-dialog`。

## 新增 HYN 组件要求

- 只有命中普通 CRUD 标准化、客户可感知性能、复杂交互稳定性或 AI 生成一致性时，才新增全局 HYN 组件。
- 新组件必须提供严格类型的 props、emits、slots、expose；复杂数据结构要定义专用类型。
- 必须同步新增系统内文档页：`src/views/component/hyn/docs/pages/*.vue`，并维护 `src/views/component/hyn/docs/catalog.ts`。
- 必须在本文或 `examples.md` 增加一个 AI 可直接照抄的真实用例，并说明不适用场景。
- 必须写清验证方式：至少包含类型检查；涉及 UI 的组件还要用本地浏览器或 Playwright 截图/DOM 自查关键状态。

## 事实依据

- OpenAI Codex AGENTS.md 文档：根部规则应承载项目约束，细节通过项目文件分层维护。https://developers.openai.com/codex/guides/agents-md
- Vue 性能指南：大列表应使用虚拟化，减少大量 DOM 节点带来的渲染压力。https://vuejs.org/guide/best-practices/performance.html
- web.dev 虚拟列表说明：虚拟化只渲染当前可见窗口附近的列表项。https://web.dev/articles/virtualize-long-lists-react-window
- TanStack Virtual：headless 虚拟化适合把性能内核和项目 UI 解耦。https://tanstack.com/virtual/latest/docs/introduction
- Element Plus Select V2 / Tree V2 / Table V2：官方也提供虚拟化方向，但本项目只把它们作为比较和评估依据。https://element-plus.org/en-US/component/select-v2.html
- Diátaxis：教程、How-to、Reference、Explanation 应分层，避免把不同目的的文档堆在一起。https://docs.divio.com/documentation-system/
- Vite `import.meta.glob` 与 Vue Router lazy loading：适合当前 HYN 文档页按约定收集和懒加载。https://vite.dev/guide/features.html#glob-import
