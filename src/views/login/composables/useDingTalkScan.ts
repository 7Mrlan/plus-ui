import { ref } from 'vue';
import { loginByDingTalkAuthCode } from '@/api/oauth';
import { simulateDingTalkQrLogin } from '@/api/oauth/dev-fixture';
import type { DingTalkLoginOutcome } from '@/api/oauth/types';
import { loadScript } from '@/utils/load-script';

type DingTalkScanStatus = 'idle' | 'loading' | 'waiting' | 'success' | 'error';

interface DingTalkFrameSize {
  width: number;
  height: number;
}

const defaultDingTalkScriptUrl = 'https://g.alicdn.com/dingding/h5-dingtalk-login/0.21.0/ddlogin.js';

const readRequiredClientId = (): string => {
  const clientId = import.meta.env.VITE_APP_DINGTALK_CLIENT_ID?.trim();
  if (!clientId) {
    throw new Error('二维码配置缺失');
  }
  return clientId;
};

const resolveRedirectUri = (): string => {
  const configuredRedirectUri = import.meta.env.VITE_APP_DINGTALK_REDIRECT_URI?.trim();
  if (configuredRedirectUri) {
    return configuredRedirectUri;
  }
  return `${window.location.origin}/oauth2/callback?authSource=DINGTALK_OAUTH2`;
};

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

/**
 * 管理钉钉 iframe 初始化、authCode 提取和开发联调扫码模拟。
 */
export function useDingTalkScan(containerId: string, frameSize: DingTalkFrameSize) {
  const status = ref<DingTalkScanStatus>('idle');
  const errorMessage = ref('');

  const waitDingTalkFrameResult = async (): Promise<DingTalkFrameLoginResult> => {
    const clientId = readRequiredClientId();
    await loadScript(resolveScriptUrl(), 'dingtalk-frame-login-sdk');
    if (!window.DTFrameLogin) {
      throw new Error('钉钉 SDK 已加载，但 window.DTFrameLogin 不存在');
    }

    return new Promise<DingTalkFrameLoginResult>((resolve, reject) => {
      window.DTFrameLogin(
        {
          id: containerId,
          width: frameSize.width,
          height: frameSize.height
        },
        {
          redirect_uri: encodeURIComponent(resolveRedirectUri()),
          client_id: clientId,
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
      status.value = 'waiting';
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
    status.value = 'idle';
    errorMessage.value = '';
    const container = document.getElementById(containerId);
    if (container) {
      container.innerHTML = '';
    }
  };

  return {
    status,
    errorMessage,
    startRealScan,
    simulateScan,
    resetScan
  };
}
