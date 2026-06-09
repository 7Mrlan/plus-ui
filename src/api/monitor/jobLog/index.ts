import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { JobLogQuery, JobLogVO } from './types';

// 查询调度日志列表
export function listJobLog(query: JobLogQuery): AxiosPromise<PageResult<JobLogVO>> {
  return request({
    url: '/monitor/jobLog/list',
    method: 'get',
    params: query
  });
}

// 删除调度日志
export function delJobLog(jobLogId: string | number | Array<string | number>) {
  return request({
    url: '/monitor/jobLog/' + jobLogId,
    method: 'delete'
  });
}

// 清空调度日志
export function cleanJobLog() {
  return request({
    url: '/monitor/jobLog/clean',
    method: 'delete'
  });
}
