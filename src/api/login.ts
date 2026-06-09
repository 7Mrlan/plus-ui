import type { UserInfo } from '@/api/system/user/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { LoginData, LoginResult, RegisterForm, VerifyCodeResult } from './types';

/**
 * @param data {LoginData}
 * @returns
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

// 注册方法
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
 * 注销
 */
export function logout() {
  return request({
    url: '/logout',
    method: 'post'
  });
}

/**
 * 第三方登录
 */
export function callback(data: LoginData): AxiosPromise<LoginResult> {
  const loginData = {
    ...data,
    clientId: data.clientId ?? import.meta.env.VITE_APP_CLIENT_ID,
    grantType: 'social'
  };
  return request({
    url: '/auth/social/callback',
    method: 'post',
    data: loginData
  });
}

// 获取用户详细信息
export function getInfo(): AxiosPromise<UserInfo> {
  return request({
    url: '/getInfo',
    method: 'get'
  });
}

// 获取验证码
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
