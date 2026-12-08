# HYN 公司级组件体系

本文是 HYN 组件的项目级源头摘要。AI 编码细则放在 `.codex/skills/frontend-crud-coding/references/hyn-components.md`，业务实现仍以真实源码和本地组件文档为准。

> 本文和 HYN 组件文档页都是本地开发资产，已加入 `.gitignore`，生产远端不应携带这些文档文件。

## HYN 命名空间与导入边界

- HYN 根目录固定为 `src/components/Hyn`，使用 `Hyn` 大小写，不使用全大写 `HYN` 目录，避免 Windows/Git 大小写与跨平台路径问题。
- 公共组件入口固定为 `src/components/Hyn/HynXxx/index.vue`。业务页面、生成模板和文档示例只在模板中使用 `<hyn-table>`、`<hyn-form>`、`<hyn-dialog>`、`<hyn-cron-expression>`、`<hyn-tree-select>`、`<hyn-dept-select>`、`<hyn-virtual-table>` 等标签，不写组件默认 import。
- Vite 组件自动按需导入只扫描公共入口：`src/components/Hyn/Hyn*/index.vue`。`internal/`、`renderers/`、私有子组件和非入口 `.vue` 文件不是公共 API，不得被页面或生成模板直接 import。
- 公共 HYN 类型唯一入口是 `@/components/Hyn/types`，用于页面、模板、文档示例和外部业务组件导入 `HynTableColumn`、`HynDialogField`、`HynDialogExpose`、`HynFormField`、`HynVirtualTableColumn`、`HynEntityAdapter` 等公共契约。
- HYN adapter 显式从 `@/components/Hyn/adapters/*` 导入，HYN composable 显式从 `@/components/Hyn/composables/*` 导入，已文档化的 HYN 运行时工具从 `@/components/Hyn/*` 公共入口导入。类型、adapter、composable、运行时工具、i18n 不做自动导入，因为它们表达业务依赖语义。
- `HynForm/renderers` 是表单字段私有渲染层，`HynTable/internal` 是表格私有单元格层；业务页面不得把这些内部实现当成公共组件。
- 不保留旧路径兼容 barrel。新旧公共路径并存会让页面、生成模板和 AI 示例继续扩散错误入口。

## 目标

HYN 组件只服务三类目标：

- 客户可感知的性能提升。
- 复杂交互稳定性提升。
- AI 生成一致性提升。

HYN 不是 Element Plus 的替代品。普通按钮、输入框、表单项、卡片和视觉容器继续使用 Element Plus 与现有样式壳。

## 当前组件

