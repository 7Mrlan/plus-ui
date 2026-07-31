import type { UserOAuthAppVO } from '@/api/sso/userOauthApp/types';
import { parseTime } from '@/utils/platform';
import { toUploadDisplayUrl } from '@/utils/upload';
import type { CardDelayStyle, LogoStyle } from '../types';

const uncategorizedValue = '__uncategorized__';
const applicationLogoColors = ['#0a84ff', '#00a3bf', '#30d158', '#ff9f0a', '#5e5ce6', '#bf5af2', '#ff375f'];
const legacySsoAuthorizeLoginPathSuffix = '/sso/oauth/authorize/login';
const frontendSsoAuthorizePath = '/sso/oauth/authorize';
const legacySsoAuthorizeParameterNames = ['appKey', 'silent', 'state', 'callback'] as const;

/**
 * 将固定十六进制品牌色转换为 rgba，供 CSS 变量表达透明层次。
 */
const toRgba = (hexColor: string, alpha: number): string => {
  const red = Number.parseInt(hexColor.slice(1, 3), 16);
  const green = Number.parseInt(hexColor.slice(3, 5), 16);
  const blue = Number.parseInt(hexColor.slice(5, 7), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
};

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
 * 生成无图标应用的短文本标识。
 */
export function getApplicationLogoText(app: UserOAuthAppVO): string {
  const name = (app.appName || String(app.appId) || 'APP').trim();
  const asciiLetters = name.match(/[a-zA-Z]/g);
  if (asciiLetters && asciiLetters.length >= 2) {
    return asciiLetters.slice(0, 2).join('').toUpperCase();
  }
  return name.slice(0, 1).toUpperCase();
}

/**
 * 根据应用信息生成稳定的品牌色，不依赖后端额外字段。
 */
export function getApplicationLogoStyle(app: UserOAuthAppVO): LogoStyle {
  const seed = `${app.appId}-${app.appName}-${app.appCategory}`;
  // 用稳定业务字段生成颜色种子，避免列表刷新后无图标应用的品牌色跳变。
  const colorIndex =
    seed.split('').reduce((total, char) => total + char.charCodeAt(0), 0) % applicationLogoColors.length;
  const logoColor = applicationLogoColors[colorIndex];
  return {
    '--app-logo-color': logoColor,
    '--app-logo-soft': toRgba(logoColor, 0.1),
    '--app-logo-ring': toRgba(logoColor, 0.28),
    '--app-logo-shadow': toRgba(logoColor, 0.3)
  };
}

/**
 * 将后端应用图标路径转换为可展示地址。
 */
export function toApplicationIconDisplayUrl(baseUrl: string, appIcon: string | null | undefined): string | undefined {
  if (!appIcon) {
    return undefined;
  }
  return toUploadDisplayUrl(baseUrl, appIcon);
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
 * 将后端仍返回的旧登录授权地址转换为前端授权页地址。
 *
 * @remarks
 * 仅识别 `/login?redirect=.../sso/oauth/authorize/login` 这一已确认的历史 SSO 入口，
 * 其他外部授权地址保持不变。`silent` 等参数可能位于嵌套 redirect 或外层 login query，
 * 因此按嵌套地址优先、外层补充的规则读取。待后端直接返回 `/sso/oauth/authorize` 后删除此迁移。
 */
export function resolveFrontendSsoAuthorizeUrl(authorizeUrl: string): string {
  try {
    const loginUrl = new URL(authorizeUrl, window.location.origin);
    const redirectUrl = loginUrl.searchParams.get('redirect');
    if (loginUrl.pathname !== '/login' || !redirectUrl) {
      return authorizeUrl;
    }

    const legacyAuthorizeUrl = new URL(redirectUrl, loginUrl.origin);
    if (!legacyAuthorizeUrl.pathname.endsWith(legacySsoAuthorizeLoginPathSuffix)) {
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

/**
 * 跳转到已校验的应用授权入口地址，并在命中已确认旧 SSO 格式时改由前端授权页处理。
 */
export function redirectToAuthorizeUrl(authorizeUrl: string): void {
  window.location.href = resolveFrontendSsoAuthorizeUrl(authorizeUrl);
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
