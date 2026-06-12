import type { PostVO } from '@/api/system/post/types';
import type { RoleVO } from '@/api/system/role/types';
import type { ApiResult } from '@/utils/api-types';

/**
 * 用户信息
 */
export interface UserInfo {
  user: UserVO;
  roles: string[];
  permissions: string[];
}

/**
 * 用户查询对象类型
 */
export interface UserQuery extends PageQuery {
  userName?: string;
  nickName?: string;
  phonenumber?: string;
  status?: string;
  deptId?: string | number;
  roleId?: string | number;
  userIds?: string | number | (string | number)[] | undefined;
}

/**
 * 用户返回对象
 */
export interface UserVO extends BaseEntity {
  userId: string | number;
  deptId: number;
  userName: string;
  nickName: string;
  userType: string;
  email: string;
  phonenumber: string;
  sex: string;
  avatar: string;
  status: string;
  delFlag: string;
  loginIp: string;
  loginDate: string;
  remark: string;
  deptName: string;
  /** 详情接口可能返回嵌套部门 */
  dept?: { deptName?: string };
  roles: RoleVO[];
  roleIds: Array<string | number>;
  postIds: Array<string | number>;
  roleId?: string | number;
  /** RuoYi.Net 列表不保证返回该字段，超级管理员判断以 userId 为准。 */
  admin?: boolean;
}

/**
 * 用户表单类型
 */
export interface UserForm {
  userId?: string | number;
  deptId?: number | string | null;
  userName: string;
  nickName?: string;
  password: string;
  phonenumber?: string;
  email?: string;
  sex?: string;
  status: string;
  remark?: string;
  postIds: Array<string | number> | null;
  roleIds: Array<string | number> | null;
}

/**
 * 个人资料表单类型
 */
export interface UserProfileForm {
  nickName?: string;
  phonenumber?: string;
  email?: string;
  sex?: string;
  avatar?: string;
}

/**
 * 用户详情接口的顶层选项数据。
 */
export interface UserDetailOptions {
  user?: UserVO;
  roles?: RoleVO[];
  roleIds?: Array<string | number>;
  posts?: PostVO[];
  postIds?: Array<string | number>;
}

/**
 * RuoYi.Net 用户详情响应，data 为用户对象，岗位和角色选项在顶层返回。
 */
export interface UserDetailResponse extends ApiResult<UserVO>, UserDetailOptions {}

/**
 * RuoYi.Net 个人资料响应，data 为用户对象，角色/岗位分组在顶层返回。
 */
export interface UserProfileResponse extends ApiResult<UserVO> {
  roleGroup?: string;
  postGroup?: string;
}

export interface ResetPwdForm {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}
