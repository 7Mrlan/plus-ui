/**
 * 授权地址解析：处理后端返回的 authorizeUrl，将同域绝对路径或旧后端接口格式
 * 统一转换为前端 SPA 路由可识别的相对路径，确保授权流程由前端完成。
 */

const frontendAuthorizePath = '/sso/oauth/authorize';

/**
 * 判断 URL 是否为当前前端应用的同域地址。
 */
function isSameOrigin(url: URL, origin: string): boolean {
  try {
    return url.origin === origin;
  } catch {
    return false;
  }
}

/**
 * 将旧后端授权接口格式转换为前端授权路由。
 *
 * 旧格式：/api/sso/oauth/authorize/login?appKey=...&state=...&silent=...&callback=...
 * 新格式：/sso/oauth/authorize?appKey=...&state=...&silent=...&callback=...
 */
function convertLegacyBackendPath(pathname: string, search: string): string | undefined {
  const legacyPathPattern = /^\/(?:api\/)?sso\/oauth\/authorize\/login$/;
  if (!legacyPathPattern.test(pathname)) {
    return undefined;
  }
  return `${frontendAuthorizePath}${search}`;
}

/**
 * 将旧格式 redirect 中的授权地址转换为前端授权路由。
 *
 * 格式：/login?redirect=<encoded_legacy_url>
 * 其中 encoded_legacy_url 指向旧后端授权接口。
 */
function convertLoginRedirect(url: URL, origin: string): string | undefined {
  const redirectValue = url.searchParams.get('redirect');
  if (!redirectValue) {
    return undefined;
  }

  try {
    const redirectUrl = new URL(redirectValue, origin);
    const converted = convertLegacyBackendPath(redirectUrl.pathname, redirectUrl.search);
    if (!converted) {
      return undefined;
    }
    const result = new URL(frontendAuthorizePath, origin);
    const params = new URLSearchParams(converted.split('?')[1] || '');
    for (const [key, value] of params) {
      result.searchParams.set(key, value);
    }
    return result.pathname + result.search;
  } catch {
    return undefined;
  }
}

/**
 * 解析 authorizeUrl：将后端返回的授权地址转换为前端可处理的路径。
 *
 * @param authorizeUrl 后端返回的应用授权地址，可能是绝对 URL、相对路径或外部地址
 * @param origin 当前前端应用的 origin，用于判断同域地址
 * @returns 转换后的 URL；无需转换时返回原始值
 *
 * @remarks
 * 转换规则：
 * 1. 绝对 URL + 同域 → 转为相对路径，确保 Vue Router 接管
 * 2. 绝对 URL + 异域 → 保持原样（第三方应用回调等）
 * 3. 旧后端接口格式 → 转为新前端授权路由
 * 4. 登录页 redirect 包裹的旧格式 → 解包并转为新前端授权路由
 * 5. 已是相对路径 → 保持原样
 */
export function resolveFrontendAuthorizeUrl(authorizeUrl: string, origin: string): string {
  if (!authorizeUrl) {
    return authorizeUrl;
  }

  try {
    const url = new URL(authorizeUrl, origin);

    // 登录页 redirect 包裹的旧格式
    if (url.pathname === '/login') {
      const converted = convertLoginRedirect(url, origin);
      if (converted) {
        return converted;
      }
    }

    // 同域绝对 URL → 转为相对路径
    if (isSameOrigin(url, origin)) {
      // 旧后端接口格式（同域）
      const legacyConverted = convertLegacyBackendPath(url.pathname, url.search);
      if (legacyConverted) {
        return legacyConverted;
      }
      // 已是新格式的同域 URL → 转为相对路径
      return url.pathname + url.search + url.hash;
    }

    // 异域 URL（第三方应用）→ 保持原样
    return authorizeUrl;
  } catch {
    // 解析失败（如非法 URL）→ 原样返回
    return authorizeUrl;
  }
}
