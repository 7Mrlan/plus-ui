import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { SsoAuthorizeCodeRequest, SsoAuthorizeCodeResult } from './types';

/**
 * 使用浏览器持有的 SSO token 换取一次性 OAuth 授权码。
 *
 * @remarks
 * 接口不读取 Cookie。`isToken: false` 阻止全局请求拦截器用其他会话覆盖显式传入的 Bearer token；
 * 401 由认证入口页面静默接收，避免弹出业务页的重新登录确认框。
 */
export function getSsoAuthorizeCode(requestData: SsoAuthorizeCodeRequest): AxiosPromise<SsoAuthorizeCodeResult> {
  const { token, ...params } = requestData;
  return request({
    url: '/sso/oauth/authorize/code',
    method: 'get',
    params,
    headers: {
      isToken: false,
      Authorization: `Bearer ${token}`
    },
    silentUnauthorized: true
  });
}
