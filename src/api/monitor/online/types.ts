/**
 * 在线用户列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface OnlineQuery extends PageQuery {
  /**
   * 登录 IP 地址。
   */
  ipaddr: string;
  /**
   * 用户登录账号。
   */
  userName: string;
}
/**
 * 在线用户返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface OnlineVO extends BaseEntity {
  /**
   * 在线会话 token 标识。
   */
  tokenId: string;
  /**
   * 部门名称。
   */
  deptName: string;
  /**
   * 用户登录账号。
   */
  userName: string;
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
   * 登录时间。
   */
  loginTime: number;
  /**
   * 在线会话的过期时间。
   */
  expireTime: number;
}
