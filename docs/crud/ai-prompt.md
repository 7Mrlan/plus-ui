# 交给 AI 的提示词

## 直接复制

```text
先读 docs/crud/reference.md 和 docs/crud/cookbook.md，再写页面。

任务：为 <模块/资源> 生成一张 CRUD schema。

硬性要求：
1. 只输出 src/views/<module>/<resource>/schema.ts，默认导出一张 HynCrudSchema。
2. schema 绑定具体 VO：HynCrudSchema<XxxVO>，字段名必须来自 VO。
3. 不新增 schema 字段，不改渲染器。现有字段不够时，停下来说明缺什么。
4. label、title、placeholder 只用 app.* 的 i18n key，并且 zh_CN 和 en_US 都要补。
5. 选择类字段的 dict 和 options 只能二选一；复杂控件必须给 config。
6. 需要自定义单元格、特殊表单控件或完全不同的查看内容时，才写 wrapper，模板用 docs/crud/wrapper-template.vue。
7. 写完后运行 pnpm typecheck、pnpm lint:crud，把错误修完再交付。

不要：在 schema 里写请求、在页面里复制分页/弹窗胶水、给树表硬套这套 schema。
```

## 输出前自查

- `code` 是否等于目录路径，例如 `system/post` → `system_post`。
- `rowKey` 是否和 VO 主键一致。
- 每个 `prop` 是否都在 VO 里。
- 每个 `app.*` key 是否中英文都存在。
- `detail` 是否只出现在 `rowActions`。
- `detail.mode: 'form'` 时页面必须有 `form`；`detail.fields` 只在 `descriptions` 模式生效。
- 自定义动作是否有 `handlers` 或 wrapper 的 `@action`。
- 插槽名是否带对前缀：`cell:`、`field:`。
- 字典列是否没有同时写 `slot`。

## 应该拒绝的需求

命中两条就停下来，先讨论，不要往 schema 里加：

- 只服务一个页面。
- 需要函数、异步或局部状态才能表达。
- 破坏 JSON 可序列化边界。
- 和现有字段语义重叠。
- 无法用类型或脚本校验。
- 需要绕开 HynForm / HynDialog 直接写 Element Plus。
- 会让“改一列只改 schema”不再成立。

拒绝时给出 wrapper 或手写页面的方案，不要直接开口子。

## 反例

```ts
// 错误：dict 和 options 同时写
{ prop: 'status', type: 'select', dict: 'sys_normal_disable', options: [] }

// 错误：高级控件没有 config
{ prop: 'deptId', type: 'treeSelect' }

// 错误：查看放在工具栏
toolbar: [{ key: 'detail' }]

// 错误：字典列又写 slot
{ prop: 'status', dict: 'sys_normal_disable', slot: 'status' }
```
