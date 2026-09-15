import type { UserOAuthAppVO } from '@/api/sso/userOauthApp/types';
import { parseTime } from '@/utils/platform';
import { resolveFrontendSsoAuthorizeUrl } from '@/utils/ssoAuthorizeRoute';
import type { CardDelayStyle } from '../types';

const uncategorizedValue = '__uncategorized__';

/**
 * 生成应用唯一键，避免数字和字符串 ID 在不同接口返回时重复。
 */
export function getAppIdKey(app: UserOAuthAppVO): string {
  return String(app.appId);
}

/**
 * 按 appId 去重，保留后出现的数据以吸收最新访问/收藏状态。
 */
export function dedupeApplications(apps: UserOAuthAppVO[]): UserOAuthAppVO[] {
  return Array.from(
    apps
      .reduce<Map<string, UserOAuthAppVO>>((result, app) => {
        result.set(getAppIdKey(app), app);
        return result;
      }, new Map<string, UserOAuthAppVO>())
      .values()
  );
}

/**
 * 将空分类归一化，便于分类筛选和展示。
 */
export function normalizeCategory(category: string | null | undefined): string {
  const normalizedCategory = category?.trim();
  return normalizedCategory || uncategorizedValue;
}

/**
 * 解析分类标签，优先使用系统字典。
 */
export function getCategoryLabel(
  category: string | null | undefined,
  dictOptions: DictDataOption[],
  uncategorizedLabel: string
): string {
  const value = normalizeCategory(category);
  if (value === uncategorizedValue) {
    return uncategorizedLabel;
  }
  const dict = dictOptions.find(item => item.value === value);
  return dict?.label || value;
}

/**
 * 读取应用授权入口地址，缺失时抛出带应用上下文的明确错误。
 */
export function resolveApplicationAuthorizeUrl(app: UserOAuthAppVO, missingUrlMessage: string): string {
  const authorizeUrl = app.authorizeUrl?.trim();
  if (!authorizeUrl) {
    throw new Error(missingUrlMessage);
  }
  return authorizeUrl;
}

/**
 * 在新标签页打开已校验的应用授权入口地址，并在命中已确认旧 SSO 格式时改由前端授权页处理。
 */
export function redirectToAuthorizeUrl(authorizeUrl: string): void {
  const url = resolveFrontendSsoAuthorizeUrl(authorizeUrl, window.location.origin);
  window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * 计算应用卡片的跳转 href（用于 a 标签绑定）。
 * - 存在有效 authorizeUrl 时返回 SSO 转换后的完整地址；
 * - 缺失时返回空字符串，由调用方决定是禁用跳转还是兜底报错。
 */
export function tryResolveApplicationLaunchHref(app: UserOAuthAppVO): string {
  const authorizeUrl = app.authorizeUrl?.trim();
  if (!authorizeUrl) {
    return '';
  }
  return resolveFrontendSsoAuthorizeUrl(authorizeUrl, window.location.origin);
}

/**
 * 格式化最近访问时间，空值展示业务友好的占位。
 */
export function formatVisitTime(value: string | null | undefined, emptyText: string): string {
  if (!value) {
    return emptyText;
  }
  return parseTime(value, '{m}-{d} {h}:{i}') || value;
}

/**
 * 生成卡片入场错峰动画延迟。
 */
export function getCardDelayStyle(index: number): CardDelayStyle {
  return {
    '--card-delay': `${Math.min(index, 6) * 28}ms`
  };
}
