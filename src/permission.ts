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
import { redirectToExternalBrowserIfInDingTalk } from '@/utils/dingtalkExternalBrowser';
import { finishInitialLoader, finishInitialLoaderAfterPaint } from '@/utils/initialLoader';
import { readLoginRedirectQuery, resolveLoginRedirectTarget } from '@/utils/loginRedirect';
import { markNavigationIntent } from '@/utils/navigationIntent';
import { resolveFrontendSsoAuthorizeUrl } from '@/utils/ssoAuthorizeRoute';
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
const whiteList = ['/login', '/oauth2/callback', '/sso/oauth/authorize', '/register', '/register*', '/register/*'];
const authenticationEntryPaths = ['/login', '/oauth2/callback', '/sso/oauth/authorize'];
/** 判断当前路径是否属于认证前白名单，只有登录、注册和授权入口可绕过业务会话校验。 */
const isWhiteList = (path: string): boolean => {
  return whiteList.some(pattern => isPathMatch(pattern, path));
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

/**
 * 将浏览器已落到 `/login` 的历史 SSO 授权地址替换为前端授权路由。
 *
 * @remarks
 * 此处是应用卡片跳转之外的兜底入口，确保旧链接、收藏链接或其他页面直接导航时也不会进入普通登录页。
 */
const resolveLegacySsoAuthorizeRoute = (fullPath: string): RouteLocationRaw | undefined => {
  // 统一为绝对地址后再转换，确保旧的登录回调链接和完整授权地址都能复用同一套解析逻辑。
  const currentUrl = new URL(fullPath, window.location.origin).toString();
  const frontendAuthorizeUrl = resolveFrontendSsoAuthorizeUrl(currentUrl, window.location.origin);
  if (frontendAuthorizeUrl === currentUrl) {
    return undefined;
  }

  const targetUrl = new URL(frontendAuthorizeUrl);
  // 将转换后的地址拆成路由字段并替换当前入口，避免历史登录地址继续指向旧流程。
  return {
    path: targetUrl.pathname,
    query: Object.fromEntries(targetUrl.searchParams.entries()),
    replace: true
  };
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
  // 全局级最优先判断：若在钉钉内置浏览器中，则跳转到系统默认浏览器。
  // 在路由守卫首段判断，覆盖「直接访问首页、登录页、授权页、业务页」等所有入口，
  // 无论是否有登录态都先跳外部浏览器，避免用户在钉钉内置 WebView 中使用系统。
  // 跳转返回 true 时说明已经改了 location，此时返回 false 中止 Vue Router 本次导航。
  if (redirectToExternalBrowserIfInDingTalk()) {
    // 兜底移除首屏 loading 覆盖层：万一钉钉内置的关闭/回退策略都没生效，
    // 至少不会让用户一直看到彩色圆点转圈。
    finishInitialLoader();
    NProgress.done();
    return false;
  }
  const legacySsoAuthorizeRoute = resolveLegacySsoAuthorizeRoute(to.fullPath);
  if (legacySsoAuthorizeRoute) {
    return legacySsoAuthorizeRoute;
  }
  NProgress.start();
  // 认证入口不保留业务页遗留的重新登录弹窗，否则刷新到登录页会先看到过期会话提示。
  if (isAuthenticationEntry(to.path)) {
    closeReloginDialog();
  }
  // iframe 外链和白名单页没有应用主体内容，不写入导航意图，避免全局 loader 等待不存在的页面确认。
  if (!isWhiteList(to.path) && !to.meta.link) {
    markNavigationIntent({ path: to.path, query: to.query, hash: to.hash });
  }
  if (getToken()) {
    to.meta.title && useSettingsStore().setTitle(to.meta.title as string);
    if (to.path === '/login') {
      // 授权确认登录页需要让用户确认 consent，即使已有 token 也不能自动跳回首页。
      if (isAuthorizationConsentLogin(to.path, to.query)) {
        return true;
      }
      const userStore = useUserStore();
      const permissionStore = usePermissionStore();
      const redirect = readLoginRedirectQuery(to.query.redirect);
      const target = resolveLoginRedirectTarget(redirect);
      // 登录页残留 token 先静默校验；坏 token 只清本地会话并留在登录页，不弹全局重新登录框。
      const err = await ensureLoginRouteUserInfo(userStore);
      if (err) {
        closeReloginDialog();
        userStore.clearSession();
        return true;
      }
      // 内部 redirect 依赖动态路由已经注册；外部 redirect 不应为了路由注册阻塞跳转。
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
        // 外部地址交给浏览器原生跳转，返回 false 阻止 Vue Router 继续解析当前登录路由。
        window.location.assign(target.url);
        return false;
      }
      return target.route;
    } else if (isWhiteList(to.path)) {
      // 已登录用户访问 401、注册等白名单页仍允许进入，避免守卫把异常页强制带回首页。
      return true;
    } else {
      const userStore = useUserStore();
      const permissionStore = usePermissionStore();
      if (!hasLoadedUserInfo(userStore) || !hasLoadedPermissionRoutes(permissionStore)) {
        // 刷新业务页时内存态会丢失，必须先恢复用户资料和动态路由再重新进入目标页。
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
          // 非 401 的初始化失败保留既有首页兜底语义，避免把后端临时错误误判为登录失效。
          return { path: '/' };
        } else {
          // addRoute 完成后重新进入原目标，replace 避免刷新时在浏览器历史里留下初始化中间态。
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
    // 无 token 时白名单直接进入；业务路由带 redirect 回登录页，登录成功后才能恢复原目标。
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
    // 导航失败不会进入目标页面，必须清理 loader，避免页面停留在“正在跳转”的视觉状态。
    // 但被取消的旧导航（例如看门狗解锁后用户已点了新菜单）失败时，不能清掉新导航的反馈和目标。
    const navigationIntent = appStore.navigationIntent;
    const hasNewerNavigation = navigationIntent.active && navigationIntent.fullPath !== to.fullPath && appStore.routeLoading.active;
    if (!hasNewerNavigation) {
      appStore.clearNavigationIntent('navigation-failure');
      appStore.finishRouteLoading();
    }
    return;
  }
  if (isWhiteList(to.path) || to.meta.link) {
    // 白名单和 iframe 外链没有正常业务内容绘制确认点，afterEach 就是它们的反馈收口。
    appStore.clearNavigationIntent('route-without-app-content');
    appStore.finishRouteLoading();
    return;
  }
  // 真实业务页等下一帧内容绘制后再收起反馈，防止刷新时 loader 先消失再短暂白屏。
  finishRouteFeedbackAfterPaint(to.fullPath || to.path);
});

router.onError(() => {
  NProgress.done();
  const appStore = useAppStore();
  appStore.clearNavigationIntent('navigation-error');
  appStore.finishRouteLoading();
});
