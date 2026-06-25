import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { JobForm, JobQuery, JobVO } from './types';

// 查询定时任务调度列表
/**
 * 查询定时任务列表。
 *
 * @remarks
 * 查询参数通过 query string 发送，返回结构以当前 API 适配器类型为准。
 */
export function listJob(query: JobQuery): AxiosPromise<PageResult<JobVO>> {
  return request({
    url: '/monitor/job/list',
    method: 'get',
    params: query
  });
}

// 查询定时任务调度详细
/**
 * 查询定时任务详情。
 *
 * @remarks
 * 主键来自列表行、路由参数或选择状态，返回值用于详情展示或编辑回显。
 */
export function getJob(jobId: string | number): AxiosPromise<JobVO> {
  return request({
    url: '/monitor/job/' + jobId,
    method: 'get'
  });
}

// 新增定时任务调度
/**
 * 新增定时任务。
 *
 * @remarks
 * 请求体使用表单对象，字段必须与后端新增接口契约保持一致。
 */
export function addJob(data: JobForm): AxiosPromise<void> {
  return request({
    url: '/monitor/job',
    method: 'post',
    data: data
  });
}

// 修改定时任务调度
/**
 * 修改定时任务。
 *
 * @remarks
 * 请求体通常需要包含主键字段，具体校验以后端保存接口为准。
 */
export function updateJob(data: JobForm): AxiosPromise<void> {
  return request({
    url: '/monitor/job',
    method: 'put',
    data: data
  });
}

// 删除定时任务调度
/**
 * 删除定时任务。
 *
 * @remarks
 * 支持单个或批量主键的接口由后端决定，页面调用前必须完成二次确认。
 */
export function delJob(jobId: string | number | Array<string | number>): AxiosPromise<void> {
  return request({
    url: '/monitor/job/' + jobId,
    method: 'delete'
  });
}

// 任务状态修改
/**
 * 变更JobStatus状态或业务属性。
 *
 * @remarks
 * 状态值必须与后端字典和页面开关保持一致，失败时页面应回滚可见状态。
 */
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
/**
 * 立即执行定时任务操作。
 *
 * @remarks
 * 该接口会触发后端动作，页面只提交必要标识并展示执行结果。
 */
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
