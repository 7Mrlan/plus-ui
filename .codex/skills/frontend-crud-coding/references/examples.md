# 使用案例

## 案例 1：新增标准 CRUD 页面

### 用户提问示例

```text
使用 $frontend-crud-coding 为 system/notice 补一套前端 CRUD 页面。
后端接口已经有 /system/notice/list、/system/notice/{id}、POST /system/notice、PUT /system/notice、DELETE /system/notice/{ids}。
请参考项目内 gen 模板、src/views/system/post/index.vue 和现有 system/notice 风格实现。
```

### 期望执行方式

- 先看 `src/api/system/notice/*` 和 `src/views/system/notice/index.vue` 是否已存在。
- 再看 `src/views/system/post/index.vue` 的标准 hooks 版 CRUD 骨架。
- 对照项目内 `gen/api.ts.vm`、`gen/types.ts.vm`、`gen/index.vue.vm`。
- 生成或修改 `api/index.ts`、`types.ts`、`views/.../index.vue`。
- 使用 `AxiosPromise` from `@/utils/api-types`、`PageResult` from `@/api/types`、`useLoading`、`useFormDialog`、`useSearchReset`、`useTableSelection`。

## 案例 2：新增树表页面

HYN 细节以 `hyn-components.md` 为准，本文件只保留典型任务形态。

### 用户提问示例

```text
使用 $frontend-crud-coding 为 system/area 新增树表 CRUD，接口返回数组，字段包含 id、parentId、name、orderNum。
参考 src/views/system/dept/index.vue、src/components/HynVirtualTreeTable/index.vue 和 src/hooks/table/useHynVirtualTreeTable.ts。
```

### 期望执行方式

- 优先判断这是树表，不生成分页 `PageResult` 页面。
- API 列表返回 `AxiosPromise<Tree2VO[]>`。
- `Query` 不继承 `PageQuery`。
- 页面使用 `HynVirtualTreeTable` / `<hyn-virtual-tree-table>`、`useHynVirtualTreeTable`、列配置和 slot。
- 表单里的上级节点选择默认评估 HYN 树选择能力；只有确认是小型稳定树时，才允许暂用 `el-tree-select`。
- 展开按钮使用“展开一级/收起全部”，不默认深度展开全部节点。
- 只有明确是小型树时才参考 `system/menu` 的 Element Plus 树表写法。
- 新增子节点时从当前行带入 `parentId`。

## 案例 2.1：Swagger 生成高性能虚拟树表

### 用户提问示例

```text
使用 $swagger-skill 和 $frontend-crud-coding 根据 Swagger/OpenAPI 实现 organization/department 页面。
接口 GET /organization/department/list 返回数组，字段包含 deptId、parentId、deptName、orderNum、status、createTime。
部门节点可能有几千个，要求展开和切换菜单不卡顿。
```

### 期望执行方式

- 判断为高数据量树表，必须使用 `HynVirtualTreeTable` / `<hyn-virtual-tree-table>` 与 `useHynVirtualTreeTable`。
- `getRowKey` 映射 `deptId`，`getParentKey` 映射 `parentId`。
- 列通过 `HynVirtualTreeTableColumn<VO>[]` 声明，字典、时间、操作按钮使用 slot。
- 页面外壳必须使用 `p-2 app-container`、`search-panel`、`table-panel`、`toolbar-shell`、`data-table`，表体内部滚动。
- 不生成 `el-table tree-props`、不使用 `default-expand-all`、不引入 `useTreeTableExpand`。

## 案例 2.2：Swagger 生成懒加载虚拟树表

### 用户提问示例

```text
使用 $swagger-skill 和 $frontend-crud-coding 根据 Swagger/OpenAPI 实现 organization/unit 页面。
GET /organization/unit/root 返回根节点数组。
GET /organization/unit/children?parentId=xxx 返回当前节点子节点数组。
字段包含 unitId、parentId、unitName、hasChildren、orderNum、status。
```

### 期望执行方式

- 判断为后端分段树，使用 `HynVirtualTreeTable` / `<hyn-virtual-tree-table>` 与 `useHynVirtualTreeTable` 的 `lazy` 配置。
- 首次列表只请求根节点或当前查询命中的节点。
- `lazy.hasChildren` 映射 `hasChildren`、`childCount > 0` 或接口契约里的等价字段。
- `lazy.loadChildren` 调用按父节点查询接口，返回值必须保留稳定主键和父级字段。
- 加载失败不能静默吞掉；保留组件行内错误状态，并让业务调用链能看到异常。

