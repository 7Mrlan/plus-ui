import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

import createAutoImport from './auto-import';
import createComponents from './components';
import createSvgIconsPlugin from './svg-icon';
import createCompression from './compression';
import createSetupExtend from './setup-extend';

export default (viteEnv: any, isBuild = false): [] => {
  const vitePlugins: any = [];
  vitePlugins.push(vue());
  vitePlugins.push(tailwindcss());
  vitePlugins.push(createAutoImport());
  vitePlugins.push(createComponents());
  vitePlugins.push(createCompression(viteEnv));
  vitePlugins.push(createSvgIconsPlugin());
  vitePlugins.push(createSetupExtend());
  return vitePlugins;
};
