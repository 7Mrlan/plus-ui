import axiosModule from 'axios';
import { HttpStatus } from '@/enums/RespEnum';
import { assertApiResult, tryExtractErrorMessage, type ApiResponseContext, type ApiResult } from '@/utils/api-response';
import { errorCode } from '@/utils/errorCode';
import { t as translate } from '@/utils/i18n';

/** OAuth/钉钉适配接口的轻量请求配置，响应仍强制遵循统一 ApiResult 契约。 */
export interface OAuthRequestConfig {
  /** 接口相对路径或完整路径，由 OAuth 专用 axios 实例解析 baseURL。 */
  url: string;
  /** OAuth 适配层当前只暴露 get/post，避免把未确认方法透传到登录流程。 */
  method: 'get' | 'post';
  /** GET 查询参数，值保持 unknown 由 axios 序列化。 */
  params?: Record<string, unknown>;
  /** POST 请求体，保持接口原始结构透传。 */
  data?: unknown;
}

/** OAuth 专用 axios 响应的最小结构，避免把主请求工具的宽 any 契约扩散到登录适配层。 */
interface OAuthAxiosResponse<T> {
  data: T;
  status?: number;
  config?: OAuthRequestConfig;
}

/** OAuth 请求错误的最小诊断结构，保留 response/config 是为了生成可定位的错误消息。 */
interface OAuthAxiosError {
  config?: {
    url?: string;
    method?: string;
    params?: unknown;
    data?: unknown;
  };
  response?: {
    status?: number;
    data?: unknown;
    config?: OAuthRequestConfig;
  };
  message: string;
}

/** OAuth 适配层实际使用的 axios 实例面，拦截器会把响应收敛成 ApiResult。 */
interface OAuthAxiosInstance {
  <T>(config: OAuthRequestConfig): Promise<ApiResult<T>>;
  interceptors: {
    response: {
      use(
        onFulfilled: (response: OAuthAxiosResponse<unknown>) => ApiResult<unknown> | Promise<never>,
        onRejected: (error: OAuthAxiosError) => Promise<never>
      ): void;
    };
  };
}

/** axios.create 的最小工厂类型，隔离 axios 默认导出在当前 TS 版本下的调用签名问题。 */
interface AxiosFactory {
  create(config: {
    baseURL: string;
    timeout: number;
    headers: Record<string, string>;
  }): OAuthAxiosInstance;
}

const axios = axiosModule as unknown as AxiosFactory;

/** 解析 OAuth 专用 baseURL；未配置专用地址时沿用主业务 API，避免本地和部署环境分叉。 */
const resolveOAuthBaseUrl = (): string => {
  const oauthBaseApi = import.meta.env.VITE_APP_OAUTH_BASE_API?.trim();
  if (oauthBaseApi) {
    return oauthBaseApi;
  }
  return import.meta.env.VITE_APP_BASE_API;
};

/** 将 axios 传输层英文错误转换为本地化提示，后端业务错误仍优先使用响应体 message。 */
const normalizeOAuthTransportMessage = (message: string): string => {
  if (message === 'Network Error') {
    return translate('oauthRequest.networkError');
  }
  if (message.includes('timeout')) {
    return translate('oauthRequest.timeout');
  }
  if (message.includes('Request failed with status code')) {
    return translate('oauthRequest.statusError');
  }
  return message;
};

/** 构造成功响应的契约诊断上下文，`assertApiResult` 失败时能定位到具体 OAuth 请求。 */
const buildOAuthResponseContext = (response: OAuthAxiosResponse<unknown>): ApiResponseContext => {
  // 成功响应也要携带请求上下文，这样 ApiResult 契约异常能直接定位到 OAuth 接口。
  return {
    method: response.config?.method,
    url: response.config?.url,
    status: response.status,
    params: response.config?.params,
    requestData: response.config?.data
  };
};

/** 构造失败响应的诊断上下文；优先使用 response.config，因为重试或拦截器可能改写原始 config。 */
const buildOAuthErrorContext = (error: OAuthAxiosError): ApiResponseContext => {
  // response.config 更接近实际发出的请求，error.config 只作为无响应时的兜底诊断来源。
  const responseConfig = error.response?.config;
  return {
    method: responseConfig?.method || error.config?.method,
    url: responseConfig?.url || error.config?.url,
    status: error.response?.status,
    params: responseConfig?.params || error.config?.params,
    requestData: responseConfig?.data || error.config?.data
  };
};

/** 从标准或错误响应体中提取后端提示，保持 OAuth 请求和主业务请求的错误文案规则一致。 */
const resolveOAuthErrorResponseMessage = (data: unknown): string | undefined => {
  return tryExtractErrorMessage(data);
};

/** 生成最终展示的 OAuth 错误文案，优先级为后端消息、传输层归一消息、兜底请求地址。 */
const buildOAuthErrorMessage = (error: OAuthAxiosError): string => {
  return (
    resolveOAuthErrorResponseMessage(error.response?.data) ||
    normalizeOAuthTransportMessage(error.message) ||
    translate('oauthRequest.requestFailedWithUrl', { url: buildOAuthErrorContext(error).url || 'UNKNOWN' })
  );
};

const service = axios.create({
  baseURL: resolveOAuthBaseUrl(),
  timeout: 50000,
  headers: {
    'Content-Type': 'application/json;charset=utf-8'
  }
});

service.interceptors.response.use(
  (response: OAuthAxiosResponse<unknown>) => {
    const apiResponse = assertApiResult<unknown>(response.data, buildOAuthResponseContext(response));
    if (apiResponse.code !== HttpStatus.SUCCESS) {
      const message = apiResponse.msg || errorCode[String(apiResponse.code)] || errorCode['default'];
      return Promise.reject(new Error(message));
    }
    return apiResponse;
  },
  (error: OAuthAxiosError) => Promise.reject(new Error(buildOAuthErrorMessage(error)))
);

/**
 * 调用 OAuth/钉钉适配接口，并强制要求后端返回标准 ApiResult。
 */
export function oauthRequest<T>(config: OAuthRequestConfig): Promise<ApiResult<T>> {
  return service<T>(config);
}
