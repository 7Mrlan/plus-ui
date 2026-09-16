/**
 * 钉钉内置浏览器 -> 系统默认浏览器 跳转工具
 *
 * 场景：用户从钉钉工作台点击应用图标后，页面默认在钉钉内置 WebView 中打开。
 * 为了使用完整的浏览器能力，本工具提供一次性跳转逻辑，将当前页面
 * 用 dingtalk:// URL Scheme 唤起系统默认浏览器打开。
 *
 * 关键设计：
 * 1. 通过 User-Agent 检测钉钉内置浏览器；
 * 2. 跳转时在 URL 上附加防循环标记 dd_ext_browser=1，
 *    确保在外部浏览器打开后不会再次触发跳转；
 * 3. 优先使用 dd.biz.util.openLink JSAPI（如果页面已加载钉钉 SDK），
 *    兜底用 window.location.href 直跳 dingtalk:// 协议；
 * 4. 仅对 pc_slide=false（PC 端用外部浏览器打开）做处理，
 *    移动端钉钉的打开策略由系统和钉钉版本决定。
 */

/** URL 查询参数：标记本次访问已经由钉钉跳转而来，避免死循环。 */
const EXTERNAL_BROWSER_FLAG = 'dd_ext_browser';

/**
 * 判断当前是否运行在钉钉客户端的内置 WebView 中。
 *
 * 依据：钉钉 iOS/Android/桌面客户端的 User-Agent 均包含 "DingTalk" 标识。
 * 部分版本还会附带 "dingtalk-sdk" 或特定平台标记，这里使用最宽松的前缀匹配。
 */
export const isRunningInDingTalkInAppBrowser = (): boolean => {
  if (typeof navigator === 'undefined' || !navigator.userAgent) {
    return false;
  }
  return /DingTalk/i.test(navigator.userAgent);
};

/**
 * 判断当前是否已经通过钉钉协议跳转到外部浏览器（检查防循环标记）。
 */
export const hasExternalBrowserFlag = (href: string = window.location.href): boolean => {
  try {
    const url = new URL(href, window.location.origin);
    return url.searchParams.get(EXTERNAL_BROWSER_FLAG) === '1';
  } catch {
    return false;
  }
};

/**
 * 为目标 URL 附加防循环标记。保留原有查询参数与 hash。
 */
const appendExternalBrowserFlag = (href: string): string => {
  try {
    const url = new URL(href, window.location.origin);
    url.searchParams.set(EXTERNAL_BROWSER_FLAG, '1');
    return url.toString();
  } catch {
    // URL 解析失败时仍保留原始链接，兼容协议型或其他非标准地址的防循环标记。
    const separator = href.includes('?') ? '&' : '?';
    return `${href}${separator}${EXTERNAL_BROWSER_FLAG}=1`;
  }
};

/**
 * 构造用于跳转外部浏览器的钉钉协议 URL。
 *
 * 协议格式：dingtalk://dingtalkclient/page/link?url=<encodedUrl>&pc_slide=false
 * 其中 pc_slide=false 表示在 PC 端钉钉客户端中请求系统默认浏览器打开。
 */
const buildDingTalkExternalBrowserUrl = (targetUrl: string): string => {
  const encoded = encodeURIComponent(targetUrl);
  return `dingtalk://dingtalkclient/page/link?url=${encoded}&pc_slide=false`;
};

/** 钉钉 JSAPI 中导航栏相关接口的类型声明（只声明用到的字段，便于安全调用）。 */
type DingTalkDdGlobal = {
  biz?: {
    util?: {
      openLink?: (opt: {
        url: string;
        onSuccess?: (result: unknown) => void;
        onFail?: (err: unknown) => void;
      }) => void;
    };
    navigation?: {
      /** PC 端专用：关闭当前页面（官方文档标注 quitPage = PC端关闭页面）。 */
      quitPage?: (opt: {
        onSuccess?: (result: unknown) => void;
        onFail?: (err: unknown) => void;
      }) => void;
      /** 通用：关闭当前页面（兼容移动端 + 部分 PC 场景）。 */
      close?: (opt: {
        onSuccess?: (result: unknown) => void;
        onFail?: (err: unknown) => void;
      }) => void;
      /** 返回上一级页面。注意：官方文档标注 PC 端不支持，此处仅作为兜底尝试。 */
      goBack?: (opt: {
        onSuccess?: (result: unknown) => void;
        onFail?: (err: unknown) => void;
      }) => void;
    };
  };
};

/** 读取钉钉注入的全局对象；普通浏览器未注入 SDK 时返回 undefined，由调用方选择降级路径。 */
const getDdGlobal = (): DingTalkDdGlobal | undefined =>
  (window as unknown as { dd?: DingTalkDdGlobal }).dd;

/**
 * 使用官方 JSAPI biz.util.openLink 唤起外部浏览器。
 *
 * 官方文档（打开目标页面）明确说明：
 *  - PC 端调用时，此接口会跳转到外部浏览器打开目标页面；
 *  - 移动端调用时，用钉钉内置浏览器打开目标页面。
 *
 * 调用时严格按照官方规范传入对象参数（含 onSuccess / onFail），
 * 避免"无参调用"这种不规范写法导致 API 静默失败。
 */
