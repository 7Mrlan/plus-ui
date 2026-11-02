import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { CacheKeyPageQuery, CacheKeyPageVO, CacheNameVO, CacheValueVO, CacheVO } from './types';

// 查询缓存详细
/**
 * 查询缓存监控详情。
 *
 * @remarks
 * 主键来自列表行、路由参数或选择状态，返回值用于详情展示或编辑回显。
 */
export function getCache(): AxiosPromise<CacheVO> {
  return request({
    url: '/monitor/cache',
    method: 'get'
  });
}

// 查询缓存名称列表
/**
 * 查询缓存名称列表。
 *
 * @remarks
 * 查询参数通过 query string 发送，返回结构以当前 API 适配器类型为准。
 */
export function listCacheName(): AxiosPromise<CacheNameVO[]> {
  return request({
    url: '/monitor/cache/getNames',
    method: 'get'
  });
}

/**
 * 按页查询缓存键，避免大分组全量传输和渲染。
 * @param cacheName 原样使用缓存名称接口返回的分组名或完整键名。
 * @param query 从 1 开始的页码和 1~100 的页容量，通过 query string 发送。
 * @returns 当前页键名、匹配总数及服务端实际采用的分页参数。
 */
export function listCacheKey(cacheName: string, query: CacheKeyPageQuery): AxiosPromise<CacheKeyPageVO> {
  return request({
    /** 对分组名整体编码，保留冒号等字符在路径参数中的含义。 */
    url: '/monitor/cache/getKeysPage/' + encodeURIComponent(cacheName),
    /** 分页查询沿用缓存监控的 GET 请求及统一认证。 */
    method: 'get',
    /** 后端要求 pageIndex/pageSize，不使用其他列表的 pageNum 参数。 */
    params: query
  });
}

// 查询缓存内容
/**
 * 查询缓存键值详情。
 *
 * @remarks
 * 主键来自列表行、路由参数或选择状态，返回值用于详情展示或编辑回显。
 */
export function getCacheValue(cacheName: string, cacheKey: string): AxiosPromise<CacheValueVO> {
  return request({
    url: '/monitor/cache/getValue/' + encodeURIComponent(cacheName) + '/' + encodeURIComponent(cacheKey),
    method: 'get'
  });
}

// 清理指定名称缓存
/**
 * 清理缓存名称数据。
 *
 * @remarks
 * 该操作会影响后端缓存或日志数据，调用前应由页面完成确认。
 */
export function clearCacheName(cacheName: string) {
  return request({
    url: '/monitor/cache/clearCacheName/' + encodeURIComponent(cacheName),
    method: 'delete'
  });
}

// 清理指定键名缓存
/**
 * 清理CacheKey数据。
 *
 * @remarks
 * 该操作会影响后端缓存或日志数据，调用前应由页面完成确认。
 */
export function clearCacheKey(cacheKey: string) {
  return request({
    url: '/monitor/cache/clearCacheKey/' + encodeURIComponent(cacheKey),
    method: 'delete'
  });
}

// 清理全部缓存
/**
 * 清理CacheAll数据。
 *
 * @remarks
 * 该操作会影响后端缓存或日志数据，调用前应由页面完成确认。
 */
export function clearCacheAll() {
  return request({
    url: '/monitor/cache/clearCacheAll',
    method: 'delete'
  });
}
