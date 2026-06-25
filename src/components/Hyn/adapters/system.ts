import type { PostQuery, PostVO } from '@/api/system/post/types';
import type { RoleQuery, RoleVO } from '@/api/system/role/types';
import type { UserQuery, UserVO } from '@/api/system/user/types';
import type { HynEntityAdapter, HynEntityKey } from '../types';
import { getPost, listPost } from '@/api/system/post';
import { getRole, listRole } from '@/api/system/role';
import api from '@/api/system/user';

/** 将详情接口并发结果按传入 key 顺序返回，缺失实体会直接过滤。 */
async function fetchEntitiesByKeys<TRow>(
  keys: HynEntityKey[],
  fetchOne: (key: HynEntityKey) => Promise<{ data?: TRow }>
): Promise<TRow[]> {
  const responses = await Promise.all(keys.map(key => fetchOne(key)));
  return responses.map(response => response.data).filter((row): row is TRow => Boolean(row));
}

/**
 * 系统用户实体适配器。
 *
 * @remarks
 * 供 HynRemoteSelect 和 HynEntityPicker 选择用户时复用，禁用态跟随用户状态字段。
 */
export const userEntityAdapter: HynEntityAdapter<UserVO, UserQuery> = {
  async fetchPage(query) {
    const response = await api.listUser(query);
    return response.data ?? { rows: [], total: 0 };
  },
  async fetchByKeys(keys) {
    const responses = await Promise.all(keys.map(key => api.getUser(key)));
    return responses
      .map(response => response.data ?? response.user)
      .filter((row): row is UserVO => Boolean(row));
  },
  getKey: row => row.userId,
  getLabel: row => row.nickName || row.userName,
  getDisabled: row => row.status === '1',
  createInitialQuery: () => ({
    pageNum: 1,
    pageSize: 10,
    userName: '',
    nickName: '',
    phonenumber: '',
    status: '',
    deptId: '',
    roleId: ''
  })
};

/**
 * 系统角色实体适配器。
 *
 * @remarks
 * 供授权、用户管理和业务表单选择角色时复用，禁用态跟随角色状态字段。
 */
export const roleEntityAdapter: HynEntityAdapter<RoleVO, RoleQuery> = {
  async fetchPage(query) {
    const response = await listRole(query);
    return response.data ?? { rows: [], total: 0 };
  },
  fetchByKeys: keys => fetchEntitiesByKeys<RoleVO>(keys, key => getRole(key)),
  getKey: row => row.roleId,
  getLabel: row => row.roleName,
  getDisabled: row => row.status === '1',
  createInitialQuery: () => ({
    pageNum: 1,
    pageSize: 10,
    roleName: '',
    roleKey: '',
    status: ''
  })
};

/**
 * 系统岗位实体适配器。
 *
 * @remarks
 * 供用户表单和业务表单选择岗位时复用，禁用态跟随岗位状态字段。
 */
export const postEntityAdapter: HynEntityAdapter<PostVO, PostQuery> = {
  async fetchPage(query) {
    const response = await listPost(query);
    return response.data ?? { rows: [], total: 0 };
  },
  fetchByKeys: keys => fetchEntitiesByKeys<PostVO>(keys, key => getPost(key)),
  getKey: row => row.postId,
  getLabel: row => row.postName,
  getDisabled: row => row.status === '1',
  createInitialQuery: () => ({
    pageNum: 1,
    pageSize: 10,
    postCode: '',
    postName: '',
    status: ''
  })
};