const tryOpenLinkViaJsApi = (targetUrl: string): boolean => {
  const dd = getDdGlobal();
  const openLink = dd?.biz?.util?.openLink;
  if (typeof openLink !== 'function') {
    return false;
  }
  try {
    openLink({
      url: targetUrl,
      onSuccess: () => {
        /* 外部浏览器已成功唤起，无需额外处理。 */
      },
      onFail: () => {
        // JSAPI 内部失败时，兜底用协议方式再试一次。
        try {
          const protocolUrl = buildDingTalkExternalBrowserUrl(targetUrl);
          window.location.href = protocolUrl;
        } catch {
          /* ignore */
        }
      },
    });
    return true;
  } catch {
    return false;
  }
};

/**
 * 在钉钉内置 WebView 上渲染友好的提示层（模仿泛微OA的"已使用系统默认浏览器打开..."样式），
 * 用纯 DOM 操作实现，不依赖 Vue 组件挂载。
 *
 * 内容参考：「已使用系统默认浏览器打开相应的链接地址」
 * 样式：浅灰底（#f4f6fa）+ 居中深蓝文字（#1664c0），与钉钉工作台整体风格协调。
 *
 * 同时会把旧的首屏 loading 覆盖层移除，避免彩色圆点盖住提示文字。
 */
const showExternalBrowserRedirectHint = (): void => {
  try {
    // 先移除原 HTML 模板里的首屏 loading（彩色圆点），避免和提示层堆叠。
    const legacyLoader = document.getElementById('loader-wrapper');
    if (legacyLoader && legacyLoader.parentNode) {
      legacyLoader.parentNode.removeChild(legacyLoader);
    }

    // 如果已经渲染过提示层，不要再重复插入。
    if (document.getElementById('dd-ext-browser-hint')) {
      return;
    }

    const pageBg = getComputedStyle(document.documentElement).backgroundColor || '#f4f6fa';

    const wrapper = document.createElement('div');
    wrapper.id = 'dd-ext-browser-hint';
    wrapper.setAttribute(
      'style',
      [
        'position: fixed',
        'inset: 0',
        'display: flex',
        'align-items: center',
        'justify-content: center',
        `background: ${/^rgba?\(|^#|^[a-z]+$/i.test(pageBg) ? pageBg : '#f4f6fa'}`,
        'z-index: 2147483646',
        'padding: 24px',
        'box-sizing: border-box',
        'font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Segoe UI", Roboto, sans-serif',
      ].join(';'),
    );

    const text = document.createElement('div');
    text.textContent = '已使用系统默认浏览器打开相应的链接地址';
    text.setAttribute(
      'style',
      [
        'color: #1664c0',
        'font-size: 20px',
        'font-weight: 600',
        'letter-spacing: 0.5px',
        'line-height: 1.6',
        'text-align: center',
        'user-select: none',
        '-webkit-user-select: none',
      ].join(';'),
    );

    wrapper.appendChild(text);

    // 保证 document.body 存在（路由守卫执行时 DOM 已经就绪）。
    if (document.body) {
      // 清空 body 其他内容，只保留提示层（避免白屏 + 之前的 Vue 未挂载内容残影）
      while (document.body.firstChild) {
        document.body.removeChild(document.body.firstChild);
      }
      document.body.appendChild(wrapper);
    } else {
      document.documentElement.appendChild(wrapper);
    }
  } catch {
    /* DOM 操作异常时忽略，至少不要让跳转主流程崩掉。 */
  }
};

/**
 * 在协议跳转唤起外部浏览器后，先显示友好提示层，
 * 再延迟尝试关闭钉钉内置 WebView / 返回工作台。
 *
 * 【关闭策略优先级 —— 完全依据钉钉官方文档】
 *
 *  1. dd.biz.navigation.quitPage({ onSuccess, onFail })
 *     → 官方文档「客户端API总览」明确标注：quitPage = PC端关闭页面
 *     → 这是 PC 端钉钉最优先、最可靠的关闭手段 ✅
 *
 *  2. dd.biz.navigation.close({ onSuccess, onFail })
 *     → 通用关闭当前页面（官方推荐写法要传 onSuccess/onFail 对象参数）
 *     → 兼容移动端钉钉以及较旧版本 PC 钉钉
 *
 *  3. window.close()
 *     → 原生 JS 关闭窗口。钉钉内置 WebView 作为独立窗口/标签打开时，
 *       有时容器会放宽同源策略允许脚本直接关闭（虽然普通浏览器通常不允许）。
 *
 *  4. dd.biz.navigation.goBack({ onSuccess, onFail })
 *     → 返回上一级页面。官方文档标注 PC 端不支持，但作为第 4 层兜底尝试。
 *
 *  5. window.history.back()
 *     → 原生浏览器历史回退；如果用户从工作台点图标进入时
 *       history.length > 1 则可以回到工作台。
 *
 *  6. 不再做任何跳转兜底，保留提示层显示
 *     → 移除了之前的 about:blank 策略（跳 about:blank = 用户看到的白屏）。
 *       如果上述 5 招全部失效，提示层「已使用系统默认浏览器打开...」持续显示，
 *       体验与泛微 OA 完全一致，用户不会再看到「一直白色」。
 *
 * 时序：
 *  - 协议跳转触发后 → 立刻渲染提示层（用户不会看到 loading 或白屏）
 *  - 2 秒后 → 依次尝试关闭/回退（给外部浏览器足够的启动和聚焦时间，
 *    也让用户能看到提示信息，与泛微OA的体验保持一致）
 */
