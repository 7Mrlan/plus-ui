import { assertApiResult, type ApiResponseContext, type ApiResult } from '@/utils/api-response';

/** 通用上传接口路径，组件默认把文件提交到该后端入口。 */
export const UPLOAD_FILE_PATH = '/uploadFile';
const API_PATH_SUFFIX = '/api';
const ABSOLUTE_URL_PATTERN = /^(https?:)?\/\//;

/** 通用上传接口响应结构，必须遵循标准 ApiResult 契约。 */
export type CommonUploadResponse = ApiResult<CommonUploadData>;

/** 上传附加参数最终可提交到 URLSearchParams 的原始值类型。 */
export type UploadExtraPrimitive = string | number | boolean;
/** 上传附加参数支持的嵌套值，复杂对象会在提交前 JSON 序列化。 */
export type UploadExtraValue = UploadExtraPrimitive | null | undefined | UploadExtraValue[] | { [key: string]: UploadExtraValue };
/** 上传组件透传给后端的附加参数集合。 */
export type UploadExtraData = Record<string, UploadExtraValue>;

/** 通用上传接口返回的文件数据。 */
export interface CommonUploadData {
  /** 后端持久化后的文件路径或文件名，优先作为表单存储值。 */
  fileName?: string;
  /** 部分上传服务返回的文件访问路径，缺少 fileName 时作为兼容字段。 */
  url?: string;
}

/** 规范化资源服务地址，避免尾部斜杠导致路径拼接重复。 */
export function normalizeUploadBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, '');
}

/** 规范化资源路径前缀，确保以单个斜杠开头且不以斜杠结尾。 */
export function normalizeUploadPathPrefix(prefix: string): string {
  const normalizedPrefix = prefix.trim().replace(/^\/+|\/+$/g, '');
  return normalizedPrefix ? `/${normalizedPrefix}` : '';
}

/** API 地址带 /api 前缀时，图片和文件静态资源默认使用同源根地址。 */
export function removeApiPathSuffix(baseUrl: string): string {
  const normalizedBaseUrl = normalizeUploadBaseUrl(baseUrl);
  if (normalizedBaseUrl.toLowerCase().endsWith(API_PATH_SUFFIX)) {
    return normalizedBaseUrl.slice(0, -API_PATH_SUFFIX.length);
  }
  return normalizedBaseUrl;
}

/** 读取上传资源所在的后端根地址，不包含 API 或静态资源前缀。 */
export function getUploadResourceRootBaseUrl(): string {
  return removeApiPathSuffix(import.meta.env.VITE_APP_BASE_URL || import.meta.env.VITE_APP_BASE_API);
}

/** 读取图片和文件回显的静态资源路径前缀。 */
export function getUploadStaticPrefix(): string {
  return normalizeUploadPathPrefix(import.meta.env.VITE_APP_STATIC_PREFIX);
}

/** 判断路径是否已经带有指定前缀，避免 static 重复拼接。 */
function hasUploadPathPrefix(path: string, prefix: string): boolean {
  return Boolean(prefix) && (path === prefix || path.startsWith(`${prefix}/`));
}

/** 判断地址是否是浏览器本地可直接读取的临时图片。 */
function isInlineUploadUrl(path: string): boolean {
  return path.startsWith('data:') || path.startsWith('blob:');
}

/** 判断地址是否是 Vite 本地资源，不应拼到后端 static 目录下。 */
function isViteLocalAssetPath(path: string): boolean {
  return path.startsWith('/src/') || path.startsWith('/assets/') || path.startsWith('/@fs/');
}

