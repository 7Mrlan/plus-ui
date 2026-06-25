/** 钉钉扫码 iframe SDK 类型声明的模块锚点，确保该文件被 TypeScript 当作模块处理。 */
export interface DingTalkFrameTypeAnchor {
  /** 固定锚点名称，不参与运行时逻辑。 */
  readonly name: 'DingTalkFrame';
}

declare global {
  /** 钉钉扫码 iframe 容器配置，对应 SDK 初始化时挂载二维码的 DOM 区域。 */
  interface DingTalkFrameContainerOptions {
    /** 页面中承载扫码 iframe 的元素 id。 */
    id: string;
    /** iframe 宽度，单位由钉钉 SDK 解释。 */
    width: number;
    /** iframe 高度，单位由钉钉 SDK 解释。 */
    height: number;
  }

  /** 钉钉扫码登录参数，字段名保持 SDK 要求的下划线命名。 */
  interface DingTalkFrameLoginOptions {
    /** 钉钉回调地址，必须与后端或开放平台配置保持一致。 */
    redirect_uri: string;
    /** 钉钉应用 client id。 */
    client_id: string;
    /** OAuth 授权范围，按钉钉开放平台契约传入。 */
    scope: string;
    /** OAuth 响应类型，扫码登录通常使用授权码模式。 */
    response_type: string;
    /** 前端生成并回传校验的状态值，用于防止串改回调。 */
    state: string;
    /** 钉钉 SDK 的交互提示参数，前端只透传给 SDK。 */
    prompt: string;
  }

  /** 钉钉扫码 iframe 成功回调返回值，兼容不同 SDK 版本的嵌套结果形态。 */
  interface DingTalkFrameLoginResult {
    /** 扫码成功后的授权码，可能直接出现在顶层。 */
    authCode?: string;
    /** 钉钉回传的状态值，用于与发起登录时的 state 校验。 */
    state?: string;
    /** 部分 SDK 版本回传的跳转地址。 */
    redirectUrl?: string;
    /** 部分 SDK 版本把授权码或地址包在 result 对象中。 */
    result?: {
      authCode?: string;
      url?: string;
    };
  }

  /** 钉钉 iframe SDK 注入到浏览器全局对象上的入口。 */
  interface Window {
    /** 初始化钉钉扫码登录 iframe，并通过回调返回授权码或错误信息。 */
    DTFrameLogin?: (
      containerOptions: DingTalkFrameContainerOptions,
      loginOptions: DingTalkFrameLoginOptions,
      successCallback: (loginResult: DingTalkFrameLoginResult) => void,
      errorCallback: (errorMessage: string) => void
    ) => void;
  }
}
