import { t as translate } from '@/utils/i18n';

/** 外部脚本按 DOM id 去重；二维码 SDK 这类脚本重复插入会造成全局回调和网络请求竞态。 */
const scriptPromises = new Map<string, Promise<void>>();

/**
 * 按固定 DOM id 加载外部脚本，失败时保留脚本地址方便定位网关或网络问题。
 */
export function loadScript(src: string, elementId: string): Promise<void> {
  if (!src.trim()) {
    return Promise.reject(new Error(translate('scriptLoader.emptySrc')));
  }

  const existingPromise = scriptPromises.get(elementId);
  if (existingPromise) {
    return existingPromise;
  }

  const existingScript = document.getElementById(elementId) as HTMLScriptElement | null;
  if (existingScript?.dataset.loaded === 'true') {
    // 页面已存在可用脚本时仍缓存 resolved Promise，让后续调用路径和首次加载保持一致。
    const resolvedPromise = Promise.resolve();
    scriptPromises.set(elementId, resolvedPromise);
    return resolvedPromise;
  }

  const promise = new Promise<void>((resolve, reject) => {
    const script = existingScript ?? document.createElement('script');
    // 复用已有节点时覆盖回调和 src，保证失败重试能按本次参数重新建立状态。
    script.id = elementId;
    script.src = src;
    script.async = true;
    script.dataset.loaded = 'false';
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve();
    };
    script.onerror = () => {
      script.dataset.loaded = 'false';
      scriptPromises.delete(elementId);
      reject(new Error(translate('scriptLoader.loadFailed', { src })));
    };

    if (!existingScript) {
      document.head.appendChild(script);
    }
  });

  scriptPromises.set(elementId, promise);
  return promise;
}
