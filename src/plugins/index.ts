import type { App } from 'vue';
import auth from './auth';
import cache from './cache';
import download from './download';
import modal from './modal';
import tab from './tab';

/**
 * 注册仍无法完全由 setup 导入替代的实例级壳层 API。
 */
export default function installPlugin(app: App) {
  app.config.globalProperties.$tab = tab;
  app.config.globalProperties.$modal = modal;
  app.config.globalProperties.$cache = cache;
  app.config.globalProperties.$download = download;
  app.config.globalProperties.$auth = auth;
}