- `HynTable` / `<hyn-table>`：普通分页 CRUD 默认表格，底层使用 Element Plus Table，统一列配置、溢出 tooltip、操作列、选择、后端排序和视觉协议。
- 后端分页的 `HynTable` 以 `selectedRowKeys` 为跨页选择的唯一事实来源；组件每次只回放当前页选择态，不使用 Element Plus 离页缓存行判断表头半选。表头全选只切换当前页的可选行；通过 `rowDisabled` 禁用的行会显示不可操作的 checkbox、不参与全选且会从受控选中主键中剥离；其余已选主键会随分页持续保留，不请求未访问页面。
- `HynCrudPage` / `<hyn-crud-page>`：schema 驱动的整页 CRUD 渲染器，组合 HynTable、HynDialog 和通用 resource 接口，统一搜索、分页、选择、增删改查、查看和导出；标准页面不再需要业务 `.vue`，用法见 `docs/crud/README.md`。
- `HynForm` / `<hyn-form>`：项目标准表单协议，底层使用 Element Plus Form 和现有字段 renderer，统一 label 宽度、字段栅格、控件宽度、select 多选 tag、数字输入框右侧按钮、校验暴露和错误滚动。
- `HynDialog` / `<hyn-dialog>`：普通新增、编辑、详情和确认类弹窗，底层使用 Element Plus Dialog；普通新增/编辑表单通过 `fields` 配置渲染，内部组合 `HynForm`，统一 footer、loading、关闭、定位和弹窗滚动。
- `HynTableDialog` / `<hyn-table-dialog>`：日志、审计、授权、选择器等“筛选 + 批量操作 + 表格 + 分页”弹窗，直接组合 Element Plus Dialog，通过 `filters`、`summary`、`actions`、`table`、`pagination`、`footer` 具名插槽统一表格弹窗布局；后端分页和小页默认接 `HynTable`，前端驻留大列表才接 `HynVirtualTable`。
- `HynVirtualTable` / `<hyn-virtual-table>`：高数据量平铺列表、授权弹窗、日志、审计、用户、角色等可能超过几百行的场景。
- `HynVirtualTreeTable` / `<hyn-virtual-tree-table>`：部门、组织、区域、分类、权限、目录、机构等可能增长到几百或几千节点的树表，支持树列内受控选择。
- `useHynVirtualTreeTable`：树表可见行、展开状态和懒加载状态管理。
- `HynRemoteSelect`：表单内远程实体选择，适合用户、角色、岗位、应用、租户等多选和稳定回显。
- `HynEntityPicker`：弹窗式实体选择，适合授权用户、跨页多选和列表搜索后确认。
- `HynTreeSelect` / `<hyn-tree-select>`：通用树选择字段，表单和弹窗通过 `type: 'treeSelect'` 配置使用；树形模式统一使用 Tree V2，多选下拉内置父子联动模式按钮并支持 `v-model:linkage`，同时支持 `dropdownWidth`、`flatten: true` Select V2 虚拟平铺、本地搜索和受控 loading。
- `HynDeptSelect` / `<hyn-dept-select>`：系统部门树选择字段，表单和弹窗通过 `type: 'deptSelect'` 配置使用；只负责 `/system/user/deptTree` 加载、会话缓存和部门默认配置，树/平铺交互委托给 `HynTreeSelect`。

## 选型规则

- 普通分页 CRUD 默认使用 `HynTable` 和 `HynDialog`，不要在新模板里继续堆裸 `el-table-column` 或裸 `el-dialog`；非弹窗普通表单使用 `HynForm`。
- 列、搜索项和表单字段能被 schema 完整描述的标准 CRUD 页面优先使用 `HynCrudPage`；树表、看板、流程、主从联动和行级条件复杂页面继续手写。
- 大数据平铺表优先使用 `HynVirtualTable`，标准行操作优先写在 `columns.actions`。
- 日志、审计、授权、选择器等列表弹窗使用 `HynTableDialog` 承载筛选、批量操作、表格和分页；普通新增/编辑表单不得迁移到 `HynTableDialog`。
- 虚拟表和虚拟树表默认通过 `visibleRowCount=10` 提供稳定 viewport；父容器没有高度时不要让虚拟表退化成全量 DOM，特殊容器可显式传 `height` 或自定义 `visibleRowCount`。
- `HynTable`、`HynVirtualTable` 和 `HynVirtualTreeTable` 必须共享 `data-table` 视觉协议：字体、行高、hover/current 背景、checkbox、空态、loading 和操作列按钮不能退化；文本默认继承 `hynGlobalConfig.overflowMode`，项目默认值为 `fit`，完整单行显示并允许横向滚动，只有显式 `overflowMode: 'ellipsis'` 才省略并在真实溢出时显示 tooltip，显式 `overflowMode: 'wrap'` 才换行。
- 虚拟树表选择框固定渲染在树主列内、展开按钮右侧；业务页通过 `selectedRowKeys` 受控维护真实选中主键，可见祖先只展示半选态，不新增最左独立选择列。
- 返回数组并包含 `id/parentId`、`treeCode/treeParentCode`、`children` 等树关系字段时，优先使用 `HynVirtualTreeTable`。
- Swagger/OpenAPI 同时提供子节点标记和按父节点查询接口时，优先配置 `useHynVirtualTreeTable.lazy`。
- 用户、角色、岗位、应用、租户、接口权限、负责人等远程实体多选、远程搜索、分页回显或跨页选择，优先使用 `HynRemoteSelect` 或 `HynEntityPicker`；它们依赖 `fetchPage/fetchByKeys` 的分页实体契约，不承载树形数据展示。
- 普通表单里的通用菜单、分类、区域等已加载树字段使用 `HynTreeSelect` 或 HYN 表单字段 `type: 'treeSelect'`；树形多选可在下拉头部切换父子独立或父子联动，开启联动时当前已选父节点立即级联全部后代，关闭时保留真实勾选集合；业务需同步其他提交字段时通过 `onLinkageChange` 写回模型。大树多选且需要消除层级歧义时配置 `flatten: true`，使用 Select V2 虚拟平铺列表和前端本地搜索。
- 普通表单里的系统部门字段使用 `HynDeptSelect` 或 HYN 表单字段 `type: 'deptSelect'`；单选默认写回单个部门主键，多选通过 `multiple: true` 写回主键数组，树形部门下拉可用 `dropdownWidth` 放宽宽度，部门接口和缓存留在业务包装组件，不在页面重复维护 `/system/user/deptTree`。
- 需要远程懒加载、权限树编辑、半选提交或复杂节点操作的树场景不要塞进 `treeSelect`；树表使用 `HynVirtualTreeTable`，复杂权限编辑抽专属业务组件。

