/**
 * 后台返回的路由动态生成name 解决缓存问题
 * 感谢 @fourteendp
 * 详见 https://github.com/vbenjs/vue-vben-admin/issues/3927
 */
import { Component, defineComponent, h } from 'vue';

/** 动态路由包装参数，目前只暴露组件 name，防止调用方绕过 keep-alive 命名约束。 */
interface Options {
  name?: string;
}

/** 可预加载的动态路由组件加载器，给权限路由和导航意图预加载共用。 */
export type PreloadableComponentLoader = (() => Promise<Component>) & {
  preload: () => Promise<Component>;
  isResolved: () => boolean;
  componentName: string;
};

/**
 * 包装后端动态路由组件并注入稳定组件 name，保证 keep-alive 能按菜单 route name 缓存页面。
 *
 * @remarks
 * 返回的 loader 带 `preload` 能力，权限 store 可在导航前提前解析组件 chunk。
 */
export function createCustomNameComponent(loader: () => Promise<any>, options: Options = {}): PreloadableComponentLoader {
  const { name } = options;
  let component: Component | null = null;
  let wrappedComponent: Component | null = null;
  let pendingLoad: Promise<Component> | null = null;

  const createWrappedComponent = (): Component => {
    if (!wrappedComponent) {
      // Vue keep-alive 依赖组件 name 命中 include，后端 route name 必须在这里写入真实组件定义。
      wrappedComponent = defineComponent({
        name,
        render() {
          return h(component as Component);
        }
      });
    }
    return wrappedComponent;
  };

  const load = async (): Promise<Component> => {
    try {
      const { default: loadedComponent } = await loader();
      component = loadedComponent;
      return createWrappedComponent();
    } catch (error) {
      console.error(`Cannot resolve component ${name}, error:`, error);
      throw error;
    }
  };

  const preload = async (): Promise<Component> => {
    if (!component) {
      // 多次 hover/focus 预加载同一个页面时复用进行中的 Promise，避免重复拉取 chunk。
      pendingLoad = pendingLoad ?? load().finally(() => {
        pendingLoad = null;
      });
      return pendingLoad;
    }
    return createWrappedComponent();
  };

  const asyncLoader = (async () => {
    return preload();
  }) as PreloadableComponentLoader;

  asyncLoader.preload = preload;
  asyncLoader.isResolved = () => Boolean(component && wrappedComponent);
  asyncLoader.componentName = name ?? '';

  return asyncLoader;
}
