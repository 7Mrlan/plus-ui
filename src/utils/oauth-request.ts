import axiosModule from 'axios';
import { HttpStatus } from '@/enums/RespEnum';
import { assertApiResult, resolveApiResultMessage, type ApiResponseContext, type ApiResult } from '@/utils/api-response';
import { errorCode } from '@/utils/errorCode';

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

interface OAuthAxiosResponse<T> {
  data: T;
  status?: number;
  config?: OAuthRequestConfig;
}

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

interface AxiosFactory {
  create(config: {
    baseURL: string;
    timeout: number;
    headers: Record<string, string>;
  }): OAuthAxiosInstance;
}

const axios = axiosModule as unknown as AxiosFactory;

const resolveOAuthBaseUrl = (): string => {
  const oauthBaseApi = import.meta.env.VITE_APP_OAUTH_BASE_API?.trim();
  if (oauthBaseApi) {
    return oauthBaseApi;
  }
  return import.meta.env.VITE_APP_BASE_API;
};

const normalizeOAuthTransportMessage = (message: string): string => {
  if (message === 'Network Error') {
    return 'OAuth接口连接异常';
  }
  if (message.includes('timeout')) {
    return 'OAuth接口请求超时';
  }
  if (message.includes('Request failed with status code')) {
    return 'OAuth接口请求失败';
  }
  return message;
};

const buildOAuthResponseContext = (response: OAuthAxiosResponse<unknown>): ApiResponseContext => {
  return {
    method: response.config?.method,
    url: response.config?.url,
    status: response.status,
    params: response.config?.params,
    requestData: response.config?.data
  };
};

const buildOAuthErrorContext = (error: OAuthAxiosError): ApiResponseContext => {
  const responseConfig = error.response?.config;
  return {
    method: responseConfig?.method || error.config?.method,
    url: responseConfig?.url || error.config?.url,
    status: error.response?.status,
    params: responseConfig?.params || error.config?.params,
    requestData: responseConfig?.data || error.config?.data
  };
};

const resolveOAuthErrorResponseMessage = (data: unknown): string | undefined => {
  if (typeof data === 'string') {
    const message = data.trim();
    return message || undefined;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return undefined;
  }
  return resolveApiResultMessage(data, {});
};

const buildOAuthErrorMessage = (error: OAuthAxiosError): string => {
  return (
    resolveOAuthErrorResponseMessage(error.response?.data) ||
    normalizeOAuthTransportMessage(error.message) ||
    `OAuth 接口请求失败: ${buildOAuthErrorContext(error).url || 'UNKNOWN'}`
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
