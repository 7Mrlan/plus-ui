import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { CacheNameVO, CacheValueVO, CacheVO } from './types';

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

// 查询缓存键名列表
/**
 * 查询CacheKey列表。
 *
 * @remarks
 * 查询参数通过 query string 发送，返回结构以当前 API 适配器类型为准。
 */
export function listCacheKey(cacheName: string): AxiosPromise<string[]> {
  return request({
    url: '/monitor/cache/getKeys/' + encodeURIComponent(cacheName),
    method: 'get'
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
