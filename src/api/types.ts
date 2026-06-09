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
  socialCode?: string;
  socialState?: string;
  source?: string;
  clientId: string;
  grantType: string;
}

/**
 * 登录响应
 */
export interface LoginResult {
  access_token: string;
}

/**
 * 分页返回结果
 */
export interface PageResult<T = any> {
  total: number;
  rows: T[];
}
