# HYN 组件 AI 编码规则

本文是 `$frontend-crud-coding` 在命中高性能表格、树表、实体选择、HYN 组件封装任务时加载的决策矩阵。日常小数据 CRUD 不需要加载本文。

## 选型矩阵

| 场景 | 默认选择 | 禁止或谨慎事项 |
| --- | --- | --- |
| 小数据标准 CRUD、稳定历史页 | Element Plus `el-table` | 不为了统一外观强行替换成 HYN |
| 用户、角色、日志、审计、授权弹窗等可能超过几百行的平铺列表 | `HynTable` | 不堆大量 `el-table-column` 和手写操作按钮 |
| 返回数组且有 `id/parentId`、`treeCode/treeParentCode`、`children` 等树关系 | `HynVirtualTreeTable` + `useHynVirtualTreeTable` | 不生成 `el-table tree-props + default-expand-all` |
| Swagger 同时有 `hasChildren`、`leaf`、`childCount`、`childrenCount`、`isParent` 和按父节点查询接口 | `useHynVirtualTreeTable.lazy` | 不静默吞掉懒加载失败 |
| 用户、角色、岗位、部门、应用、租户、接口权限、负责人等实体多选、远程搜索、分页回显 | `HynRemoteSelect` 或 `HynEntityPicker` | 不新增普通 `el-select multiple` 堆满标签 |
| 部门、组织、区域、分类、菜单、权限等树选择 | 已有 HYN 树选择组件优先；没有成品时评估基于 `HynVirtualTreeTable` 沉淀 | 只有小型、稳定、非多选、无远程回显需求时才暂用 `el-tree-select` |
| 普通按钮、输入框、卡片、视觉容器 | 继续用 Element Plus 和现有样式壳 | 不创建 `HynButton`、`HynInput`、普通 `HynFormItem` |

## HynTable 生成规则

- 业务页只声明 `rows`、`columns`、`rowKey`、slot 和选择事件。
- 标准操作列优先使用 `columns.actions`，权限写在 `permissions` 数组里，由 HYN 内部使用 `checkPermi` 判断。
- 复杂组合操作、下拉菜单、二次确认前置内容或整块自定义交互，才使用 `slot: 'action'`。
- 列宽优先通过 `width`、`minWidth`、`actionCount` 表达，不在业务页重复写 HYN 内部按钮样式。

## HynVirtualTreeTable 生成规则

- 树表 `Query` 通常不继承 `PageQuery`，列表 API 通常返回 `AxiosPromise<XxxVO[]>`。
- `getRowKey` 和 `getParentKey` 必须映射稳定字段；懒加载子节点必须能通过 `getParentKey` 归到父节点。
- 展开按钮默认语义是“展开一级/收起全部”，不要默认深度展开几千节点。
- 全量模式只减少 DOM 渲染压力，不减少接口传输体和前端内存；交付说明可提示后端懒加载接口能进一步降成本。
- 懒加载失败要保留行内错误状态并继续抛出异常，不能隐藏后端问题。

## 实体选择生成规则

- 用户表单岗位和角色选择以 `src/views/system/user/index.vue` 为准，使用 `HynRemoteSelect` + `postEntityAdapter` / `roleEntityAdapter`。
- 角色授权用户等弹窗式跨页选择优先使用 `HynEntityPicker`，参考 `src/views/system/role/selectUser.vue`。
- `UserSelect`、`RoleSelect` 已接入 `HynTable`，可兼容保留；确认无外部 API 使用前不要直接删除。
- 选择弹窗默认中等宽度，例如 `min(800px, calc(100vw - 32px))`；只有树选择、双栏布局或字段很多时由调用方显式放宽。
- 已选项默认通过复选框、统计文案和确认按钮表达；跨页可移除标签必须由显式 prop 打开。
- 封装组件必须复用 `search-panel`、`table-panel`、`query-form`、`selector-card`、`selector-table` 和 `@/assets/styles/components/selector-dialog`，不要硬编码 hover、focus、阴影或选中背景。

## 新增 HYN 组件要求

- 只有命中客户可感知性能、复杂交互稳定性或 AI 生成一致性时，才新增全局 HYN 组件。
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
