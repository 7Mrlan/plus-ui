import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { OnlineQuery, OnlineVO } from './types';

// 查询在线用户列表
/**
 * 查询接口列表。
 *
 * @remarks
 * 查询参数通过 query string 发送，返回结构以当前 API 适配器类型为准。
 */
export function list(query: OnlineQuery): AxiosPromise<PageResult<OnlineVO>> {
  return request({
    url: '/monitor/online/list',
    method: 'get',
    params: query
  });
}

// 强退用户
/**
 * 调用forceLogout接口。
 *
 * @remarks
 * 请求路径和参数保持当前后端契约，前端不在 API 层改写业务语义。
 */
export function forceLogout(tokenId: string) {
  return request({
    url: '/monitor/online/' + tokenId,
    method: 'delete'
  });
}
