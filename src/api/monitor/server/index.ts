import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { ServerVO } from './types';

// 获取服务信息
export function getServer(): AxiosPromise<ServerVO> {
  return request({
    url: '/monitor/server',
    method: 'get'
  });
}
