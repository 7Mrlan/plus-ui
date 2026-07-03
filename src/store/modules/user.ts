import { to } from 'await-to-js';
import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { UserInfo, UserVO } from '@/api/system/user/types';
import type { LoginData, LoginResult } from '@/api/types';
import type { ApiResult } from '@/utils/api-types';
import {
  getInfo as getUserInfo,
  getInfoForRouteGuard as getUserInfoForRouteGuard,
  getInfoSilently as getUserInfoSilently,
  login as loginApi,
  logout as logoutApi
} from '@/api/login';
import defAva from '@/assets/login/defaultProfile.svg';
import { resetDynamicRoutes } from '@/router';
import { usePermissionStore } from '@/store/modules/permission';
import { getToken, removeToken, setToken } from '@/utils/auth';
import { isUnauthorizedSessionError } from '@/utils/request';
import { toUploadResourceDisplayUrl } from '@/utils/upload';

/**
 * 从标准登录响应 data 中读取 token。
 */
const resolveLoginToken = (res: ApiResult<LoginResult>): string | undefined => {
  return res.data.token;
};

/**
 * 从标准用户信息响应 data 中读取用户资料。
 */
const resolveUserInfo = (res: ApiResult<UserInfo>): UserInfo => {
  return res.data;
};

/**
 * 规范化头像路径，已知后端资源转同源地址，浏览器临时图片保持原样。
 */
const resolveAvatar = (value: string | undefined): string => {
  if (!value) {
    return defAva;
  }
  return toUploadResourceDisplayUrl(value);
};

/** 用户会话 store，维护 token、用户资料、角色权限以及登录登出流程。 */
export const useUserStore = defineStore('user', () => {
  const token = ref(getToken());
  const name = ref('');
  const nickname = ref('');
  const userId = ref<string | number>('');
  const avatar = ref('');
  const currentUser = ref<UserVO>();
  const roles = ref<Array<string>>([]); // 用户角色编码集合 → 判断路由权限
  const permissions = ref<Array<string>>([]); // 用户权限编码集合 → 判断按钮权限

  /**
   * 清理本地认证凭据和用户资料，但保留当前路由树，避免请求拦截器在业务页中途拆掉路由导致空白页。
   */
  const clearAuthState = (): void => {
    token.value = '';
    name.value = '';
    nickname.value = '';
    userId.value = '';
    avatar.value = '';
    currentUser.value = undefined;
    roles.value = [];
    permissions.value = [];
    removeToken();
  };

  /**
   * 同步清理真实动态路由和菜单缓存，避免两者状态分裂后点击菜单进入 404。
   */
  const clearRouteState = (): void => {
    resetDynamicRoutes();
    usePermissionStore().clearRoutes();
  };

  /**
   * 完整清理本地会话和动态路由，适用于主动退出、重新登录和登录页残留状态清理。
   */
  const clearSession = (): void => {
    clearAuthState();
    clearRouteState();
  };

  /**
   * 执行登录并持久化返回的 token 供后续请求使用。
   */
  const login = async (userInfo: LoginData): Promise<void> => {
    const [err, res] = await to(loginApi(userInfo));
    if (res) {
      const loginToken = resolveLoginToken(res);
      if (!loginToken) {
        return Promise.reject(new Error('Login response did not contain token'));
      }
      clearRouteState();
      setToken(loginToken);
      token.value = loginToken;
      currentUser.value = undefined;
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
    clearRouteState();
    setToken(loginToken);
    token.value = loginToken;
    currentUser.value = undefined;
  };

  /**
   * 将后端用户资料写入当前认证状态。
   */
  const applyUserInfo = (res: ApiResult<UserInfo>): void => {
    const data = resolveUserInfo(res);
    if (!data?.user) {
      throw new Error('User info response did not contain user');
    }
    const user = data.user;
    const profile = resolveAvatar(user.avatar);

    if (data.roles && data.roles.length > 0) {
      // 验证返回的 roles 是否是一个非空数组
      roles.value = data.roles;
      permissions.value = data.permissions;
    } else {
      roles.value = ['ROLE_DEFAULT'];
    }
    name.value = user.userName;
    nickname.value = user.nickName;
    avatar.value = profile;
    userId.value = user.userId;
    currentUser.value = user;
  };

  /**
   * 加载当前用户资料、角色、权限和解析后的头像。
   */
  const getInfo = async (): Promise<void> => {
    const [err, res] = await to(getUserInfo());
    if (res) {
      applyUserInfo(res);
      return Promise.resolve();
    }
    return Promise.reject(err);
  };

  /**
   * 路由守卫启动业务页前加载当前用户资料；401 只返回错误给守卫处理，避免首屏刷新被会话过期弹窗卡住。
   */
  const getInfoForRouteGuard = async (): Promise<void> => {
    const [err, res] = await to(getUserInfoForRouteGuard());
    if (res) {
      applyUserInfo(res);
      return Promise.resolve();
    }
    return Promise.reject(err);
  };

  /**
   * 静默加载当前用户资料；登录页校验残留 token 失败时由调用方清理会话。
   */
  const getInfoSilently = async (): Promise<void> => {
    const [err, res] = await to(getUserInfoSilently());
    if (res) {
      applyUserInfo(res);
      return Promise.resolve();
    }
    return Promise.reject(err);
  };

  /**
   * 尽可能执行远端登出，并始终清理本地会话，避免失败的注销请求留下旧 token。
   */
  const logout = async (): Promise<void> => {
    const currentToken = token.value || getToken();
    clearSession();
    if (!currentToken) {
      return Promise.resolve();
    }

    const [err] = await to(logoutApi(currentToken));
    if (err) {
      if (!isUnauthorizedSessionError(err)) {
        return Promise.reject(err);
      }
    }
  };

  /**
   * 在用户资料头像变更后更新可见头像。
   */
  const setAvatar = (value: string): void => {
    avatar.value = toUploadResourceDisplayUrl(value);
  };

  return {
    userId,
    currentUser,
    token,
    nickname,
    avatar,
    roles,
    permissions,
    login,
    applyLoginToken,
    getInfo,
    getInfoForRouteGuard,
    getInfoSilently,
    logout,
    clearAuthState,
    clearSession,
    setAvatar
  };
});
