import type { LoadingInstance } from 'element-plus';
import axiosModule from 'axios';
import { HttpStatus } from '@/enums/RespEnum';
import { getLanguage } from '@/lang';
import cache from '@/plugins/cache';
import router from '@/router';
import { useUserStore } from '@/store/modules/user';
import { assertApiResult, tryExtractErrorMessage, type ApiResponseContext, type ApiResult } from '@/utils/api-response';
import { getToken } from '@/utils/auth';
import { decryptBase64, decryptWithAes, encryptBase64, encryptWithAes, generateAesKey } from '@/utils/crypto';
import { errorCode } from '@/utils/errorCode';
import { decrypt, encrypt } from '@/utils/jsencrypt';
import { blobValidate, tansParams } from '@/utils/platform';
import { saveBlob } from '@/utils/save';

/** axios 1.13 + TS6：默认导出在类型上会被解析为不可调用的 export= 形态 */
const axios = axiosModule as any;

const encryptHeader = 'encrypt-key';
let downloadLoadingInstance: LoadingInstance | undefined;

interface ReloginState {
  /** 是否已经打开会话过期确认框。 */
  show: boolean;
  /** 当前 401 是否已由请求层接管提示。 */
  handled: boolean;
}

interface RequestErrorFlags {
  /** 当前错误是否来自未授权会话。 */
  isUnauthorizedSession?: boolean;
  /** 当前 401 是否已经展示重新登录确认框。 */
  reloginDialogShown?: boolean;
}

interface HandledRequestError extends Error, RequestErrorFlags {
  /** 错误是否已经由统一请求层处理过用户提示。 */
  isHandled?: boolean;
}

interface UnauthorizedSessionConfig {
  /** 401 时是否静默拒绝，主要用于登录入口校验残留 token。 */
  silentUnauthorized?: boolean;
  /** 成功响应契约异常时是否静默拒绝，避免登录入口残留 token 校验打扰用户。 */
  silentContractError?: boolean;
}

/**
 * 防止同时打开多个会话过期弹窗。
 */
export const isRelogin: ReloginState = { show: false, handled: false };

/**
 * 重置会话过期弹窗状态，供守卫失败分支和弹窗关闭后恢复请求处理。
 */
export const resetReloginState = (): void => {
  isRelogin.show = false;
  isRelogin.handled = false;
};

/**
 * 创建已经在请求层提示过的错误，避免路由守卫或页面再次弹出重复消息。
 */
function createHandledError(message: string, flags: RequestErrorFlags): HandledRequestError {
  const error = new Error(message) as HandledRequestError;
  error.isHandled = true;
  error.isUnauthorizedSession = flags.isUnauthorizedSession;
  error.reloginDialogShown = flags.reloginDialogShown;
  return error;
}

/**
 * 判断错误是否已经由请求拦截器完成用户提示。
 */
export function isHandledRequestError(error: unknown): boolean {
  return Boolean((error as { isHandled?: boolean } | undefined)?.isHandled);
}

/**
 * 判断错误是否来自统一 401 会话过期处理。
 */
export function isUnauthorizedSessionError(error: unknown): boolean {
  return Boolean((error as HandledRequestError | undefined)?.isUnauthorizedSession);
}

/**
 * 判断 401 会话过期错误是否已经展示重新登录确认框。
 */
export function hasReloginDialogShown(error: unknown): boolean {
  return Boolean((error as HandledRequestError | undefined)?.reloginDialogShown);
}

/**
 * 关闭业务页残留的会话过期确认框，避免认证入口承载旧弹窗。
 */
export const closeReloginDialog = (): void => {
  if (isRelogin.show) {
    ElMessageBox.close();
  }
  resetReloginState();
};

/**
 * 认证页已经处于重新登录流程，收到 401 时不再展示会话过期确认框。
 */
function isAuthenticationRoute(): boolean {
  return ['/login', '/oauth2/callback'].includes(router.currentRoute.value.path);
}

