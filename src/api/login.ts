import type { UserInfo } from '@/api/system/user/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { LoginData, LoginResult, RegisterForm, VerifyCodeResult } from './types';

/**
 * 使用用户名、密码和验证码登录。
 */
export function login(data: LoginData): AxiosPromise<LoginResult> {
  return request({
    url: '/login',
    headers: {
      isToken: false,
      repeatSubmit: false
    },
    method: 'post',
    data
  });
}

/**
 * 通过公开注册接口注册新系统用户。
 */
export function register(data: RegisterForm) {
  return request({
    url: '/register',
    headers: {
      isToken: false,
      repeatSubmit: false
    },
    method: 'post',
    data
  });
}

/**
 * 结束当前后端会话。
 */
export function logout() {
  return request({
    url: '/logout',
    method: 'post'
  });
}

/**
 * 加载当前用户资料、角色和权限。
 */
export function getInfo(): AxiosPromise<UserInfo> {
  return request({
    url: '/getInfo',
    method: 'get'
  });
}

/**
 * 获取登录页使用的验证码元数据和 base64 图片。
 */
export function getCodeImg(): AxiosPromise<VerifyCodeResult> {
  return request({
    url: '/captchaImage',
    headers: {
      isToken: false
    },
    method: 'get',
    timeout: 20000
  });
}
