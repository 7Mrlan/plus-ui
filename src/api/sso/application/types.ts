export type ApplicationStatus = 'online' | 'reviewing' | 'offline' | 'draft';

export type ApplicationAuthType = 'authorization_code' | 'client_credentials' | 'implicit' | '-';

export interface ApplicationVO {
  id: string;
  appName: string;
  appCode: string;
  appId: string;
  status: ApplicationStatus;
  authType: ApplicationAuthType;
  createTime: string;
  logoText: string;
  logoColor: string;
  remark?: string;
}

export interface ApplicationForm {
  id?: string;
  appName: string;
  appCode: string;
  appId: string;
  status: ApplicationStatus;
  authType: ApplicationAuthType;
  logoColor: string;
  remark?: string;
}

export interface ApplicationQuery extends PageQuery {
  keyword?: string;
  status?: ApplicationStatus;
}
