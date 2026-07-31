/**
 * SSO 授权码换取请求。
 *
 * @remarks
 * `token` 只用于构造 Authorization 请求头，不能序列化到 query string。其余字段严格对应
 * `GET /sso/oauth/authorize/code` 已确认的接口参数。
 */
export interface SsoAuthorizeCodeRequest {
  /** OAuth 应用标识，由授权页入口 query 传入。 */
  appKey: string;
  /** 应用传入的 CSRF 状态值；未提供时按接口示例提交空字符串。 */
  state: string;
  /** 是否请求静默授权，后端会原样回传。 */
  silent: boolean;
  /** 应用自定义回调地址；缺失时由后端使用已登记的回调地址。 */
  callback?: string;
  /** 是否在本次换码中返回 token 过期状态。 */
  checkExpire: boolean;
  /** 当前浏览器持有的 SSO token，仅以 Bearer 请求头发送。 */
  token: string;
}

/**
 * SSO 授权码换取结果。
 *
 * @remarks
 * `tokenExpire` 仅在 `checkExpire=true` 时由后端返回 true 或 false；普通换码时为 null。
 */
export interface SsoAuthorizeCodeResult {
  /** 后端确认后的应用回调地址，不包含 code 和 state。 */
  callbackUrl: string;
  /** 一次性授权码，前端仅拼入回调地址，不能写入本地存储。 */
  code: string;
  /** 后端原样回传的状态值；入口未提供时为 null。 */
  state: string | null;
  /** 后端原样回传的静默授权标记。 */
  silent: boolean;
  /** 当前 SSO token 是否已失效；普通换码不返回该状态。 */
  tokenExpire: boolean | null;
}
