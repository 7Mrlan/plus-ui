import { networkInterfaces } from 'node:os';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import createPlugins from './vite/plugins';
import autoprefixer from 'autoprefixer'; // css自动添加兼容性前缀

const anyHost = '0.0.0.0';
const devAllowedHosts = ['sso.hynn.com'];

/** 规范化环境变量文本，避免空格影响地址匹配。 */
const normalizeEnvText = (value: string | undefined): string => (value ?? '').trim();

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
        }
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