## 文档入口

HYN 组件文档使用前端本地隐藏路由，不依赖后端菜单，也不进入生产远端。

- 本地访问入口：`/component/hyn`
- 文档壳：`src/views/component/hyn/layout.vue`
- 文档首页：`src/views/component/hyn/index.vue`
- 文档页目录：`src/views/component/hyn/docs/pages/*.vue`
- 文档元信息：`src/views/component/hyn/docs/catalog.ts`
- 本地路由：`src/router/modules/hyn-component-docs.local.ts`
- 生产路由：`src/router/index.ts` 只保留 dev-only 本地路由扩展点，不静态 import HYN 文档。

新增 HYN 组件时必须同步新增本地组件文档页和 catalog 元信息，但这些文档文件继续保持 gitignore。不要把 HYN 文档配置到后端菜单。

文档信息架构固定为：

- `src/views/component/hyn/index.vue` 是总览页，只保留组件入口、选型矩阵和少量全局原则，不承载完整配置协议、迁移方案或组件 API。
- 全局配置、默认值、覆盖优先级和维护清单统一放在 `/component/hyn/global-config`。
- 多语言归属、后端契约和 i18n 审计规则统一放在 `/component/hyn/i18n-boundary`。
- 具体组件 API、字段 recipes、demo、Do/Don’t 和验收清单放在对应组件页。

## HYN 全局配置

- HYN 公共默认行为集中在 `src/components/Hyn/config.ts`，根组件通过 `provideHynGlobalConfig(hynGlobalConfig)` 注入，不放进 Pinia，也不复用 Element Plus ConfigProvider。
- `HynTextOverflowMode` 的唯一类型源头是 `src/components/Hyn/shared/overflow.ts`；它只限制合法值，不提供运行时默认值。`HynGlobalConfig.overflowMode`、表格列 `overflowMode` 和表单/弹窗 `labelOverflowMode` 都必须复用该类型。
- `hynGlobalConfig.overflowMode` 才是 HYN 溢出策略的运行时默认值来源，当前值为 `fit`；它控制 HYN 表格、虚拟表、虚拟树表、表单 label 和弹窗 label 的默认溢出策略。`overflowMode` 和 `labelOverflowMode` 是局部覆盖参数，不传时继承该全局值。
- `HynDialog.autoWidth` 是配置化表单弹窗的局部布局参数，默认 `true`；`width` 作为期望下限，最终宽度按当前语言 label、控件文本、列间距和 body padding 计算。
- 支持范围固定为 `HynTable`、`HynVirtualTable`、`HynVirtualTreeTable`、`HynForm` 和 `HynDialog`。
- 解析优先级固定为：组件 prop、列配置或 label 显式配置 > `hynGlobalConfig.overflowMode` > `fit`。
- `fit` 表示优先完整单行显示并通过列宽、弹窗宽度或横向滚动承载内容；`ellipsis` 表示仅真实溢出时省略并配套 tooltip；`wrap` 表示调用方明确允许换行。
- 若未来调整三态协议，必须先修改 `HynTextOverflowMode` 类型源头，再由 TypeScript 暴露所有需要同步的组件 prop、列配置、文档示例和验证点；不得在页面或组件里新增脱离该类型的字符串协议。
- 新增 HYN 公共配置时，必须同步维护 HYN 组件文档的独立“全局配置”菜单页、本文和 `.codex/skills/frontend-crud-coding/references/hyn-components.md`。

