# 常见写法

## 最小页面

`src/views/system/post/schema.ts`：

```ts
import type { PostVO } from '@/api/system/post/types';
import type { HynCrudSchema } from '@/components/Hyn/types';

const schema: HynCrudSchema<PostVO> = {
  code: 'system_post',
  title: 'app.systemPost.listTitle',
  resource: 'system/post',
  rowKey: 'postId',
  selection: true,
  search: [
    { prop: 'postCode', label: 'app.systemPost.field.postCode' },
    { prop: 'status', label: 'app.systemPost.field.status', type: 'select', dict: 'sys_normal_disable' }
  ],
  columns: [
    { prop: 'postCode', label: 'app.systemPost.field.postCode', minWidth: 150 },
    { prop: 'status', label: 'app.systemPost.field.status', width: 100, dict: 'sys_normal_disable' }
  ],
  form: {
    fields: [
      { prop: 'postName', label: 'app.systemPost.field.postName', type: 'input', required: true },
      { prop: 'status', label: 'app.systemPost.field.status', type: 'radio', dict: 'sys_normal_disable' }
    ]
  }
};

export default schema;
```

菜单：`component = crud/index`，`query = {"pageCode":"system_post"}`。

## 加查看

只要行内出现查看按钮，加一条动作即可。默认复用新增/编辑表单，整体置灰：

```ts
rowActions: [{ key: 'edit' }, { key: 'delete' }, { key: 'detail' }]
```

查看字段跟表单不一样，或者表单不适合只读展示，改成描述列表：

```ts
detail: {
  mode: 'descriptions',
  columns: 2,
  fields: [
    { prop: 'postCode', label: 'app.systemPost.field.postCode' },
    { prop: 'postName', label: 'app.systemPost.field.postName' },
    { prop: 'remark', label: 'app.systemPost.field.remark', span: 'full' }
  ]
}
```

`descriptions` 模式不写 `fields` 时用表格列生成。

列表返回的是摘要，需要按主键重新查询完整详情：

```ts
detail: { fetch: true }
```

详情接口必须返回完整对象；渲染器会用响应替换当前行，不合并增量字段。

查看内容完全自定义：见下面的 wrapper。

## 单元格自定义

schema 里给列起个名字：

```ts
{ prop: 'status', label: 'app.systemPost.field.status', slot: 'status' }
```

wrapper 里接住。注意渲染器会自动加 `cell:` 前缀：

```vue
<template #cell:status="{ row, value }">
  <el-tag :type="row.status === '0' ? 'success' : 'danger'">{{ value }}</el-tag>
</template>
```

字典列不需要这么做；写了 `dict` 就以字典为准，`slot` 不生效。

## 表单控件自定义

schema 里把字段标成 slot：

```ts
{ prop: 'avatar', label: 'app.user.field.avatar', type: 'slot' }
```

wrapper 里接管，插槽名是 `field:` 加字段名：

```vue
<template #field:avatar="{ model }">
  <el-input v-model="model.avatar" />
</template>
```

## 自定义按钮

```ts
toolbar: [
  { key: 'add' },
  { key: 'export' },
  { key: 'import', label: 'app.systemPost.action.import', permission: 'system:post:import' }
],
handlers: {
  import: async ({ refresh }) => {
    await importPost();
    await refresh();
  }
}
```

`refresh()` 重新查询当前列表；需要清空表格选择时，用 `clearSelection()`。自定义动作不写 `permission` 时对所有能进页面的用户可见。

## 行级显隐和禁用

```ts
rowActions: [
  { key: 'edit' },
  {
    key: 'resetPwd',
    label: 'app.systemPost.action.resetPwd',
    permission: 'system:post:resetPwd',
    visible: ({ row }) => row.status === '0',
    disabled: ({ row }) => row.postSort === 0
  }
]
```

`visible` / `disabled` 都是函数时，这张 schema 不能交给后端下发。

## 需要 wrapper 时

复制 [wrapper-template.vue](./wrapper-template.vue) 到页面目录，菜单指向这个 `.vue`，不再指向 `crud/index`。

wrapper 只做三件事：传 schema、接插槽、接未注册的 `@action`。请求、分页、弹窗状态都不要写进去。

## 页面报错

schema 写错时，页面显示错误原因，控制台也有完整信息。先跑：

```bash
pnpm typecheck
pnpm lint:crud
```
