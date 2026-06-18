# HYN 公司级高性能组件体系

本文档是本项目新增或迁移公司级组件时的选型约束。目标不是抛弃 Element Plus，而是在客户可感知性能、统一体验、AI 生成稳定性这三件事上建立明确规则。

## 命名规范

- 公司级组件统一使用 `Hyn` 作为 Vue 组件名前缀，模板标签统一使用 `hyn-` 前缀。
- 普通高性能表格：`HynTable`，模板标签 `<hyn-table>`。
- 高性能虚拟树表：`HynVirtualTreeTable`，模板标签 `<hyn-virtual-tree-table>`。
- 树表状态管理 hook：`useHynVirtualTreeTable`。
- 类型命名跟随组件名，例如 `HynTableColumn`、`HynTableSelectionChange`、`HynVirtualTreeTableColumn`、`HynVirtualTreeTableRow`。

## 什么时候使用 HYN 表格

- 接口返回大量数组、几千行数据、长列表选择器、日志、审计、用户、角色等页面，优先使用 `<hyn-table>`。
- 返回数组且包含 `id/parentId`、`treeCode/treeParentCode`、`children` 等树关系字段时，优先使用 `<hyn-virtual-tree-table>`。
- 部门、组织、区域、分类、权限、目录、机构等可能增长到几百或几千节点的树表，必须优先使用 HYN 虚拟树表。
- 小数据量 CRUD、复杂 Element Plus 表格特性依赖、历史稳定页面，可以继续使用 Element Plus Table。

## 为什么 HYN 表格性能更强

HYN 表格的核心是虚拟化：页面只渲染视口附近几十行 DOM，而不是把几千行一次性交给浏览器布局、绘制和事件系统。部门树展开 5000 个可见节点时，真实 DOM 行数仍保持在视口行数加 overscan 附近。

这类设计来自成熟前端性能共识：

- Vue 官方性能指南建议对大列表使用虚拟化，避免大量 DOM 节点造成渲染压力。
- TanStack Virtual 是 headless virtualization 工具，只负责高性能测量和滚动窗口，UI 与样式完全由项目掌控。
- TanStack Table 是 headless table 方案，适合未来在 HYN 组件内做列模型、排序、筛选、列配置等高级能力。
- Element Plus Table V2 适合虚拟表格探索，但官方仍标注 beta；客户系统核心路径不默认押注 beta 组件。

参考资料：

- Vue Performance: https://vuejs.org/guide/best-practices/performance.html
- TanStack Virtual: https://tanstack.com/virtual/latest/docs/introduction
- TanStack Table: https://tanstack.com/table/latest/docs/introduction
- Element Plus Table V2: https://element-plus.org/en-US/component/table-v2.html

## HynTable 相比 Element Plus Table 的优势

- 渲染成本稳定：行数增长不会线性增加 DOM 数量。
- 离场更轻：菜单切换时不需要销毁大量行、tooltip、按钮和固定列 DOM。
- 样式完全受控：可以统一公司表格高度、内部滚动、sticky 操作列、骨架屏和暗色模式。
- AI 更容易生成：业务页只声明列、rowKey、slot 和事件，不再堆大量 `el-table-column`。
- 可扩展成平台组件：后续可以在 HYN 内统一列配置、列显隐、服务端排序、虚拟选择、性能预算。

## 高性能的代价和边界

- 虚拟化不减少接口传输体，也不减少完整数据在前端内存中的占用。
- 浏览器原生全文查找只能查到当前渲染的行，不会查到未渲染的虚拟行。
- 动态行高、复杂合并单元格、打印、复制整表、复杂拖拽列等能力需要在 HYN 内单独设计。
- 几万级或更大数据量必须推动后端分页、懒加载、按节点加载或服务端搜索，前端虚拟化不能替代数据治理。

## 后续技术引入规则

- Reka UI：当弹窗、Popover、Dropdown、Tabs、Tooltip、Command Menu 需要更强可访问性和统一设计 token 时引入，封装为 `HynDialog`、`HynPopover`、`HynTabs` 等，不直接暴露第三方组件给业务页。
- FormKit：当 Swagger/OpenAPI 生成复杂 schema 表单成为主线需求时评估，适合 AI 生成和动态表单。
- VeeValidate + Zod：当表单需要强类型校验、跨页面复用 schema、与接口类型联动时评估，适合轻量但严格的表单体系。
- TanStack Table：当 `HynTable` 需要排序、筛选、列显隐、列 pinning、列顺序、服务端 row model 等能力时，在 HYN 内引入，不要求业务页直接使用。
- AG Grid：只有出现 Excel 级复杂表格需求，如分组、透视、复杂筛选、服务端行模型，再评估授权和成本；不默认引入 Enterprise 能力。

## AI 生成规则

- 任何新页面若命中大数据表格或树表语义，优先生成 HYN 组件。
- 禁止为大树继续生成 `el-table tree-props + default-expand-all`。
- 业务页不应手写树索引、展开状态、可见行扁平化算法，应使用 `useHynVirtualTreeTable`。
- HYN 组件的变更必须同步更新本文件、系统内组件文档页、`frontend-crud-coding` skill、`gen` 模板和真实参考页面。
