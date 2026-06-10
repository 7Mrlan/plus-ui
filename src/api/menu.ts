import type { RouteRecordRaw } from 'vue-router';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';

/**
 * 加载后端返回的动态菜单路由记录。
 */
export function getRouters(): AxiosPromise<RouteRecordRaw[]> {
  return request({
    url: '/getRouters',
    method: 'get'
  });
}
