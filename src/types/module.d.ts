import type { LanguageType } from '@/lang';
import auth from '@/plugins/auth';
import cache from '@/plugins/cache';
import download from '@/plugins/download';
import modal from '@/plugins/modal';
import tab from '@/plugins/tab';

declare module 'vue' {
  /** Vue 组件实例上的项目全局插件属性。 */
  interface ComponentCustomProperties {
    /** 项目统一弹窗、消息和确认框工具。 */
    $modal: typeof modal;
    /** 页签和路由辅助工具。 */
    $tab: typeof tab;
    /** 文件下载插件入口。 */
    $download: typeof download;
    /** 权限判断插件入口。 */
    $auth: typeof auth;
    /** 本地缓存插件入口。 */
    $cache: typeof cache;
    /**
     * i18n $t方法支持ts类型提示
     * @param key i18n key
     */
    $t(key: ObjKeysToUnion<LanguageType>): string;
    /**
     * i18n t方法支持模板内直接使用
     * @param key i18n key
     */
    t(key: ObjKeysToUnion<LanguageType>): string;
  }
}

/**
 * 将多层对象键转换成点分路径联合类型，用于限制 i18n key 只能来自语言包。
 *
 * @example
 * `{ a: 1, b: { ba: { baa: 1, bab: 2 }, bb: 2 } }` 会推导为 `a | b.ba.baa | b.ba.bab | b.bb`。
 *
 * https://juejin.cn/post/7280062870670606397
 */
export type ObjKeysToUnion<T, P extends string = ''> = T extends object
  ? {
      [K in keyof T]: ObjKeysToUnion<T[K], P extends '' ? `${K & string}` : `${P}.${K & string}`>;
    }[keyof T]
  : P;
