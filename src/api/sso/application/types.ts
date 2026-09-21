/**
 * ApplicationStatus状态取值类型。
 *
 * @remarks
 * 具体字典值以当前后端契约为准，前端只按类型约束传递。
 */
export type ApplicationStatus = '0' | '1' | '2' | '3';

/** OAuth 应用自定义配色的四项数组，顺序固定为高光、主色、深色端和字标文字色。 */
export type ApplicationLogoColorStops = readonly [
  /** 渐变顶部高光色。 */
  highlight: string,
  /** 渐变中间主色。 */
  base: string,
  /** 渐变底部深色端。 */
  deep: string,
  /** 占位 Logo 内部字标颜色。 */
  text: string
];

/** 后端应用配色字段为空数组时表示未自定义；非空时必须使用完整四色数组。 */
export type ApplicationLogoColors = readonly [] | ApplicationLogoColorStops;
/**
 * OAuthGeneric接口响应结构。
 *
 * @remarks
 * 用于描述当前前端已兼容的后端返回包装。
 */
export type OAuthGenericResponse = Record<string, unknown>;
/**
 * SSO 应用扩展查询参数。
 *
 * @remarks
 * 通常用于日期范围、数据权限或后端兼容参数，前端不在该类型中编造业务语义。
 */
export interface ApplicationQueryParam {
  /**
   * 开始时间筛选值。
   */
  beginTime?: string;
  /**
   * 结束时间筛选值。
   */
  endTime?: string;
  /**
   * 后端数据权限 SQL 片段；前端只接收或透传，不拼接 SQL。
   */
  dataScopeSql?: string;
}
/**
 * `/app/oauth/all` 返回的归属应用下拉项。
 *
 * @remarks
 * 该接口当前确认响应为 `{ code, msg, data: [{ appId, appName }] }`，页面使用 `appId` 作为菜单筛选和导入提交值。
 */
export interface AppOAuthAllOption {
  /**
   * 归属应用主键，菜单查询和导入表单提交时原样作为 `appId` 使用。
   */
  appId: string | number;
  /**
   * 归属应用展示名称。
   */
  appName: string;
}
/**
 * SSO 应用返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface ApplicationVO extends BaseEntity {
  /**
   * 应用主键。
   */
  appId: string | number;
  /**
   * 应用唯一标识。
   */
  appKey?: string | number;
  /**
   * 应用密钥。
   */
  appSecret?: string;
  /**
   * 应用名称。
   */
  appName?: string;
  /**
   * 应用图标资源路径。
   */
  appIcon?: string;
  /** 应用 Logo 四色配置；null 或空数组表示未自定义并按 appId 使用系统默认配色。 */
  appIconColors?: ApplicationLogoColors | null;
  /**
   * 应用分类字典值。
   */
  appCategory?: string;
  /**
   * 授权回调地址。
   */
  callbackUrl?: string;
  /**
   * 离职回调地址。
   */
  resignationCallbackUrl?: string;
  /**
   * OAuth 授权类型。
   */
  grantType?: string;
  /**
   * 应用说明。
   */
  appDescription?: string;
  /**
   * 应用认证来源串。
   */
  authSources?: string;
  /**
   * 应用认证来源列表。
   */
  authSourceList?: string[];
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: ApplicationStatus;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark?: string;
  /**
   * 后端兼容的扩展参数容器；前端仅透传，不在本层拼装业务含义。
   */
  params?: ApplicationQueryParam;
  /**
   * 后端兼容的查询扩展参数容器；前端仅透传。
   */
  queryParam?: ApplicationQueryParam;
  /**
   * 后端兼容的表单扩展参数容器；前端仅透传。
   */
  formParam?: ApplicationQueryParam;
}
/**
 * SSO 应用新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface ApplicationForm extends BaseEntity {
  /**
   * 应用主键。
   */
  appId?: string | number;
  /**
   * 应用唯一标识。
   */
  appKey?: string | number;
  /**
   * 应用密钥。
   */
  appSecret?: string;
  /**
   * 应用名称。
   */
  appName?: string;
  /**
   * 应用图标资源路径。
   */
  appIcon?: string;
  /** 应用 Logo 四色配置；传空数组表示清除自定义配色并恢复系统默认。 */
  appIconColors?: ApplicationLogoColors | null;
  /**
   * 应用分类字典值。
   */
  appCategory?: string;
  /**
   * 授权回调地址。
   */
  callbackUrl?: string;
  /**
   * 离职回调地址。
   */
  resignationCallbackUrl?: string;
  /**
   * OAuth 授权类型。
   */
  grantType?: string;
  /**
   * 应用说明。
   */
  appDescription?: string;
  /**
   * 应用认证来源串。
   */
  authSources?: string;
  /**
   * 应用认证来源列表。
   */
  authSourceList?: string[];
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: ApplicationStatus;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark?: string;
  /**
   * 后端兼容的扩展参数容器；前端仅透传，不在本层拼装业务含义。
   */
  params?: ApplicationQueryParam;
  /**
   * 后端兼容的查询扩展参数容器；前端仅透传。
   */
  queryParam?: ApplicationQueryParam;
  /**
   * 后端兼容的表单扩展参数容器；前端仅透传。
   */
  formParam?: ApplicationQueryParam;
}
/**
 * SSO 应用列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface ApplicationQuery extends PageQuery {
  /**
   * 应用主键。
   */
  AppId?: string | number;
  /**
   * 应用唯一标识。
   */
  AppKey?: string | number;
  /**
   * 应用密钥。
   */
  AppSecret?: string;
  /**
   * 应用名称。
   */
  AppName?: string;
  /**
   * 应用图标资源路径。
   */
  AppIcon?: string;
  /**
   * 应用分类字典值。
   */
  AppCategory?: string;
  /**
   * 授权回调地址。
   */
  CallbackUrl?: string;
  /**
   * 离职回调地址。
   */
  ResignationCallbackUrl?: string;
  /**
   * OAuth 授权类型。
   */
  GrantType?: string;
  /**
   * 应用说明。
   */
  AppDescription?: string;
  /**
   * 应用认证来源串。
   */
  AuthSources?: string;
  /**
   * 应用认证来源列表。
   */
  AuthSourceList?: string[];
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  Status?: ApplicationStatus | '';
  /**
   * 创建人标识或名称。
   */
  CreateBy?: string;
  /**
   * 创建时间。
   */
  CreateTime?: string;
  /**
   * 更新人标识或名称。
   */
  UpdateBy?: string;
  /**
   * 更新时间。
   */
  UpdateTime?: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  Remark?: string;
  /**
   * 后端兼容的扩展参数容器；前端仅透传，不在本层拼装业务含义。
   */
  params?: Record<string, unknown>;
}
/**
 * ApplicationAuthSource选项结构。
 *
 * @remarks
 * 用于前端下拉、单选或映射展示，字段含义以调用页面为准。
 */
