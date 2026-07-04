import defaultSettings from '@/settings';

/**
 * 固定浏览器标签页标题，页面路由标题只服务菜单、面包屑和页签。
 */
export const useDynamicTitle = (): void => {
  document.title = import.meta.env.VITE_APP_TITLE || (defaultSettings.title as string);
};
