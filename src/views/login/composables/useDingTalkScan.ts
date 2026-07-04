import { ref } from 'vue';
import { getDingTalkQrConfig, loginByDingTalkAuthCode } from '@/api/oauth';
import type { DingTalkLoginOutcome } from '@/api/oauth/types';
import { t } from '@/utils/i18n';
import { loadScript } from '@/utils/load-script';

type DingTalkScanStatus = 'idle' | 'loading' | 'rendering' | 'waiting' | 'authorizing' | 'success' | 'error';

interface DingTalkFrameSize {
  width: number;
  height: number;
}

interface DingTalkFrameMessagePayload extends DingTalkFrameLoginResult {
  success?: boolean;
  errorMsg?: string;
  error?: string;
  msg?: string;
  message?: string;
}

interface DingTalkScanCancelledError extends Error {
  readonly isDingTalkScanCancelled: true;
}

const defaultDingTalkScriptUrl = 'https://g.alicdn.com/dingding/h5-dingtalk-login/0.21.0/ddlogin.js';
const dingtalkScriptElementId = 'dingtalk-frame-login-sdk';
const dingTalkPreconnectOrigins = ['https://g.alicdn.com', 'https://login.dingtalk.com'];
const iframeRevealDelayMs = 220;
const iframeRevealTimeoutMs = 4500;

const createDingTalkScanCancelledError = (): DingTalkScanCancelledError =>
  Object.assign(new Error('DingTalk scan cancelled'), { isDingTalkScanCancelled: true as const });

/** 判断扫码流程是否因页面切换或组件卸载被主动取消，调用方不应展示错误提示。 */
export function isDingTalkScanCancelledError(error: unknown): boolean {
  return Boolean((error as DingTalkScanCancelledError | undefined)?.isDingTalkScanCancelled);
}

const resolveScriptUrl = (): string => {
  const scriptUrl = import.meta.env.VITE_APP_DINGTALK_SDK_URL?.trim();
  return scriptUrl || defaultDingTalkScriptUrl;
};

const readQueryValue = (url: string, key: string): string | undefined => {
  const parsedUrl = new URL(url, window.location.origin);
  const value = parsedUrl.searchParams.get(key)?.trim();
  return value || undefined;
};

const extractAuthCode = (loginResult: DingTalkFrameLoginResult): string | undefined => {
  return (
    loginResult.authCode ||
    loginResult.result?.authCode ||
    (loginResult.result?.url ? readQueryValue(loginResult.result.url, 'authCode') || readQueryValue(loginResult.result.url, 'code') : undefined) ||
    (loginResult.redirectUrl ? readQueryValue(loginResult.redirectUrl, 'authCode') || readQueryValue(loginResult.redirectUrl, 'code') : undefined)
  );
};

const extractAppId = (loginResult: DingTalkFrameLoginResult): string => {
  return (
    (loginResult.result?.url ? readQueryValue(loginResult.result.url, 'appId') : undefined) ||
    (loginResult.redirectUrl ? readQueryValue(loginResult.redirectUrl, 'appId') : undefined) ||
    readQueryValue(window.location.href, 'appId') ||
    ''
  );
};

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

const normalizeFrameMessagePayload = (data: unknown): DingTalkFrameMessagePayload | undefined => {
  if (!isRecord(data)) {
    return undefined;
  }
  const resultValue = data.result;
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

const isDingTalkLoginOrigin = (origin: string): boolean => {
  try {
    const hostname = new URL(origin).hostname;
    return hostname === 'login.dingtalk.com' || hostname === 'pre-login.dingtalk.com' || hostname.endsWith('.login.dingtalk.com');
  } catch {
    return false;
  }
};

const resolveFrameMessageError = (payload: DingTalkFrameMessagePayload): string => {
  return payload.message || payload.msg || payload.errorMsg || payload.error || t('dingTalkScan.noErrorReason');
};

const clearContainer = (containerId: string): void => {
  const container = document.getElementById(containerId);
  if (container) {
    container.innerHTML = '';
  }
};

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

  const cleanupActiveFrameLogin = (): void => {
    cancelActiveFrameLogin?.();
    cancelActiveFrameLogin = undefined;
    cleanupFrameMessageListener?.();
    cleanupFrameMessageListener = undefined;
  };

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
        frame.addEventListener('load', reveal, { once: true });
        window.setTimeout(reveal, iframeRevealTimeoutMs);
        return;
      }
      if (Date.now() - startedAt >= iframeRevealTimeoutMs) {
        reveal();
        return;
      }
      window.requestAnimationFrame(findFrame);
    };

    window.requestAnimationFrame(findFrame);
  };

  const prewarmScan = async (): Promise<void> => {
    preconnectDingTalkOrigins();
    await Promise.all([getDingTalkQrConfig(), loadScript(resolveScriptUrl(), dingtalkScriptElementId)]);
  };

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

  const startRealScan = async (): Promise<DingTalkLoginOutcome> => {
    status.value = 'loading';
    errorMessage.value = '';
    try {
      const loginResult = await waitDingTalkFrameResult();
      const authCode = extractAuthCode(loginResult);
      if (!authCode) {
        throw new Error(t('dingTalkScan.missingResultAuthCode'));
      }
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
