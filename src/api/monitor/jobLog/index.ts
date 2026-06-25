import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { JobLogQuery, JobLogVO } from './types';

// 查询调度日志列表
/**
 * 查询调度日志列表。
 *
 * @remarks
 * 查询参数通过 query string 发送，返回结构以当前 API 适配器类型为准。
 */
export function listJobLog(query: JobLogQuery): AxiosPromise<PageResult<JobLogVO>> {
  return request({
    url: '/monitor/jobLog/list',
    method: 'get',
    params: query
  });
}

// 查询调度日志详细
/**
 * 查询调度日志详情。
 *
 * @remarks
 * 主键来自列表行、路由参数或选择状态，返回值用于详情展示或编辑回显。
 */
export function getJobLog(jobLogId: string | number): AxiosPromise<JobLogVO> {
  return request({
    url: '/monitor/jobLog/' + jobLogId,
    method: 'get'
  });
}

// 删除调度日志
/**
 * 删除调度日志。
 *
 * @remarks
 * 支持单个或批量主键的接口由后端决定，页面调用前必须完成二次确认。
 */
export function delJobLog(jobLogId: string | number | Array<string | number>): AxiosPromise<void> {
  return request({
    url: '/monitor/jobLog/' + jobLogId,
    method: 'delete'
  });
}

// 清空调度日志
/**
 * 清理调度日志数据。
 *
 * @remarks
 * 该操作会影响后端缓存或日志数据，调用前应由页面完成确认。
 */
export function cleanJobLog(): AxiosPromise<void> {
  return request({
    url: '/monitor/jobLog/clean',
    method: 'delete'
  });
}
