import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { ServerVO } from './types';

// 获取服务信息
/**
 * 查询服务监控详情。
 *
 * @remarks
 * 主键来自列表行、路由参数或选择状态，返回值用于详情展示或编辑回显。
 */
export function getServer(): AxiosPromise<ServerVO> {
  return request({
    url: '/monitor/server',
    method: 'get'
  });
}