## 案例 3：修改已有复杂列表页

### 用户提问示例

```text
使用 $frontend-crud-coding 修改 system/user 页面：
1. 新增一个创建时间快捷筛选
2. 导出按钮保留在更多菜单中
3. 保持现有树筛选、导入、列显隐、详情抽屉和角色分配不变
```

### 期望执行方式

- 判断这是“已有复杂页面增强”，不是重新生成 CRUD。
- 优先阅读 `src/views/system/user/index.vue`。
- 保留 `TreePanel`、导入弹窗、`right-toolbar` 列显隐、`UserViewDrawer`、角色分配路由、权限控制。
- 只增量修改搜索和查询参数处理。

## 案例 3.1：改造实体多选字段为 HYN

### 用户提问示例

```text
使用 $frontend-crud-coding 修复 system/user 新增用户弹窗里的岗位和角色多选样式。
要求多选标签不能撑高输入框，支持远程搜索和已选回显，保留现有用户新增/编辑流程。
```

### 期望执行方式

- 判断这是实体选择场景，不重写 `el-dialog` 和 `el-form`。
- 岗位字段使用 `HynRemoteSelect` + `postEntityAdapter`，搜索参数使用 `postName`。
- 角色字段使用 `HynRemoteSelect` + `roleEntityAdapter`，搜索参数使用 `roleName`。
- `HynRemoteSelect` 保持 `multiple`、`collapse-tags`、远程分页、已选 key 回显，不新增普通 `el-select multiple`。
- 如果需要弹窗式跨页选择，优先使用 `HynEntityPicker`；已有 `UserSelect`、`RoleSelect` 可兼容保留，不确认外部使用前不要删除。
- 如果字段是部门、组织、区域、分类、菜单、权限等选择树，默认评估或新增 HYN 树选择能力；只有确认是小型稳定上级节点选择时，才允许暂用 `el-tree-select`。
- 静态检查 `roleIds`、`postIds` 和 `el-select multiple`，确认用户表单没有回退到旧多选写法。

## 案例 4：处理未确认后端契约的旧模块

### 用户提问示例

```text
使用 $frontend-crud-coding 为 workflow/category 增加状态筛选和导出按钮。
```

### 期望执行方式

- 先确认当前后端是否已经提供 workflow 契约。
- 若没有契约，不恢复旧 Plus workflow API 或页面。
- 若已有新契约，按新接口重新设计 `src/api/<module>/<business>` 与页面边界。
- 明确说明菜单路径、组件路径和权限标识，避免后端菜单配置时指向旧模块。

## 案例 5：只补 API 和 types

### 用户提问示例

```text
使用 $frontend-crud-coding 为 monitor/cache 补全前端 API 和 types，页面先不改。
```

### 期望执行方式

- 只维护 `src/api/monitor/cache/index.ts` 和 `src/api/monitor/cache/types.ts`。
- 仍然检查同目录 monitor API 的 `export function` / `export const` 风格。
- 返回类型使用 `AxiosPromise` from `@/utils/api-types`。
- 不创建页面，不改路由。

## 案例 6：接入后端新增状态切换接口

### 用户提问示例

```text
使用 $frontend-crud-coding 给 system/user 页面接入 PUT /system/user/changeStatus，状态字段 status，参考现有页面和后端接口。
```

### 期望执行方式

- API 增加或确认 `changeUserStatus(userId, status)`。
- types 确认 `status` 类型是 string、number 还是 boolean。
- 表格列用 `el-switch`，active/inactive 值跟后端字段类型一致。
- 切换失败时回滚原状态。
- 权限使用 `system:user:edit` 或后端实际权限。

## 推荐的高质量任务描述

```text
使用 $frontend-crud-coding 在当前前端项目中新增 `/system/notice` 列表页增强：
1. 保留现有页面
2. 新增状态筛选和导出
3. API 路径沿用后端接口
4. 参考 system/config 的工具栏与导出交互
5. 参考 gen 模板补齐缺失 types
```

## 不推荐的任务描述

```text
帮我写个后台页面
```

更好的写法至少补充：

- 模块名
- 业务名
- 后端接口前缀
- 是新增还是修改
- 是否需要分页、导出、树表、字典、权限
- 想参考哪个现有页面
