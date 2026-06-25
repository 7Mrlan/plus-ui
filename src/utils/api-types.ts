/**
 * 与 `src/utils/request` 拦截器一致：resolve 的是后端 JSON `{ code, message/msg, data }`。
 * axios 1.13 + TS6 下避免从 `axios` 拉已移除的 AxiosPromise。
 */
export interface ApiResult<T = unknown> {
  /** 后端业务状态码；缺省时请求拦截器按成功处理。 */
  code?: number;
  /** RuoYi.Net 风格消息字段。 */
  message?: string;
  /** RuoYi-Vue-Plus 兼容消息字段。 */
  msg?: string;
  /** 已由请求拦截器解析后的业务数据。 */
  data?: T;
}

/**
 * 匹配 `src/utils/request` 返回的已解析后端 JSON 结构。
 *
 * @remarks
 * 名称保留为 AxiosPromise 是为了兼容既有 API 文件，但真实类型已经是 Promise。
 */
export type AxiosPromise<T = unknown> = Promise<ApiResult<T>>;
