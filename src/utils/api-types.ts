/**
 * 与 `src/utils/request` 拦截器一致：resolve 的是后端 JSON `{ code, message/msg, data }`。
 * axios 1.13 + TS6 下避免从 `axios` 拉已移除的 AxiosPromise。
 */
export interface ApiResult<T = unknown> {
  code?: number;
  message?: string;
  msg?: string;
  data?: T;
}

/**
 * 匹配 `src/utils/request` 返回的已解析后端 JSON 结构。
 */
export type AxiosPromise<T = unknown> = Promise<ApiResult<T>>;
