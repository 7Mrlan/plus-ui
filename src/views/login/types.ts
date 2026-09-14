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
 * `captchaToken` 为滑块验证码（/captchaBehavior/check）通过后签发的一次性 token，
 * 供 `/sms/code` 发送短信时核销；后端图形验证码开关关闭时后端直接放行。
 */
export interface SmsVerificationForm {
  /** 用户确认或手动录入的手机号码。 */
  phoneNumber: string;
  /** 当前滑块验证码一次性 token。 */
  captchaToken: string;
  /** 用户收到后输入的短信验证码。 */
  smsCode: string;
}
