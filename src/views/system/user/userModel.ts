import type { LocationQueryRaw, LocationQueryValue } from 'vue-router';
import type { DeptTreeVO } from '@/api/system/dept/types';
import type { PostVO } from '@/api/system/post/types';
import type { RoleVO } from '@/api/system/role/types';
import type { UserDetailPayload, UserForm, UserQuery, UserType, UserVO } from '@/api/system/user/types';

/** 从分配角色页返回用户列表时允许回填到筛选栏的 query 字段白名单。 */
export const userListRouteQueryKeys = ['userName', 'nickName', 'phonenumber', 'status', 'deptId', 'roleId'] as const;

/** 从分配角色页返回时允许恢复的分页字段，避免把非列表状态写回查询表单。 */
export const userListPageRouteQueryKeys = ['pageNum', 'pageSize'] as const;

/** 用户列表允许随路由恢复的筛选字段名。 */
export type UserListRouteQueryKey = (typeof userListRouteQueryKeys)[number];
/** 用户列表允许随路由恢复的分页字段名。 */
export type UserListPageRouteQueryKey = (typeof userListPageRouteQueryKeys)[number];

/** 后端用户类型：系统用户，可在用户管理编辑弹窗维护资料。 */
export const SYSTEM_USER_TYPE: UserType = 0;

/** 后端用户类型：域账号，资料由目录同步维护，编辑弹窗仅允许查看或切回系统用户。 */
export const DOMAIN_USER_TYPE: UserType = 1;

/**
 * 用户新增/编辑接口返回的候选资料。
 *
 * @remarks
 * 后端可能把岗位、角色和已选编号放在独立字段，也可能随 `user` 一起返回；页面统一解析后再写入表单，避免编辑时清空已有关系。
 */
export interface ResolvedUserInfo {
  /** 详情接口中的用户主体；新增候选资料接口可能只返回岗位和角色候选项。 */
  user?: UserVO;
  /** 岗位候选列表，保留接口原始候选资料供后续表单能力扩展使用。 */
  posts: PostVO[];
  /** 当前用户已绑定的岗位主键集合，直接写入用户编辑表单。 */
  postIds: Array<string | number>;
  /** 角色候选列表，保留接口原始候选资料供后续表单能力扩展使用。 */
  roles: RoleVO[];
  /** 当前用户已绑定的角色主键集合，直接写入用户编辑表单。 */
  roleIds: Array<string | number>;
}

/** 创建用户表单初始值，每次返回新数组，避免弹窗重置复用旧授权引用。 */
export function createInitialUserForm(): UserForm {
  return {
    userId: undefined,
    deptId: undefined,
    userName: '',
    nickName: undefined,
    userType: SYSTEM_USER_TYPE,
    password: '',
    phonenumber: undefined,
    email: undefined,
    sex: undefined,
    status: '0',
    remark: '',
    postIds: [],
    roleIds: []
  };
}

/** 创建用户列表查询初始值，字段保持和后端用户列表契约一致。 */
export function createInitialUserQuery(): UserQuery {
  return {
    pageNum: 1,
    pageSize: 10,
    userName: '',
    nickName: '',
    phonenumber: '',
    status: '',
    deptId: '',
    roleId: ''
  };
}

/**
 * 规范化用户详情接口响应。
 *
 * @remarks
 * `postIds` / `roleIds` 优先使用后端顶层字段；缺失时才读取用户对象上的同名字段，保持当前确认过的两种响应来源都能回填表单。
 */
export function resolveUserInfoPayload(data: UserDetailPayload): ResolvedUserInfo {
  const user = data.user;
  return {
    user,
    posts: data.posts ?? [],
    postIds: data.postIds ?? user?.postIds ?? [],
    roles: data.roles ?? [],
    roleIds: data.roleIds ?? user?.roleIds ?? []
  };
}

/**
 * 从列表行或详情用户对象中提取可写入表单的字段。
 *
 * @remarks
 * 只复制用户编辑表单支持的字段，避免把列表行上的部门对象、时间字段或后端只读字段带入提交 payload。
 */
