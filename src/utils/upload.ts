export const UPLOAD_FILE_PATH = '/upload';
export const UPLOAD_IMAGE_PATH = '/uploadImage';

export interface CommonUploadResponse {
  code: number;
  msg?: string;
  fileName?: string;
  url?: string;
}

export type UploadExtraPrimitive = string | number | boolean;
export type UploadExtraValue = UploadExtraPrimitive | null | undefined | UploadExtraValue[] | { [key: string]: UploadExtraValue };
export type UploadExtraData = Record<string, UploadExtraValue>;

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
