import { ref } from 'vue';
import { getDingTalkQrConfig, loginByDingTalkAuthCode } from '@/api/oauth';
import { simulateDingTalkQrLogin } from '@/api/oauth/dev-fixture';
import type { DingTalkLoginOutcome } from '@/api/oauth/types';
import { loadScript } from '@/utils/load-script';

type DingTalkScanStatus = 'idle' | 'loading' | 'rendering' | 'waiting' | 'success' | 'error';

interface DingTalkFrameSize {
  width: number;
  height: number;
}

const defaultDingTalkScriptUrl = 'https://g.alicdn.com/dingding/h5-dingtalk-login/0.21.0/ddlogin.js';
const dingtalkScriptElementId = 'dingtalk-frame-login-sdk';
const dingTalkPreconnectOrigins = ['https://g.alicdn.com', 'https://login.dingtalk.com'];
const iframeRevealDelayMs = 220;
const iframeRevealTimeoutMs = 4500;

const resolveScriptUrl = (): string => {
  const scriptUrl = import.meta.env.VITE_APP_DINGTALK_SDK_URL?.trim();
  return scriptUrl || defaultDingTalkScriptUrl;
};

const readQueryValue = (url: string, key: string): string | undefined => {
  const matched = url.match(new RegExp(`[?&]${key}=([^&]+)`));
  return matched?.[1] ? decodeURIComponent(matched[1]) : undefined;
};

const extractAuthCode = (loginResult: DingTalkFrameLoginResult): string | undefined => {
  return (
    loginResult.authCode ||
    loginResult.result?.authCode ||
    (loginResult.result?.url ? readQueryValue(loginResult.result.url, 'authCode') || readQueryValue(loginResult.result.url, 'code') : undefined) ||
    (loginResult.redirectUrl ? readQueryValue(loginResult.redirectUrl, 'authCode') || readQueryValue(loginResult.redirectUrl, 'code') : undefined)
  );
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
 * 管理钉钉 iframe 初始化、authCode 提取和开发联调扫码模拟。
 */
export function useDingTalkScan(containerId: string, frameSize: DingTalkFrameSize) {
  const status = ref<DingTalkScanStatus>('idle');
  const errorMessage = ref('');
  let frameRenderVersion = 0;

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
      throw new Error('钉钉 SDK 已加载，但 window.DTFrameLogin 不存在');
    }

    frameRenderVersion += 1;
    const renderVersion = frameRenderVersion;
    clearContainer(containerId);
    return new Promise<DingTalkFrameLoginResult>((resolve, reject) => {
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
        resolve,
        (message: string) => {
          reject(new Error(`钉钉扫码失败: ${message}`));
        }
      );
      status.value = 'rendering';
      setWaitingAfterFrameReady(renderVersion);
    });
  };

  const startRealScan = async (): Promise<DingTalkLoginOutcome> => {
    status.value = 'loading';
    errorMessage.value = '';
    try {
      const loginResult = await waitDingTalkFrameResult();
      const authCode = extractAuthCode(loginResult);
      if (!authCode) {
        throw new Error(`钉钉扫码结果缺少 authCode: ${JSON.stringify(loginResult)}`);
      }
      status.value = 'waiting';
      const outcome = await loginByDingTalkAuthCode({ authCode });
      status.value = 'success';
      return outcome;
    } catch (error) {
      status.value = 'error';
      errorMessage.value = error instanceof Error ? error.message : String(error);
      throw error;
    }
  };

  const simulateScan = async (): Promise<DingTalkLoginOutcome> => {
    status.value = 'loading';
    errorMessage.value = '';
    const outcome = await simulateDingTalkQrLogin();
    status.value = 'success';
    return outcome;
  };

  const resetScan = (): void => {
    frameRenderVersion += 1;
    status.value = 'idle';
    errorMessage.value = '';
    clearContainer(containerId);
  };

  return {
    status,
    errorMessage,
    prewarmScan,
    startRealScan,
    simulateScan,
    resetScan
  };
}