const dismissDingTalkInAppPage = (): void => {
  // 第一步：立刻显示提示层，遮住首屏 loading / 空白。
  showExternalBrowserRedirectHint();

  const DISMISS_DELAY_MS = 2000;
  const noop = (): void => {
    /* ignore */
  };

  window.setTimeout(() => {
    const dd = getDdGlobal();
    const nav = dd?.biz?.navigation;

    // ---------- 第 1 招：quitPage（PC 端专用关闭页面 API）----------
    try {
      const quitPage = nav?.quitPage;
      if (typeof quitPage === 'function') {
        quitPage({ onSuccess: noop, onFail: noop });
        // quitPage 即使 onFail，也有可能是"已经在关闭中"的假失败；
        // 所以无论成功与否都 return，不再继续叠其他关闭操作。
        return;
      }
    } catch {
      /* ignore, continue fallback chain */
    }

    // ---------- 第 2 招：close（通用关闭页面 API，传官方规范参数）----------
    try {
      const close = nav?.close;
      if (typeof close === 'function') {
        close({ onSuccess: noop, onFail: noop });
        return;
      }
    } catch {
      /* ignore, continue fallback chain */
    }

    // ---------- 第 3 招：window.close() 原生关闭 ----------
    try {
      window.close();
      if (window.closed) {
        return;
      }
    } catch {
      /* ignore, continue fallback chain */
    }

    // ---------- 第 4 招：goBack（PC 端官方不支持，仅做兜底尝试）----------
    try {
      const goBack = nav?.goBack;
      if (typeof goBack === 'function') {
        goBack({ onSuccess: noop, onFail: noop });
        return;
      }
    } catch {
      /* ignore, continue fallback chain */
    }

    // ---------- 第 5 招：原生 history.back() ----------
    try {
      if (window.history && typeof window.history.back === 'function' && window.history.length > 1) {
        window.history.back();
      }
    } catch {
      /* ignore */
    }

    // 注意：故意不兜底 about:blank，避免用户看到「白色空白」。
    // 到这里说明所有关闭/回退手段都未生效；保留提示层持续显示即可。
  }, DISMISS_DELAY_MS);
};

/**
 * 执行跳转：若当前在钉钉内置浏览器且未带防循环标记，
 * 则通过钉钉协议唤起系统默认浏览器打开当前页面。
 *
 * 返回值：
 * - true：已经触发跳转，调用方应停止后续渲染/初始化；
 * - false：当前不在钉钉内或已跳转过，调用方继续正常流程。
 *
 * 调用时机：应放在入口页面（如 /login）onMounted 的最开始，
 * 在扫码、登录表单等耗资源逻辑启动前尽早判断，避免白屏闪烁。
 */
export const redirectToExternalBrowserIfInDingTalk = (): boolean => {
  if (!isRunningInDingTalkInAppBrowser()) {
    return false;
  }
  if (hasExternalBrowserFlag()) {
    return false;
  }

  const targetHref = appendExternalBrowserFlag(window.location.href);
  const protocolUrl = buildDingTalkExternalBrowserUrl(targetHref);

  // 首选：官方 JSAPI biz.util.openLink。
  // 根据「打开目标页面」官方文档，PC 端调用此接口会直接跳转到外部浏览器，
  // 比自己构造 dingtalk:// 协议更稳定可靠；若 JSAPI 不可用才走协议兜底。
  // 注意：传 targetHref（带防循环标记的普通 URL），JSAPI 内部会处理打开方式。
  const jsApiSucceeded = tryOpenLinkViaJsApi(targetHref);
  if (!jsApiSucceeded) {
    // JSAPI 不可用时，使用 location.href 直接触发 URL Scheme 处理。
    // 桌面端钉钉会解析 dingtalk:// 协议并交给系统，从而唤起默认浏览器。
    try {
      window.location.href = protocolUrl;
    } catch {
      // 极端情况下降级为 window.open，确保跳转行为至少有一次尝试。
      try {
        window.open(protocolUrl, '_self');
      } catch {
        /* ignore */
      }
    }
  }

  // 外部浏览器已经被唤起（或正在被唤起），与此同时让钉钉内置的页面关闭/消失，
  // 避免用户在钉钉客户端里看到一直转圈的 loading 覆盖层。
  dismissDingTalkInAppPage();

  return true;
};
