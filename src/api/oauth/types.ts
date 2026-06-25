/**
 * OAuthMessagePayload接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface OAuthMessagePayload {
  /**
   * 接口契约字段 message；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  message?: string | null;
  /**
   * 日志消息。
   */
  msg?: string | null;
}
/**
 * OAuthCode接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface OAuthCodeResult<T> extends OAuthMessagePayload {
  /**
   * OAuth 授权码或验证码。
   */
  code: number;
  /**
   * 接口契约字段 data；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  data: T | null;
}
/**
 * OAuthRet接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface OAuthRetResult<T> extends OAuthMessagePayload {
  /**
   * 接口契约字段 ret；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  ret: number;
  /**
   * 接口契约字段 data；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  data?: T;
}
/**
 * OAuthTokenPayload接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface OAuthTokenPayload {
  /**
   * 认证令牌，用于换取或校验登录态。
   */
  token?: DingTalkOAuthToken | string | null;
  /**
   * 接口契约字段 systemToken；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  systemToken?: string | null;
  /**
   * 接口契约字段 loginToken；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  loginToken?: string | null;
  /**
   * 接口契约字段 adminToken；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  adminToken?: string | null;
  /**
   * 接口契约字段 ruoyiToken；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  ruoyiToken?: string | null;
  /**
   * 接口契约字段 accessToken；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  accessToken?: string | null;
}
/**
 * DingTalkQrConfig接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface DingTalkQrConfig {
  /**
   * clientId 主键字段；具体实体含义以当前接口契约为准。
   */
  clientId: string;
  /**
   * OAuth 回调地址。
   */
  redirectUri: string;
}
/**
 * DingTalkQrConfig接口响应结构。
 *
 * @remarks
 * 用于描述当前前端已兼容的后端返回包装。
 */
export interface DingTalkQrConfigResponse extends OAuthMessagePayload {
  /**
   * clientId 主键字段；具体实体含义以当前接口契约为准。
   */
  clientId?: string | null;
  /**
   * OAuth 回调地址。
   */
  redirectUri?: string | null;
}
/**
 * DingTalkAuthCode接口请求结构。
 *
 * @remarks
 * 字段随请求体或查询参数提交，具体校验以后端契约为准。
 */
