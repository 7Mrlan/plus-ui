import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { NoticeForm, NoticeQuery, NoticeVO } from './types';
// 查询公告列表
/**
 * 查询通知公告列表。
 *
 * @remarks
 * 查询参数通过 query string 发送，返回结构以当前 API 适配器类型为准。
 */
export function listNotice(query: NoticeQuery): AxiosPromise<PageResult<NoticeVO>> {
  return request({
    url: '/system/notice/list',
    method: 'get',
    params: query
  });
}

// 查询公告详细
/**
 * 查询通知公告详情。
 *
 * @remarks
 * 主键来自列表行、路由参数或选择状态，返回值用于详情展示或编辑回显。
 */
export function getNotice(noticeId: string | number): AxiosPromise<NoticeVO> {
  return request({
    url: '/system/notice/' + noticeId,
    method: 'get'
  });
}

// 新增公告
/**
 * 新增通知公告。
 *
 * @remarks
 * 请求体使用表单对象，字段必须与后端新增接口契约保持一致。
 */
export function addNotice(data: NoticeForm) {
  return request({
    url: '/system/notice',
    method: 'post',
    data: data
  });
}

// 修改公告
/**
 * 修改通知公告。
 *
 * @remarks
 * 请求体通常需要包含主键字段，具体校验以后端保存接口为准。
 */
export function updateNotice(data: NoticeForm) {
  return request({
    url: '/system/notice',
    method: 'put',
    data: data
  });
}

// 删除公告
/**
 * 删除通知公告。
 *
 * @remarks
 * 支持单个或批量主键的接口由后端决定，页面调用前必须完成二次确认。
 */
export function delNotice(noticeId: string | number | Array<string | number>) {
  return request({
    url: '/system/notice/' + noticeId,
    method: 'delete'
  });
}
