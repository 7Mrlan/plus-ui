const scriptPromises = new Map<string, Promise<void>>();

/**
 * 按固定 DOM id 加载外部脚本，失败时保留脚本地址方便定位网关或网络问题。
 */
export function loadScript(src: string, elementId: string): Promise<void> {
  if (!src.trim()) {
    return Promise.reject(new Error('脚本地址不能为空'));
  }

  const existingPromise = scriptPromises.get(elementId);
  if (existingPromise) {
    return existingPromise;
  }

  const existingScript = document.getElementById(elementId) as HTMLScriptElement | null;
  if (existingScript?.dataset.loaded === 'true') {
    const resolvedPromise = Promise.resolve();
    scriptPromises.set(elementId, resolvedPromise);
    return resolvedPromise;
  }

  const promise = new Promise<void>((resolve, reject) => {
    const script = existingScript ?? document.createElement('script');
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
      reject(new Error(`脚本加载失败: ${src}`));
    };

    if (!existingScript) {
      document.head.appendChild(script);
    }
  });

  scriptPromises.set(elementId, promise);
  return promise;
}
