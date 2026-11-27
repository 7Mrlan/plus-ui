# HynCrudPage 通用 CRUD 渲染器

一张 schema 渲染整页：搜索、表格、分页、多选、新增、编辑、删除、导出。标准动作由渲染器接管，页面不再需要业务 `.vue` 文件。

## 三件套

| 件 | 位置 | 作用 |
| --- | --- | --- |
| 通用接口 | `src/api/resource.ts` | 喂 `system/post`，出 list / get / add / update / remove / export 六个方法 |
| 渲染器 | `src/components/Hyn/HynCrudPage/` | 喂 schema，出整页 |
| 菜单约定 | `src/views/crud/index.vue` + `registry.ts` | 菜单指向固定路由，按 pageCode 找 schema |

## 菜单怎么配

- `component` 填 `crud/index`
- `path` 任意，例如 `/system/post`
- `query` 填 `{"pageCode":"system_post"}`

pageCode 解析顺序：路由 meta（由菜单 query 生成）→ URL query（仅深链兜底）→ 路径推导（`/system/post` → `system_post`）。渲染器不信任 URL query，用户改地址不会切到另一个页面的 schema。

## 已接入的页面

岗位管理已经按这套约定接入：菜单 `component = crud/index`，`query = {"pageCode":"system_post"}`，前端没有业务 `.vue` 文件。其他环境部署时需要同步这条菜单配置。

## 最小 schema

```ts
import type { HynCrudSchema } from '@/components/Hyn/types';

const demoSchema: HynCrudSchema = {
  code: 'system_post',
  title: 'app.systemPost.listTitle',
  resource: 'system/post',
  rowKey: 'postId',
  selection: true,
  search: [
    { prop: 'postName', label: 'app.systemPost.field.postName' },
    { prop: 'status', label: 'app.systemPost.field.status', type: 'select', dict: 'sys_normal_disable' }
  ],
  columns: [
    { prop: 'postCode', label: 'app.systemPost.field.postCode', minWidth: 150 },
    { prop: 'status', label: 'app.systemPost.field.status', width: 100, dict: 'sys_normal_disable' }
  ],
  form: {
    initialValues: { status: '0' },
    fields: [
      { prop: 'postName', label: 'app.systemPost.field.postName', type: 'input', required: true },
      { prop: 'status', label: 'app.systemPost.field.status', type: 'radio', dict: 'sys_normal_disable' }
    ]
  }
};

export default demoSchema;
```

完整样例见 `src/views/system/post/schema.ts`。

### 类型安全

schema 声明成具体 VO 后，`rowKey`、搜索、列和表单的 `prop` 都会被约束到真实字段，写错字段名编译期直接报错：

```ts
import type { PostVO } from '@/api/system/post/types';
import type { HynCrudSchema } from '@/components/Hyn/types';

const schema: HynCrudSchema<PostVO> = {
  // ...
};
```

不传泛型时退回 `Record<string, any>`，适合后端下发的运行时 schema，但失去字段名检查。表单里有 VO 之外的提交字段时，用交叉类型，例如 `HynCrudSchema<PostVO & { confirmPassword: string }>`。

## 字段

| 字段 | 说明 |
| --- | --- |
| `code` | 页面唯一编码，registry 的键 |
| `title` | 页面标题的 i18n key |
| `resource` | 后端资源路径，例如 `system/post` |
| `rowKey` | 行主键字段名 |
| `selection` | 是否多选 |
| `rowDisabled` | 行级选择禁用；仅前端运行时 schema 可用 |
| `defaultSort` | 初始排序，首次请求和表头箭头共用 |
| `search` | 搜索字段，支持 input / select / date / dateRange |
| `columns` | 列配置，支持 dict 列、formatter 和 slot |
| `form` | 新增/编辑表单；不传时隐藏新增和编辑 |
| `toolbar` / `rowActions` | 动作列表；不传时自动生成 |
| `permissions` | 标准动作权限；不传时按 resource 推导 `system:post:add` 等 |
| `handlers` | 自定义动作处理函数，仅前端 schema 可用 |

### 可序列化边界

基础字段可以 JSON 化。这些成员是前端运行时逃生口，后端下发前必须剔除：`handlers`、字段 `config`、列 `formatter`、动作 `visible` / `disabled`、`rowDisabled`，以及动作 `icon` 的组件写法。字符串图标也只能用全局已注册的图标名。

## 新增一个页面

1. 在业务页面目录下新建 `schema.ts`，例如 `src/views/system/post/schema.ts`，`export default` 一张 schema。
2. 不用改公共注册表。`src/crud/registry.ts` 用 `import.meta.glob('../views/**/schema.ts')` 自动扫描并校验，重复 `code` 会直接报错。
3. 后端菜单指向 `crud/index`，query 带 `pageCode`。
4. 权限标识按 resource 推导，或显式写 `permissions`。

schema 文件不要 import 重组件。图标用字符串，复杂交互放 wrapper，避免启动包被拖大。

## 自定义动作

标准动作 `add` / `edit` / `delete` / `export` 由渲染器处理。其他动作在 schema 里写 `key` 和 `handlers`。没有 `permission` 的自定义动作对所有能进入该页面的用户可见，需要控制就显式写权限标识：

```ts
toolbar: [{ key: 'import', label: 'app.systemPost.action.import', permission: 'system:post:import' }],
handlers: {
  import: payload => {
    // payload.row、payload.selectedRowKeys 由渲染器传入
  }
}
```

## Do / Don't

- Do：label 一律写 i18n key，字典一律写编码，复杂字段用 `config`，复杂单元格用 `slot`。
- Don't：在 schema 里写表达式；前端猜译后端业务值；在页面里复制渲染器已经负责的胶水。
- 通用路由 `crud/index` 没有父组件，用不了 `slot`。需要自定义单元格时写一个薄的 wrapper 页面，把组件传给 `HynCrudPage`。

## 不适用

- 树表、看板、流程、报表、主从联动、批量导入预览。
- 行级按钮显隐和禁用需要写函数（`visible` / `disabled`），这类 schema 不能后端下发。
- 需要自定义 slot 的页面，必须写 wrapper，不能完全零文件。
- 日期范围只支持一个字段写 `params.beginTime/endTime`；多个范围字段要用 `rangeProp` 区分。

## 验收清单

- 标准页面在前端仓库里没有业务 `.vue` 文件。
- 改一列只改 schema，不改组件。
- 切英文没有中文残留，zh_CN / en_US key 对齐。
- 无对应权限时按钮不可见。
- 分页、跨页选择、排序、导出与手写页一致。
- 浏览器自查：待补，需要可登录的后端环境。
