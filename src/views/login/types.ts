/** 登录页当前展示阶段，用于图片预加载和账号/扫码/绑定/授权确认流程切换。 */
export type LoginStage = 'account' | 'scan' | 'binding' | 'success' | 'authorization';

/** 钉钉身份绑定企业域账号时使用的本地表单状态。 */
export interface DomainBindingForm {
  /** 企业域账号输入值，提交绑定接口前会去除首尾空白。 */
  username: string;
  /** 企业域账号密码，前端保持用户原始输入交给后端认证。 */
  password: string;
  /** 是否记住账号偏好；仅用于本地登录体验，不保存密码。 */
  rememberMe: boolean;
}

/**
 * 短信二次验证弹窗的临时表单状态。
 *
 * @remarks
 * `uuid` 不直接展示给用户，但必须与当前图形验证码输入一起保留，供 `/sms/code` 和最终 `/login` 原样提交。
 */
export interface SmsVerificationForm {
  /** 用户确认或手动录入的手机号码。 */
  phoneNumber: string;
  /** 当前图形验证码输入。 */
  code: string;
  /** 当前图形验证码会话标识。 */
  uuid: string;
  /** 用户收到后输入的短信验证码。 */
  smsCode: string;
}
