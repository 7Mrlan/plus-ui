import { networkInterfaces } from 'node:os';
import { defineConfig, loadEnv, type Plugin, type Rolldown } from 'vite';
import createPlugins from './vite/plugins';
import autoprefixer from 'autoprefixer'; // css自动添加兼容性前缀

const anyHost = '0.0.0.0';
const devAllowedHosts = ['sso.hynn.com'];
const buildChunkMaxSize = 450 * 1024;
const buildChunkWarningLimit = 650;
const apiPathSuffix = '/api';

type BuildLogLevel = Rolldown.LogLevel;
type BuildLogValue = Rolldown.RolldownLogWithString;
type BuildLogHandler = Rolldown.LogOrStringHandler;

/** 规范化环境变量文本，避免空格影响地址匹配。 */
const normalizeEnvText = (value: string | undefined): string => (value ?? '').trim();

/** 静态资源代理需要指向后端根地址，避免把 /api 拼到图片路径前。 */
const resolveStaticProxyTarget = (baseUrl: string | undefined): string => {
  const normalizedBaseUrl = normalizeEnvText(baseUrl).replace(/\/+$/, '') || 'http://localhost:8080';
  if (normalizedBaseUrl.toLowerCase().endsWith(apiPathSuffix)) {
    return normalizedBaseUrl.slice(0, -apiPathSuffix.length) || normalizedBaseUrl;
  }
  return normalizedBaseUrl;
};

/** 创建上传静态资源代理，开发环境裁剪头像时可通过同源地址读取图片。 */
const createStaticResourceProxy = (
  env: Record<string, string>
): Record<string, { target: string; changeOrigin: boolean }> => {
  const staticPrefix = normalizeEnvText(env.VITE_APP_STATIC_PREFIX);
  if (!staticPrefix) {
    return {};
  }
  return {
    [staticPrefix]: {
      target: resolveStaticProxyTarget(env.VITE_APP_BASE_URL),
      changeOrigin: true
    }
  };
};

/** 统一模块路径分隔符，保证 Windows 和 CI 环境下 chunk 匹配结果一致。 */
const normalizeModuleId = (value: string | undefined): string => (value ?? '').replace(/\\/g, '/');

/** 只过滤 VueUse 在 Rolldown 下触发的第三方纯注解噪音，业务构建告警仍保持输出。 */
const isVueUseInvalidAnnotationLog = (log: BuildLogValue): boolean => {
  if (typeof log === 'string') {
    return false;
  }
  const normalizedId = normalizeModuleId(log.id);
  const normalizedMessage = normalizeModuleId(log.message);
  return (
    log.code === 'INVALID_ANNOTATION' &&
    (normalizedId.includes('/node_modules/.pnpm/@vueuse+core@') ||
      normalizedId.includes('/node_modules/@vueuse/core') ||
      normalizedMessage.includes('/node_modules/.pnpm/@vueuse+core@') ||
      normalizedMessage.includes('/node_modules/@vueuse/core'))
  );
};

/** 处理 Rolldown 日志，只对确认来源的第三方无效注解告警静音。 */
const handleBuildLog = (level: BuildLogLevel, log: BuildLogValue, defaultHandler: BuildLogHandler): void => {
  if (level === 'warn' && isVueUseInvalidAnnotationLog(log)) {
    return;
  }
  defaultHandler(level, log);
};

/** 读取当前机器所有可对外访问的 IPv4 地址。 */
const getLocalIPv4Addresses = (): string[] => {
  return Object.values(networkInterfaces())
    .flatMap(addressList => addressList ?? [])
    .filter(networkAddress => networkAddress.family === 'IPv4' && !networkAddress.internal)
    .map(networkAddress => networkAddress.address);
};

/** 按公司 WLAN 网段前缀选择给同事访问的开发服务地址。 */
const resolveCompanyLanHost = (lanHostPrefix: string | undefined): string | undefined => {
  const prefix = normalizeEnvText(lanHostPrefix);
  if (!prefix) {
    return undefined;
  }
  return getLocalIPv4Addresses().find(address => address.startsWith(prefix));
};

