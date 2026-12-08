# 使用案例

## 案例 1：新增标准 CRUD 页面

### 用户提问示例

```text
使用 $frontend-crud-coding 为 system/notice 补一套标准平铺 CRUD 页面。
后端已有 /system/notice/list、/system/notice/{id}、POST /system/notice、PUT /system/notice、DELETE /system/notice/{ids} 和导出接口。
请使用 HynCrudPage schema，参考 docs/crud 和 src/views/system/post/schema.ts，不要生成业务 index.vue。
```

### 期望执行方式

- 先读 `docs/crud/README.md`、`docs/crud/reference.md`、`docs/crud/cookbook.md` 和 `src/views/system/post/schema.ts`。
- 确认后端符合标准六端点；不符合时停下来，不要硬套 schema。
- 只新增/修改 `src/views/system/notice/schema.ts`，声明 `HynCrudSchema<NoticeVO>`；通用接口由 `src/api/resource.ts` 提供，不再逐页写 `api/index.ts`。
- 菜单使用 `component = crud/index`，`query = {"pageCode":"system_notice"}`。
- 需要自定义单元格、字段或查看内容时才用 `cell:` / `field:` / `#detail` 插槽；插槽撑不住才写 wrapper。
- 运行 `pnpm verify` 和 `pnpm lint:crud`。

### 标准 schema 片段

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
    { prop: 'noticeType', label: 'app.systemNotice.field.noticeType', type: 'select', dict: 'sys_notice_type' }
  ],
  columns: [
    { prop: 'noticeId', label: 'app.systemNotice.field.noticeId', width: 100 },
    { prop: 'noticeTitle', label: 'app.systemNotice.field.noticeTitle', minWidth: 220 },
    { prop: 'noticeType', label: 'app.systemNotice.field.noticeType', dict: 'sys_notice_type', width: 120 },
    { prop: 'status', label: 'app.systemNotice.field.status', dict: 'sys_normal_disable', width: 100 },
    { prop: 'createTime', label: 'app.systemNotice.field.createTime', type: 'date', width: 180 }
  ],
  form: {
    fields: [
      { prop: 'noticeTitle', label: 'app.systemNotice.field.noticeTitle', type: 'input', required: true },
      { prop: 'noticeType', label: 'app.systemNotice.field.noticeType', type: 'select', dict: 'sys_notice_type', required: true },
      { prop: 'status', label: 'app.systemNotice.field.status', type: 'radio', dict: 'sys_normal_disable' },
      { prop: 'noticeContent', label: 'app.systemNotice.field.noticeContent', type: 'textarea', span: 'full' }
    ]
  },
  rowActions: [{ key: 'edit' }, { key: 'delete' }, { key: 'detail' }]
};

export default schema;
```

### 例外页的标准表格和弹窗片段（仅在自定义整页、树表或复杂插槽时使用）

```vue
<hyn-table
  v-model:selected-row-keys="selectedRowKeys"
  :rows="postList"
  :columns="postTableColumns"
  :row-key="getPostRowKey"
  :loading="loading"
  selection
  empty-text="暂无岗位数据"
  @selection-change="handlePostSelectionChange"
>
  <template #status="{ row }">
    <dict-tag :options="sys_normal_disable" :value="row.status" />
  </template>
</hyn-table>

<hyn-dialog
  ref="postDialogRef"
  v-model="dialog.visible"
  :title="dialog.title"
  width="500px"
  :model="form"
  :fields="postFormFields"
  :rules="rules"
  label-width="80px"
  :form-loading="dialogLoading"
  :confirm-loading="dialogLoading"
  @submit="submitForm"
  @cancel="cancel"
  @closed="resetForm"
/>
</template>

<script setup lang="ts">
import type {
  HynDialogExpose,
  HynDialogField,
  HynTableColumn,
  HynTableKey,
  HynTableSelectionChange,
  HynVirtualTableColumn,
  HynVirtualTableKey
} from '@/components/Hyn/types';

const selectedRowKeys = ref<HynTableKey[]>([]);
const postDialogRef = ref<HynDialogExpose>();

const postFormFields = computed<HynDialogField<PostForm>[]>(() => [
  { key: 'postCode', label: '岗位编码', prop: 'postCode', type: 'input', placeholder: '请输入岗位编码' },
  { key: 'postName', label: '岗位名称', prop: 'postName', type: 'input', placeholder: '请输入岗位名称' },
  { key: 'postSort', label: '岗位顺序', prop: 'postSort', type: 'number', min: 0 },
  { key: 'status', label: '状态', prop: 'status', type: 'radio', options: sys_normal_disable.value },
  { key: 'remark', label: '备注', prop: 'remark', type: 'textarea', placeholder: '请输入备注' }
]);

