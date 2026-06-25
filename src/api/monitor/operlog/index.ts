import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { OperLogQuery, OperLogVO } from './types';

// 查询操作日志列表
/**
 * 查询接口列表。
 *
 * @remarks
 * 查询参数通过 query string 发送，返回结构以当前 API 适配器类型为准。
 */
export function list(query: OperLogQuery): AxiosPromise<PageResult<OperLogVO>> {
  return request({
    url: '/monitor/operlog/list',
    method: 'get',
    params: query
  });
}

// 删除操作日志
/**
 * 删除Operlog。
 *
 * @remarks
 * 支持单个或批量主键的接口由后端决定，页面调用前必须完成二次确认。
 */
export function delOperlog(operId: string | number | Array<string | number>) {
  return request({
    url: '/monitor/operlog/' + operId,
    method: 'delete'
  });
}

// 清空操作日志
/**
 * 清理Operlog数据。
 *
 * @remarks
 * 该操作会影响后端缓存或日志数据，调用前应由页面完成确认。
 */
export function cleanOperlog() {
  return request({
    url: '/monitor/operlog/clean',
    method: 'delete'
  });
}
