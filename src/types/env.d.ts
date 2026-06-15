declare module '*.vue' {
  import { DefineComponent } from 'vue';
  const Component: DefineComponent<{}, {}, any>;
  export default Component;
}

declare module 'virtual:svg-icons-register' {}
declare module 'virtual:*' {}

// 环境变量
interface ImportMetaEnv {
  MODE: string;
  VITE_APP_TITLE: string;
  VITE_APP_HOST: string;
  VITE_APP_LAN_HOST_PREFIX: string;
  VITE_APP_PORT: number;
  VITE_APP_BASE_API: string;
  VITE_APP_OAUTH_BASE_API?: string;
  VITE_APP_DINGTALK_CLIENT_ID?: string;
  VITE_APP_DINGTALK_REDIRECT_URI?: string;
  VITE_APP_DINGTALK_SDK_URL?: string;
  VITE_APP_BASE_URL: string;
  VITE_APP_CONTEXT_PATH: string;
  VITE_APP_ENV: string;
  VITE_APP_ENCRYPT: string;
  VITE_APP_RSA_PUBLIC_KEY: string;
  VITE_APP_RSA_PRIVATE_KEY: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
  // readonly glob: any;
}