export function pickUserFormFields(user?: Partial<UserVO | UserForm>): Partial<UserForm> {
  if (!user) {
    return {};
  }
  return {
    userId: user.userId,
    deptId: user.deptId,
    userName: user.userName ?? '',
    nickName: user.nickName,
    userType: user.userType ?? SYSTEM_USER_TYPE,
    phonenumber: user.phonenumber,
    email: user.email,
    sex: user.sex,
    status: user.status ?? '0',
    remark: user.remark,
    postIds: 'postIds' in user && user.postIds ? user.postIds : [],
    roleIds: 'roleIds' in user && user.roleIds ? user.roleIds : []
  };
}

/** 判断当前用户行是否为后端保护的管理员账号。 */
export function isProtectedAdminUser(row: Partial<UserVO>): boolean {
  return String(row.userId) === '1';
}

/** 判断批量操作目标里是否包含后端保护的超级管理员账号。 */
export function includesProtectedAdminUser(userIds: string | number | Array<string | number> | undefined): boolean {
  const targetUserIds = Array.isArray(userIds) ? userIds : [userIds];
  return targetUserIds.some(userId => String(userId) === '1');
}

/** 判断用户表单是否处于新增模式。 */
export function isCreateUserForm(model: UserForm): boolean {
  return model.userId === undefined || model.userId === null;
}

/** 判断当前用户类型是否允许编辑资料字段；域账号只保留查看和类型切换能力。 */
export function canEditUserProfile(model: UserForm): boolean {
  return model.userType === SYSTEM_USER_TYPE;
}

/** 判断当前用户表单是否允许编辑部门、岗位和角色关系。 */
export function canEditUserRelations(model: UserForm, currentUserId: string | number | undefined): boolean {
  return model.userId === undefined || model.userId === null || String(model.userId) !== String(currentUserId);
}

/**
 * 读取系统参数接口返回的配置值。
 *
 * @remarks
 * `getConfigKey` 当前只把密码初始值放在 `data` 字段，单独封装是为了让调用处不依赖完整响应对象。
 */
export function resolveConfigValue(response: { data: string }): string {
  return response.data;
}

/** 过滤禁用的部门，并返回独立的新树，避免污染左侧完整部门树。 */
export function filterDisabledDept(deptList: DeptTreeVO[]): DeptTreeVO[] {
  return deptList.reduce<DeptTreeVO[]>((result, dept) => {
    if (dept.disabled) {
      return result;
    }
    result.push({
      ...dept,
      children: dept.children?.length ? filterDisabledDept(dept.children) : []
    });
    return result;
  }, []);
}

/** 读取单值路由参数，数组参数只使用第一个有效值。 */
export function readRouteQueryValue(value: LocationQueryValue | LocationQueryValue[] | undefined): string | undefined {
  const firstValue = Array.isArray(value) ? value[0] : value;
  if (firstValue === undefined || firstValue === null || firstValue === '') {
    return undefined;
  }
  return firstValue;
}

/** 读取正整数分页参数，非法值保持页面默认值。 */
export function readPositiveRouteQueryNumber(
  value: LocationQueryValue | LocationQueryValue[] | undefined
): number | undefined {
  const rawValue = readRouteQueryValue(value);
  if (rawValue === undefined) {
    return undefined;
  }
  const parsedValue = Number(rawValue);
  return Number.isInteger(parsedValue) && parsedValue > 0 ? parsedValue : undefined;
}

/** 将非空查询值写入路由参数对象。 */
export function appendRouteQueryValue(
  query: LocationQueryRaw,
  key: string,
  value: string | number | undefined | null
): LocationQueryRaw {
  if (value === undefined || value === null || String(value) === '') {
    return query;
  }
  return {
    ...query,
    [key]: String(value)
  };
}

/**
 * 把用户导入接口返回的 HTML 片段转成弹窗可读文本。
 *
 * @remarks
 * 后端返回内容用于展示批量导入成功/失败明细，不作为富文本渲染，清理标签可以避免接口消息污染弹窗 DOM。
 */
export function formatImportResultMessage(message: unknown): string {
  return String(message ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/&nbsp;/gi, ' ')
    .replace(/<[^>]+>/g, '');
}