## 组件文档维护规则

HYN 文档是人类和 AI 的共同开发协议，不是只给页面展示的 demo。新增或调整全局 HYN 组件时，必须同步维护组件文档、本文和 AI reference。

- 组件文档页必须包含：适用边界、字段配置或 props/emits/slots/expose、关键代码、内部关键组件或函数职责、AI 可复制示例、Do/Don’t、视觉协议和验证方式。
- 复杂组件拆出的私有子组件也要写清职责边界；私有组件不一定进入 catalog，但必须能让维护者知道为什么存在、谁能引用、不能被什么场景滥用。
- 字段配置说明必须以真实 TypeScript 类型为准；没有实现的 prop 不写进文档，已废弃的页面写法不得继续作为示例。
- 新增或调整 HYN 全局配置时，必须维护 `/component/hyn/global-config` 独立菜单页，说明配置入口、默认值、作用范围和局部覆盖方式；总览页只保留入口级信息，不承载完整配置协议。
- HYN 文档页和本地 demo 的用户可见文本属于前端固定 UI，使用 `hynDocs.*` 等稳定 key；真实业务页中的部门、角色、岗位、应用、字典和菜单名仍按后端契约展示，不能从中文猜译，完整判断见 `docs/i18n-ai-coding-guide.md`。
- 文档更新优先合并到现有章节，不新增历史叙事或“本次改动”流水账；文档记录当前状态。
- 只改代码不改 HYN 组件文档视为未完成；只改组件文档不维护本文和 `.codex/skills/frontend-crud-coding/references/hyn-components.md` 也视为未完成。

## 新组件准入

新增全局 HYN 组件必须满足：

- 命中普通 CRUD 标准化、虚拟化、大实体选择、懒加载树、流式/日志列表、复杂焦点或可访问性交互等高成本场景。
- 提供严格类型的 props、emits、slots、expose。
- 明确适用场景和不适用场景。
- 补系统内组件文档页，并在 `$frontend-crud-coding` 的 HYN reference 中增加 AI 可复用示例。
- 有验证方式；涉及 UI 的组件必须做本地浏览器或 Playwright 截图/DOM 自查。
- 有 AI 可复制示例、Do/Don’t、字段配置 recipes、视觉契约和验收清单。

暂不封装 `HynButton`、`HynInput`、普通 `HynFormItem`、普通卡片、普通视觉容器，除非真实业务复杂度证明它们不再只是视觉薄壳。普通表单控件继续使用 Element Plus，但普通表单布局必须通过 `HynForm` 或 `HynDialog + fields` 配置化生成，不在页面里手写 `el-row/el-col/el-form-item` 表单网格。

## HynForm / HynDialog 配置化边界