/**
 * 判断当前请求是否要求静默处理 401，主要用于登录入口校验浏览器残留 token。
 */
function isSilentUnauthorizedRequest(config: UnauthorizedSessionConfig | undefined): boolean {
  return Boolean(config?.silentUnauthorized);
}

/**
 * 判断当前请求是否要求静默处理成功响应契约错误，避免依赖路由切换时序判断登录入口。
 */
function isSilentContractErrorRequest(config: UnauthorizedSessionConfig | undefined): boolean {
  return Boolean(config?.silentContractError);
}

/**
 * 打开会话过期确认框；用户确认重新登录后再清理本地会话，取消时保留当前页面状态。
 */
function showReloginDialog(): boolean {
  if (isRelogin.show) {
    return isRelogin.handled;
  }
  isRelogin.show = true;
  isRelogin.handled = true;
  void ElMessageBox.confirm('登录状态已过期，您可以继续留在该页面，或者重新登录', '系统提示', {
    confirmButtonText: '重新登录',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(() => {
      const redirect = router.currentRoute.value.fullPath || '/';
      useUserStore().clearSession();
      resetReloginState();
      void router.replace({
        path: '/login',
        query: {
          redirect
        }
      });
    })
    .catch(() => {
      resetReloginState();
    });
  return true;
}

/**
 * 统一处理未授权响应，并且仅在请求层确实接管 401 后标记为 handled。
 */
function rejectUnauthorizedSession(config: UnauthorizedSessionConfig | undefined): Promise<never> {
  const message = '无效的会话，或者会话已过期，请重新登录。';
  if (isSilentUnauthorizedRequest(config) || isAuthenticationRoute()) {
    useUserStore().clearAuthState();
    if (isAuthenticationRoute()) {
      closeReloginDialog();
    }
    return Promise.reject(
      createHandledError(message, {
        isUnauthorizedSession: true,
        reloginDialogShown: false
      })
    );
  }
  if (showReloginDialog()) {
    return Promise.reject(
      createHandledError(message, {
        isUnauthorizedSession: true,
        reloginDialogShown: true
      })
    );
  }
  return Promise.reject(new Error(message));
}

/**
 * 将传输层 axios 消息转换为面向用户的系统提示。
 */
function normalizeErrorMessage(message?: string) {
  if (!message) {
    return undefined;
  }
  if (message === 'Network Error') {
    return '后端接口连接异常';
  }
  if (message.includes('timeout')) {
    return '系统接口请求超时';
  }
  if (message.includes('Request failed with status code')) {
    return '系统接口' + message.slice(-3) + '异常';
  }
  return message;
}

/** 构建响应校验上下文，便于格式错误直接定位到请求。 */
function buildApiResponseContext(response: any): ApiResponseContext {
  return {
    method: response?.config?.method,
    url: response?.config?.url,
    status: response?.status,
    params: response?.config?.params,
    requestData: response?.config?.data
  };
}

/** 判断响应是否是文件流通道，文件流成功响应不走 JSON 契约校验。 */
function isBinaryResponse(response: any): boolean {
  const responseType = response?.request?.responseType || response?.config?.responseType;
  return responseType === 'blob' || responseType === 'arraybuffer';
}

/** 将响应契约错误标记为已处理，避免页面层再弹重复提示。 */
function rejectHandledMessage(message: string): Promise<never> {
  ElMessage({ message, type: 'error' });
  return Promise.reject(createHandledError(message, {}));
}

/**
 * 从 JSON、文本、Blob 或 ArrayBuffer 响应中提取后端错误消息。
 */
async function parseResponseErrorData(data: unknown): Promise<string | undefined> {
  if (!data) {
    return undefined;
  }

  if (data instanceof Blob) {
    return parseResponseErrorData(await data.text());
  }

  if (data instanceof ArrayBuffer) {
    return parseResponseErrorData(new TextDecoder().decode(data));
  }

  if (typeof data === 'string') {
    const text = data.trim();
    if (!text) {
      return undefined;
    }
    try {
      return parseResponseErrorData(JSON.parse(text));
    } catch {
      return text;
    }
  }

  if (typeof data === 'object') {
    return tryExtractErrorMessage(data);
  }

  return undefined;
}

/**
 * 从 axios 错误对象中解析最可操作的错误消息。
 */
export async function extractErrorMessage(error: any): Promise<string | undefined> {
  const responseMessage = await parseResponseErrorData(error?.response?.data);
  if (responseMessage) {
    return responseMessage;
  }
  return normalizeErrorMessage(error?.message);
}

/**
 * 为直接下载请求构建通用认证请求头。
 */
export const globalHeaders = (): { Authorization: string } => {
  return {
    Authorization: 'Bearer ' + getToken()
  };
};

axios.defaults.headers['Content-Type'] = 'application/json;charset=utf-8';
// 创建 API 适配器共用的 axios 实例。
const service = axios.create({
  baseURL: import.meta.env.VITE_APP_BASE_API,
  timeout: 50000,
  transitional: {
    // 将超时错误显式化，便于面向用户处理。
    clarifyTimeoutError: true
  }
});

// 请求前添加认证、语言、重复提交保护和可选加密。
service.interceptors.request.use(
  (config: any) => {
    // 对应国际化资源文件后缀
    config.headers['Content-Language'] = getLanguage();

    const isToken = config.headers?.isToken === false;
    // 是否需要防止数据重复提交
    const isRepeatSubmit = config.headers?.repeatSubmit === false;
    // 是否需要加密
    const isEncrypt = config.headers?.isEncrypt === 'true';

    if (getToken() && !isToken) {
      config.headers['Authorization'] = 'Bearer ' + getToken(); // 让每个请求携带自定义token 请根据实际情况自行修改
    }
    // get请求映射params参数
    if (config.method === 'get' && config.params) {
      let url = config.url + '?' + tansParams(config.params);
      url = url.slice(0, -1);
      config.params = {};
      config.url = url;
    }

    if (!isRepeatSubmit && (config.method === 'post' || config.method === 'put')) {
      const requestObj = {
        url: config.url,
        data: typeof config.data === 'object' ? JSON.stringify(config.data) : config.data,
        time: new Date().getTime()
      };
      const sessionObj = cache.session.getJSON('sessionObj');
      if (sessionObj === undefined || sessionObj === null || sessionObj === '') {
        cache.session.setJSON('sessionObj', requestObj);
      } else {
        const s_url = sessionObj.url; // 请求地址
        const s_data = sessionObj.data; // 请求数据
        const s_time = sessionObj.time; // 请求时间
        const interval = 500; // 间隔时间(ms)，小于此时间视为重复提交
        if (s_data === requestObj.data && requestObj.time - s_time < interval && s_url === requestObj.url) {
          const message = '数据正在处理，请勿重复提交';
          console.warn(`[${s_url}]: ` + message);
          return Promise.reject(new Error(message));
        } else {
          cache.session.setJSON('sessionObj', requestObj);
        }
      }
    }
    if (import.meta.env.VITE_APP_ENCRYPT === 'true') {
      // 当开启参数加密
      if (isEncrypt && (config.method === 'post' || config.method === 'put')) {
        // 生成一个 AES 密钥
        const aesKey = generateAesKey();
        config.headers[encryptHeader] = encrypt(encryptBase64(aesKey));
        config.data =
          typeof config.data === 'object'
            ? encryptWithAes(JSON.stringify(config.data), aesKey)
            : encryptWithAes(config.data, aesKey);
      }
    }
    // FormData数据去请求头Content-Type
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error: any) => {
    return Promise.reject(error);
  }
);

// 规范化响应、处理会话过期，并统一抛出后端错误。
service.interceptors.response.use(
  (res: any) => {
    if (import.meta.env.VITE_APP_ENCRYPT === 'true') {
      // 加密后的 AES 秘钥
      const keyStr = res.headers[encryptHeader];
      // 加密
      if (keyStr != null && keyStr != '') {
        const data = res.data;
        // 请求体 AES 解密
        const base64Str = decrypt(keyStr);
        // base64 解码 得到请求头的 AES 秘钥
        const aesKey = decryptBase64(base64Str.toString());
        // aesKey 解码 data
        const decryptData = decryptWithAes(data, aesKey);
        // 将结果 (得到的是 JSON 字符串) 转为 JSON
        res.data = JSON.parse(decryptData);
      }
    }
    // 二进制数据则直接返回
    if (isBinaryResponse(res)) {
      return res.data;
    }
    let apiResponse: ApiResult<unknown>;
    try {
      apiResponse = assertApiResult<unknown>(res.data, buildApiResponseContext(res));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (isSilentContractErrorRequest(res.config)) {
        console.warn('Silent authentication response contract error suppressed', {
          error,
          method: res.config?.method,
          url: res.config?.url,
          route: router.currentRoute.value.fullPath,
          status: res.status
        });
        return Promise.reject(createHandledError(message, {}));
      }
      return rejectHandledMessage(message);
    }
    const code = apiResponse.code;
    const msg = apiResponse.msg || errorCode[String(code)] || errorCode['default'];
    if (code === HttpStatus.UNAUTHORIZED) {
      return rejectUnauthorizedSession(res.config);
  } else if (code !== HttpStatus.SUCCESS) {
    if (router.currentRoute.value.path === '/error') {
      router.replace({ path: '/error', query: { msg } });
    } else {
      router.push({ path: '/error', query: { msg } });
    }
    return Promise.reject(createHandledError(msg, {}));
    } else {
      return Promise.resolve(apiResponse);
    }
  },
  async (error: any) => {
    if (error?.response?.status === HttpStatus.UNAUTHORIZED) {
      return rejectUnauthorizedSession(error?.config ?? error?.response?.config);
    }
    const message = (await extractErrorMessage(error)) || errorCode['default'];
    if (router.currentRoute.value.path === '/error') {
      router.replace({ path: '/error', query: { msg: message } });
    } else {
      router.push({ path: '/error', query: { msg: message } });
    }
    error.isHandled = true;
    return Promise.reject(error);
  }
);
/**
 * 通过共享请求实例下载文件，并展示后端 JSON 错误。
 */
export function download(url: string, params: any, fileName: string) {
  downloadLoadingInstance = ElLoading.service({
    text: '正在下载数据，请稍候',
    background: 'rgba(0, 0, 0, 0.7)'
  });
  // prettier-ignore
  return service
		.post(url, params, {
			transformRequest: [
				(params: any) => {
					return tansParams(params);
				},
			],
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			responseType: "blob",
		})
		.then(async (resp: any) => {
			const isLogin = blobValidate(resp);
			if (isLogin) {
				const blob = new Blob([resp]);
				saveBlob(blob, fileName);
			} else {
				const blob = new Blob([resp]);
				const resText = await blob.text();
				const rspObj = assertApiResult<unknown>(JSON.parse(resText), {
					method: "post",
					url,
					requestData: params,
				});
				const errMsg = rspObj.msg || errorCode[String(rspObj.code)] || errorCode["default"];
				ElMessage.error(errMsg);
			}
			downloadLoadingInstance?.close();
		})
		.catch(async (r: any) => {
			console.error(r);
			const message = (await extractErrorMessage(r)) || '下载文件出现错误，请联系管理员！';
			ElMessage.error(message);
			downloadLoadingInstance?.close();
		});
}
// 导出共享 axios 实例供 API 适配器文件使用。
export default service;
