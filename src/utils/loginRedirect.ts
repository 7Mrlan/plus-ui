import type { LocationQueryValue, Router } from 'vue-router';

const EXPLICIT_HTTP_URL_PATTERN = /^https?:\/\//i;
const ENCODED_INTERNAL_ROUTE_PREFIX_PATTERN = /^%2f/i;

/** 登录成功后的回跳目标，区分浏览器外跳和 Vue Router 内部跳转。 */
export type LoginRedirectTarget =
  | {
      type: 'external';
      url: string;
    }
  | {
      type: 'internal';
      route: string;
    };

/**
 * 从 Vue Router 查询参数中读取登录回跳地址，路由层已完成常规 URL 解码。
 */
export function readLoginRedirectQuery(value: LocationQueryValue | LocationQueryValue[] | undefined): string {
  const firstValue = Array.isArray(value) ? value[0] : value;
  return typeof firstValue === 'string' ? firstValue.trim() : '';
}

/**
 * 判断登录回跳地址是否是显式 http/https 绝对地址。
 */
function isExplicitHttpUrl(value: string): boolean {
  return EXPLICIT_HTTP_URL_PATTERN.test(value);
}

/**
 * 兼容历史上被 query 对象二次编码的内部路由，例如 %2Fapplication-center。
 */
function decodeEncodedInternalRedirectRoute(value: string): string {
  if (!ENCODED_INTERNAL_ROUTE_PREFIX_PATTERN.test(value)) {
    return value;
  }
  try {
    return decodeURIComponent(value);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`登录 redirect 内部地址编码不正确: redirect=${value}; reason=${reason}`, { cause: error });
  }
}

/**
 * 规范化内部前端路由，避免 javascript: 等协议字符串被当成浏览器外跳地址。
 */
function normalizeInternalRedirectRoute(value: string): string {
  const normalizedValue = value.trim();
  if (!normalizedValue) {
    return '/';
  }
  if (!normalizedValue.startsWith('/')) {
    return `/${normalizedValue}`;
  }
  return normalizedValue.replace(/^\/{2,}/, '/');
}

/**
 * 解析外部 http/https 回跳地址，格式异常时抛出带参数上下文的错误。
 */
function resolveExternalRedirectUrl(value: string): string | undefined {
  if (!isExplicitHttpUrl(value)) {
    return undefined;
  }
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return url.href;
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`登录 redirect 外部地址格式不正确: redirect=${value}; reason=${reason}`, { cause: error });
  }
  return undefined;
}

/**
 * 将登录 redirect 解析成前端路由跳转或浏览器外部跳转目标。
 */
export function resolveLoginRedirectTarget(value: string): LoginRedirectTarget {
  const normalizedValue = decodeEncodedInternalRedirectRoute(value.trim());
  const externalUrl = resolveExternalRedirectUrl(normalizedValue);
  if (externalUrl) {
    return {
      type: 'external',
      url: externalUrl
    };
  }
  return {
    type: 'internal',
    route: normalizeInternalRedirectRoute(normalizedValue)
  };
}

/**
 * 执行登录成功后的回跳；外部地址使用当前标签页跳转，内部地址交给 Vue Router。
 */
export async function redirectAfterLogin(router: Router, redirect: string): Promise<void> {
  const target = resolveLoginRedirectTarget(redirect);
  if (target.type === 'external') {
    window.location.assign(target.url);
    return;
  }
  await router.push(target.route);
}
