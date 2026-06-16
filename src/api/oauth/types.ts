export interface OAuthCodeResult<T> {
  code: number;
  msg: string | null;
  data: T | null;
}

export interface OAuthRetResult<T> {
  ret: number;
  msg: string | null;
  data?: T;
}

export interface DingTalkQrConfig {
  clientId: string;
  redirectUri: string;
}

export interface DingTalkAuthCodeRequest {
  authCode: string;
}

export interface DingTalkOAuthToken {
  accessToken?: string | null;
  openId?: string | null;
  accessCode?: string | null;
  unionId?: string | null;
}

export interface DingTalkOriginalUserInfo {
  nick?: string;
  openid?: string;
  unionid?: string;
  avatar?: string;
}

export interface DingTalkOriginalUser {
  userInfo?: DingTalkOriginalUserInfo;
}

export interface DingTalkOAuthUser {
  uuid?: string;
  username?: string;
  nickname?: string;
  avatar?: string | null;
  email?: string;
  department?: string;
  title?: string;
  source?: string;
  token?: DingTalkOAuthToken | string | null;
  originalUser?: DingTalkOriginalUser;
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
  source: 'DINGTALK_SCAN';
  lastLoginTime?: string;
}

export interface DingTalkLoginOutcome {
  identity: DingTalkIdentity;
  bindingRequired: boolean;
  systemToken?: string;
}

export interface DingTalkBindRequest {
  dingTalkUserId: string;
  dingTalkUsername: string;
  adUsername: string;
  adPassword: string;
  openId?: string;
  accessCode?: string;
  unionId?: string;
}

export interface DingTalkBindingInfo {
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
