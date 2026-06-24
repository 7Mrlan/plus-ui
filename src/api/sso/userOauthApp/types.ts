import type { PageResult } from '@/api/types';

export interface UserOAuthAppQueryParam {
  beginTime?: string;
  endTime?: string;
  dataScopeSql?: string;
}

export interface UserOAuthAppVO extends BaseEntity {
  id: string | number;
  userId: string | number;
  appId: string | number;
  isFavorite?: number | null;
  visitCount?: number | null;
  lastVisitTime?: string | null;
  appName?: string | null;
  appIcon?: string | null;
  appCategory?: string | null;
  appDescription?: string | null;
  callbackUrl?: string | null;
  grantType?: string | null;
  status?: string | null;
  appKey?: string | number | null;
  authorizeUrl?: string | null;
  remark?: string | null;
  params?: UserOAuthAppQueryParam;
  queryParam?: UserOAuthAppQueryParam;
  formParam?: UserOAuthAppQueryParam;
}

export interface UserOAuthAppForm extends BaseEntity {
  id?: string | number;
  userId?: string | number;
  appId?: string | number;
  isFavorite?: number | null;
  visitCount?: number | null;
  lastVisitTime?: string | null;
  appName?: string | null;
  appIcon?: string | null;
  appCategory?: string | null;
  appDescription?: string | null;
  callbackUrl?: string | null;
  grantType?: string | null;
  status?: string | null;
  appKey?: string | number | null;
  authorizeUrl?: string | null;
  remark?: string | null;
  params?: UserOAuthAppQueryParam;
  queryParam?: UserOAuthAppQueryParam;
  formParam?: UserOAuthAppQueryParam;
}

export interface UserOAuthAppQuery extends PageQuery {
  Id?: string | number;
  UserId?: string | number;
  AppId?: string | number;
  IsFavorite?: number;
  VisitCount?: number;
  LastVisitTime?: string;
  AppName?: string;
  AppIcon?: string;
  AppCategory?: string;
  AppDescription?: string;
  CallbackUrl?: string;
  GrantType?: string;
  Status?: string;
  AppKey?: string | number;
  AuthorizeUrl?: string;
  CreateBy?: string;
  CreateTime?: string;
  UpdateBy?: string;
  UpdateTime?: string;
  Remark?: string;
  params?: Record<string, unknown>;
}

export type UserOAuthAppListResult = PageResult<UserOAuthAppVO>;

export interface UserOAuthAppListLike {
  rows?: UserOAuthAppVO[];
  total?: number;
}
