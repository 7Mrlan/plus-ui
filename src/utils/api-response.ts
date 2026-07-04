import { t as translate } from '@/utils/i18n';

/** 标准后端响应结构，内部 JSON API 只允许返回这些顶层字段。 */
export interface ApiResult<T = unknown> {
  /** 后端业务状态码，200 表示成功，其他值由请求层统一拒绝。 */
  code: number;
  /** 后端业务消息，错误提示和契约诊断都只读取该字段。 */
  msg: string;
  /** 后端业务数据；后端省略该字段时由前端归一化为 null。 */
  data: T | null;
}

/** API 响应校验上下文，用于把契约错误定位到具体请求。 */
export interface ApiResponseContext {
  /** 发起请求时使用的 HTTP 方法，用于把契约错误定位到具体调用链而不是业务数据。 */
  method?: string;
  /** 请求地址。 */
  url?: string;
  /** HTTP 状态码；契约错误里保留它是为了区分网关/鉴权异常和业务包装结构异常。 */
  status?: number;
  /** 请求 query 参数摘要来源。 */
  params?: unknown;
  /** 请求体摘要来源。 */
  requestData?: unknown;
}

/** 成功和失败 JSON 都必须提供的顶层字段，缺失时说明后端没有按内部 API 契约返回。 */
const apiResultRequiredKeys = ['code', 'msg'];
/** 标准 ApiResult 允许的完整顶层字段集合；多出的字段会被视为契约漂移而不是静默忽略。 */
const apiResultAllowedKeys = [...apiResultRequiredKeys, 'data'];
const summaryMaxLength = 240;

/** 判断值是否是可读取顶层字段的普通响应对象。 */
function isResponseRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 裁剪过长文本，避免错误提示携带大响应体。 */
function truncateText(value: string): string {
  if (value.length <= summaryMaxLength) {
    return value;
  }
  return `${value.slice(0, summaryMaxLength)}...`;
}

/** 生成请求或响应值的短摘要，避免在错误里输出敏感或超长内容。 */
function summarizeValue(value: unknown): string {
  if (value === undefined) {
    return 'undefined';
  }
  if (value === null) {
    return 'null';
  }
  if (value instanceof FormData) {
    return 'FormData';
  }
  if (value instanceof Blob) {
    return `Blob(type=${value.type || 'unknown'}, size=${value.size})`;
  }
  if (value instanceof ArrayBuffer) {
    return `ArrayBuffer(byteLength=${value.byteLength})`;
  }
  if (Array.isArray(value)) {
    return `array(length=${value.length})`;
  }
  if (isResponseRecord(value)) {
    return `object(keys=${Object.keys(value).join(',') || 'none'})`;
  }
  if (typeof value === 'string') {
    return truncateText(value);
  }
  return String(value);
}

/** 将响应上下文转换为可读诊断信息。 */
function formatContext(context: ApiResponseContext): string {
  const parts = [
    `method=${context.method?.toUpperCase() || 'UNKNOWN'}`,
    `url=${context.url || 'UNKNOWN'}`,
    `status=${context.status ?? 'UNKNOWN'}`,
    `params=${summarizeValue(context.params)}`,
    `requestData=${summarizeValue(context.requestData)}`
  ];
  return parts.join('; ');
}

/** 创建标准响应契约错误，消息包含请求定位和响应字段摘要。 */
function createApiResultContractError(payload: unknown, context: ApiResponseContext, reasons: string[]): Error {
  const responseSummary = summarizeValue(payload);
  const reasonText = reasons.join('; ');
  return new Error(
    translate('apiResponseContract.invalidShape', {
      reasons: reasonText,
      context: formatContext(context),
      response: responseSummary
    })
  );
}

/** 按响应契约校验后端响应，缺少业务数据字段时补为 null。 */
export function assertApiResult<T>(payload: unknown, context: ApiResponseContext): ApiResult<T> {
  if (!isResponseRecord(payload)) {
    throw createApiResultContractError(payload, context, [translate('apiResponseContract.notObject')]);
  }

  // 同时检查缺失、冗余和类型错误，错误消息才能一次性告诉后端需要修哪一层契约。
  const keys = Object.keys(payload);
  const hasData = Object.prototype.hasOwnProperty.call(payload, 'data');
  const missingKeys = apiResultRequiredKeys.filter(key => !Object.prototype.hasOwnProperty.call(payload, key));
  const extraKeys = keys.filter(key => !apiResultAllowedKeys.includes(key));
  const invalidTypes: string[] = [];

  if (Object.prototype.hasOwnProperty.call(payload, 'code') && typeof payload.code !== 'number') {
    invalidTypes.push(translate('apiResponseContract.invalidCodeType', { actualType: typeof payload.code }));
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'msg') && typeof payload.msg !== 'string') {
    invalidTypes.push(translate('apiResponseContract.invalidMsgType', { actualType: typeof payload.msg }));
  }

  const reasons = [
    missingKeys.length > 0 ? translate('apiResponseContract.missingKeys', { keys: missingKeys.join(',') }) : '',
    extraKeys.length > 0 ? translate('apiResponseContract.extraKeys', { keys: extraKeys.join(',') }) : '',
    ...invalidTypes
  ].filter(Boolean);

  if (reasons.length > 0) {
    throw createApiResultContractError(payload, context, reasons);
  }

  return {
    code: payload.code as number,
    msg: payload.msg as string,
    data: hasData ? (payload.data as T) : null
  };
}

/**
 * 从 HTTP 错误响应体中读取可展示消息，不参与标准 ApiResult 契约判断。
 *
 * @remarks
 * 仅用于 axios 错误分支处理网关、代理或非业务接口返回体；成功响应仍必须使用 `assertApiResult` 严格校验。
 */
export function tryExtractErrorMessage(payload: unknown): string | undefined {
  if (typeof payload === 'string') {
    // 网关或代理错误可能直接返回纯文本，错误分支允许展示但不把它当成标准业务响应。
    const message = payload.trim();
    return message || undefined;
  }

  if (!isResponseRecord(payload)) {
    return undefined;
  }

  const fields = ['msg', 'message', 'error'];
  for (const field of fields) {
    const value = payload[field];
    if (typeof value === 'string') {
      const message = value.trim();
      if (message) {
        return message;
      }
    }
  }

  return undefined;
}

/** 从标准响应中读取后端错误消息；非标准响应会返回契约错误消息。 */
export function resolveApiResultMessage(payload: unknown, context: ApiResponseContext): string {
  try {
    const response = assertApiResult<unknown>(payload, context);
    return response.msg;
  } catch (error) {
    // 诊断场景需要返回契约错误本身，调用方才能看到具体请求和实际响应摘要。
    return error instanceof Error ? error.message : String(error);
  }
}
