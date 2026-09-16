import { ref } from 'vue';
import { getDingTalkQrConfig, loginByDingTalkAuthCode } from '@/api/oauth';
import type { DingTalkLoginOutcome } from '@/api/oauth/types';
import { t } from '@/utils/i18n';
import { loadScript } from '@/utils/load-script';

type DingTalkScanStatus = 'idle' | 'loading' | 'rendering' | 'waiting' | 'authorizing' | 'success' | 'error';

/** 钉钉 iframe 容器尺寸，传给第三方 SDK 时必须保持数字类型。 */
interface DingTalkFrameSize {
  width: number;
  height: number;
}

/** 钉钉 iframe postMessage 的兼容载荷；不同 SDK 版本可能把 authCode 放在不同层级。 */
interface DingTalkFrameMessagePayload extends DingTalkFrameLoginResult {
  success?: boolean;
  errorMsg?: string;
  error?: string;
  msg?: string;
  message?: string;
}

/** 主动取消扫码流程的内部错误，调用方据此跳过用户可见错误提示。 */
interface DingTalkScanCancelledError extends Error {
  readonly isDingTalkScanCancelled: true;
}

const defaultDingTalkScriptUrl = 'https://g.alicdn.com/dingding/h5-dingtalk-login/0.21.0/ddlogin.js';
const dingtalkScriptElementId = 'dingtalk-frame-login-sdk';
const dingTalkPreconnectOrigins = ['https://g.alicdn.com', 'https://login.dingtalk.com'];
/** iframe load 后略等一小段时间再切 waiting，避免容器刚出现时闪烁空白状态。 */
const iframeRevealDelayMs = 220;
const iframeRevealTimeoutMs = 4500;

/** 创建带固定标记的取消错误，避免用 message 字符串判断流程取消。 */
const createDingTalkScanCancelledError = (): DingTalkScanCancelledError =>
  Object.assign(new Error('DingTalk scan cancelled'), { isDingTalkScanCancelled: true as const });

/** 判断扫码流程是否因页面切换或组件卸载被主动取消，调用方不应展示错误提示。 */
export function isDingTalkScanCancelledError(error: unknown): boolean {
  return Boolean((error as DingTalkScanCancelledError | undefined)?.isDingTalkScanCancelled);
}

/** 读取可配置 SDK 地址；未配置时使用钉钉官方 frame-login 脚本。 */
const resolveScriptUrl = (): string => {
  const scriptUrl = import.meta.env.VITE_APP_DINGTALK_SDK_URL?.trim();
  return scriptUrl || defaultDingTalkScriptUrl;
};

/** 从回调 URL 中读取指定 query，空字符串按未提供处理。 */
const readQueryValue = (url: string, key: string): string | undefined => {
  const parsedUrl = new URL(url, window.location.origin);
  const value = parsedUrl.searchParams.get(key)?.trim();
  return value || undefined;
};

/** 从 SDK 回调、postMessage 或 redirectUrl 中提取 authCode，兼容钉钉多种返回形态。 */
const extractAuthCode = (loginResult: DingTalkFrameLoginResult): string | undefined => {
  return (
    loginResult.authCode ||
    loginResult.result?.authCode ||
    (loginResult.result?.url ? readQueryValue(loginResult.result.url, 'authCode') || readQueryValue(loginResult.result.url, 'code') : undefined) ||
    (loginResult.redirectUrl ? readQueryValue(loginResult.redirectUrl, 'authCode') || readQueryValue(loginResult.redirectUrl, 'code') : undefined)
  );
};

/** 提取本次钉钉登录所属 appId，回调未携带时回退到当前页面 query。 */
const extractAppId = (loginResult: DingTalkFrameLoginResult): string => {
  return (
    (loginResult.result?.url ? readQueryValue(loginResult.result.url, 'appId') : undefined) ||
    (loginResult.redirectUrl ? readQueryValue(loginResult.redirectUrl, 'appId') : undefined) ||
    readQueryValue(window.location.href, 'appId') ||
    ''
  );
};

/** 判断未知 postMessage 数据是否可安全按对象读取字段。 */
const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null;
};

