import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import { type DeptDefaultRolePayload, type DeptForm, type DeptQuery, type DeptVO } from './types';

// 查询部门列表
/**
 * 查询部门列表。
 *
 * @remarks
 * 查询参数通过 query string 发送，返回结构以当前 API 适配器类型为准。
 */
export const listDept = (query?: DeptQuery) => {
  return request({
    url: '/system/dept/list',
    method: 'get',
    params: query
  });
};

// 查询部门列表（排除节点）
/**
 * 查询DeptExcludeChild列表。
 *
 * @remarks
 * 查询参数通过 query string 发送，返回结构以当前 API 适配器类型为准。
 */
export const listDeptExcludeChild = (deptId: string | number): AxiosPromise<DeptVO[]> => {
  return request({
    url: '/system/dept/list/exclude/' + deptId,
    method: 'get'
  });
};

// 查询部门详细
/**
 * 查询部门详情。
 *
 * @remarks
 * 主键来自列表行、路由参数或选择状态，返回值用于详情展示或编辑回显。
 */
export const getDept = (deptId: string | number): AxiosPromise<DeptVO> => {
  return request({
    url: '/system/dept/' + deptId,
    method: 'get'
  });
};

// 新增部门
/**
 * 新增部门。
 *
 * @remarks
 * 请求体使用表单对象，字段必须与后端新增接口契约保持一致。
 */
export const addDept = (data: DeptForm) => {
  return request({
    url: '/system/dept',
    method: 'post',
    data: data
  });
};

// 修改部门
/**
 * 修改部门。
 *
 * @remarks
 * 请求体通常需要包含主键字段，具体校验以后端保存接口为准。
 */
export const updateDept = (data: DeptForm) => {
  return request({
    url: '/system/dept',
    method: 'put',
    data: data
  });
};

/**
 * 设置部门默认角色。
 *
 * @remarks
 * 只用于部门用户设置弹窗保存默认角色，不替代完整部门编辑接口。
 */
export const setDeptDefaultRole = (data: DeptDefaultRolePayload): AxiosPromise<boolean> => {
  return request({
    url: '/system/dept/defaultRole',
    method: 'put',
    data: data
  });
};

// 删除部门
/**
 * 删除部门。
 *
 * @remarks
 * 支持单个或批量主键的接口由后端决定，页面调用前必须完成二次确认。
 */
export const delDept = (deptId: number | string) => {
  return request({
    url: '/system/dept/' + deptId,
    method: 'delete'
  });
};

/**
 * 从 AD 同步部门数据。
 *
 * @remarks
 * 该接口不接收页面参数，只负责同步部门数据。
 */
export const syncDeptFromAd = (): AxiosPromise<unknown> => {
  return request({
    url: '/system/dept/sync/ad',
    method: 'post'
  });
};
