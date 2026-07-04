/** 认证 token 的持久化 key，必须和请求拦截器、后端网关约定保持一致。 */
const TokenKey = 'Admin-Token';

/** VueUse storage 包装后的共享 token 状态，登录页、请求层和退出流程都会读写同一份值。 */
const tokenStorage = useStorage<null | string>(TokenKey, null);

/**
 * 从共享浏览器缓存中读取已持久化的认证 token。
 */
export const getToken = () => tokenStorage.value;

/**
 * 持久化请求拦截器使用的认证 token。
 */
export const setToken = (token: string) => (tokenStorage.value = token);

/**
 * 从共享浏览器缓存中清除认证 token。
 */
export const removeToken = () => (tokenStorage.value = null);
