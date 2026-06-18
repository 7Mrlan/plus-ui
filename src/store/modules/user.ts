import { to } from 'await-to-js';
import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { UserInfo } from '@/api/system/user/types';
import type { LoginData, LoginResult } from '@/api/types';
import type { ApiResult } from '@/utils/api-types';
import { getInfo as getUserInfo, login as loginApi, logout as logoutApi } from '@/api/login';
import defAva from '@/assets/images/profile.jpg';
import { resetDynamicRoutes } from '@/router';
import { getToken, removeToken, setToken } from '@/utils/auth';
import { getUploadDisplayBaseUrl, toUploadDisplayUrl } from '@/utils/upload';

interface LoginApiResponse extends ApiResult<LoginResult>, LoginResult {}
interface UserInfoApiResponse extends ApiResult<UserInfo>, Partial<UserInfo> {}

/**
 * 从两种受支持的登录响应结构中读取 token。
 */
const resolveLoginToken = (res: LoginApiResponse): string | undefined => {
  return res.token ?? res.data?.token;
};

/**
 * 从直接载荷或嵌套 data 载荷中读取用户资料。
 */
const resolveUserInfo = (res: UserInfoApiResponse): UserInfo | undefined => {
  if (res.user) {
    return {
      user: res.user,
      roles: res.roles ?? [],
      permissions: res.permissions ?? []
    };
  }
  return res.data;
};

/**
 * 规范化头像路径，同时保留绝对 URL 和浏览器对象 URL。
 */
const resolveAvatar = (value: string | undefined): string => {
  if (!value) {
    return defAva;
  }
  if (/^(https?:)?\/\//.test(value) || value.startsWith('data:') || value.startsWith('blob:')) {
    return value;
  }
  if (value.startsWith('/')) {
    return toUploadDisplayUrl(getUploadDisplayBaseUrl(), value);
  }
  return value;
};

export const useUserStore = defineStore('user', () => {
  const token = ref(getToken());
  const name = ref('');
  const nickname = ref('');
  const userId = ref<string | number>('');
  const avatar = ref('');
  const roles = ref<Array<string>>([]); // 用户角色编码集合 → 判断路由权限
  const permissions = ref<Array<string>>([]); // 用户权限编码集合 → 判断按钮权限

  /**
   * 清理本地认证状态。
   */
  const clearSession = (): void => {
    token.value = '';
    roles.value = [];
    permissions.value = [];
    resetDynamicRoutes();
    removeToken();
  };

  /**
   * 执行登录并持久化返回的 token 供后续请求使用。
   */
  const login = async (userInfo: LoginData): Promise<void> => {
    const [err, res] = await to(loginApi(userInfo));
    if (res) {
      const loginToken = resolveLoginToken(res as LoginApiResponse);
      if (!loginToken) {
        return Promise.reject(new Error('Login response did not contain token'));
      }
      resetDynamicRoutes();
      setToken(loginToken);
      token.value = loginToken;
      return Promise.resolve();
    }
    return Promise.reject(err);
  };

  /**
   * 接收外部认证流程返回的 RuoYi 兼容 token，并复用现有路由和请求认证状态。
   */
  const applyLoginToken = (loginToken: string): void => {
    if (!loginToken.trim()) {
      throw new Error('External login token cannot be empty');
    }
    resetDynamicRoutes();
    setToken(loginToken);
    token.value = loginToken;
  };

  /**
   * 加载当前用户资料、角色、权限和解析后的头像。
   */
  const getInfo = async (): Promise<void> => {
    const [err, res] = await to(getUserInfo());
    if (res) {
      const data = resolveUserInfo(res as UserInfoApiResponse);
      if (!data?.user) {
        return Promise.reject(new Error('User info response did not contain user'));
      }
      const user = data.user;
      const profile = resolveAvatar(user.avatar);

      if (data.roles && data.roles.length > 0) {
        // 验证返回的roles是否是一个非空数组
        roles.value = data.roles;
        permissions.value = data.permissions;
      } else {
        roles.value = ['ROLE_DEFAULT'];
      }
      name.value = user.userName;
      nickname.value = user.nickName;
      avatar.value = profile;
      userId.value = user.userId;
      return Promise.resolve();
    }
    return Promise.reject(err);
  };

  /**
   * 尽可能执行远端登出，并始终清理本地过期会话。
   */
  const logout = async (): Promise<void> => {
    const [err] = await to(logoutApi());
    if (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!message.includes('401') && !message.includes('会话') && !message.includes('登录状态已过期')) {
        return Promise.reject(err);
      }
    }
    clearSession();
  };

  /**
   * 在用户资料头像变更后更新可见头像。
   */
  const setAvatar = (value: string) => {
    avatar.value = value;
  };

  return {
    userId,
    token,
    nickname,
    avatar,
    roles,
    permissions,
    login,
    applyLoginToken,
    getInfo,
    logout,
    clearSession,
    setAvatar
  };
});
