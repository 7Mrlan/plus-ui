/**
 * 用户注册表单。
 *
 * @remarks
 * 用于公开注册入口，字段需要与 `/register` 后端契约保持一致。
 */
export type RegisterForm = {
  /** 登录账号。 */
  username: string;
  /** 登录密码。 */
  password: string;
  /** 二次确认密码；部分后端会在服务端再次校验。 */
  confirmPassword?: string;
  /** 用户类型，保留给多用户体系扩展。 */
  userType?: string;
};

/**
 * 用户名密码登录请求。
 */
export interface LoginData {
  /** 登录账号。 */
  username?: string;
  /** 登录密码。 */
  password?: string;
  /** 是否记住登录状态，由登录页决定本地持久化策略。 */
  rememberMe?: boolean;
  /** 用户输入的验证码。 */
  code?: string;
  /** 图形验证码接口返回的唯一标识；短信发送和最终登录时原样提交。 */
  uuid?: string;
  /** 完成 AD 校验后用于短信验证的手机号码。 */
  phoneNumber?: string;
  /** 用户输入的短信验证码。 */
  smsCode?: string;
}

/**
 * 账号密码预登录请求。
 *
 * @remarks
 * `/preLogin` 要求六个字段始终以字符串提交；首次预登录时验证码、手机号和短信码传空字符串。
 */
export interface PreLoginRequest {
  /** 企业域账号。 */
  username: string;
  /** 企业域账号密码。 */
  password: string;
  /** 图形验证码输入值，首次预登录固定为空字符串。 */
  code: string;
  /** 图形验证码会话标识，首次预登录固定为空字符串。 */
  uuid: string;
  /** 手机号码，首次预登录固定为空字符串。 */
  phoneNumber: string;
  /** 短信验证码，首次预登录固定为空字符串。 */
  smsCode: string;
}

/**
 * 账号密码预登录结果。
 */
export interface PreLoginResult {
  /** 是否还需要进入短信二次验证。 */
  needSmsCode: boolean;
  /** 需要短信验证时由后端返回的已绑定手机号。 */
  phoneNumber: string | null;
  /** 预登录要求短信验证时的安全提示；为空时验证弹窗不展示提示区域。 */
  tip: string | null;
  /** 无需短信验证时由后端直接签发的登录 token。 */
  token: string;
}

/**
 * 短信验证码发送请求。
 *
 * @remarks
 * Swagger 将 `/sms/code` 的 query 参数声明为 `PhoneNumber`、`Username`、`Token`；前端适配器必须按该名称序列化。
 * Token 为滑块验证码（/captchaBehavior/check）通过后签发的一次性凭证。
 */
export interface SmsCodeRequest {
  /** 接收短信验证码的手机号码。 */
  phoneNumber: string;
  /** 已通过 AD 校验的企业域账号。 */
  username: string;
  /** 滑块验证码一次性 token。 */
  token: string;
}

/**
 * 登录响应。
 */
export interface LoginResult {
  /** 后端签发的访问 token。 */
  token?: string;
}

/**
 * 验证码响应。
 */
export interface VerifyCodeResult {
  /** 是否启用验证码；关闭时登录页不展示验证码输入。 */
  captchaEnabled?: boolean;
  /** 本次验证码唯一标识，提交登录时原样带回。 */
  uuid?: string;
  /** base64 图片内容。 */
  img?: string;
}

/**
 * RuoYi 风格分页返回结果。
 *
 * @remarks
 * 列表接口必须通过标准 `ApiResult<PageResult<T>>` 返回，页面读取 `response.data.rows`。
 */
export interface PageResult<T = unknown> {
  /** 符合当前查询条件的总记录数。 */
  total: number;
  /** 当前页数据行。 */
  rows: T[];
}
