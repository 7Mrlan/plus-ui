import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { UserOAuthAppForm, UserOAuthAppQuery, UserOAuthAppStatistics, UserOAuthAppVO } from './types';

/** 用户应用关系接口端点集中表，路径来自当前 SSO 后端契约，页面层只调用封装函数。 */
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
  removeByApp: (appId: string | number): string => `/app/user-oauth-app/by-app/${appId}`,
  statistics: '/app/user-oauth-app/statistics'
};

/** 判断响应 data 是否为可读取字段的普通对象；列表接口不能把 null 或数组元素外的结构当作应用关系。 */
const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

/** 校验用户应用关系的最小可识别形态；当前只接受已确认的 appId/appName/id 作为有效关系标识。 */
const isUserOAuthAppVO = (value: unknown): value is UserOAuthAppVO => {
  if (!isRecord(value)) {
    return false;
  }
  return value.appId !== undefined || value.appName !== undefined || value.id !== undefined;
};

/** 校验 recent/favorites 这类轻量接口必须直接返回用户应用关系数组，不接受分页包装或裸对象。 */
const isUserOAuthAppList = (value: unknown): value is UserOAuthAppVO[] => {
  return Array.isArray(value) && value.every(isUserOAuthAppVO);
};

/**
 * 校验用户应用列表业务数据，recent/favorites 必须直接把数组放入标准 data 字段。
 */
const assertUserOAuthAppList = (payload: unknown, endpoint: string): UserOAuthAppVO[] => {
  if (isUserOAuthAppList(payload)) {
    return payload;
  }
  throw new Error(`${endpoint} 响应 data 必须是用户应用数组`);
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
 * 记录当前用户访问应用，真实授权跳转由页面使用 authorizeUrl 处理。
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
export function setUserOAuthAppFavorite(
  appId: string | number,
  isFavorite: boolean
): AxiosPromise<Record<string, unknown>> {
  return request({
    url: userOAuthAppEndpoints.favorite(appId),
    method: 'post',
    params: {
      isFavorite
    }
  });
}

/**
 * 查询当前用户最近访问应用。
 */
export async function listRecentUserOAuthApps(limit: number): Promise<UserOAuthAppVO[]> {
  const response = (await request({
    url: userOAuthAppEndpoints.recent,
    method: 'get',
    params: {
      limit
    }
  })) as Awaited<AxiosPromise<UserOAuthAppVO[]>>;
  return assertUserOAuthAppList(response.data, userOAuthAppEndpoints.recent);
}

/**
 * 查询当前用户收藏应用。
 */
export async function listFavoriteUserOAuthApps(): Promise<UserOAuthAppVO[]> {
  const response = (await request({
    url: userOAuthAppEndpoints.favorites,
    method: 'get'
  })) as Awaited<AxiosPromise<UserOAuthAppVO[]>>;
  return assertUserOAuthAppList(response.data, userOAuthAppEndpoints.favorites);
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

/**
 * 查询当前用户的应用汇总统计数据。
 */
export function getUserOAuthAppStatistics(): AxiosPromise<UserOAuthAppStatistics> {
  return request({
    url: userOAuthAppEndpoints.statistics,
    method: 'get'
  });
}
