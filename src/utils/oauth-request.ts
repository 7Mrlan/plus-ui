import axiosModule from 'axios';

/** OAuth/钉钉适配接口的轻量请求配置，不走普通 RuoYi 响应码拦截。 */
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
}

interface OAuthAxiosError {
  config?: {
    url?: string;
  };
  response?: {
    status?: number;
    data?: unknown;
  };
  message: string;
}

interface OAuthAxiosInstance {
  <T>(config: OAuthRequestConfig): Promise<T>;
  interceptors: {
    response: {
      use(onFulfilled: (response: OAuthAxiosResponse<unknown>) => unknown, onRejected: (error: OAuthAxiosError) => Promise<never>): void;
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

const resolveOAuthErrorResponseMessage = (data: unknown): string | undefined => {
  if (typeof data === 'string') {
    const message = data.trim();
    return message || undefined;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return undefined;
  }
  const payload = data as Record<string, unknown>;
  const message = typeof payload.message === 'string' ? payload.message.trim() : '';
  const msg = typeof payload.msg === 'string' ? payload.msg.trim() : '';
  return message || msg || undefined;
};

const buildOAuthErrorMessage = (error: OAuthAxiosError): string => {
  return resolveOAuthErrorResponseMessage(error.response?.data) || normalizeOAuthTransportMessage(error.message);
};

const service = axios.create({
  baseURL: resolveOAuthBaseUrl(),
  timeout: 50000,
  headers: {
    'Content-Type': 'application/json;charset=utf-8'
  }
});

service.interceptors.response.use(
  (response: OAuthAxiosResponse<unknown>) => response.data,
  (error: OAuthAxiosError) => Promise.reject(new Error(buildOAuthErrorMessage(error)))
);

/**
 * 调用 OAuth/钉钉适配接口，保留原始响应结构，避免被 RuoYi code=200 拦截器误判。
 */
export function oauthRequest<T>(config: OAuthRequestConfig): Promise<T> {
  return service<T>(config);
}
