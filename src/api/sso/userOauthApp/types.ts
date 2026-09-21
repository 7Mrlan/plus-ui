import type { ApplicationLogoColors } from '@/api/sso/application/types';
import type { PageResult } from '@/api/types';
/**
 * 用户授权应用扩展查询参数。
 *
 * @remarks
 * 通常用于日期范围、数据权限或后端兼容参数，前端不在该类型中编造业务语义。
 */
export interface UserOAuthAppQueryParam {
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
 * 用户授权应用返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface UserOAuthAppVO extends BaseEntity {
  /**
   * 通用主键；具体来源以当前接口返回为准。
   */
  id: string | number;
  /**
   * 用户主键。
   */
  userId: string | number;
  /**
   * 应用主键。
   */
  appId: string | number;
  /**
   * 是否收藏，具体取值以后端用户应用契约为准。
   */
  isFavorite?: number | null;
  /**
   * 访问次数。
   */
  visitCount?: number | null;
  /**
   * 最近访问时间。
   */
  lastVisitTime?: string | null;
  /**
   * 应用名称。
   */
  appName?: string | null;
  /**
   * 应用图标资源路径。
   */
  appIcon?: string | null;
  /** 应用 Logo 的四色配置；用户应用各展示接口需透传应用管理对象中的同一数组。 */
  appIconColors?: ApplicationLogoColors | null;
  /**
   * 应用分类字典值。
   */
  appCategory?: string | null;
  /**
   * 应用说明。
   */
  appDescription?: string | null;
  /**
   * 授权回调地址。
   */
  callbackUrl?: string | null;
  /**
   * OAuth 授权类型。
   */
  grantType?: string | null;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: string | null;
  /**
   * 应用唯一标识。
   */
  appKey?: string | number | null;
  /**
   * 应用授权访问地址。
   */
  authorizeUrl?: string | null;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark?: string | null;
  /**
   * 后端兼容的扩展参数容器；前端仅透传，不在本层拼装业务含义。
   */
  params?: UserOAuthAppQueryParam;
  /**
   * 后端兼容的查询扩展参数容器；前端仅透传。
   */
  queryParam?: UserOAuthAppQueryParam;
  /**
   * 后端兼容的表单扩展参数容器；前端仅透传。
   */
  formParam?: UserOAuthAppQueryParam;
}
/**
 * 用户授权应用新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface UserOAuthAppForm extends BaseEntity {
  /**
   * 通用主键；具体来源以当前接口返回为准。
   */
  id?: string | number;
  /**
   * 用户主键。
   */
  userId?: string | number;
  /**
   * 应用主键。
   */
  appId?: string | number;
  /**
   * 是否收藏，具体取值以后端用户应用契约为准。
   */
  isFavorite?: number | null;
  /**
   * 访问次数。
   */
  visitCount?: number | null;
  /**
   * 最近访问时间。
   */
  lastVisitTime?: string | null;
  /**
   * 应用名称。
   */
  appName?: string | null;
  /**
   * 应用图标资源路径。
   */
  appIcon?: string | null;
  /** 用户应用表单携带的应用 Logo 四色数组；清空时传空数组恢复系统默认。 */
  appIconColors?: ApplicationLogoColors | null;
  /**
   * 应用分类字典值。
   */
  appCategory?: string | null;
  /**
   * 应用说明。
   */
  appDescription?: string | null;
  /**
   * 授权回调地址。
   */
  callbackUrl?: string | null;
  /**
   * OAuth 授权类型。
   */
  grantType?: string | null;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: string | null;
  /**
   * 应用唯一标识。
   */
  appKey?: string | number | null;
  /**
   * 应用授权访问地址。
   */
  authorizeUrl?: string | null;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark?: string | null;
  /**
   * 后端兼容的扩展参数容器；前端仅透传，不在本层拼装业务含义。
   */
  params?: UserOAuthAppQueryParam;
  /**
   * 后端兼容的查询扩展参数容器；前端仅透传。
   */
  queryParam?: UserOAuthAppQueryParam;
  /**
   * 后端兼容的表单扩展参数容器；前端仅透传。
   */
  formParam?: UserOAuthAppQueryParam;
}
/**
 * 用户授权应用列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface UserOAuthAppQuery extends PageQuery {
  /**
   * 通用主键；具体来源以当前接口返回为准。
   */
  Id?: string | number;
  /**
   * 用户主键。
   */
  UserId?: string | number;
  /**
   * 应用主键。
   */
  AppId?: string | number;
  /**
   * 是否收藏，具体取值以后端用户应用契约为准。
   */
  IsFavorite?: number;
  /**
   * 访问次数。
   */
  VisitCount?: number;
  /**
   * 最近访问时间。
   */
  LastVisitTime?: string;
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
   * 应用说明。
   */
  AppDescription?: string;
  /**
   * 授权回调地址。
   */
  CallbackUrl?: string;
  /**
   * OAuth 授权类型。
   */
  GrantType?: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  Status?: string;
  /**
   * 应用唯一标识。
   */
  AppKey?: string | number;
  /**
   * 应用授权访问地址。
   */
  AuthorizeUrl?: string;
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
 * UserOAuthAppList接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export type UserOAuthAppListResult = PageResult<UserOAuthAppVO>;

/**
 * 应用汇总统计响应对象。
 *
 * @remarks
 * 字段来源于后端 `/app/user-oauth-app/statistics` 接口，提供首页仪表盘三大指标数据。
 */
export interface UserOAuthAppStatistics {
  /** 已配置的 OAuth 应用总数，用于首页应用总量指标。 */
  totalCount: number;
  /** 当前可用的 OAuth 应用数量，用于首页在线应用指标。 */
  onlineCount: number;
  /** 所有应用的当日访问次数，用于首页访问量指标。 */
  todayVisitCount: number;
}
/**
 * UserOAuthAppListLike接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface UserOAuthAppListLike {
  /**
   * 接口契约字段 rows；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  rows?: UserOAuthAppVO[];
  /**
   * 接口契约字段 total；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  total?: number;
}
