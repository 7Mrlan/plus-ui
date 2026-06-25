declare module '*.vue' {
  import { DefineComponent } from 'vue';
  const Component: DefineComponent<{}, {}, any>;
  export default Component;
}

declare module 'virtual:svg-icons-register' {}
declare module 'virtual:*' {}

// 环境变量
/** Vite 注入到前端运行时的项目环境变量。 */
interface ImportMetaEnv {
  /** Vite 当前运行模式，例如 development、production。 */
  MODE: string;
  /** 应用标题，通常用于浏览器标题和登录页展示。 */
  VITE_APP_TITLE: string;
  /** 本地开发服务监听主机。 */
  VITE_APP_HOST: string;
  /** 局域网访问地址前缀，用于开发环境展示可访问地址。 */
  VITE_APP_LAN_HOST_PREFIX: string;
  /** 前端开发服务端口，Vite 读取时可能是数字形态。 */
  VITE_APP_PORT: number;
  /** 业务 API 基础路径，普通 RuoYi 请求层使用该地址。 */
  VITE_APP_BASE_API: string;
  /** 图片和文件回显的静态资源路径前缀。 */
  VITE_APP_STATIC_PREFIX: string;
  /** OAuth/钉钉适配接口基础路径，不配置时回退到普通 API 基础路径。 */
  VITE_APP_OAUTH_BASE_API?: string;
  /** 钉钉扫码 iframe SDK 地址，用于登录页动态加载。 */
  VITE_APP_DINGTALK_SDK_URL?: string;
  /** 后端完整基础地址，上传资源回显会用它推导静态资源根地址。 */
  VITE_APP_BASE_URL?: string;
  /** 前端部署上下文路径，影响路由 base 和静态资源定位。 */
  VITE_APP_CONTEXT_PATH: string;
  /** 是否启用请求加密的开关值，具体解释由请求层读取。 */
  VITE_APP_ENCRYPT: string;
  /** RSA 公钥，用于请求层在提交敏感字段前执行前端加密。 */
  VITE_APP_RSA_PUBLIC_KEY: string;
  /** RSA 私钥，用于需要前端解密响应的场景。 */
  VITE_APP_RSA_PRIVATE_KEY: string;
}
/** Vite import.meta 类型增强，暴露项目环境变量。 */
interface ImportMeta {
  /** 当前构建注入的环境变量集合。 */
  readonly env: ImportMetaEnv;
  // readonly glob: any;
}
