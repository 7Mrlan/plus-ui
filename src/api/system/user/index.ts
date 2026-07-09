import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import { parseStrEmpty } from '@/utils/platform';
import request from '@/utils/request';
import type { DeptTreeVO } from './../dept/types';
import type {
  AvatarUploadPayload,
  SyncUserFromAdRequest,
  UserAuthRolePayload,
  UserDetailPayload,
  UserForm,
  UserProfilePayload,
  UserQuery,
  UserSocialAccountUnbindRequest,
  UserSocialAccountVO,
  UserVO
} from './types';

/**
 * 查询用户分页列表。
 *
 * @remarks
 * 查询参数通过 query string 发送，部门、角色和状态筛选保持后端用户管理契约。
 */
export const listUser = (query: UserQuery): AxiosPromise<PageResult<UserVO>> => {
  return request({
    url: '/system/user/list',
    method: 'get',
    params: query
  });
};

/**
 * 获取用户详情
 * @param userId
 */
export const getUser = (userId?: string | number): AxiosPromise<UserDetailPayload> => {
  return request({
    url: '/system/user/' + parseStrEmpty(userId),
    method: 'get'
  });
};

/**
 * 新增系统用户。
 *
 * @remarks
 * 请求体使用用户表单对象，岗位和角色集合直接提交给后端保存接口。
 */
export const addUser = (data: UserForm) => {
  return request({
    url: '/system/user',
    method: 'post',
    data: data
  });
};

/**
 * 修改系统用户。
 *
 * @remarks
 * 请求体必须包含用户主键，角色和岗位集合会覆盖当前用户授权关系。
 */
export const updateUser = (data: UserForm) => {
  return request({
    url: '/system/user',
    method: 'put',
    data: data
  });
};

/**
 * 删除用户
 * @param userId 用户ID
 */
export const delUser = (userId: Array<string | number> | string | number) => {
  return request({
    url: '/system/user/' + userId,
    method: 'delete'
  });
};

/**
 * 用户密码重置
 * @param userId 用户ID
 * @param password 密码
 */
export const resetUserPwd = (userId: string | number, password: string) => {
  const data = {
    userId,
    password
  };
  return request({
    url: '/system/user/resetPwd',
    method: 'put',
    data: data
  });
};

/**
 * 用户状态修改
 * @param userId 用户ID
 * @param status 用户状态
 */
export const changeUserStatus = (userId: number | string, status: string) => {
  const data = {
    userId,
    status
  };
  return request({
    url: '/system/user/changeStatus',
    method: 'put',
    data: data
  });
};

/**
 * 查询用户个人信息
 */
export const getUserProfile = (): AxiosPromise<UserProfilePayload> => {
  return request({
    url: '/system/user/profile',
    method: 'get'
  });
};

/**
 * 用户头像上传
 * @param data FormData
 */
export const uploadAvatar = (data: FormData): AxiosPromise<AvatarUploadPayload> => {
  return request({
    url: '/system/user/profile/avatar',
    method: 'post',
    data: data
  });
};

/**
 * 查询当前用户第三方账号列表。
 *
 * @remarks
 * 后端返回当前用户在各第三方来源下的绑定状态，业务数据必须放在标准 `ApiResult.data` 数组中。
 */
export const listUserSocialAccounts = (): AxiosPromise<UserSocialAccountVO[]> => {
  return request({
    url: '/system/user/social-accounts',
    method: 'get'
  });
};

/**
 * 解绑当前用户第三方账号。
 *
 * @remarks
 * 当前用户身份来自登录态，请求体只提交 `SourceType`，避免页面提交或猜测用户主键。
 */
export const unbindUserSocialAccount = (
  data: UserSocialAccountUnbindRequest
): AxiosPromise<unknown> => {
  return request({
    url: '/system/user/social-accounts/unbind',
    method: 'post',
    data: data,
    headers: {
      'Content-Type': 'application/json-patch+json'
    }
  });
};

/**
 * 查询授权角色
 * @param userId 用户ID
 */
export const getAuthRole = (userId: string | number): AxiosPromise<UserAuthRolePayload> => {
  return request({
    url: '/system/user/authRole/' + userId,
    method: 'get'
  });
};

/**
 * 保存授权角色
 * @param data 用户ID
 */
export const updateAuthRole = (data: { userId: string; roleIds: string }) => {
  return request({
    url: '/system/user/authRole',
    method: 'put',
    params: data
  });
};

/**
 * 查询部门下拉树结构
 */
export const deptTreeSelect = (): AxiosPromise<DeptTreeVO[]> => {
  return request({
    url: '/system/user/deptTree',
    method: 'get'
  });
};

/**
 * 从 AD 同步指定部门范围内的用户数据。
 *
 * @remarks
 * 请求体由部门列表当前选择构造，只负责同步域账号用户数据。
 */
export const syncUserFromAd = (data: SyncUserFromAdRequest): AxiosPromise<unknown> => {
  return request({
    url: '/system/user/sync-ad',
    method: 'post',
    data: data
  });
};

export default {
  listUser,
  getUser,
  addUser,
  updateUser,
  delUser,
  resetUserPwd,
  changeUserStatus,
  getUserProfile,
  uploadAvatar,
  listUserSocialAccounts,
  unbindUserSocialAccount,
  getAuthRole,
  updateAuthRole,
  deptTreeSelect,
  syncUserFromAd
};
