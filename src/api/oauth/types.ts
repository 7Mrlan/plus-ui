export interface OAuthMessagePayload {
  message?: string | null;
  msg?: string | null;
}

export interface OAuthCodeResult<T> extends OAuthMessagePayload {
  code: number;
  data: T | null;
}

export interface OAuthRetResult<T> extends OAuthMessagePayload {
  ret: number;
  data?: T;
}

export interface OAuthTokenPayload {
  token?: DingTalkOAuthToken | string | null;
  systemToken?: string | null;
  loginToken?: string | null;
  adminToken?: string | null;
  ruoyiToken?: string | null;
  accessToken?: string | null;
}

export interface DingTalkQrConfig {
  clientId: string;
  redirectUri: string;
}

export interface DingTalkQrConfigResponse extends OAuthMessagePayload {
  clientId?: string | null;
  redirectUri?: string | null;
}

export interface DingTalkAuthCodeRequest {
  authCode: string;
  appId: string;
}

export interface DingTalkOAuthToken {
  accessToken?: string | null;
  openId?: string | null;
  accessCode?: string | null;
  unionId?: string | null;
  refreshToken?: string | null;
  expireIn?: number | null;
}

export interface DingTalkOriginalUserInfo {
  nick?: string | null;
  openid?: string | null;
  openId?: string | null;
  unionid?: string | null;
  unionId?: string | null;
  avatar?: string | null;
  visitor?: boolean | null;
}

export interface DingTalkOriginalUser extends DingTalkOriginalUserInfo {
  userInfo?: DingTalkOriginalUserInfo | null;
}

export interface DingTalkOAuthUser extends OAuthTokenPayload {
  uuid?: string | null;
  username?: string | null;
  nickname?: string | null;
  avatar?: string | null;
  blog?: string | null;
  company?: string | null;
  location?: string | null;
  email?: string | null;
  remark?: string | null;
  gender?: number | string | null;
  department?: string | null;
  title?: string | null;
  source?: string | null;
  originalUser?: DingTalkOriginalUser | null;
  originalUserStr?: string | null;
}

export interface DingTalkIdentity {
  dingTalkUserId: string;
  dingTalkUsername: string;
  openId?: string;
  accessCode?: string;
  unionId?: string;
  avatar?: string | null;
  email?: string;
  department?: string;
  title?: string;
  source: 'DINGTALK_OAUTH2';
  lastLoginTime?: string;
}

export interface DingTalkLoginOutcome {
  identity: DingTalkIdentity;
  systemToken?: string;
}

export interface DingTalkBindRequest {
  dingTalkUserId: string;
  dingTalkUsername: string;
  adUsername: string;
  adPassword: string;
}

export interface DingTalkBindingInfo extends OAuthTokenPayload {
  adUsername: string;
  displayName?: string;
  department?: string;
  email?: string;
  title?: string;
}

export interface DingTalkBindOutcome {
  binding: DingTalkBindingInfo;
  systemToken?: string;
}

export interface DingTalkBindingStatus {
  bound: boolean;
  binding?: DingTalkBindingInfo;
  systemToken?: string;
}
