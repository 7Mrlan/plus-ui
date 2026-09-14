/**
 * tianai-captcha web-sdk（public/tac 自托管）全局类型声明。
 *
 * @remarks
 * SDK 经 loadScript 加载后将构造函数挂到 window.TAC；接口契约见
 * https://github.com/dromara/tianai-captcha 与 public/tac/load.min.js 的加载约定。
 */

/** /captchaBehavior/gen 与 /check 的统一响应结构（与后端 ApiResult 对齐）。 */
export interface TacApiResponse {
  code: number;
  msg: string;
  data?: {
    token?: string;
    [key: string]: unknown;
  };
}

/** TAC 实例的公开操作方法。 */
export interface TacInstance {
  /** 渲染验证码面板并请求生成接口。 */
  init(): TacInstance;
  /** 移除验证码面板 DOM（页面全局仅允许一个实例）。 */
  destroyWindow(): void;
  /** 销毁当前验证码并重新生成。 */
  reloadCaptcha(): void;
}

/** TAC 初始化配置，字段名与 SDK 原生契约一致。 */
export interface TacConfig {
  /** 验证码渲染目标容器选择器。 */
  bindEl: string;
  /** 生成验证码接口地址。 */
  requestCaptchaDataUrl: string;
  /** 校验滑动轨迹接口地址。 */
  validCaptchaUrl: string;
  /** 两个接口共用的附加请求头。 */
  requestHeaders?: Record<string, string>;
  /** 校验通过回调；res.data.token 为后端签发的一次性 token。 */
  validSuccess?: (res: TacApiResponse, current: unknown, tac: TacInstance) => void;
  /** 校验失败回调；默认实现为自动 reloadCaptcha 重试。 */
  validFail?: (res: TacApiResponse | null, current: unknown, tac: TacInstance) => void;
  /** 刷新按钮回调。 */
  btnRefreshFun?: (el: unknown, tac: TacInstance) => void;
  /** 关闭按钮回调。 */
  btnCloseFun?: (el: unknown, tac: TacInstance) => void;
}

/** TAC 样式配置（仅声明本项目用到的字段，其余走 SDK 默认值）。 */
export interface TacStyleConfig {
  /** 传入 null 隐藏面板底部 logo。 */
  logoUrl?: string | null;
  /** 面板标题等文案的局部覆盖。 */
  i18n?: Record<string, unknown>;
}

declare global {
  interface Window {
    /** tianai-captcha web-sdk 构造函数，脚本加载成功后可用。 */
    TAC?: new (config: TacConfig, style?: TacStyleConfig) => TacInstance;
  }
}
