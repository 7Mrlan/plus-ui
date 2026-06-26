# API 响应契约

本文记录当前前端对内部 JSON API 的唯一响应契约，供人工联调和 AI coding 使用。

## 标准结构

所有内部 JSON API 必须返回标准 `ApiResult<T>`：

```json
{
  "code": 200,
  "msg": "操作成功.",
  "data": {}
}
```

- 顶层只允许 `code`、`msg`、`data` 三个字段。
- `code` 必须是 `number`，`msg` 必须是 `string`。
- `data` 必须显式存在；没有业务数据时返回 `null`，不要省略字段。
- `code !== 200` 永远代表失败，由请求层统一拒绝并展示 `msg`。
- 不接受 `message`、`ret`、`code=2000`、顶层 `rows/total`、顶层 `token/user/imgUrl`、裸数组或裸对象。

## 前端入口

- 普通请求统一走 `src/utils/request.ts`。
- OAuth/钉钉请求统一走 `src/utils/oauth-request.ts`。
- 上传组件和富文本直连上传必须用 `src/utils/upload.ts` 的校验函数校验原始响应。
- Blob/ArrayBuffer 文件下载成功响应不做 JSON 校验；如果后端返回 JSON 错误体，错误体仍必须是标准 `ApiResult`。

`src/utils/api-response.ts` 的 `assertApiResult` 只校验顶层三个字段，不做深层 schema 遍历。校验成本是常数级；错误信息包含 method、url、status、请求参数摘要、请求体摘要和响应字段摘要，便于定位后端契约问题。

## 业务读取规则

- API 返回类型使用 `AxiosPromise<T>`，它等价于 `Promise<ApiResult<T>>`。
- 页面只读取 `response.data` 内的业务数据。
- 分页接口返回 `ApiResult<PageResult<T>>`，页面读取 `response.data.rows` 和 `response.data.total`。
- 登录 token 必须放在 `data.token` 或已确认的 `data.systemToken` 等业务字段中。
- 当前用户信息、用户详情、个人资料、角色/岗位列表等完整 payload 必须放入 `data`，例如 `data.user`、`data.roles`、`data.posts`。
- 上传接口返回 `ApiResult<{ fileName?: string; url?: string }>`；头像上传等业务字段也必须放在 `data`，例如 `data.imgUrl`。
- OAuth/钉钉绑定查询如果使用非 200 `code` 表达未绑定，前端按失败处理，不进入正常绑定分支。

## 新接口检查清单

1. 后端响应是否顶层只有 `code/msg/data`。
2. 成功响应的业务字段是否全部在 `data` 内。
3. 分页是否返回 `data.rows` 和 `data.total`。
4. API 封装是否使用 `AxiosPromise<T>`，没有引入 `axios` 的 `AxiosPromise`。
5. 页面是否直接读取 `response.data`，没有 `response.rows`、`response.total`、`response.token` 或 `response.data ?? ...` 的兼容写法。
6. 上传和富文本直连上传是否经过 `assertCommonUploadResponse`。
