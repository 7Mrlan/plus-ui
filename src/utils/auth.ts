const TokenKey = 'Admin-Token';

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
