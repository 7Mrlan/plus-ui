export type ApplicationStatus = '0' | '1' | '2' | '3';

export type OAuthGenericResponse = Record<string, unknown>;

export interface ApplicationQueryParam {
  beginTime?: string;
  endTime?: string;
  dataScopeSql?: string;
}

export interface ApplicationVO extends BaseEntity {
  appId: string | number;
  appKey?: string | number;
  appSecret?: string;
  appName?: string;
  appIcon?: string;
  appCategory?: string;
  callbackUrl?: string;
  resignationCallbackUrl?: string;
  grantType?: string;
  appDescription?: string;
  authSources?: string;
  authSourceList?: string[];
  status?: ApplicationStatus;
  remark?: string;
  params?: ApplicationQueryParam;
  queryParam?: ApplicationQueryParam;
  formParam?: ApplicationQueryParam;
}

export interface ApplicationForm extends BaseEntity {
  appId?: string | number;
  appKey?: string | number;
  appSecret?: string;
  appName?: string;
  appIcon?: string;
  appCategory?: string;
  callbackUrl?: string;
  resignationCallbackUrl?: string;
  grantType?: string;
  appDescription?: string;
  authSources?: string;
  authSourceList?: string[];
  status?: ApplicationStatus;
  remark?: string;
  params?: ApplicationQueryParam;
  queryParam?: ApplicationQueryParam;
  formParam?: ApplicationQueryParam;
}

export interface ApplicationQuery extends PageQuery {
  AppId?: string | number;
  AppKey?: string | number;
  AppSecret?: string;
  AppName?: string;
  AppIcon?: string;
  AppCategory?: string;
  CallbackUrl?: string;
  ResignationCallbackUrl?: string;
  GrantType?: string;
  AppDescription?: string;
  AuthSources?: string;
  AuthSourceList?: string[];
  Status?: ApplicationStatus | '';
  CreateBy?: string;
  CreateTime?: string;
  UpdateBy?: string;
  UpdateTime?: string;
  Remark?: string;
  params?: Record<string, unknown>;
}

export interface ApplicationAuthSourceOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export type ApplicationAuthSourceResponse =
  | string[]
  | ApplicationAuthSourceOption[]
  | Record<string, string>
  | Array<Record<string, unknown>>;

export interface OAuthAuthorizeQuery {
  appKey?: string | number;
  redirectUri?: string;
  state?: string;
}

export interface OAuthAuthorizeRequest {
  appKey?: string | number;
  redirectUri?: string;
  state?: string;
  userId?: string | number;
  userName?: string;
  nickName?: string;
  deptId?: string | number;
  email?: string;
  phoneNumber?: string;
}

export interface OAuthTokenRequest {
  code?: string;
  appKey?: string | number;
  appSecret?: string;
}

export interface OAuthUserInfoQuery {
  code?: string;
  appKey?: string | number;
}
