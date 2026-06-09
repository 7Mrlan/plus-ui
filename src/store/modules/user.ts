import { to } from 'await-to-js';
import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { UserInfo } from '@/api/system/user/types';
import type { LoginData, LoginResult } from '@/api/types';
import type { RuoYiAjaxResult } from '@/utils/api-types';
import { getInfo as getUserInfo, login as loginApi, logout as logoutApi } from '@/api/login';
import defAva from '@/assets/images/profile.jpg';
import { getToken, removeToken, setToken } from '@/utils/auth';
import { closePush } from '@/utils/push';

interface LoginApiResponse extends RuoYiAjaxResult<LoginResult>, LoginResult {}
interface UserInfoApiResponse extends RuoYiAjaxResult<UserInfo>, Partial<UserInfo> {}

const resolveLoginToken = (res: LoginApiResponse): string | undefined => {
  return res.token ?? res.data?.token ?? res.data?.access_token;
};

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

const resolveAvatar = (value: string | undefined): string => {
  if (!value) {
    return defAva;
  }
  if (/^(https?:)?\/\//.test(value) || value.startsWith('data:') || value.startsWith('blob:')) {
    return value;
  }
  if (value.startsWith('/')) {
    return `${import.meta.env.VITE_APP_BASE_API}${value}`;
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
   * 登录
   * @param userInfo
   * @returns
   */
  const login = async (userInfo: LoginData): Promise<void> => {
    const [err, res] = await to(loginApi(userInfo));
    if (res) {
      const loginToken = resolveLoginToken(res as LoginApiResponse);
      if (!loginToken) {
        return Promise.reject(new Error('Login response did not contain token'));
      }
      setToken(loginToken);
      token.value = loginToken;
      return Promise.resolve();
    }
    return Promise.reject(err);
  };

  // 获取用户信息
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

  // 注销
  const logout = async (): Promise<void> => {
    closePush();
    await logoutApi();
    token.value = '';
    roles.value = [];
    permissions.value = [];
    removeToken();
  };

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
    getInfo,
    logout,
    setAvatar
  };
});
