import { useStorage } from '@vueuse/core';
import enUS from 'element-plus/es/locale/lang/en';
import zhCN from 'element-plus/es/locale/lang/zh-cn';
import { defineStore } from 'pinia';
import { computed, reactive, ref } from 'vue';
import { LanguageEnum } from '@/enums/LanguageEnum';

type SidebarCloseOptions = {
  withoutAnimation: boolean;
};

export const useAppStore = defineStore('app', () => {
  const sidebarStatus = useStorage('sidebarStatus', '1');
  const sidebar = reactive({
    opened: sidebarStatus.value ? !!+sidebarStatus.value : true,
    withoutAnimation: false,
    hide: false
  });
  const device = ref<string>('desktop');
  const size = useStorage<'large' | 'default' | 'small'>('size', 'default');

  // 语言
  const language = useStorage<LanguageEnum>('language', LanguageEnum.zh_CN);
  const languageObj = {
    [LanguageEnum.en_US]: enUS,
    [LanguageEnum.zh_CN]: zhCN
  };
  const locale = computed(() => {
    return languageObj[language.value];
  });

  /**
   * 切换侧边栏，并持久化展开状态供后续访问使用。
   */
  const toggleSideBar = (withoutAnimation: boolean) => {
    if (sidebar.hide) {
      return false;
    }

    sidebar.opened = !sidebar.opened;
    sidebar.withoutAnimation = withoutAnimation;
    if (sidebar.opened) {
      sidebarStatus.value = '1';
    } else {
      sidebarStatus.value = '0';
    }
  };

  /**
   * 按显式动画偏好关闭侧边栏。
   */
  const closeSideBar = ({ withoutAnimation }: SidebarCloseOptions): void => {
    sidebarStatus.value = '0';
    sidebar.opened = false;
    sidebar.withoutAnimation = withoutAnimation;
  };
  /**
   * 更新当前响应式设备类型。
   */
  const toggleDevice = (d: string): void => {
    device.value = d;
  };
  /**
   * 持久化 Element Plus 组件尺寸偏好。
   */
  const setSize = (s: 'large' | 'default' | 'small'): void => {
    size.value = s;
  };
  /**
   * 控制侧边栏是否因布局模式而隐藏。
   */
  const toggleSideBarHide = (status: boolean): void => {
    sidebar.hide = status;
  };

  /**
   * 持久化当前应用语言。
   */
  const changeLanguage = (val: LanguageEnum): void => {
    language.value = val;
  };

  return {
    device,
    sidebar,
    language,
    locale,
    size,
    changeLanguage,
    toggleSideBar,
    closeSideBar,
    toggleDevice,
    setSize,
    toggleSideBarHide
  };
});
