/**
 * 把后端确认的授权码和状态值追加到应用回调地址。
 *
 * @remarks
 * callbackUrl 含 hash 路由时，OAuth 参数必须属于 `#` 后的前端路由 query，和旧后端
 * `BuildRedirectUrl` 的行为保持一致。调用方只能传入后端返回的 callbackUrl。
 */
export function buildSsoAuthorizeRedirectUrl(callbackUrl: string, code: string, state: string | null): string {
  const query = new URLSearchParams({ code });
  if (state) {
    query.set('state', state);
  }

  const queryText = query.toString();
  const hashIndex = callbackUrl.indexOf('#');
  if (hashIndex < 0) {
    return `${callbackUrl}${resolveQuerySeparator(callbackUrl)}${queryText}`;
  }

  const baseUrl = callbackUrl.slice(0, hashIndex);
  const fragment = callbackUrl.slice(hashIndex + 1);
  return `${baseUrl}#${fragment}${resolveQuerySeparator(fragment)}${queryText}`;
}

/**
 * 根据目标地址已有 query 决定 OAuth 参数的连接符。
 */
function resolveQuerySeparator(value: string): '?' | '&' {
  return value.includes('?') ? '&' : '?';
}