const readStringValue = (source: Record<string, unknown>, key: string): string | undefined => {
  const value = source[key];
  return typeof value === 'string' ? value : undefined;
};

const readBooleanValue = (source: Record<string, unknown>, key: string): boolean | undefined => {
  const value = source[key];
  return typeof value === 'boolean' ? value : undefined;
};

/** 将第三方 iframe message 收敛为内部可处理结构，未知字段只读不信任。 */
const normalizeFrameMessagePayload = (data: unknown): DingTalkFrameMessagePayload | undefined => {
  if (!isRecord(data)) {
    return undefined;
  }
  const resultValue = data.result;
  // result 可能是对象也可能缺失，先做结构收敛再读取 authCode/url。
  const result = isRecord(resultValue)
    ? {
        authCode: readStringValue(resultValue, 'authCode'),
        url: readStringValue(resultValue, 'url')
      }
    : undefined;
  return {
    success: readBooleanValue(data, 'success'),
    authCode: readStringValue(data, 'authCode'),
    state: readStringValue(data, 'state'),
    redirectUrl: readStringValue(data, 'redirectUrl'),
    result,
    errorMsg: readStringValue(data, 'errorMsg'),
    error: readStringValue(data, 'error'),
    msg: readStringValue(data, 'msg'),
    message: readStringValue(data, 'message')
  };
};

/** 只接受钉钉登录域名发出的 message，避免其他 iframe 或扩展脚本伪造扫码结果。 */
const isDingTalkLoginOrigin = (origin: string): boolean => {
  try {
    // URL 解析失败说明 origin 不可信，不能按字符串包含关系放行。
    const hostname = new URL(origin).hostname;
    return hostname === 'login.dingtalk.com' || hostname === 'pre-login.dingtalk.com' || hostname.endsWith('.login.dingtalk.com');
  } catch {
    return false;
  }
};

/** 从钉钉 message 的多种错误字段中选取用户可读原因。 */
const resolveFrameMessageError = (payload: DingTalkFrameMessagePayload): string => {
  return payload.message || payload.msg || payload.errorMsg || payload.error || t('dingTalkScan.noErrorReason');
};

/** 清空 SDK 注入的 iframe 容器，切换账号或取消扫码时避免旧 iframe 残留。 */
const clearContainer = (containerId: string): void => {
  const container = document.getElementById(containerId);
  if (container) {
    container.innerHTML = '';
  }
};

/** 等待指定 DOM 容器元素出现，确保 SDK 调用时容器已就绪。 */
const waitForContainer = (containerId: string, timeoutMs = 3000): Promise<HTMLElement> => {
  return new Promise((resolve, reject) => {
    const startAt = Date.now();
    const tryResolve = (): void => {
      const element = document.getElementById(containerId);
      if (element) {
        resolve(element);
        return;
      }
      if (Date.now() - startAt >= timeoutMs) {
        reject(new Error(t('dingTalkScan.containerNotFound', { id: containerId })));
        return;
      }
      // SDK 可能在下一帧才注入容器，按帧轮询可同时兼容早到和慢到的初始化时序。
      window.requestAnimationFrame(tryResolve);
    };
    tryResolve();
  });
};

/** 为钉钉脚本和登录域名添加 preconnect，重复调用时复用已有 link。 */
const addPreconnectLink = (origin: string): void => {
  const selector = `link[rel="preconnect"][href="${origin}"]`;
  if (document.head.querySelector(selector)) {
    return;
  }
  const link = document.createElement('link');
  link.rel = 'preconnect';
  link.href = origin;
  link.crossOrigin = 'anonymous';
  document.head.appendChild(link);
};

const preconnectDingTalkOrigins = (): void => {
  dingTalkPreconnectOrigins.forEach(addPreconnectLink);
};

/**
 * 管理钉钉 iframe 初始化、authCode 提取和授权登录状态。
 */
