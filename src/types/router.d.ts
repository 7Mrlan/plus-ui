import { LocationQuery, type RouteMeta as VRouteMeta } from 'vue-router';
import type { RouteI18nKey } from '@/utils/i18n';

declare module 'vue-router' {
  /** 项目扩展的路由 meta，供菜单、页签缓存、面包屑和外链逻辑共同读取。 */
  interface RouteMeta extends VRouteMeta {
    /** 外链地址；存在时菜单点击可跳转到外部站点。 */
    link?: string;
    /** 菜单、页签和面包屑展示标题。 */
    title?: string;
    /** 菜单、页签和面包屑展示标题对应的稳定 i18n key。 */
    i18nKey?: RouteI18nKey;
    /** 是否固定在页签栏，通常首页使用。 */
    affix?: boolean;
    /** 是否禁用 keep-alive 缓存，需与页面组件 name 和菜单缓存配置一起考虑。 */
    noCache?: boolean;
    /** 当前路由不在侧栏时用于高亮的菜单路径。 */
    activeMenu?: string;
    /** 菜单图标名称，对应项目 svg icon 或图标体系。 */
    icon?: string;
    /** 是否在面包屑中展示该路由。 */
    breadcrumb?: boolean;
  }

  /** 后端菜单路由和本地动态路由在 Vue Router 记录上的项目扩展字段。 */
  interface _RouteRecordBase {
    /** 是否从侧边栏隐藏，后端可能返回 boolean、string 或 number。 */
    hidden?: boolean | string | number;
    /** 访问该路由需要的权限标识集合。 */
    permissions?: string[];
    /** 访问该路由需要的角色标识集合。 */
    roles?: string[];
    /** 子路由较少时是否仍强制展示父级菜单。 */
    alwaysShow?: boolean;
    /** 后端菜单配置的默认查询参数，通常是 JSON 字符串。 */
    query?: string;
    /** 后端或扩展逻辑保留的附加字段。 */
    ext?: string;
    /** 菜单树扁平化或动态路由处理时记录的父路径。 */
    parentPath?: string;
  }

  /** 路由跳转和菜单转换过程中使用的轻量路由位置扩展。 */
  interface _RouteLocationBase {
    /** 当前路由的子节点集合。 */
    children?: _RouteRecordBase[];
    /** 当前路由路径。 */
    path?: string;
    /** 当前路由展示标题。 */
    title?: string;
  }

  /** 页签栏缓存和展示使用的路由快照。 */
  interface TagView {
    /** 完整访问路径，包含 query，用于区分页签实例。 */
    fullPath?: string;
    /** 路由名称，需与页面组件 name 保持一致才能稳定缓存。 */
    name?: string;
    /** 路由基础路径。 */
    path?: string;
    /** 页签展示标题。 */
    title?: string;
    /** 页签保留的路由 meta 信息。 */
    meta?: RouteMeta;
    /** 页签对应的查询参数。 */
    query?: LocationQuery;
  }
}
