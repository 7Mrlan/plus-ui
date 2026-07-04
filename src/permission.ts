import { to as tos } from 'await-to-js';
import { ElMessage } from 'element-plus/es';
import * as NProgressModule from 'nprogress';
import 'nprogress/nprogress.css';
import type { LocationQuery, LocationQueryValue, RouteLocationRaw } from 'vue-router';
import { useAppStore } from '@/store/modules/app';
import { usePermissionStore } from '@/store/modules/permission';
import { useSettingsStore } from '@/store/modules/settings';
import { useUserStore } from '@/store/modules/user';
import { getToken } from '@/utils/auth';
import { finishInitialLoaderAfterPaint } from '@/utils/initialLoader';
import { readLoginRedirectQuery, resolveLoginRedirectTarget } from '@/utils/loginRedirect';
import { markNavigationIntent } from '@/utils/navigationIntent';
import {
  closeReloginDialog,
  isHandledRequestError,
  isUnauthorizedSessionError,
  resetReloginState
} from '@/utils/request';
import { isPathMatch } from '@/utils/validate';
import router from './router';

const NProgress = ('default' in NProgressModule ? NProgressModule.default : NProgressModule) as typeof NProgressModule;

NProgress.configure({ showSpinner: false });
/** 认证前允许访问的基础路由白名单，业务页面不得加入这里绕过权限守卫。 */
const whiteList = ['/login', '/oauth2/callback', '/register', '/register*', '/register/*'];
const authenticationEntryPaths = ['/login', '/oauth2/callback'];
// 本地文档可免登录访问，但该白名单必须被 DEV 限制住，避免生产环境出现未授权文档入口。
const hynComponentDocsEnabled = import.meta.env.DEV && import.meta.env.VITE_ENABLE_HYN_COMPONENT_DOCS === 'true';
/** HYN 文档免登录路径，仅在显式开发配置开启时合并进白名单。 */
const hynComponentDocsWhiteList = ['/component/hyn', '/component/hyn/*'];

/**
 * 判断当前路径是否属于免登录路由，HYN 组件文档只在显式开启的环境允许免登录访问。
 */
const isWhiteList = (path: string): boolean => {
  const routeWhiteList = hynComponentDocsEnabled ? [...whiteList, ...hynComponentDocsWhiteList] : whiteList;
  return routeWhiteList.some(pattern => isPathMatch(pattern, path));
};

/**
 * 判断当前路径是否为认证入口，认证入口不承载业务页遗留的会话过期弹窗。
 */
const isAuthenticationEntry = (path: string): boolean => {
  return authenticationEntryPaths.includes(path);
};

const readFirstQueryValue = (value: LocationQueryValue | LocationQueryValue[] | undefined): string | undefined => {
  const firstValue = Array.isArray(value) ? value[0] : value;
  const normalizedValue = firstValue?.trim();
  return normalizedValue || undefined;
};

/**
 * 识别后端要求前端停留的主动授权入口；显式 `silent=false` 或未传 `silent` 但带回调地址时交给登录页确认会话。
 */
const hasAuthorizationRedirectTarget = (query: LocationQuery): boolean => {
  return Boolean(readFirstQueryValue(query.redirectUrl) || readFirstQueryValue(query.redirect));
};

/** 判断登录页是否处于用户确认授权模式；这种入口即使已有 token 也不能自动跳走。 */
const isAuthorizationConsentLogin = (path: string, query: LocationQuery): boolean => {
  if (path !== '/login') {
    return false;
  }
  const silent = readFirstQueryValue(query.silent);
  return silent === 'false' || (!silent && hasAuthorizationRedirectTarget(query));
};

/** 等真实页面完成一帧绘制后再收起路由 loading，避免刷新或重定向时先隐藏反馈后出现空白。 */
const finishRouteFeedbackAfterPaint = (fullPath: string): void => {
  const finish = () => {
    const appStore = useAppStore();
    if (appStore.routeLoading.targetFullPath && appStore.routeLoading.targetFullPath !== fullPath) {
      return;
    }
    appStore.clearNavigationIntent('route-confirmed');
    appStore.finishRouteLoading();
  };

  if (typeof requestAnimationFrame !== 'function') {
    setTimeout(finish, 0);
    return;
  }
  // 等一帧后再关闭 loading，让首屏内容先有机会绘制，避免刷新时 loader 消失后短暂空白。
  requestAnimationFrame(() => {
    setTimeout(finish, 0);
  });
};

type UserStore = ReturnType<typeof useUserStore>;
type PermissionStore = ReturnType<typeof usePermissionStore>;

/**
 * 判断当前标签页内存中是否已经具备用户资料，避免只依赖 token 误判初始化完成。
 */
const hasLoadedUserInfo = (userStore: UserStore): boolean => {
  return userStore.roles.length > 0;
};

/**
 * 判断侧边栏菜单和真实动态路由是否已经同步生成，避免缓存菜单与 router 注册状态不一致。
 */
const hasLoadedPermissionRoutes = (permissionStore: PermissionStore): boolean => {
  return permissionStore.hasGeneratedRoutes();
};

/**
 * 确保当前用户的菜单和动态路由已经注册。
 */