export function useDingTalkScan(containerId: string, frameSize: DingTalkFrameSize) {
  const status = ref<DingTalkScanStatus>('idle');
  const errorMessage = ref('');
  let frameRenderVersion = 0;
  let cleanupFrameMessageListener: (() => void) | undefined;
  let cancelActiveFrameLogin: (() => void) | undefined;

  // 所有 iframe/message 资源都集中从这里释放，避免切换登录方式后旧扫码流程继续回调。
  const cleanupActiveFrameLogin = (): void => {
    cancelActiveFrameLogin?.();
    cancelActiveFrameLogin = undefined;
    cleanupFrameMessageListener?.();
    cleanupFrameMessageListener = undefined;
  };

  /** 等钉钉 iframe 真正注入并可见后再进入 waiting，避免 loading 状态过早结束。 */
  const setWaitingAfterFrameReady = (renderVersion: number): void => {
    const startedAt = Date.now();
    let revealed = false;

    const reveal = (): void => {
      if (revealed) {
        return;
      }
      revealed = true;
      window.setTimeout(() => {
        if (frameRenderVersion === renderVersion && status.value === 'rendering') {
          status.value = 'waiting';
        }
      }, iframeRevealDelayMs);
    };

    const findFrame = (): void => {
      if (frameRenderVersion !== renderVersion || status.value !== 'rendering') {
        return;
      }
      const frame = document.getElementById(containerId)?.querySelector('iframe');
      if (frame) {
        // SDK 没有稳定 ready 事件，iframe load 和超时兜底共同决定何时展示等待扫码。
        frame.addEventListener('load', reveal, { once: true });
        window.setTimeout(reveal, iframeRevealTimeoutMs);
        return;
      }
      if (Date.now() - startedAt >= iframeRevealTimeoutMs) {
        reveal();
        return;
      }
      // SDK 注入 iframe 是异步 DOM 副作用，逐帧查找能避免同步轮询阻塞主线程。
      window.requestAnimationFrame(findFrame);
    };

    window.requestAnimationFrame(findFrame);
  };

  const prewarmScan = async (): Promise<void> => {
    preconnectDingTalkOrigins();
    await Promise.all([getDingTalkQrConfig(), loadScript(resolveScriptUrl(), dingtalkScriptElementId)]);
  };

  /** 渲染钉钉 iframe 并等待 SDK callback 或安全 postMessage 返回扫码结果。 */
  const waitDingTalkFrameResult = async (): Promise<DingTalkFrameLoginResult> => {
    preconnectDingTalkOrigins();
    const [config] = await Promise.all([getDingTalkQrConfig(), loadScript(resolveScriptUrl(), dingtalkScriptElementId)]);
    if (!window.DTFrameLogin) {
      throw new Error(t('dingTalkScan.sdkUnavailable'));
    }

    cleanupActiveFrameLogin();
    frameRenderVersion += 1;
    const renderVersion = frameRenderVersion;
    clearContainer(containerId);
    await waitForContainer(containerId);
    return new Promise<DingTalkFrameLoginResult>((resolve, reject) => {
      let settled = false;
      let cancelCurrentFrameLogin: (() => void) | undefined;

      const cleanupMessageListener = (): void => {
        window.removeEventListener('message', handleMessage);
        if (cleanupFrameMessageListener === cleanupMessageListener) {
          cleanupFrameMessageListener = undefined;
        }
      };

      const clearCurrentFrameLogin = (): void => {
        if (cancelCurrentFrameLogin && cancelActiveFrameLogin === cancelCurrentFrameLogin) {
          cancelActiveFrameLogin = undefined;
        }
      };

      const resolveOnce = (loginResult: DingTalkFrameLoginResult): void => {
        if (settled) {
          return;
        }
        // callback、message 和取消可能竞争完成，settled 保证只释放一次监听并只结算一次 Promise。
        settled = true;
        cleanupMessageListener();
        clearCurrentFrameLogin();
        resolve(loginResult);
      };

      const rejectOnce = (error: Error): void => {
        if (settled) {
          return;
        }
        settled = true;
        cleanupMessageListener();
        clearCurrentFrameLogin();
        reject(error);
      };

      cancelCurrentFrameLogin = (): void => {
        rejectOnce(createDingTalkScanCancelledError());
      };

      const rejectWithMessage = (message: string | undefined): void => {
        const normalizedMessage = message?.trim() || t('dingTalkScan.noErrorReason');
        rejectOnce(new Error(t('dingTalkScan.scanFailed', { message: normalizedMessage })));
      };

      const handleMessage = (event: MessageEvent<unknown>): void => {
        if (frameRenderVersion !== renderVersion || !isDingTalkLoginOrigin(event.origin)) {
          return;
        }
        // postMessage 只作为 SDK callback 的补充通道，必须同时校验来源和数据结构。
        const payload = normalizeFrameMessagePayload(event.data);
        if (!payload) {
          return;
        }
        if (payload.success === true) {
          try {
            if (!extractAuthCode(payload)) {
              rejectOnce(new Error(t('dingTalkScan.missingResultAuthCode')));
              return;
            }
            resolveOnce(payload);
          } catch (error) {
            rejectOnce(error instanceof Error ? error : new Error(String(error)));
          }
          return;
        }
        if (payload.success === false) {
          rejectWithMessage(resolveFrameMessageError(payload));
        }
      };

      window.addEventListener('message', handleMessage);
      cleanupFrameMessageListener = cleanupMessageListener;
      cancelActiveFrameLogin = cancelCurrentFrameLogin;
      try {
        // 第三方 SDK 会向指定容器写入 iframe，所以调用前必须清空旧容器并注册取消清理函数。
        window.DTFrameLogin(
          {
            id: containerId,
            width: frameSize.width,
            height: frameSize.height
          },
          {
            redirect_uri: encodeURIComponent(config.redirectUri),
            client_id: config.clientId,
            scope: 'openid',
            response_type: 'code',
            state: `qr_login_${Date.now()}`,
            prompt: 'consent'
          },
          resolveOnce,
          (message: string) => {
            rejectWithMessage(message);
          }
        );
      } catch (error) {
        rejectOnce(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      status.value = 'rendering';
      setWaitingAfterFrameReady(renderVersion);
    });
  };

  /** 使用扫码得到的 authCode 换取系统登录结果，空 authCode 直接阻断后端调用。 */
  const authorizeAuthCode = async (authCode: string, appId: string): Promise<DingTalkLoginOutcome> => {
    const normalizedAuthCode = authCode.trim();
    if (!normalizedAuthCode) {
      const error = new Error(t('dingTalkScan.missingCallbackAuthCode'));
      status.value = 'error';
      errorMessage.value = error.message;
      throw error;
    }
    status.value = 'authorizing';
    errorMessage.value = '';
    try {
      // appId 可能来自回调或当前 URL，后端用它区分不同钉钉应用配置。
      const outcome = await loginByDingTalkAuthCode({ authCode: normalizedAuthCode, appId });
      return outcome;
    } catch (error) {
      status.value = 'error';
      errorMessage.value = error instanceof Error ? error.message : String(error);
      throw error;
    }
  };

  const markScanError = (error: unknown): void => {
    status.value = 'error';
    errorMessage.value = error instanceof Error ? error.message : String(error);
  };

  /** 启动完整真实扫码流程：加载 SDK、等待 iframe 结果、再用 authCode 授权登录。 */
  const startRealScan = async (): Promise<DingTalkLoginOutcome> => {
    status.value = 'loading';
    errorMessage.value = '';
    try {
      const loginResult = await waitDingTalkFrameResult();
      const authCode = extractAuthCode(loginResult);
      if (!authCode) {
        throw new Error(t('dingTalkScan.missingResultAuthCode'));
      }
      // 只有拿到 authCode 后才进入后端授权，避免 SDK 成功回调但结果不完整时产生脏请求。
      return await authorizeAuthCode(authCode, extractAppId(loginResult));
    } catch (error) {
      if (isDingTalkScanCancelledError(error)) {
        throw error;
      }
      status.value = 'error';
      errorMessage.value = error instanceof Error ? error.message : String(error);
      throw error;
    }
  };

  const resetScan = (): void => {
    cleanupActiveFrameLogin();
    frameRenderVersion += 1;
    status.value = 'idle';
    errorMessage.value = '';
    clearContainer(containerId);
  };

  return {
    status,
    errorMessage,
    prewarmScan,
    authorizeAuthCode,
    startRealScan,
    markScanError,
    resetScan
  };
}
