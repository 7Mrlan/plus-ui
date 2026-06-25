/**
 * 操作日志列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface OperLogQuery extends PageQuery {
  /**
   * 操作请求来源 IP 地址。
   */
  operIp: string;
  /**
   * 业务模块标题。
   */
  title: string;
  /**
   * 操作人员名称。
   */
  operName: string;
  /**
   * 业务操作类型。
   */
  businessType: string;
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
/**
 * 操作日志返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface OperLogVO extends BaseEntity {
  /**
   * 操作日志主键。
   */
  operId: string | number;
  /**
   * 业务模块标题。
   */
  title: string;
  /**
   * 业务操作类型。
   */
  businessType: number;
  /**
   * 业务操作类型集合。
   */
  businessTypes: number[] | undefined;
  /**
   * 请求方法或后端处理方法。
   */
  method: string;
  /**
   * HTTP 请求方法。
   */
  requestMethod: string;
  /**
   * 操作人员类别。
   */
  operatorType: number;
  /**
   * 操作人员名称。
   */
  operName: string;
  /**
   * 部门名称。
   */
  deptName: string;
  /**
   * 操作请求地址。
   */
  operUrl: string;
  /**
   * 操作请求来源 IP 地址。
   */
  operIp: string;
  /**
   * 操作地点。
   */
  operLocation: string;
  /**
   * 操作请求入参快照，用于审计追踪。
   */
  operParam: string;
  /**
   * 响应结果快照。
   */
  jsonResult: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: number;
  /**
   * 接口契约字段 errorMsg；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  errorMsg: string;
  /**
   * 操作时间。
   */
  operTime: string;
  /**
   * 操作耗时，单位以后端返回为准。
   */
  costTime: number;
}
/**
 * 操作日志新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface OperLogForm {
  /**
   * 操作日志主键。
   */
  operId: number | string | undefined;
  /**
   * 业务模块标题。
   */
  title: string;
  /**
   * 业务操作类型。
   */
  businessType: number;
  /**
   * 业务操作类型集合。
   */
  businessTypes: number[] | undefined;
  /**
   * 请求方法或后端处理方法。
   */
  method: string;
  /**
   * HTTP 请求方法。
   */
  requestMethod: string;
  /**
   * 操作人员类别。
   */
  operatorType: number;
  /**
   * 操作人员名称。
   */
  operName: string;
  /**
   * 部门名称。
   */
  deptName: string;
  /**
   * 操作请求地址。
   */
  operUrl: string;
  /**
   * 操作请求来源 IP 地址。
   */
  operIp: string;
  /**
   * 操作地点。
   */
  operLocation: string;
  /**
   * 操作请求入参快照，用于审计追踪。
   */
  operParam: string;
  /**
   * 响应结果快照。
   */
  jsonResult: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: number;
  /**
   * 接口契约字段 errorMsg；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  errorMsg: string;
  /**
   * 操作时间。
   */
  operTime: string;
  /**
   * 操作耗时，单位以后端返回为准。
   */
  costTime: number;
}
