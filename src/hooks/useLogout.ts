import type { ElMessageBoxOptions } from 'element-plus';
import tab from '@/plugins/tab';
import router from '@/router';
import { useUserStore } from '@/store/modules/user';
import { useAppI18n } from '@/utils/i18n';

/** 顶部用户菜单和个人中心共用的登出动作。 */
interface UseLogoutReturn {
  /** 确认后清理当前会话并返回登录页。 */
  logout: () => Promise<void>;
}

/**
 * 复用系统既有的主动登出流程。
 *
 * @remarks
 * 用户确认后立即清理路由标签和本地会话、跳转登录页；后台登出请求失败时保持现有提示方式，不回滚本地登出结果。
 */
export const useLogout = (): UseLogoutReturn => {
  const userStore = useUserStore();
  const { t } = useAppI18n();

  const logout = async (): Promise<void> => {
    await ElMessageBox.confirm(t('navbar.logoutConfirm'), t('navbar.systemTip'), {
      confirmButtonText: t('common.confirm'),
      cancelButtonText: t('common.cancel'),
      type: 'warning'
    } as ElMessageBoxOptions);
    const logoutTask = userStore.logout();
    router.replace({
      path: '/login'
    });
    tab.closeAllPage();
    void logoutTask.catch(error => {
      ElMessage.warning(error instanceof Error ? error.message : String(error));
    });
  };

  return {
    logout
  };
};
