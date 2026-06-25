import type { PageResult } from '@/api/types';
import type { ApiResult, AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  ApplicationAuthSourceResponse,
  ApplicationForm,
  ApplicationQuery,
  ApplicationVO,
  OAuthAuthorizeQuery,
  OAuthAuthorizeRequest,
  OAuthGenericResponse,
  OAuthTokenRequest,
  OAuthUserInfoQuery
} from './types';

/**
 * 将后端可能返回的裸对象统一包装成项目 API 结果，兼容 Swagger 未标明外层结构的详情接口。
 */
function normalizeApiResult<T>(response: ApiResult<T> | T): ApiResult<T> {
  if (response && typeof response === 'object' && ('data' in response || 'code' in response || 'msg' in response)) {
    return response as ApiResult<T>;
  }
  return {
    data: response as T
  };
}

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
 * 查询 OAuth 应用详情，兼容后端返回裸应用对象或 `{ data }` 包装对象。
 */
export async function getApplication(appId: string | number): AxiosPromise<ApplicationVO> {
  const response = (await request({
    url: `/app/oauth/${appId}`,
    method: 'get'
  })) as ApiResult<ApplicationVO> | ApplicationVO;
  return normalizeApiResult<ApplicationVO>(response);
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
export async function listApplicationAuthSources(): AxiosPromise<ApplicationAuthSourceResponse> {
  const response = (await request({
    url: '/app/oauth/auth-sources',
    method: 'get'
  })) as ApiResult<ApplicationAuthSourceResponse> | ApplicationAuthSourceResponse;
  return normalizeApiResult<ApplicationAuthSourceResponse>(response);
}

/**
 * 获取授权确认页需要展示的应用授权信息。
 */
export async function getOAuthAuthorizeInfo(query: OAuthAuthorizeQuery): AxiosPromise<OAuthGenericResponse> {
  const response = (await request({
    url: '/app/oauth/authorize',
    method: 'get',
    params: query
  })) as ApiResult<OAuthGenericResponse> | OAuthGenericResponse;
  return normalizeApiResult<OAuthGenericResponse>(response);
}

/**
 * 用户确认授权并生成授权码重定向地址。
 */
export async function confirmOAuthAuthorize(data: OAuthAuthorizeRequest): AxiosPromise<OAuthGenericResponse> {
  const response = (await request({
    url: '/app/oauth/authorize',
    method: 'post',
    data
  })) as ApiResult<OAuthGenericResponse> | OAuthGenericResponse;
  return normalizeApiResult<OAuthGenericResponse>(response);
}

/**
 * 使用授权码换取授权信息。
 */
export async function exchangeOAuthToken(data: OAuthTokenRequest): AxiosPromise<OAuthGenericResponse> {
  const response = (await request({
    url: '/app/oauth/token',
    method: 'post',
    data
  })) as ApiResult<OAuthGenericResponse> | OAuthGenericResponse;
  return normalizeApiResult<OAuthGenericResponse>(response);
}

/**
 * 根据授权码和应用标识获取用户信息。
 */
export async function getOAuthUserInfo(query: OAuthUserInfoQuery): AxiosPromise<OAuthGenericResponse> {
  const response = (await request({
    url: '/app/oauth/userinfo',
    method: 'get',
    params: query
  })) as ApiResult<OAuthGenericResponse> | OAuthGenericResponse;
  return normalizeApiResult<OAuthGenericResponse>(response);
}
