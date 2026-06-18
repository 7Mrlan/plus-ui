/**
 * 后台返回的路由动态生成name 解决缓存问题
 * 感谢 @fourteendp
 * 详见 https://github.com/vbenjs/vue-vben-admin/issues/3927
 */
import { Component, defineComponent, h } from 'vue';

interface Options {
  name?: string;
}

export type PreloadableComponentLoader = (() => Promise<Component>) & {
  preload: () => Promise<Component>;
  isResolved: () => boolean;
  componentName: string;
};

export function createCustomNameComponent(loader: () => Promise<any>, options: Options = {}): PreloadableComponentLoader {
  const { name } = options;
  let component: Component | null = null;
  let wrappedComponent: Component | null = null;
  let pendingLoad: Promise<Component> | null = null;

  const createWrappedComponent = (): Component => {
    if (!wrappedComponent) {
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