const postTableColumns = computed<HynTableColumn<PostVO>[]>(() => [
  { key: 'postCode', label: '岗位编码', prop: 'postCode', minWidth: 150 },
  { key: 'postName', label: '岗位名称', prop: 'postName', minWidth: 150 },
  { key: 'status', label: '状态', prop: 'status', width: 100, slot: 'status' },
  { key: 'createTime', label: '创建时间', prop: 'createTime', type: 'date' },
  {
    key: 'action',
    label: '操作',
    align: 'center',
    fixed: 'right',
    actions: [
      { key: 'edit', label: '修改', icon: Edit, permissions: ['system:post:edit'], onClick: handleUpdate },
      { key: 'delete', label: '删除', icon: Delete, type: 'danger', permissions: ['system:post:remove'], onClick: handleDelete }
    ]
  }
]);

const getPostRowKey = (row: PostVO): HynTableKey => row.postId;

/** 同步 HynTable 选择结果到批量按钮状态。 */
function handlePostSelectionChange(payload: HynTableSelectionChange<PostVO>): void {
  handleSelectionChange(payload.selectedRows);
}
</script>
```

普通文本列和 `type: 'date'` 时间列的溢出 tooltip 由 `HynTable` 负责。slot 列如果自己做单行省略，必须在列配置里显式 `tooltip: true` 或自行保证 tooltip。普通弹窗表单的 label、控件宽度、数字输入框右边框、错误滚动和移动端单列由 `HynDialog` 负责，不在页面里写 `.dialog-form`。

后端排序列表继续使用 `HynTable`，不要回退裸 `el-table`。列配置写 `sortable: 'custom'` 和 `sortOrders`，表格透传 `:default-sort` / `@sort-change`，排序状态仍复用 `useTableSortQuery`：

```vue
<hyn-table
  ref="tableRef"
  :rows="logList"
  :columns="logTableColumns"
  :row-key="getLogRowKey"
  :default-sort="defaultSort"
  @sort-change="handleSortChange"
/>

const logTableColumns = computed<HynTableColumn<LogVO>[]>(() => [
  { key: 'operName', label: '操作人员', prop: 'operName', sortable: 'custom', sortOrders: ['descending', 'ascending'] },
  { key: 'operTime', label: '操作日期', prop: 'operTime', type: 'date', sortable: 'custom', sortOrders: ['descending', 'ascending'] }
]);
```

## 案例 1.1：新增高数据量平铺表

### 用户提问示例

```text
使用 $frontend-crud-coding 为 system/role 授权用户弹窗改造大数据表格。
用户数量可能超过 5000 行，要求滚动稳定、选择不卡顿，保留权限和搜索逻辑。
```

### 期望执行方式

- 判断为客户可感知的大数据平铺场景，使用 `HynVirtualTable`。
- 列类型使用 `HynVirtualTableColumn<VO>[]`，列字段使用 `title/field`，不要套普通 `HynTableColumn` 的 `label/prop`。
- 操作列仍使用 `columns.actions`，权限写入 `permissions`，由 HYN 内部判断。
- 不把排序、合并单元格、复杂原生 table 能力强塞进虚拟表。

```vue
<hyn-virtual-table
  v-model:selected-row-keys="selectedUserKeys"
  :rows="userRows"
  :columns="userTableColumns"
  :row-key="getUserRowKey"
  selection
  empty-text="暂无用户数据"
  @selection-change="handleUserSelectionChange"
/>

<script setup lang="ts">

const userTableColumns: HynVirtualTableColumn<UserVO>[] = [
  { key: 'userName', title: '用户名称', field: 'userName', minWidth: 180 },
  { key: 'nickName', title: '用户昵称', field: 'nickName', minWidth: 160 },
  { key: 'status', title: '状态', field: 'status', width: 100, align: 'center', slot: 'status' }
];

const getUserRowKey = (row: UserVO): HynVirtualTableKey => row.userId;
</script>
```

## 案例 2：新增树表页面

HYN 细节以 `hyn-components.md` 为准，本文件只保留典型任务形态。

### 用户提问示例

```text
使用 $frontend-crud-coding 为 system/area 新增树表 CRUD，接口返回数组，字段包含 id、parentId、name、orderNum。
参考 src/views/system/dept/index.vue、src/components/Hyn/HynVirtualTreeTable/index.vue 和 src/components/Hyn/composables/useHynVirtualTreeTable.ts。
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

- 判断这是实体选择场景，优先改字段配置或实体选择适配器，不回退裸 `el-dialog` 或页面手写表单布局。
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
