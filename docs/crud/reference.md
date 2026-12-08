# schema 参考

## 顶层字段

| 字段 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- |
| `code` | 是 | — | 页面编码，菜单 query 的 pageCode |
| `title` | 是 | — | 页面标题的 i18n key |
| `resource` | 是 | — | 后端资源路径，例如 `system/post` |
| `rowKey` | 是 | — | 行主键字段名 |
| `columns` | 是 | — | 表格列，至少一列 |
| `selection` | 否 | `false` | 是否展示多选列 |
| `pageSize` | 否 | `10` | 每页条数 |
| `defaultSort` | 否 | — | `{ prop, order }`，首次请求和表头箭头共用 |
| `search` | 否 | `[]` | 搜索字段 |
| `form` | 否 | — | 新增/编辑弹窗；不传就没有新增和编辑 |
| `detail` | 否 | — | 查看弹窗配置；行内动作写 `detail` 才使用 |
| `toolbar` | 否 | 自动 | 工具栏按钮；不传时按表单和多选自动生成 |
| `rowActions` | 否 | 自动 | 行内按钮；不传时默认编辑和删除 |
| `permissions` | 否 | 按 resource 推导 | 标准动作权限 |
| `exportFileName` | 否 | `code_时间戳.xlsx` | 导出文件名 |
| `handlers` | 否 | — | 自定义动作处理函数 |

## 标准动作

`add`、`edit`、`delete`、`export`、`detail`。

- 权限默认按 resource 推导：`system/post` → `system:post:add`、`system:post:edit`、`system:post:remove`、`system:post:export`、`system:post:query`。
- `detail` 只允许出现在 `rowActions`；放进 `toolbar` 会被忽略并在开发期提示。
- 自定义动作建议写 `permission`；不写时，所有能进这个页面的用户都会看到。

## 动作条件

`visible` 和 `disabled` 共用同一个上下文：

```ts
{
  row?: TRow;                  // 行内动作有值，工具栏没有
  selectedRowKeys: HynTableKey[];
  selectedRows: TRow[];        // 已加载的选中行，可能包含之前页
}
```

未加载过的页只有主键，没有行数据；跨页选择以 `selectedRowKeys` 为准。

## 查看

```ts
detail?: {
  mode?: 'form' | 'descriptions'; // 默认有 form 用 form，没有 form 用 descriptions
  title?: string;              // i18n key，默认 app.crud.detailTitle
  width?: string;              // form 模式默认跟随 form.width，descriptions 模式默认 700px
  columns?: 1 | 2;             // form 模式默认跟随 form.columns，descriptions 模式默认 1
  fetch?: boolean;             // 默认 false，用当前行
  permission?: string;         // 行内动作没写 permission 时用它；都未配置时用 {resource}:query
  fields?: HynCrudDetailField[]; // 仅 descriptions 模式生效
}
```

- 默认走 `form` 模式：复用 `form.fields`、`form.width`、`form.columns` 和 `form.labelWidth`，控件整体禁用，不显示底部按钮和必填星号。跟新增/编辑长得一样，只是不能改。
- `form` 模式复用 `form.fields`，`#field:<prop>` 插槽也会以 `disabled: true` 渲染，插槽里的控件要自己处理禁用态。
- 页面没有 `form`，或者显式写 `detail.mode: 'descriptions'`，用描述列表：默认由 `columns` 生成，`fields` 可覆盖。
- `detail.mode: 'form'` 但页面没有可用表单时，开发期提示并回退到 `descriptions`。
- `detail.fields` 只在 `descriptions` 模式生效；`form` 模式要调整字段，直接改 `form.fields`。
- 默认不发请求；`fetch: true` 时按 `rowKey` 调 `GET /{resource}/{id}`，接口必须返回完整对象；渲染器用响应替换当前行，不做增量合并。
- 内容完全不一样时，用 wrapper 的 `#detail` 插槽，优先级高于 `mode`。
- 描述列表字段支持 `prop`、`label`、`dict`、`type: 'text' | 'date'`、`dateFormat`、`formatter`、`span`。

## 表单字段

按类型分成几支，类型层会挡住冲突写法：

| 类型 | 必填项 | 说明 |
| --- | --- | --- |
| `input`、`textarea`、`switch`、`date`、`dateRange`、`display` | — | 常规控件 |
| `number` | — | 可带 `min`、`max`、`step`、`precision` |
| `select`、`radio`、`checkbox` | `dict` 或 `options` 二选一 | 不能同时写 |
| `treeSelect`、`deptSelect`、`remoteSelect`、`iconSelect`、`editor`、`imageUpload`、`fileUpload`、`filePicker`、`cron` | `config` | 完整 HYN 字段配置，key 和 label 由渲染器覆盖 |
| `slot` | — | 由 wrapper 的 `#field:<prop>` 接管 |

公共字段：`required`、`span`、`placeholder`、`defaultValue`、`rules`。

## 插槽

| 写法 | 位置 | 说明 |
| --- | --- | --- |
| `#cell:<slot>` | wrapper 外层 | schema 列写 `slot: '<slot>'`，渲染器自动加 `cell:` 前缀 |
| `#field:<prop>` | wrapper 外层 | schema 字段写 `type: 'slot'` |
| `#detail` | wrapper 外层 | 整体替换查看内容，作用域 `{ row, data, loading }` |

不在包装页面里提供插槽时，开发期会提示，不会静默显示空。

## 自定义动作

```ts
handlers: {
  import: async ({ selectedRowKeys, refresh }) => {
    await importApi(selectedRowKeys);
    await refresh();
  }
}
```

载荷：`key`、`row`、`selectedRowKeys`、`selectedRows`、`refresh`、`clearSelection`。

wrapper 的 `@action` 处理函数自己负责异步错误；渲染器只兜住同步异常。

## 可序列化边界

以下成员是前端运行时逃生口，后端下发前必须剔除：

- `handlers`
- 表单字段 `config`
- 列 `formatter`、查看字段 `formatter`
- 动作 `visible` / `disabled`
- `rowDisabled`
- 动作 `icon` 的组件写法

## 注册失败

registry 逐文件注册，单个 schema 的注册校验失败只影响对应页面，其他页面照常，错误同时打印在控制台。

schema 文件本身会在 `import.meta.glob(..., { eager: true })` 阶段先求值；文件顶层如果抛错或带副作用，仍会影响整个 CRUD 路由。schema 文件保持纯数据定义。
