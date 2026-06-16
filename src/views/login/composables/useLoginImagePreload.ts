/**
 * 登录页图片预加载 composable。
 * 预加载完成后通过 ready 信号控制首屏显示，消除闪烁和撕裂感。
 * 图片 URL 使用静态 import（Vite 编译期解析为 hash URL），确保模块缓存命中。
 */
import { ref, readonly } from 'vue';
import successImageUrl from '@/assets/login/design-bind-sucess.png';
import bindingImageUrl from '@/assets/login/design-bind.png';
import accountImageUrl from '@/assets/login/image.png@3x.png';
import type { LoginStage } from '../types';

/** 各阶段对应的登录页装饰图资源。 */
const stageImageUrls: Record<Exclude<LoginStage, 'scan'>, string> = {
  account: accountImageUrl,
  binding: bindingImageUrl,
  success: successImageUrl
};

interface ImagePreloadFailure {
  readonly url: string;
  readonly message: string;
}

type ImagePreloadResult =
  | {
      readonly status: 'fulfilled';
      readonly url: string;
    }
  | {
      readonly status: 'rejected';
      readonly failure: ImagePreloadFailure;
    };

const imageCache = new Map<string, HTMLImageElement>();
const loadingPromises = new Map<string, Promise<HTMLImageElement>>();

/** 将未知错误收敛为带资源路径的预加载失败信息。 */
const createImagePreloadFailure = (url: string, error: unknown): ImagePreloadFailure => ({
  url,
  message: error instanceof Error ? error.message : String(error)
});

/** 将多张图片的失败原因整理成可展示和可排查的文本。 */
const formatPreloadFailures = (failures: readonly ImagePreloadFailure[]): string =>
  failures.map(failure => `Image preload failed: ${failure.url}; reason: ${failure.message}`).join('\n');

/** 缩窄预加载结果，便于提取失败集合。 */
const isRejectedPreloadResult = (
  result: ImagePreloadResult
): result is Extract<ImagePreloadResult, { readonly status: 'rejected' }> => result.status === 'rejected';

/** 加载并解码单张图片，同一个 URL 会复用正在进行或已经完成的加载结果。 */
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

/** 预加载单张图片并返回结构化结果，避免首屏批量加载被单个失败打断。 */
const preloadImage = async (url: string): Promise<ImagePreloadResult> => {
  try {
    await loadImage(url);
    return {
      status: 'fulfilled',
      url
    };
  } catch (error) {
    return {
      status: 'rejected',
      failure: createImagePreloadFailure(url, error)
    };
  }
};

/** 提供登录页首屏和阶段切换时需要的图片预加载能力。 */
export function useLoginImagePreload() {
  const ready = ref(false);
  const preloading = ref(false);
  const preloadError = ref('');

  const preloadAll = async (): Promise<void> => {
    preloading.value = true;
    preloadError.value = '';
    try {
      const results = await Promise.all(Object.values(stageImageUrls).map(preloadImage));
      const failures = results.filter(isRejectedPreloadResult).map(result => result.failure);
      if (failures.length > 0) {
        preloadError.value = formatPreloadFailures(failures);
        console.warn('Login image preload failed', { failures });
      }
      ready.value = true;
    } catch (error) {
      preloadError.value = error instanceof Error ? error.message : String(error);
    } finally {
      preloading.value = false;
    }
  };

  const ensure = async (targetStage: LoginStage): Promise<void> => {
    if (targetStage === 'scan') {
      return;
    }
    const url = stageImageUrls[targetStage];
    try {
      await loadImage(url);
    } catch (error) {
      const failure = createImagePreloadFailure(url, error);
      preloadError.value = formatPreloadFailures([failure]);
      // 阶段切换不能被装饰图阻断，但失败原因必须保留下来方便排查。
      console.warn('Login image preload failed', { stage: targetStage, failure });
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
