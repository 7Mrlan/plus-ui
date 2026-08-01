const legacySsoAuthorizeLoginPath = '/api/sso/oauth/authorize/login';
const frontendSsoAuthorizePath = '/sso/oauth/authorize';
const legacySsoAuthorizeParameterNames = ['appKey', 'silent', 'state', 'callback'] as const;

/**
 * 将后端仍返回的旧登录授权地址转换为前端授权页地址。
 *
 * @remarks
 * 仅识别当前站点 `/login?redirect=/api/sso/oauth/authorize/login` 这一已确认的历史 SSO 入口，
 * 其他外部授权地址保持不变。`silent` 等参数可能位于嵌套 redirect 或外层 login query，
 * 因此按嵌套地址优先、外层补充的规则读取。待后端直接返回 `/sso/oauth/authorize` 后删除此迁移。
 *
 * @param currentOrigin 当前前端站点的 origin；只转换同源旧入口，避免改写第三方登录跳转。
 */
export function resolveFrontendSsoAuthorizeUrl(authorizeUrl: string, currentOrigin: string): string {
  try {
    const loginUrl = new URL(authorizeUrl, currentOrigin);
    const frontendOrigin = new URL(currentOrigin).origin;
    const redirectUrl = loginUrl.searchParams.get('redirect');
    if (loginUrl.origin !== frontendOrigin || loginUrl.pathname !== '/login' || !redirectUrl) {
      return authorizeUrl;
    }

    const legacyAuthorizeUrl = new URL(redirectUrl, loginUrl.origin);
    if (legacyAuthorizeUrl.origin !== frontendOrigin || legacyAuthorizeUrl.pathname !== legacySsoAuthorizeLoginPath) {
      return authorizeUrl;
    }

    const appKey = readLegacySsoAuthorizeParameter('appKey', legacyAuthorizeUrl, loginUrl);
    if (!appKey) {
      return authorizeUrl;
    }

    const frontendAuthorizeUrl = new URL(frontendSsoAuthorizePath, loginUrl.origin);
    for (const parameterName of legacySsoAuthorizeParameterNames) {
      const parameterValue = readLegacySsoAuthorizeParameter(parameterName, legacyAuthorizeUrl, loginUrl);
      if (parameterValue !== null) {
        frontendAuthorizeUrl.searchParams.set(parameterName, parameterValue);
      }
    }
    return frontendAuthorizeUrl.toString();
  } catch {
    // 授权地址不符合已确认的 URL 结构时，保留后端原始值，避免影响第三方应用入口。
    return authorizeUrl;
  }
}

/**
 * 读取旧 SSO 登录地址的参数，嵌套授权地址优先于外层 login query。
 */
function readLegacySsoAuthorizeParameter(
  parameterName: (typeof legacySsoAuthorizeParameterNames)[number],
  legacyAuthorizeUrl: URL,
  loginUrl: URL
): string | null {
  return legacyAuthorizeUrl.searchParams.get(parameterName) ?? loginUrl.searchParams.get(parameterName);
}
