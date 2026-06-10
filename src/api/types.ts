/**
 * 注册
 */
export type RegisterForm = {
  username: string;
  password: string;
  confirmPassword?: string;
  userType?: string;
};

/**
 * 登录请求
 */
export interface LoginData {
  username?: string;
  password?: string;
  rememberMe?: boolean;
  code?: string;
  uuid?: string;
}

/**
 * 登录响应
 */
export interface LoginResult {
  token?: string;
}

/**
 * 验证码响应
 */
export interface VerifyCodeResult {
  captchaEnabled?: boolean;
  uuid?: string;
  img?: string;
}

/**
 * 分页返回结果
 */
export interface PageResult<T = unknown> {
  total: number;
  rows: T[];
}
