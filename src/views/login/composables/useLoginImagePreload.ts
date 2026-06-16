/**
 * 登录页图片预加载 composable。
 * 在组件挂载时预加载所有大图，切换 stage 前等待目标图片解码完成，消除闪烁。
 */
import { ref, readonly } from 'vue';
import type { LoginStage } from '../types';

/** 各阶段对应的背景大图资源路径（由 Vite 处理为 hash 文件名） */
const stageImageUrls: Record<Exclude<LoginStage, 'scan'>, () => Promise<string>> = {
  account: () => import('@/assets/login/image.png@3x.png').then((m: { default: string }) => m.default),
  binding: () => import('@/assets/login/design-bind.png').then((m: { default: string }) => m.default),
  success: () => import('@/assets/login/design-bind-sucess.png').then((m: { default: string }) => m.default)
};

/** 已加载的 Image 元素缓存（同一个 URL 只创建一次 Image） */
const imageCache = new Map<string, HTMLImageElement>();

/** 正在加载中的 Promise（去重，避免同一 URL 并发加载多次） */
const loadingPromises = new Map<string, Promise<HTMLImageElement>>();

/**
 * 加载并解码单张图片，返回 HTMLImageElement。
 * 复用浏览器缓存 + 本地 Map，已加载的图片 0ms 返回。
 */
async function loadImage(url: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }

  const existingPromise = loadingPromises.get(url);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      void img.decode().then(
        () => {
          imageCache.set(url, img);
          loadingPromises.delete(url);
          resolve(img);
        },
        () => {
          // decode 失败但仍 onload 成功，降级使用
          imageCache.set(url, img);
          loadingPromises.delete(url);
          resolve(img);
        }
      );
    };
    img.onerror = () => {
      loadingPromises.delete(url);
      reject(new Error(`Image preload failed: ${url}`));
    };
    img.src = url;
  });

  loadingPromises.set(url, promise);
  return promise;
}

/**
 * 登录页图片预加载能力。
 * - 在 onMounted 调用 preloadAll() 提前加载所有大图
 * - 切换 stage 前调用 ensure(stage) 确保目标图片已解码
 */
export function useLoginImagePreload() {
  const ready = ref(false);
  const preloading = ref(false);
  const preloadError = ref('');

  /** 并行预加载所有阶段大图 */
  const preloadAll = async (): Promise<void> => {
    preloading.value = true;
    preloadError.value = '';
    try {
      const [accountUrl, bindingUrl, successUrl] = await Promise.all([
        stageImageUrls.account(),
        stageImageUrls.binding(),
        stageImageUrls.success()
      ]);
      await Promise.all([
        loadImage(accountUrl).catch(() => undefined),
        loadImage(bindingUrl).catch(() => undefined),
        loadImage(successUrl).catch(() => undefined)
      ]);
      ready.value = true;
    } catch (error) {
      preloadError.value = error instanceof Error ? error.message : String(error);
    } finally {
      preloading.value = false;
    }
  };

  /**
   * 确保指定 stage 的图片已加载。
   * scan 阶段没有大图，无需等待。
   */
  const ensure = async (targetStage: LoginStage): Promise<void> => {
    if (targetStage === 'scan') {
      return;
    }

    const urlFn = stageImageUrls[targetStage];
    if (!urlFn) {
      return;
    }

    try {
      const url = await urlFn();
      await loadImage(url);
    } catch {
      // 预加载失败不阻塞 UI 切换，用户会看到没有背景图的界面
    }
  };

  return {
    ready: readonly(ready),
    preloading: readonly(preloading),
    preloadError: readonly(preloadError),
    preloadAll,
    ensure
  };
}
