import request from '@/utils/request';
import type { AxiosPromise } from '@/utils/api-types';

// 获取跳转URL
export function authRouterUrl(source: string): AxiosPromise<string> {
  return request({
    url: '/auth/binding/' + source,
    method: 'get'
  });
}

// 解绑账号
export function authUnlock(authId: string) {
  return request({
    url: '/auth/unlock/' + authId,
    method: 'delete'
  });
}
//获取授权列表
export function getAuthList() {
  return request({
    url: '/system/social/list',
    method: 'get'
  });
}