- 普通新增、编辑弹窗默认传入 `model`、`fields`、`rules`，确认按钮由 `HynDialog` 内部委托 `HynForm.validate()`，校验通过后触发 `@submit`。
- 配置化表单弹窗默认按标准两列表单处理：`autoWidth=true`，`width` 作为期望下限，实际宽度按当前语言最长 label、字段控件最小宽度、列间距和 body padding 计算；小型单列表单仍可显式使用 `columns=1` 和 `430px-500px` 宽度。
- 复杂表单、富文本、权限树、预览和列表类弹窗由调用方显式放宽到 `720px-900px` 或使用专属弹窗组件，不做字段数量驱动的运行时自动变宽。
- `HynForm` 内部负责字段网格、label tooltip、label 溢出策略、控件宽度、`el-select` 多选 tag 对齐、`el-input-number` 右侧按钮、校验错误滚动和移动端单列布局；label 默认继承 `hynGlobalConfig.overflowMode`，项目默认 `fit` 完整显示，只有显式 `ellipsis` 才省略并 tooltip。
- 两列配置化表单的 label 宽度只由两列字段共同决定；整行字段使用自己的长 label 宽度，不能把双列字段的输入框和选择框挤窄。
- `HynDialog` 只负责弹窗壳和提交流程；有 `model + fields` 时组合 `HynForm`，纯 slot 弹窗继续触发 `@confirm`。内容超过视口时由 body 内部滚动，不为消除滚动条无限放大弹窗。
- `fileUpload` / `imageUpload` 用于通用上传并写回后端文件路径；`filePicker` 只选择本地文件并写回 `File`，适合简单 Excel 导入在 `@submit` 中自行构造 `FormData`。
- `slot` 只作为逃生口，用于详情、复杂导入、预览、权限树、代码预览等非标准表单内容；普通表单字段不得回退到页面级 `.dialog-form` 样式。
- 通用已加载树字段使用 `treeSelect`，配置项包含 `linkage`、`onLinkageChange`、`multiple`、`filterDisabled`、`dropdownWidth` 和 `flatten`；树形多选通过下拉内联按钮切换联动模式，`flatten: true` 使用虚拟平铺列表、分帧构建本地索引和前端搜索。
- 系统部门字段使用 `deptSelect`，不要在每个业务页重复维护 `/system/user/deptTree` 表单下拉数据；禁用部门默认由组件过滤，业务确需展示时显式配置 `filterDisabled: false`，树形多选可配置父子联动，父子独立多选可配置 `flatten: true`，部门选择会复用 `HynTreeSelect` 的 Tree V2 树形模式、虚拟平铺和本地搜索能力。
- Cron 可视化配置这类复杂选项编辑器应抽成专属业务组件，使用 HYN 表单/行级样式协议组织内容，不硬塞进 `fields`。
- 角色权限树、含模板下载或错误报告的复杂导入、头像裁剪、图片预览等复杂业务内容应抽到专属子组件或专属组件内部，不覆盖 `.hyn-dialog`、`.hyn-table`、`.data-table` 等全局协议。

## HynTableDialog 表格弹窗边界

- `HynTableDialog` 只负责表格弹窗壳层和区域布局；业务查询、分页、选择状态和接口调用仍由调用页面维护。
- `filters` 插槽放项目统一 `query-form`，组件内部会收敛弹窗语境下的搜索按钮位置，避免被主页面 `.query-form` 的 `margin-left:auto` 推到极右。
- `actions` 插槽放删除、清空、导出等批量按钮，不复用主页面 `.toolbar-actions`。
- `table` 插槽默认放 `HynTable`，后端分页每页只渲染当前页；只有前端一次持有几百行以上、跨页选择或客户可感知滚动成本时才放 `HynVirtualTable`，并提供稳定 `rowKey`、列宽和 `height="100%"`。
- `pagination` 插槽放项目 `pagination` 组件；选中主键建议由调用页面通过 `selectedRowKeys` 受控并派生批量按钮禁用态。

## 事实依据

