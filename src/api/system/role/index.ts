import type { UserQuery, UserVO } from '@/api/system/user/types';
import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  AuthUserBatchPayload,
  AuthUserCancelPayload,
  RoleDeptTree,
  RoleForm,
  RoleOwnedDeptBatchPayload,
  RoleQuery,
  RoleSubmitForm,
  RoleVO
} from './types';
/**
 * 查询角色列表。
 *
 * @remarks
 * 查询参数通过 query string 发送，返回结构以当前 API 适配器类型为准。
 */
export const listRole = (query: RoleQuery): AxiosPromise<PageResult<RoleVO>> => {
  return request({
    url: '/system/role/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询角色详情。
 *
 * @remarks
 * 角色主键来自列表行或选择状态，返回值用于编辑弹窗和权限配置回显。
 */
export const getRole = (roleId: string | number): AxiosPromise<RoleVO> => {
  return request({
    url: '/system/role/' + roleId,
    method: 'get'
  });
};

/**
 * 新增系统角色。
 *
 * @remarks
 * 请求体使用角色保存对象，应用权限通过 appIds 提交，菜单权限通过 menuAppMap 分应用提交。
 */
export const addRole = (data: RoleSubmitForm) => {
  return request({
    url: '/system/role',
    method: 'post',
    data: data
  });
};

/**
 * 修改角色基础信息。
 *
 * @remarks
 * 后端当前角色更新接口使用 PUT /system/role；请求体必须包含角色主键，数据权限变更应走 `dataScope` 接口。
 */
export const updateRole = (data: RoleSubmitForm) => {
  return request({
    url: '/system/role',
    method: 'put',
    data: data
  });
};

/**
 * 授权角色菜单权限。
 *
 * @remarks
 * 分配权限弹窗保存时调用 PUT /system/role/authMenu，请求体同时提交 appIds 和 menuAppMap。
 */
export const authMenu = (data: RoleSubmitForm) => {
  return request({
    url: '/system/role/authMenu',
    method: 'put',
    data: data
  });
};

/**
 * 角色数据权限
 */
export const dataScope = (data: RoleForm) => {
  return request({
    url: '/system/role/dataScope',
    method: 'put',
    data: data
  });
};

/**
 * 批量设置多个角色的归属部门。
 *
 * @remarks
 * 请求体中的每个 `roleIds` 项都会写入同一份 `deptIds`；接口使用 `PUT /system/role/ownedDept/batch`。
 */
export const batchSetRoleOwnedDept = (data: RoleOwnedDeptBatchPayload): AxiosPromise<unknown> => {
  return request({
    url: '/system/role/ownedDept/batch',
    method: 'put',
    data: data
  });
};

/**
 * 角色状态修改
 */
export const changeRoleStatus = (roleId: string | number, status: string) => {
  const data = {
    roleId,
    status
  };
  return request({
    url: '/system/role/changeStatus',
    method: 'put',
    data: data
  });
};

/**
 * 删除系统角色。
 *
 * @remarks
 * 支持单个或批量角色主键，页面调用前必须完成二次确认。
 */
export const delRole = (roleId: Array<string | number> | string | number) => {
  return request({
    url: '/system/role/' + roleId,
    method: 'delete'
  });
};

/**
 * 查询角色已授权用户列表
 */
export const allocatedUserList = (query: UserQuery): AxiosPromise<PageResult<UserVO>> => {
  return request({
    url: '/system/role/authUser/allocatedList',
    method: 'get',
    params: query
  });
};

/**
 * 查询角色未授权用户列表
 */
export const unallocatedUserList = (query: UserQuery): AxiosPromise<PageResult<UserVO>> => {
  return request({
    url: '/system/role/authUser/unallocatedList',
    method: 'get',
    params: query
  });
};

/**
 * 取消用户授权角色
 */
export const authUserCancel = (data: AuthUserCancelPayload) => {
  return request({
    url: '/system/role/authUser/cancel',
    method: 'put',
    data: data
  });
};

/**
 * 批量取消用户授权角色
 */
export const authUserCancelAll = (data: AuthUserBatchPayload) => {
  return request({
    url: '/system/role/authUser/cancelAll',
    method: 'put',
    params: data
  });
};

/**
 * 授权用户选择
 */
export const authUserSelectAll = (data: AuthUserBatchPayload) => {
  return request({
    url: '/system/role/authUser/selectAll',
    method: 'put',
    params: data
  });
};
// 根据角色ID查询部门树结构
/**
 * 调用TreeSelect接口。
 *
 * @remarks
 * 请求路径和参数保持当前后端契约，前端不在 API 层改写业务语义。
 */
export const deptTreeSelect = (roleId: string | number): AxiosPromise<RoleDeptTree> => {
  return request({
    url: '/system/role/deptTree/' + roleId,
    method: 'get'
  });
};

export default {
  listRole,
  getRole
};
