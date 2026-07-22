/**
 * 登录日志返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface LoginInfoVO {
  /**
   * 登录日志主键。
   */
  infoId: string | number;
  /**
   * 用户登录账号。
   */
  userName: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 登录 IP 地址。
   */
  ipaddr: string;
  /**
   * 登录地点。
   */
  loginLocation: string;
  /**
   * 浏览器信息。
   */
  browser: string;
  /**
   * 操作系统信息。
   */
  os: string;
  /**
   * 日志消息。
   */
  msg: string;
  /**
   * 当前登录记录对应的会话是否仍在线。
   */
  online: boolean;
  /**
   * 登录时间。
   */
  loginTime: string;
}
/**
 * 登录日志列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface LoginInfoQuery extends PageQuery {
  /**
   * 登录 IP 地址。
   */
  ipaddr: string;
  /**
   * 用户登录账号。
   */
  userName: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 接口契约字段 orderByColumn；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  orderByColumn: string;
  /**
   * 接口契约字段 isAsc；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  isAsc: string;
}
