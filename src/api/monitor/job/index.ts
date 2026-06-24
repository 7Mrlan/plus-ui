import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { JobForm, JobQuery, JobVO } from './types';

// 查询定时任务调度列表
export function listJob(query: JobQuery): AxiosPromise<PageResult<JobVO>> {
  return request({
    url: '/monitor/job/list',
    method: 'get',
    params: query
  });
}

// 查询定时任务调度详细
export function getJob(jobId: string | number): AxiosPromise<JobVO> {
  return request({
    url: '/monitor/job/' + jobId,
    method: 'get'
  });
}

// 新增定时任务调度
export function addJob(data: JobForm): AxiosPromise<void> {
  return request({
    url: '/monitor/job',
    method: 'post',
    data: data
  });
}

// 修改定时任务调度
export function updateJob(data: JobForm): AxiosPromise<void> {
  return request({
    url: '/monitor/job',
    method: 'put',
    data: data
  });
}

// 删除定时任务调度
export function delJob(jobId: string | number | Array<string | number>): AxiosPromise<void> {
  return request({
    url: '/monitor/job/' + jobId,
    method: 'delete'
  });
}

// 任务状态修改
export function changeJobStatus(jobId: string | number, status: string): AxiosPromise<void> {
  return request({
    url: '/monitor/job/changeStatus',
    method: 'put',
    data: {
      jobId,
      status
    }
  });
}

// 定时任务立即执行一次
export function runJob(jobId: string | number, jobGroup: string): AxiosPromise<void> {
  return request({
    url: '/monitor/job/run',
    method: 'put',
    data: {
      jobId,
      jobGroup
    }
  });
}
