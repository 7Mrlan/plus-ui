import axiosModule from 'axios';

export interface OAuthRequestConfig {
  url: string;
  method: 'get' | 'post';
  params?: Record<string, unknown>;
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

const stringifyResponseBody = (body: unknown): string => {
  if (typeof body === 'string') {
    return body;
  }
  try {
    return JSON.stringify(body ?? null);
  } catch {
    return '[unserializable response body]';
  }
};

const buildOAuthErrorMessage = (error: OAuthAxiosError): string => {
  const url = error.config?.url ?? 'unknown';
  const status = error.response?.status;
  const responseBody = stringifyResponseBody(error.response?.data);
  if (status) {
    return `OAuth接口请求失败: url=${url}, status=${status}, response=${responseBody}`;
  }
  return `OAuth接口请求异常: url=${url}, message=${error.message}`;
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
