import { ref } from 'vue';
import type { TacInstance } from '@/types/tianai-captcha';
import { t } from '@/utils/i18n';
import { loadScript } from '@/utils/load-script';

/** tac SDK 脚本与样式地址（public/tac 由 Vite 原样拷贝到构建产物根目录）。 */
const tacScriptUrl = '/tac/js/tac.min.js';
const tacStyleUrl = '/tac/css/tac.css';
const tacScriptElementId = 'tianai-captcha-sdk';
const tacStyleElementId = 'tianai-captcha-style';

/** 生成/校验接口走统一 API 前缀（开发环境 /dev-api 由 Vite 代理，生产环境 /api 同源直连）。 */
const apiBase = import.meta.env.VITE_APP_BASE_API;

/** 等待指定 DOM 容器元素出现，确保 SDK 初始化时容器已就绪（对齐 useDingTalkScan 的做法）。 */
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
        reject(new Error(`[TAC] container #${containerId} not found`));
        return;
      }
      window.requestAnimationFrame(tryResolve);
    };
    tryResolve();
  });
};

/** 按固定 DOM id 注入 tac 样式表，重复调用时复用已有 link。 */
const loadTacStyle = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById(tacStyleElementId) as HTMLLinkElement | null;
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve();
        return;
      }
    }
    const link = existing ?? document.createElement('link');
    const settle = (error?: Error): void => {
      link.onload = null;
      link.onerror = null;
      if (error) {
        link.remove();
        reject(error);
        return;
      }
      link.dataset.loaded = 'true';
      resolve();
    };
    link.id = tacStyleElementId;
    link.rel = 'stylesheet';
    link.href = tacStyleUrl;
    link.onload = () => settle();
    link.onerror = () => settle(new Error(t('app.auth.captchaVerification.unavailable')));
    if (!existing) {
      document.head.appendChild(link);
    }
  });
};

/**
 * 管理滑块验证码（tianai-captcha）的加载、挂载、token 状态与销毁。
 *
 * @remarks
 * SDK 面板使用固定 DOM id，同页同时只能存在一个实例；短信弹窗打开时应销毁登录面板的实例。
 * 校验通过后 token 由后端签发（一次性、2 分钟有效），供 /sms/code 等业务接口核销。
 */
export function useTianaiCaptcha() {
  /** 滑块是否已通过验证。 */
  const verified = ref(false);
  /** 校验通过后后端签发的一次性 token；重新验证前保持为空字符串。 */
  const token = ref('');
  /** SDK 脚本或容器加载失败标记，组件据此展示降级提示。 */
  const loadFailed = ref(false);
  let tacInstance: TacInstance | undefined;
  let mountVersion = 0;

  /** 销毁当前面板并复位状态；容器 div 由调用方控制重建。 */
  const destroy = (): void => {
    mountVersion += 1;
    tacInstance?.destroyWindow();
    tacInstance = undefined;
    verified.value = false;
    token.value = '';
  };

  /**
   * 加载 SDK 并将验证码面板挂载到指定容器。
   *
   * @param containerId 容器 DOM id
   * @param onSuccess 校验通过回调（此时 verified 已置 true、token 已就绪）
   */
  const mount = async (containerId: string, onSuccess?: () => void): Promise<void> => {
    mountVersion += 1;
    const version = mountVersion;
    tacInstance?.destroyWindow();
    tacInstance = undefined;
    verified.value = false;
    token.value = '';
    loadFailed.value = false;

    try {
      await Promise.all([loadScript(tacScriptUrl, tacScriptElementId), loadTacStyle()]);
    } catch {
      loadFailed.value = true;
      return;
    }
    if (version !== mountVersion) {
      return;
    }
    if (!window.TAC) {
      loadFailed.value = true;
      return;
    }
    try {
      await waitForContainer(containerId);
    } catch {
      loadFailed.value = true;
      return;
    }
    if (version !== mountVersion) {
      return;
    }

    tacInstance = new window.TAC(
      {
        bindEl: `#${containerId}`,
        requestCaptchaDataUrl: `${apiBase}/captchaBehavior/gen?type=SLIDER`,
        validCaptchaUrl: `${apiBase}/captchaBehavior/check`,
        validSuccess: (res, _current, tac) => {
          tac.destroyWindow();
          const nextToken = res?.data?.token?.trim();
          if (!nextToken) {
            // 后端契约异常时降级为重新验证，避免携带空 token 继续业务流程
            verified.value = false;
            token.value = '';
            tac.reloadCaptcha();
            return;
          }
          token.value = nextToken;
          verified.value = true;
          onSuccess?.();
        },
        validFail: (_res, _current, tac) => {
          verified.value = false;
          token.value = '';
          // 覆盖默认回调后必须显式重载，保持 SDK 默认的“失败后自动刷新”体验
          tac.reloadCaptcha();
        }
      },
      { logoUrl: null }
    );
    tacInstance.init();
  };

  return { verified, token, loadFailed, mount, destroy };
}