export interface DingTalkAuthCodeRequest {
  /**
   * 接口契约字段 authCode；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  authCode: string;
  /**
   * 应用主键。
   */
  appId: string;
}
/**
 * DingTalkOAuthToken接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface DingTalkOAuthToken {
  /**
   * 接口契约字段 accessToken；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  accessToken?: string | null;
  /**
   * openId 主键字段；具体实体含义以当前接口契约为准。
   */
  openId?: string | null;
  /**
   * 接口契约字段 accessCode；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  accessCode?: string | null;
  /**
   * unionId 主键字段；具体实体含义以当前接口契约为准。
   */
  unionId?: string | null;
  /**
   * 接口契约字段 refreshToken；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  refreshToken?: string | null;
  /**
   * 接口契约字段 expireIn；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  expireIn?: number | null;
}
/**
 * DingTalkOriginalUserInfo接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface DingTalkOriginalUserInfo {
  /**
   * 接口契约字段 nick；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  nick?: string | null;
  /**
   * 接口契约字段 openid；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  openid?: string | null;
  /**
   * openId 主键字段；具体实体含义以当前接口契约为准。
   */
  openId?: string | null;
  /**
   * 接口契约字段 unionid；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  unionid?: string | null;
  /**
   * unionId 主键字段；具体实体含义以当前接口契约为准。
   */
  unionId?: string | null;
  /**
   * 头像资源路径。
   */
  avatar?: string | null;
  /**
   * 接口契约字段 visitor；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  visitor?: boolean | null;
}
/**
 * DingTalkOriginalUser接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface DingTalkOriginalUser extends DingTalkOriginalUserInfo {
  /**
   * 接口契约字段 userInfo；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  userInfo?: DingTalkOriginalUserInfo | null;
}
/**
 * DingTalkOAuthUser接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface DingTalkOAuthUser extends OAuthTokenPayload {
  /**
   * 接口契约字段 uuid；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  uuid?: string | null;
  /**
   * 接口契约字段 username；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  username?: string | null;
  /**
   * 接口契约字段 nickname；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  nickname?: string | null;
  /**
   * 头像资源路径。
   */
  avatar?: string | null;
  /**
   * 接口契约字段 blog；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  blog?: string | null;
  /**
   * 接口契约字段 company；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  company?: string | null;
  /**
   * 接口契约字段 location；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  location?: string | null;
  /**
   * 邮箱地址。
   */
  email?: string | null;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark?: string | null;
  /**
   * 接口契约字段 gender；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  gender?: number | string | null;
  /**
   * 接口契约字段 department；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  department?: string | null;
  /**
   * 业务模块标题。
   */
  title?: string | null;
  /**
   * 接口契约字段 source；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  source?: string | null;
  /**
   * 接口契约字段 originalUser；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  originalUser?: DingTalkOriginalUser | null;
  /**
   * 接口契约字段 originalUserStr；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  originalUserStr?: string | null;
}
/**
 * DingTalkIdentity接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface DingTalkIdentity {
  /**
   * dingTalkUserId 主键字段；具体实体含义以当前接口契约为准。
   */
  dingTalkUserId: string;
  /**
   * 接口契约字段 dingTalkUsername；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  dingTalkUsername: string;
  /**
   * openId 主键字段；具体实体含义以当前接口契约为准。
   */
  openId?: string;
  /**
   * 接口契约字段 accessCode；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  accessCode?: string;
  /**
   * unionId 主键字段；具体实体含义以当前接口契约为准。
   */
  unionId?: string;
  /**
   * 头像资源路径。
   */
  avatar?: string | null;
  /**
   * 邮箱地址。
   */
  email?: string;
  /**
   * 接口契约字段 department；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  department?: string;
  /**
   * 业务模块标题。
   */
  title?: string;
  /**
   * 接口契约字段 source；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  source: 'DINGTALK_OAUTH2';
  /**
   * lastLoginTime 时间字段，格式以后端返回为准。
   */
  lastLoginTime?: string;
}
/**
 * DingTalkLoginOutcome接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface DingTalkLoginOutcome {
  /**
   * 接口契约字段 identity；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  identity: DingTalkIdentity;
  /**
   * 接口契约字段 systemToken；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  systemToken?: string;
}
/**
 * DingTalkBind接口请求结构。
 *
 * @remarks
 * 字段随请求体或查询参数提交，具体校验以后端契约为准。
 */
export interface DingTalkBindRequest {
  /**
   * dingTalkUserId 主键字段；具体实体含义以当前接口契约为准。
   */
  dingTalkUserId: string;
  /**
   * 接口契约字段 dingTalkUsername；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  dingTalkUsername: string;
  /**
   * 接口契约字段 adUsername；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  adUsername: string;
  /**
   * 接口契约字段 adPassword；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  adPassword: string;
}
/**
 * DingTalkBindingInfo接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface DingTalkBindingInfo extends OAuthTokenPayload {
  /**
   * 接口契约字段 adUsername；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  adUsername: string;
  /**
   * displayName 名称字段，用于查询、展示或回填。
   */
  displayName?: string;
  /**
   * 接口契约字段 department；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  department?: string;
  /**
   * 邮箱地址。
   */
  email?: string;
  /**
   * 业务模块标题。
   */
  title?: string;
}
/**
 * DingTalkBindOutcome接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface DingTalkBindOutcome {
  /**
   * 接口契约字段 binding；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  binding: DingTalkBindingInfo;
  /**
   * 接口契约字段 systemToken；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  systemToken?: string;
}
/**
 * DingTalkBindingStatus状态取值类型。
 *
 * @remarks
 * 具体字典值以当前后端契约为准，前端只按类型约束传递。
 */
export interface DingTalkBindingStatus {
  /**
   * 接口契约字段 bound；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  bound: boolean;
  /**
   * 接口契约字段 binding；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  binding?: DingTalkBindingInfo;
  /**
   * 接口契约字段 systemToken；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  systemToken?: string;
}