- Vue 组件注册文档明确提醒：全局注册会阻止构建系统移除未使用组件，并让大型项目依赖关系不清；局部注册依赖更显式，也更利于 tree-shaking。https://vuejs.org/guide/components/registration.html
- Vue 性能文档把更小的 bundle、tree-shaking 和 code splitting 列为页面加载优化重点。HYN 自动按需导入的目标是让构建工具只导入真实使用的公共组件入口，不是运行时粗暴全局注册。https://vuejs.org/guide/best-practices/performance.html
- Element Plus 官方快速开始推荐 `unplugin-vue-components` 和 `unplugin-auto-import` 做按需导入，说明自动按需是 Vue 3/Vite 生态主流实践。https://element-plus.org/en-US/guide/quickstart.html
- `unplugin-vue-components` 支持按需组件自动导入，并提供 `dirs`、`globs`、negative globs 控制扫描边界；本项目用 globs 限定 HYN 只暴露公共 `index.vue` 入口。https://github.com/unplugin/unplugin-vue-components
- `unplugin-auto-import` 定位是 on-demand transform、tree-shakable、no global population，适合 Vue API 和 Element Plus service API；HYN 类型、adapter、composable 和公共运行时工具仍保持显式 import。https://github.com/unplugin/unplugin-auto-import
- OpenAI Codex AGENTS.md：项目根规则保持短小，细节进入项目文件和 references。https://developers.openai.com/codex/guides/agents-md
- Vue Performance：大列表推荐虚拟化以降低大量 DOM 渲染压力。https://vuejs.org/guide/best-practices/performance.html
- web.dev virtualized lists：虚拟列表只渲染可见窗口附近的项目。https://web.dev/articles/virtualize-long-lists-react-window
- TanStack Virtual：headless virtualization 适合作为性能内核。https://tanstack.com/virtual/latest/docs/introduction
- Element Plus Select V2 / Tree V2 / Table V2：官方虚拟化组件作为比较和评估依据，`HynTreeSelect` 的平铺模式使用 Select V2 承载大树下拉。https://element-plus.org/en-US/component/select-v2.html
- Diátaxis：文档按教程、How-to、Reference、Explanation 分层。https://docs.divio.com/documentation-system/
- Vite `import.meta.glob` 和 Vue Router lazy loading 支持当前 HYN 文档页按约定收集与懒加载。https://vite.dev/guide/features.html#glob-import

## HynCronExpression 边界

- `HynCronExpression` / `<hyn-cron-expression>` 是 Quartz Cron 表达式字段组件，普通表单通过 `HynForm` 的 `type: 'cron'` 使用它。
- 表单内只展示轻量输入框和生成按钮；可视化生成器、`croner` 和 `cronstrue` 不进入普通表单主路径，Cron 字段挂载后可在空闲期预加载以降低点击等待。
- 对外字段类型是 `HynFormCronField<TModel>`，只额外提供 `placeholder` 和 `buttonText`；业务布局继续使用 HynForm 基础字段的 `span`、`contentLayout`、`disabled`、`rules`。
- Cron 可视化编辑器不是普通 label/value 表单，内部不再嵌套 `HynForm`，而是使用专门的行级选项协议组织 radio、数字框和选择框。
- Cron 行协议固定为 `radio 24px / 选项标题 156px / 参数区 minmax(0, 1fr)`；所有数字和选择控件必须有可见短标签，不能出现裸数字框。
- 秒、分、时、日期、星期、月份、年份的“指定值”必须使用网格选择器，触发器宽度稳定，不允许退回过长的 `el-select multiple`。
- 内部私有组件职责：`CronOptionRow` 负责三列行协议，`CronNumberUnit` 负责短标签数字参数，`CronValuePicker` 负责固定宽度网格多选，`HynCronVisualEditor` 负责 tab 与模式编排，`HynCronExpressionDialog` 负责解析、同步和摘要。
- 业务页不得手写 `#cronExpression` slot、`.cron-expression-field` 或独立 Cron 弹窗；提交前如需校验，动态导入公共运行时入口 `@/components/Hyn/cron`。