/** 将路径转换为以单个斜杠开头的 URL 路径片段。 */
function normalizeUploadDisplayPath(path: string): string {
  const normalizedPath = path.trim();
  return normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`;
}

/** 将地址与路径片段安全拼接，兼容同源相对地址。 */
function joinUploadBaseUrlPath(baseUrl: string, path: string): string {
  const normalizedBaseUrl = normalizeUploadBaseUrl(baseUrl);
  const normalizedPath = normalizeUploadDisplayPath(path);
  if (!normalizedBaseUrl) {
    return normalizedPath;
  }
  return `${normalizedBaseUrl}${normalizedPath}`;
}

/** 将后端根地址转换成静态资源展示地址，已带 static 前缀时不重复追加。 */
export function toUploadStaticBaseUrl(baseUrl: string): string {
  const resourceRootBaseUrl = removeApiPathSuffix(baseUrl);
  const staticPrefix = getUploadStaticPrefix();
  if (
    !staticPrefix ||
    hasUploadPathPrefix(resourceRootBaseUrl, staticPrefix) ||
    resourceRootBaseUrl.endsWith(staticPrefix)
  ) {
    return resourceRootBaseUrl;
  }
  return joinUploadBaseUrlPath(resourceRootBaseUrl, staticPrefix);
}

/** 读取图片和文件回显使用的静态资源地址。 */
export function getUploadDisplayBaseUrl(): string {
  return toUploadStaticBaseUrl(getUploadResourceRootBaseUrl());
}

/** 将后端静态资源路径转换为当前应用同源 static 路径，供 canvas 裁剪读取。 */
function toSameOriginStaticPath(path: string): string {
  const staticPrefix = getUploadStaticPrefix();
  const normalizedPath = normalizeUploadDisplayPath(path);
  if (!staticPrefix || hasUploadPathPrefix(normalizedPath, staticPrefix)) {
    return normalizedPath;
  }
  return joinUploadBaseUrlPath(staticPrefix, normalizedPath);
}

/** 按长度倒序插入候选前缀，避免依赖 ES2023 toSorted 或原地 sort。 */
function insertUploadBaseUrlByLengthDesc(candidates: string[], candidate: string): string[] {
  const insertIndex = candidates.findIndex(current => candidate.length > current.length);
  if (insertIndex === -1) {
    return [...candidates, candidate];
  }
  return [...candidates.slice(0, insertIndex), candidate, ...candidates.slice(insertIndex)];
}

/** 生成可用于剥离完整地址的候选前缀，兼容历史保存的 API 地址和静态资源地址。 */
export function getUploadBaseUrlCandidates(baseUrls: string[]): string[] {
  const resourceRootBaseUrl = getUploadResourceRootBaseUrl();
  const uploadDisplayBaseUrl = getUploadDisplayBaseUrl();
  const staticPrefix = getUploadStaticPrefix();
  // 同时纳入 API 根、去 /api 后的资源根和 static 展示根，覆盖历史表单保存过的多种地址形态。
  const normalizedCandidates = Array.from(
    new Set(
      [
        ...baseUrls,
        ...baseUrls.map(baseUrl => removeApiPathSuffix(baseUrl)),
        ...baseUrls.map(baseUrl => toUploadStaticBaseUrl(baseUrl)),
        resourceRootBaseUrl,
        uploadDisplayBaseUrl,
        staticPrefix
      ]
        .map(baseUrl => normalizeUploadBaseUrl(baseUrl))
        .filter(Boolean)
    )
  );
  return normalizedCandidates.reduce<string[]>(insertUploadBaseUrlByLengthDesc, []);
}

/** 从已知后端绝对资源地址中剥离环境相关域名。 */
function stripKnownUploadAbsoluteBaseUrl(url: string): string | undefined {
  const baseUrl = import.meta.env.VITE_APP_BASE_URL || import.meta.env.VITE_APP_BASE_API;
  return getUploadBaseUrlCandidates([baseUrl])
    .filter(candidate => !candidate.startsWith('/'))
    .reduce<string | undefined>((matchedPath, candidate) => {
      // 候选按长度倒序排列，先命中更具体的 static/API 前缀，避免短域名提前截断路径。
      if (matchedPath !== undefined) {
        return matchedPath;
      }
      return url === candidate || url.startsWith(`${candidate}/`) ? url.slice(candidate.length) || '/' : undefined;
    }, undefined);
}

/** 序列化上传附加参数，避免对象值以 [object Object] 形式提交。 */
export function formatUploadExtraValue(value: UploadExtraValue): UploadExtraPrimitive | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (Array.isArray(value) || typeof value === 'object') {
    return JSON.stringify(value);
  }
  return value;
}

/** 将上传附加参数转换为可提交的扁平键值。 */
export function normalizeUploadExtraData(extraData: UploadExtraData | undefined): Record<string, UploadExtraPrimitive> {
  if (!extraData) {
    return {};
  }
  return Object.entries(extraData).reduce<Record<string, UploadExtraPrimitive>>((result, [key, value]) => {
    // undefined/null 不提交给后端；对象和数组已在 formatUploadExtraValue 中转为 JSON 字符串。
    const formattedValue = formatUploadExtraValue(value);
    if (formattedValue !== undefined) {
      result[key] = formattedValue;
    }
    return result;
  }, {});
}

/** 按上传接口契约把附加参数拼到 URL 查询参数。 */
export function buildUploadUrl(
  baseUrl: string,
  uploadPath: string,
  query: Record<string, UploadExtraPrimitive>
): string {
  const normalizedBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const normalizedPath = uploadPath.startsWith('/') ? uploadPath : `/${uploadPath}`;
  const searchParams = new URLSearchParams();
  // URLSearchParams 负责编码，避免手写拼接时把中文或特殊字符提交成非法 query。
  Object.entries(query).forEach(([key, value]) => {
    searchParams.append(key, String(value));
  });
  const queryString = searchParams.toString();
  return queryString ? `${normalizedBaseUrl}${normalizedPath}?${queryString}` : `${normalizedBaseUrl}${normalizedPath}`;
}

/** 解析后端上传响应里的持久化文件路径。 */
export function resolveCommonUploadPath(response: CommonUploadResponse, uploadPath: string): string {
  const fileName = response.data.fileName || response.data.url;
  if (!fileName) {
    throw new Error(`${uploadPath} 响应 data 缺少 fileName/url`);
  }
  return fileName;
}

/** 校验上传接口响应结构，避免 Element Plus 直连上传绕过统一请求拦截器。 */
export function assertCommonUploadResponse(payload: unknown, context: ApiResponseContext): CommonUploadResponse {
  return assertApiResult<CommonUploadData>(payload, context);
}

/** 将后端相对路径拼成浏览器可访问地址。 */
export function toUploadDisplayUrl(baseUrl: string, path: string): string {
  if (ABSOLUTE_URL_PATTERN.test(path) || isInlineUploadUrl(path)) {
    return path;
  }
  const uploadDisplayBaseUrl = toUploadStaticBaseUrl(baseUrl);
  const staticPrefix = getUploadStaticPrefix();
  const normalizedPath = normalizeUploadDisplayPath(path);
  const displayPath = hasUploadPathPrefix(normalizedPath, staticPrefix)
    ? normalizedPath.slice(staticPrefix.length) || '/'
    : normalizedPath;
  return joinUploadBaseUrlPath(uploadDisplayBaseUrl, displayPath);
}

/** 将头像等上传资源转为当前应用可直接读取的展示地址，避免裁剪 canvas 跨域。 */
export function toUploadResourceDisplayUrl(path: string): string {
  const normalizedPath = path.trim();
  if (!normalizedPath || isInlineUploadUrl(normalizedPath) || isViteLocalAssetPath(normalizedPath)) {
    return normalizedPath;
  }
  if (ABSOLUTE_URL_PATTERN.test(normalizedPath)) {
    const strippedPath = stripKnownUploadAbsoluteBaseUrl(normalizedPath);
    return strippedPath === undefined ? normalizedPath : toSameOriginStaticPath(strippedPath);
  }
  return toSameOriginStaticPath(normalizedPath);
}

/** 存储表单值时去掉当前后端地址前缀。 */
export function stripUploadBaseUrl(baseUrl: string, url: string): string {
  const normalizedBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  if (normalizedBaseUrl && url.startsWith(normalizedBaseUrl)) {
    return url.slice(normalizedBaseUrl.length);
  }
  return url;
}

/** 存储表单值时按多个可能的后端地址前缀去除环境相关部分。 */
export function stripUploadBaseUrls(baseUrls: string[], url: string): string {
  return getUploadBaseUrlCandidates(baseUrls).reduce((result, baseUrl) => stripUploadBaseUrl(baseUrl, result), url);
}
