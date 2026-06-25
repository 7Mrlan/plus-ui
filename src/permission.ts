import { to as tos } from 'await-to-js';
import { ElMessage } from 'element-plus/es';
import * as NProgressModule from 'nprogress';
import 'nprogress/nprogress.css';
import { useAppStore } from '@/store/modules/app';
import { usePermissionStore } from '@/store/modules/permission';
import { useSettingsStore } from '@/store/modules/settings';
import { useUserStore } from '@/store/modules/user';
import { getToken } from '@/utils/auth';
import { readLoginRedirectQuery, resolveLoginRedirectTarget } from '@/utils/loginRedirect';
import { markNavigationIntent } from '@/utils/navigationIntent';
import { isHandledRequestError, resetReloginState } from '@/utils/request';
import { isPathMatch } from '@/utils/validate';
import router from './router';

const NProgress = ('default' in NProgressModule ? NProgressModule.default : NProgressModule) as typeof NProgressModule;

NProgress.configure({ showSpinner: false });
const whiteList = ['/login', '/oauth2/callback', '/register', '/register*', '/register/*'];
const hynComponentDocsEnabled = import.meta.env.VITE_ENABLE_HYN_COMPONENT_DOCS === 'true';
const hynComponentDocsWhiteList = ['/component/hyn', '/component/hyn/*'];

/**
 * 判断当前路径是否属于免登录路由，HYN 组件文档只在显式开启的环境允许免登录访问。
 */
const isWhiteList = (path: string): boolean => {
  const routeWhiteList = hynComponentDocsEnabled ? [...whiteList, ...hynComponentDocsWhiteList] : whiteList;
  return routeWhiteList.some(pattern => isPathMatch(pattern, path));
};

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
  requestAnimationFrame(() => {
    setTimeout(finish, 0);
  });
};

router.beforeEach(async to => {
  NProgress.start();
  if (!isWhiteList(to.path) && !to.meta.link) {
    markNavigationIntent({ path: to.path, query: to.query, hash: to.hash });
  }
  if (getToken()) {
    to.meta.title && useSettingsStore().setTitle(to.meta.title as string);
    /* has token*/
    if (to.path === '/login') {
      const userStore = useUserStore();
      if (userStore.roles.length === 0) {
        const [err] = await tos(userStore.getInfoSilently());
        if (err) {
          resetReloginState();
          userStore.clearSession();
          return true;
        }
      }
      const redirect = readLoginRedirectQuery(to.query.redirect);
      const target = resolveLoginRedirectTarget(redirect);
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
      if (userStore.roles.length === 0) {
        // 判断当前用户是否已拉取完 user_info 信息
        const [err] = await tos(userStore.getInfo());
        if (err) {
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
          await usePermissionStore().generateRoutes();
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
