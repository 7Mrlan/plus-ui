/** 二次缓入缓出曲线，保留旧版滚动动画的速度曲线，避免刷新体验突然变硬。 */
const easeInOutQuad = (t: number, b: number, c: number, d: number) => {
  t /= d / 2;
  if (t < 1) {
    return (c / 2) * t * t + b;
  }
  t--;
  return (-c / 2) * (t * (t - 2) - 1) + b;
};

/** 滚动动画使用浏览器原生 RAF；旧内核前缀和 60fps timeout 只作为历史兼容出口。 */
const requestAnimFrame = (() =>
  window.requestAnimationFrame ||
  (window as any).webkitRequestAnimationFrame ||
  (window as any).mozRequestAnimationFrame ||
  (callback => {
    window.setTimeout(callback, 1000 / 60);
  }))();

/** 同步设置多个可能的页面滚动根节点，兼容不同浏览器对 document/body 滚动容器的实现差异。 */
const move = (amount: number) => {
  document.documentElement.scrollTop = amount;
  (document.body.parentNode as HTMLElement).scrollTop = amount;
  document.body.scrollTop = amount;
};

/** 读取当前页面纵向滚动位置，按浏览器常见滚动根节点顺序兜底。 */
const position = () => {
  return (
    document.documentElement.scrollTop || (document.body.parentNode as HTMLElement).scrollTop || document.body.scrollTop
  );
};

/**
 * 平滑滚动页面到指定纵向位置，兼容不同浏览器的滚动根节点。
 *
 * @remarks
 * 动画结束后才调用 callback；duration 未传时保持历史默认 500ms。
 */
export const scrollTo = (to: number, duration: number, callback?: any) => {
  const start = position();
  const change = to - start;
  const increment = 20;
  let currentTime = 0;
  duration = typeof duration === 'undefined' ? 500 : duration;
  const animateScroll = () => {
    // increment the time
    currentTime += increment;
    // find the value with the quadratic in-out easing function
    const val = easeInOutQuad(currentTime, start, change, duration);
    // move the document.body
    move(val);
    // do the animation unless its over
    if (currentTime < duration) {
      requestAnimFrame(animateScroll);
    } else {
      if (callback && typeof callback === 'function') {
        // the animation is done so lets callback
        callback();
      }
    }
  };
  animateScroll();
};