export interface ApplicationAuthSourceOption {
  /**
   * 接口契约字段 label；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  label: string;
  /**
   * 接口契约字段 value；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  value: string;
  /**
   * 接口契约字段 disabled；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  disabled?: boolean;
}
/**
 * ApplicationAuthSource接口响应结构。
 *
 * @remarks
 * 用于描述当前前端已兼容的后端返回包装。
 */
export type ApplicationAuthSourceResponse =
  | string[]
  | ApplicationAuthSourceOption[]
  | Record<string, string>
  | Array<Record<string, unknown>>;
/**
 * OAuthAuthorize列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface OAuthAuthorizeQuery {
  /**
   * 应用唯一标识。
   */
  appKey?: string | number;
  /**
   * OAuth 回调地址。
   */
  redirectUri?: string;
  /**
   * OAuth state 防重放参数，授权回调时需要原样带回。
   */
  state?: string;
}
/**
 * OAuthAuthorize接口请求结构。
 *
 * @remarks
 * 字段随请求体或查询参数提交，具体校验以后端契约为准。
 */
export interface OAuthAuthorizeRequest {
  /**
   * 应用唯一标识。
   */
  appKey?: string | number;
  /**
   * OAuth 回调地址。
   */
  redirectUri?: string;
  /**
   * OAuth state 防重放参数，授权回调时需要原样带回。
   */
  state?: string;
  /**
   * 用户主键。
   */
  userId?: string | number;
  /**
   * 用户登录账号。
   */
  userName?: string;
  /**
   * 用户昵称。
   */
  nickName?: string;
  /**
   * 部门主键。
   */
  deptId?: string | number;
  /**
   * 邮箱地址。
   */
  email?: string;
  /**
   * 手机号码。
   */
  phoneNumber?: string;
}
/**
 * OAuthToken接口请求结构。
 *
 * @remarks
 * 字段随请求体或查询参数提交，具体校验以后端契约为准。
 */
export interface OAuthTokenRequest {
  /**
   * OAuth 授权码或验证码。
   */
  code?: string;
  /**
   * 应用唯一标识。
   */
  appKey?: string | number;
  /**
   * 应用密钥。
   */
  appSecret?: string;
}
/**
 * OAuthUserInfo列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface OAuthUserInfoQuery {
  /**
   * OAuth 授权码或验证码。
   */
  code?: string;
  /**
   * 应用唯一标识。
   */
  appKey?: string | number;
}
