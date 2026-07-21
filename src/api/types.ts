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
 * AD 账号校验请求。
 *
 * @remarks
 * `/user/check` 使用 JSON body 校验域账号凭据，并返回当前账号已绑定的手机号或 `null`。
 */
export interface CheckUserRequest {
  /** 用于 AD 校验的企业域账号。 */
  username: string;
  /** 用于 AD 校验的企业域账号密码。 */
  password: string;
}

/**
 * 短信验证码发送请求。
 *
 * @remarks
 * Swagger 将 `/sms/code` 的 query 参数声明为 `PhoneNumber`、`Username`、`Code`、`Uuid`；前端适配器必须按该名称序列化。
 */
export interface SmsCodeRequest {
  /** 接收短信验证码的手机号码。 */
  phoneNumber: string;
  /** 已通过 AD 校验的企业域账号。 */
  username: string;
  /** 当前图形验证码输入值。 */
  code: string;
  /** 当前图形验证码会话标识。 */
  uuid: string;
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
