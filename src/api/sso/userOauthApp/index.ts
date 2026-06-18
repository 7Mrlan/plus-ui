import type { PageResult } from '@/api/types';
import type { ApiResult, AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { UserOAuthAppForm, UserOAuthAppListLike, UserOAuthAppQuery, UserOAuthAppVO } from './types';

const userOAuthAppEndpoints = {
  list: '/app/user-oauth-app/list',
  detail: (id: string | number): string => `/app/user-oauth-app/${id}`,
  create: '/app/user-oauth-app',
  update: '/app/user-oauth-app',
  remove: (ids: string | number | Array<string | number>): string => `/app/user-oauth-app/${ids}`,
  visit: (appId: string | number): string => `/app/user-oauth-app/visit/${appId}`,
  toggleFavorite: (appId: string | number): string => `/app/user-oauth-app/toggle-favorite/${appId}`,
  favorite: (appId: string | number): string => `/app/user-oauth-app/favorite/${appId}`,
  recent: '/app/user-oauth-app/recent',
  favorites: '/app/user-oauth-app/favorites',
  relation: (appId: string | number): string => `/app/user-oauth-app/relation/${appId}`,
  removeByUser: (userId: string | number): string => `/app/user-oauth-app/by-user/${userId}`,
  removeByApp: (appId: string | number): string => `/app/user-oauth-app/by-app/${appId}`
};

const stringifyPayload = (payload: unknown): string => {
  try {
    return JSON.stringify(payload ?? null);
  } catch {
    return '[unserializable payload]';
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const isUserOAuthAppVO = (value: unknown): value is UserOAuthAppVO => {
  if (!isRecord(value)) {
    return false;
  }
  return value.appId !== undefined || value.appName !== undefined || value.id !== undefined;
};

const isUserOAuthAppList = (value: unknown): value is UserOAuthAppVO[] => {
  return Array.isArray(value) && value.every(isUserOAuthAppVO);
};

const readRowsFromListLike = (value: unknown): UserOAuthAppVO[] | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const listLike = value as UserOAuthAppListLike;
  if (isUserOAuthAppList(listLike.rows)) {
    return listLike.rows;
  }
  return undefined;
};

/**
 * recent/favorites 的 Swagger 响应未声明 schema，统一只接受数组或分页 rows 两类真实列表形状。
 */
const normalizeUserOAuthAppList = (payload: unknown, endpoint: string): UserOAuthAppVO[] => {
  if (isUserOAuthAppList(payload)) {
    return payload;
  }
  const topRows = readRowsFromListLike(payload);
  if (topRows) {
    return topRows;
  }
  if (isRecord(payload)) {
    const dataRows = readRowsFromListLike(payload.data);
    if (dataRows) {
      return dataRows;
    }
    if (isUserOAuthAppList(payload.data)) {
      return payload.data;
    }
  }
  throw new Error(`用户应用列表响应结构不支持: endpoint=${endpoint}, response=${stringifyPayload(payload)}`);
};

/**
 * 查询当前用户可见的 OAuth 应用关系列表。
 */
export function listUserOAuthApps(query: UserOAuthAppQuery): AxiosPromise<PageResult<UserOAuthAppVO>> {
  return request({
    url: userOAuthAppEndpoints.list,
    method: 'get',
    params: query
  });
}

/**
 * 查询当前用户与应用的关系详情。
 */
export function getUserOAuthApp(id: string | number): AxiosPromise<UserOAuthAppVO> {
  return request({
    url: userOAuthAppEndpoints.detail(id),
    method: 'get'
  });
}

/**
 * 新增用户与应用的关系记录。
 */
export function addUserOAuthApp(data: UserOAuthAppForm): AxiosPromise<Record<string, unknown>> {
  return request({
    url: userOAuthAppEndpoints.create,
    method: 'post',
    data
  });
}

/**
 * 修改用户与应用的关系记录。
 */
export function updateUserOAuthApp(data: UserOAuthAppForm): AxiosPromise<Record<string, unknown>> {
  return request({
    url: userOAuthAppEndpoints.update,
    method: 'put',
    data
  });
}

/**
 * 删除一个或多个用户应用关系记录。
 */
export function delUserOAuthApp(ids: string | number | Array<string | number>): AxiosPromise<Record<string, unknown>> {
  return request({
    url: userOAuthAppEndpoints.remove(ids),
    method: 'delete'
  });
}

/**
 * 记录当前用户访问应用，本期不负责真实授权跳转。
 */
export function recordUserOAuthAppVisit(appId: string | number): AxiosPromise<Record<string, unknown>> {
  return request({
    url: userOAuthAppEndpoints.visit(appId),
    method: 'post'
  });
}

/**
 * 切换当前用户对应用的收藏状态。
 */
export function toggleUserOAuthAppFavorite(appId: string | number): AxiosPromise<Record<string, unknown>> {
  return request({
    url: userOAuthAppEndpoints.toggleFavorite(appId),
    method: 'post'
  });
}

/**
 * 设置当前用户对应用的收藏状态。
 */
export function setUserOAuthAppFavorite(appId: string | number, isFavorite: boolean): AxiosPromise<Record<string, unknown>> {
  return request({
    url: userOAuthAppEndpoints.favorite(appId),
    method: 'post',
    params: {
      isFavorite
    }
  });
}

/**
 * 查询当前用户最近访问应用，接口响应形状由适配器统一收窄。
 */
export async function listRecentUserOAuthApps(limit: number): Promise<UserOAuthAppVO[]> {
  const response = (await request({
    url: userOAuthAppEndpoints.recent,
    method: 'get',
    params: {
      limit
    }
  })) as ApiResult<UserOAuthAppVO[] | UserOAuthAppListLike> | UserOAuthAppVO[] | UserOAuthAppListLike;
  return normalizeUserOAuthAppList(response, userOAuthAppEndpoints.recent);
}

/**
 * 查询当前用户收藏应用，接口响应形状由适配器统一收窄。
 */
export async function listFavoriteUserOAuthApps(): Promise<UserOAuthAppVO[]> {
  const response = (await request({
    url: userOAuthAppEndpoints.favorites,
    method: 'get'
  })) as ApiResult<UserOAuthAppVO[] | UserOAuthAppListLike> | UserOAuthAppVO[] | UserOAuthAppListLike;
  return normalizeUserOAuthAppList(response, userOAuthAppEndpoints.favorites);
}

/**
 * 查询当前用户与指定应用的关系记录。
 */
export function getUserOAuthAppRelation(appId: string | number): AxiosPromise<UserOAuthAppVO> {
  return request({
    url: userOAuthAppEndpoints.relation(appId),
    method: 'get'
  });
}

/**
 * 按用户 ID 删除全部应用关系记录，管理员维护时使用。
 */
export function delUserOAuthAppsByUser(userId: string | number): AxiosPromise<Record<string, unknown>> {
  return request({
    url: userOAuthAppEndpoints.removeByUser(userId),
    method: 'delete'
  });
}

/**
 * 按应用 ID 删除全部用户关系记录，管理员维护时使用。
 */
export function delUserOAuthAppsByApp(appId: string | number): AxiosPromise<Record<string, unknown>> {
  return request({
    url: userOAuthAppEndpoints.removeByApp(appId),
    method: 'delete'
  });
}
