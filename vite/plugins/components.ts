import Components from 'unplugin-vue-components/vite';
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers';
import { resolve } from 'path';

export default () => {
  return Components({
    globs: ['src/components/*/index.vue', 'src/components/Hyn/Hyn*/index.vue'],
    resolvers: [
      // 自动导入 Element Plus 组件
      ElementPlusResolver({
        importStyle: false
      })
    ],
    dts: resolve(import.meta.dirname, '../../src/types/components.d.ts')
  });
};
