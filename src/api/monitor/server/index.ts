import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { ServerVO } from './types';

/**
 * 查询服务器监控信息。
 *
 * @remarks
 * 后端在监控采集不可用时可能返回 `data: null`。调用页必须把 null 视为“暂无监控数据”，继续展示占位值，不能直接把 null 绑定给模板。
 */
export function getServer(): AxiosPromise<ServerVO | null> {
  return request({
    url: '/monitor/server',
    method: 'get'
  });
}
