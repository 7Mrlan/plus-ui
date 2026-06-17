export const UPLOAD_FILE_PATH = '/upload';
export const UPLOAD_IMAGE_PATH = '/uploadImage';

export interface CommonUploadResponse {
  code: number;
  msg?: string;
  data?: CommonUploadData;
}

export type UploadExtraPrimitive = string | number | boolean;
export type UploadExtraValue = UploadExtraPrimitive | null | undefined | UploadExtraValue[] | { [key: string]: UploadExtraValue };
export type UploadExtraData = Record<string, UploadExtraValue>;

export interface CommonUploadData {
  fileName?: string;
  url?: string;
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
  Object.entries(query).forEach(([key, value]) => {
    searchParams.append(key, String(value));
  });
  const queryString = searchParams.toString();
  return queryString ? `${normalizedBaseUrl}${normalizedPath}?${queryString}` : `${normalizedBaseUrl}${normalizedPath}`;
}

/** 解析后端上传响应里的持久化文件路径。 */
export function resolveCommonUploadPath(response: CommonUploadResponse, uploadPath: string): string {
  const fileName = response.data?.fileName || response.data?.url;
  if (!fileName) {
    throw new Error(`${uploadPath} 响应 data 缺少 fileName/url`);
  }
  return fileName;
}

/** 将后端相对路径拼成浏览器可访问地址。 */
export function toUploadDisplayUrl(baseUrl: string, path: string): string {
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  const normalizedBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  return `${normalizedBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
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
  return baseUrls.reduce((result, baseUrl) => stripUploadBaseUrl(baseUrl, result), url);
}
