import type { ApiResult } from '@/utils/api-response';

export type { ApiResult } from '@/utils/api-response';

/**
 * 匹配 `src/utils/request` 返回的标准后端 JSON 结构。
 *
 * @remarks
 * 名称保留为 AxiosPromise 是为了兼容既有 API 文件，真实类型是 `Promise<ApiResult<T>>`。
 */
export type AxiosPromise<T = unknown> = Promise<ApiResult<T>>;
