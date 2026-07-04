const initialLoaderId = 'loader-wrapper';
const initialLoaderLeavingClass = 'is-leaving';
/** 首屏 loader 只能离场一次，避免路由守卫和组件挂载同时触发时重复绑定 transition 监听。 */
let initialLoaderFinished = false;

/**
 * 移除 HTML 首屏加载层，确保 Vue 根路由组件完成首帧渲染后再让静态 loader 离场。
 */
export const finishInitialLoader = (): void => {
  if (initialLoaderFinished) {
    return;
  }
  initialLoaderFinished = true;

  const loader = document.getElementById(initialLoaderId);
  if (!loader) {
    return;
  }

  let removeTimer = 0;
  const removeLoader = (): void => {
    window.clearTimeout(removeTimer);
    loader.remove();
  };

  loader.classList.add(initialLoaderLeavingClass);
  loader.addEventListener('transitionend', removeLoader, { once: true });
  removeTimer = window.setTimeout(removeLoader, 320);
};

/**
 * 等待浏览器完成下一帧绘制后隐藏首屏加载层，避免 Vue 接管和业务壳渲染之间出现空白。
 */
export const finishInitialLoaderAfterPaint = (): void => {
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
    window.setTimeout(finishInitialLoader, 0);
    return;
  }

  if (typeof window.requestAnimationFrame !== 'function') {
    window.setTimeout(finishInitialLoader, 0);
    return;
  }

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(finishInitialLoader);
  });
};
