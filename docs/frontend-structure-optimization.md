# 前端页面结构优化计划

本文记录复杂页面拆分的当前规则和待办队列，用于跨窗口继续推进结构优化。目标是让页面边界清晰，不改变既有功能、权限、接口契约、i18n key、滚动边界和 UI 表现。

## 执行规则

- 每轮只处理一个 P0/P1 页面或一个清晰子流程，提交前确认暂存区只包含本轮相关文件。
- `index.vue` 保留页面模板、主列表编排、权限按钮入口和少量 glue code；多弹窗、路由恢复、导入上传、复杂树状态、日志详情等独立流程优先抽到页面私有 composable。
- 纯数据转换、权限判断、payload 构造、字段提取和树过滤放到页面私有纯函数模块，不读取 Vue ref，不调用接口。
- 复杂 slot 内容或可独立验证的面板抽成专属子组件；不要为了行数拆出只透传 props 的薄壳。
- TypeScript 目标使用 `ESNext`，代码优先使用现代标准库写法，不为旧运行时手写降级实现。

## 优化队列

- P0 `src/views/system/user/index.vue`：拆用户 CRUD、导入弹窗、路由状态恢复、部门树筛选、表格/表单配置。
- P0 `src/views/monitor/job/index.vue`：拆任务 CRUD、任务日志弹窗、日志详情、运行/状态操作、列与表单配置。
- P1 `src/views/sso/application/index.vue`：拆应用 CRUD、密钥展示/复制、图标展示、状态展示、payload 转换。
- P1 `src/views/system/menu/index.vue`：拆菜单 CRUD、应用菜单树选项、菜单导入弹窗、appId watcher 联动。
- P1 `src/views/system/dept/index.vue`：拆部门 CRUD、AD/域账号同步动作、用户设置弹窗、树表配置。
- P2 `src/views/sso/applicationCenter/index.vue`、登录组件、HYN docs 页面：先评估，不优先改；这些文件更多是展示体量，不是明显多业务流程 God Object。

## 当前推进

当前轮次从 P0 `src/views/system/user/index.vue` 开始。优先拆出路由返回状态、用户导入弹窗和用户表单纯函数，再根据验证结果决定下一轮是否继续拆表格/表单配置。