/** 在开发服务启动后输出公司内网访问地址，避免误用 VPN 或虚拟网卡地址。 */
const createLanUrlReporter = (env: Record<string, string>): Plugin => {
  return {
    name: 'yzl-lan-url-reporter',
    apply: 'serve',
    configureServer(server) {
      server.httpServer?.once('listening', () => {
        const companyLanHost = resolveCompanyLanHost(env.VITE_APP_LAN_HOST_PREFIX);
        const localAddresses = getLocalIPv4Addresses();
        if (!companyLanHost) {
          server.config.logger.warn(
            `  ➜  公司内网: 未找到 ${normalizeEnvText(env.VITE_APP_LAN_HOST_PREFIX)} 开头的可用 IPv4，当前地址: ${localAddresses.join(', ') || '无'}`
          );
          return;
        }
        const port = server.config.server.port ?? Number(env.VITE_APP_PORT);
        server.config.logger.info(`  ➜  公司内网: http://${companyLanHost}:${port}/`, { clear: false });
      });
    }
  };
};

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd());
  return {
    // 部署生产环境和开发环境下的URL。
    // 默认情况下，vite 会假设你的应用是被部署在一个域名的根路径上
    // 例如 https://www.example.com/。如果应用被部署在一个子路径上，你就需要用这个选项指定这个子路径。例如，如果你的应用被部署在 https://www.example.com/admin/，则设置 baseUrl 为 /admin/。
    base: env.VITE_APP_CONTEXT_PATH,
    resolve: {
      tsconfigPaths: true,
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue']
    },
    // https://cn.vitejs.dev/config/#resolve-extensions
    plugins: [...createPlugins(env, command === 'build'), createLanUrlReporter(env)],
    build: {
      chunkSizeWarningLimit: buildChunkWarningLimit,
      rolldownOptions: {
        checks: {
          pluginTimings: false
        },
        onLog: handleBuildLog,
        output: {
          codeSplitting: {
            includeDependenciesRecursively: false,
            groups: [
              {
                name: 'vendor-vue',
                test: /node_modules[\\/](?:\.pnpm[\\/])?(?:@vue[+\\/]|vue[\\/]|vue-router[\\/]|pinia[\\/]|vue-i18n[\\/])/,
                // Vue 运行时内部模块存在初始化依赖，保持单 chunk 避免 Rolldown 二次拆分。
                priority: 60
              },
              {
                name: 'vendor-element',
                test: /node_modules[\\/](?:\.pnpm[\\/])?(?:element-plus@|element-plus[\\/])/,
                // Element Plus 内部模块存在初始化依赖，保持单 chunk 避免 Rolldown 二次拆分。
                priority: 55
              },
              {
                name: 'vendor-element-icons',
                test: /node_modules[\\/].*(?:@element-plus[+]icons-vue|@element-plus[\\/]icons-vue)/,
                priority: 52
              },
              {
                name: 'vendor-element-deps',
                test: /node_modules[\\/](?:\.pnpm[\\/])?(?:@floating-ui[+]core@|@floating-ui[+]dom@|@sxzz[+]popperjs-es@|async-validator@|dayjs@|lodash-unified@|memoize-one@|normalize-wheel-es@|@floating-ui[\\/]core|@floating-ui[\\/]dom|@sxzz[\\/]popperjs-es|async-validator[\\/]|dayjs[\\/]|lodash-unified[\\/]|memoize-one[\\/]|normalize-wheel-es[\\/])/,
                priority: 51
              },
              {
                name: 'vendor-editor',
                test: /node_modules[\\/].*(?:@wangeditor-next|highlight\.js|prismjs)/,
                priority: 50,
                maxSize: buildChunkMaxSize
              },
              {
                name: 'vendor-echarts',
                test: /node_modules[\\/](?:\.pnpm[\\/])?(?:echarts@|zrender@|echarts[\\/]|zrender[\\/])/,
                priority: 45
              },
              {
                name: 'vendor-cron',
                test: /node_modules[\\/].*(?:croner|cronstrue)/,
                priority: 40,
                maxSize: buildChunkMaxSize
              },
              {
                name: 'vendor-lodash',
                test: /node_modules[\\/](?:\.pnpm[\\/])?(?:lodash-es@|lodash@|lodash-es[\\/]|lodash[\\/])/,
                priority: 35
              },
              {
                name: 'vendor-utils',
                test: /node_modules[\\/].*(?:@vueuse|axios|crypto-js|jsencrypt|await-to-js|nprogress|vue-json-pretty|vue-types)/,
                priority: 30,
                maxSize: buildChunkMaxSize
              }
            ]
          }
        }
      }
    },
    server: {
      allowedHosts: devAllowedHosts,
      host: env.VITE_APP_HOST || anyHost,
      port: Number(env.VITE_APP_PORT),
      open: true,
      proxy: {
        [env.VITE_APP_BASE_API]: {
          target: env.VITE_APP_BASE_URL || 'http://localhost:8080',
          changeOrigin: true,
          ws: true,
          rewrite: path => path.replace(new RegExp('^' + env.VITE_APP_BASE_API), '')
        },
        ...createStaticResourceProxy(env)
      }
    },
    css: {
      preprocessorOptions: {
        scss: {
          // additionalData: '@use "@/assets/styles/variables.module.scss as *";'
          // javascriptEnabled: true
        }
      },
      postcss: {
        plugins: [
          // 浏览器兼容性
          autoprefixer(),
          {
            postcssPlugin: 'internal:charset-removal',
            AtRule: {
              charset: atRule => {
                atRule.remove();
              }
            }
          }
        ]
      }
    }
  };
});