const ensurePermissionRoutes = async (permissionStore: PermissionStore): Promise<void> => {
  if (hasLoadedPermissionRoutes(permissionStore)) {
    return;
  }
  await permissionStore.generateRoutes();
};

/**
 * 从登录页恢复已有 token 时静默校验用户资料，坏 token 只清理本地会话并停留登录页。
 */
const ensureLoginRouteUserInfo = async (userStore: UserStore): Promise<unknown | undefined> => {
  if (!hasLoadedUserInfo(userStore)) {
    const [err] = await tos(userStore.getInfoSilently());
    if (err) {
      return err;
    }
  }
  return undefined;
};

/**
 * 进入业务路由前补齐用户资料和菜单路由；任一状态缺失都视为初始化未完成。
 */
const ensureSystemRouteSession = async (userStore: UserStore, permissionStore: PermissionStore): Promise<unknown | undefined> => {
  if (!hasLoadedUserInfo(userStore)) {
    const [err] = await tos(userStore.getInfoForRouteGuard());
    if (err) {
      return err;
    }
  }
  const [routeErr] = await tos(ensurePermissionRoutes(permissionStore));
  return routeErr;
};

/**
 * 处理业务路由首屏初始化阶段的会话失效；清理所有加载反馈并直接进入登录页，避免刷新后停留在静态 loading。
 */
const redirectToLoginAfterSessionFailure = (userStore: UserStore, redirectFullPath: string): RouteLocationRaw => {
  closeReloginDialog();
  userStore.clearSession();
  const appStore = useAppStore();
  // 会话失效时必须同时清理视觉导航状态和全局 loader，否则刷新后的登录页会被旧 loading 卡住。
  appStore.clearNavigationIntent('session-expired');
  appStore.finishRouteLoading();
  NProgress.done();
  finishInitialLoaderAfterPaint();
  return {
    path: '/login',
    replace: true,
    query: {
      redirect: redirectFullPath || '/'
    }
  };
};

router.beforeEach(async to => {
  NProgress.start();
  if (isAuthenticationEntry(to.path)) {
    closeReloginDialog();
  }
  if (!isWhiteList(to.path) && !to.meta.link) {
    markNavigationIntent({ path: to.path, query: to.query, hash: to.hash });
  }
  if (getToken()) {
    to.meta.title && useSettingsStore().setTitle(to.meta.title as string);
    /* has token*/
    if (to.path === '/login') {
      if (isAuthorizationConsentLogin(to.path, to.query)) {
        return true;
      }
      const userStore = useUserStore();
      const permissionStore = usePermissionStore();
      const redirect = readLoginRedirectQuery(to.query.redirect);
      const target = resolveLoginRedirectTarget(redirect);
      const err = await ensureLoginRouteUserInfo(userStore);
      if (err) {
        closeReloginDialog();
        userStore.clearSession();
        return true;
      }
      if (target.type === 'internal') {
        const [routeErr] = await tos(ensurePermissionRoutes(permissionStore));
        if (routeErr) {
          closeReloginDialog();
          userStore.clearSession();
          return true;
        }
      }
      NProgress.done();
      if (target.type === 'external') {
        window.location.assign(target.url);
        return false;
      }
      return target.route;
    } else if (isWhiteList(to.path)) {
      return true;
    } else {
      const userStore = useUserStore();
      const permissionStore = usePermissionStore();
      if (!hasLoadedUserInfo(userStore) || !hasLoadedPermissionRoutes(permissionStore)) {
        // 判断当前用户是否已拉取完 user_info 信息
        const err = await ensureSystemRouteSession(userStore, permissionStore);
        if (err) {
          if (isUnauthorizedSessionError(err)) {
            return redirectToLoginAfterSessionFailure(userStore, to.fullPath || '/');
          }
          const handledError = isHandledRequestError(err);
          if (!handledError) {
            resetReloginState();
          }
          const logoutTask = userStore.logout();
          void logoutTask.catch(logoutError => {
            console.warn('Failed to notify backend logout after user info failure', { error: logoutError });
          });
          if (!handledError) {
            ElMessage.error(err instanceof Error ? err.message : String(err));
          }
          return { path: '/' };
        } else {
          // 确保 addRoute 完成后重新进入目标路由
          return {
            path: to.path,
            replace: true,
            params: to.params,
            query: to.query,
            hash: to.hash,
            name: to.name as string
          };
        }
      } else {
        return true;
      }
    }
  } else {
    // 没有 token 时，白名单直接进入，其余重定向登录页
    if (isWhiteList(to.path)) {
      return true;
    } else {
      const redirect = encodeURIComponent(to.fullPath || '/');
      NProgress.done();
      return `/login?redirect=${redirect}`;
    }
  }
});

router.afterEach((to, _from, failure) => {
  NProgress.done();
  const appStore = useAppStore();
  if (failure) {
    appStore.clearNavigationIntent('navigation-failure');
    appStore.finishRouteLoading();
    return;
  }
  if (isWhiteList(to.path) || to.meta.link) {
    appStore.clearNavigationIntent('route-without-app-content');
    appStore.finishRouteLoading();
    return;
  }
  finishRouteFeedbackAfterPaint(to.fullPath || to.path);
});

router.onError(() => {
  NProgress.done();
  const appStore = useAppStore();
  appStore.clearNavigationIntent('navigation-error');
  appStore.finishRouteLoading();
});
