import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { CacheNameVO, CacheValueVO, CacheVO } from './types';

// 查询缓存详细
export function getCache(): AxiosPromise<CacheVO> {
  return request({
    url: '/monitor/cache',
    method: 'get'
  });
}

// 查询缓存名称列表
export function listCacheName(): AxiosPromise<CacheNameVO[]> {
  return request({
    url: '/monitor/cache/getNames',
    method: 'get'
  });
}

// 查询缓存键名列表
export function listCacheKey(cacheName: string): AxiosPromise<string[]> {
  return request({
    url: '/monitor/cache/getKeys/' + encodeURIComponent(cacheName),
    method: 'get'
  });
}

// 查询缓存内容
export function getCacheValue(cacheName: string, cacheKey: string): AxiosPromise<CacheValueVO> {
  return request({
    url: '/monitor/cache/getValue/' + encodeURIComponent(cacheName) + '/' + encodeURIComponent(cacheKey),
    method: 'get'
  });
}

// 清理指定名称缓存
export function clearCacheName(cacheName: string) {
  return request({
    url: '/monitor/cache/clearCacheName/' + encodeURIComponent(cacheName),
    method: 'delete'
  });
}

// 清理指定键名缓存
export function clearCacheKey(cacheKey: string) {
  return request({
    url: '/monitor/cache/clearCacheKey/' + encodeURIComponent(cacheKey),
    method: 'delete'
  });
}

// 清理全部缓存
export function clearCacheAll() {
  return request({
    url: '/monitor/cache/clearCacheAll',
    method: 'delete'
  });
}
