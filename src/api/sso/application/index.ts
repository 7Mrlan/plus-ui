import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  ApplicationAuthSourceResponse,
  ApplicationForm,
  ApplicationQuery,
  ApplicationVO,
  AppOAuthAllOption,
  OAuthAuthorizeQuery,
  OAuthAuthorizeRequest,
  OAuthGenericResponse,
  OAuthTokenRequest,
  OAuthUserInfoQuery
} from './types';

/**
 * 查询 OAuth 应用列表。
 */
export function listApplication(query: ApplicationQuery): AxiosPromise<PageResult<ApplicationVO>> {
  return request({
    url: '/app/oauth/list',
    method: 'get',
    params: query
  });
}

/**
 * 查询所有归属应用下拉项。
 *
 * @remarks
 * 当前确认契约为 `{ code, msg, data: [{ appId, appName }] }`，调用方使用 `appId` 作为菜单筛选和导入值。
 */
export function listAppOAuthAll(): AxiosPromise<AppOAuthAllOption[]> {
  return request({
    url: '/app/oauth/all',
    method: 'get'
  });
}

/**
 * 查询 OAuth 应用详情。
 */
export function getApplication(appId: string | number): AxiosPromise<ApplicationVO> {
  return request({
    url: `/app/oauth/${appId}`,
    method: 'get'
  });
}

/**
 * 新增 OAuth 应用配置。
 *
 * @remarks
 * 请求体使用应用表单对象，应用标识、回调地址和授权来源必须与后端应用管理契约一致。
 */
export function addApplication(data: ApplicationForm): AxiosPromise<OAuthGenericResponse> {
  return request({
    url: '/app/oauth',
    method: 'post',
    data
  });
}

/**
 * 修改 OAuth 应用，后端约束 AppKey 不允许变更。
 */
export function updateApplication(data: ApplicationForm): AxiosPromise<OAuthGenericResponse> {
  return request({
    url: '/app/oauth',
    method: 'put',
    data
  });
}

/**
 * 删除一个或多个 OAuth 应用配置。
 *
 * @remarks
 * 该操作会影响应用授权入口，页面调用前必须完成二次确认。
 */
export function delApplication(appIds: string | number | Array<string | number>): AxiosPromise<OAuthGenericResponse> {
  return request({
    url: `/app/oauth/${appIds}`,
    method: 'delete'
  });
}

/**
 * 获取可绑定到应用的第三方授权来源。
 */
export function listApplicationAuthSources(): AxiosPromise<ApplicationAuthSourceResponse> {
  return request({
    url: '/app/oauth/auth-sources',
    method: 'get'
  });
}

/**
 * 获取授权确认页需要展示的应用授权信息。
 */
export function getOAuthAuthorizeInfo(query: OAuthAuthorizeQuery): AxiosPromise<OAuthGenericResponse> {
  return request({
    url: '/app/oauth/authorize',
    method: 'get',
    params: query
  });
}

/**
 * 用户确认授权并生成授权码重定向地址。
 */
export function confirmOAuthAuthorize(data: OAuthAuthorizeRequest): AxiosPromise<OAuthGenericResponse> {
  return request({
    url: '/app/oauth/authorize',
    method: 'post',
    data
  });
}

/**
 * 使用授权码换取授权信息。
 */
export function exchangeOAuthToken(data: OAuthTokenRequest): AxiosPromise<OAuthGenericResponse> {
  return request({
    url: '/app/oauth/token',
    method: 'post',
    data
  });
}

/**
 * 根据授权码和应用标识获取用户信息。
 */
export function getOAuthUserInfo(query: OAuthUserInfoQuery): AxiosPromise<OAuthGenericResponse> {
  return request({
    url: '/app/oauth/userinfo',
    method: 'get',
    params: query
  });
}
