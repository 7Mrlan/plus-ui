import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { LoginInfoQuery, LoginInfoVO } from './types';

// 查询登录日志列表
/**
 * 查询接口列表。
 *
 * @remarks
 * 查询参数通过 query string 发送，返回结构以当前 API 适配器类型为准。
 */
export function list(query: LoginInfoQuery): AxiosPromise<PageResult<LoginInfoVO>> {
  return request({
    url: '/monitor/logininfor/list',
    method: 'get',
    params: query
  });
}

/**
 * 查询当前登录用户的登录审计日志。
 *
 * @remarks
 * 该接口只返回当前会话所属账号的记录，分页参数通过 query string 发送。
 */
export function listMyLoginInfo(query: PageQuery): AxiosPromise<PageResult<LoginInfoVO>> {
  return request({
    url: '/monitor/logininfor/myList',
    method: 'get',
    params: query
  });
}

/**
 * 强制指定登录记录对应的在线会话下线。
 *
 * @remarks
 * 仅当登录记录处于在线状态时调用；接口按登录日志主键定位要强退的会话。
 */
export function forceLogout(infoId: string | number): AxiosPromise<void> {
  return request({
    url: '/monitor/logininfor/forceLogout/' + infoId,
    method: 'delete'
  });
}

// 删除登录日志
/**
 * 删除登录日志。
 *
 * @remarks
 * 支持单个或批量主键的接口由后端决定，页面调用前必须完成二次确认。
 */
export function delLoginInfo(infoId: string | number | Array<string | number>) {
  return request({
    url: '/monitor/logininfor/' + infoId,
    method: 'delete'
  });
}

// 解锁用户登录状态
/**
 * 调用unlockLoginInfo接口。
 *
 * @remarks
 * 请求路径和参数保持当前后端契约，前端不在 API 层改写业务语义。
 */
export function unlockLoginInfo(userName: string | Array<string>) {
  return request({
    url: '/monitor/logininfor/unlock/' + userName,
    method: 'get'
  });
}

// 清空登录日志
/**
 * 清理登录日志数据。
 *
 * @remarks
 * 该操作会影响后端缓存或日志数据，调用前应由页面完成确认。
 */
export function cleanLoginInfo() {
  return request({
    url: '/monitor/logininfor/clean',
    method: 'delete'
  });
}
