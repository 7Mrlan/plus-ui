/**
 * ServerMetricValue接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export type ServerMetricValue = number | string;
/**
 * CpuInfo接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface CpuInfo {
  /**
   * 接口契约字段 cpuNum；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  cpuNum: number;
  /**
   * 接口契约字段 total；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  total: ServerMetricValue;
  /**
   * 系统监控信息。
   */
  sys: ServerMetricValue;
  /**
   * 接口契约字段 used；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  used: ServerMetricValue;
  /**
   * 接口契约字段 free；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  free: ServerMetricValue;
  /**
   * 接口契约字段 wait；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  wait?: ServerMetricValue;
}
/**
 * MemoryInfo接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface MemoryInfo {
  /**
   * 接口契约字段 total；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  total: ServerMetricValue;
  /**
   * 接口契约字段 used；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  used: ServerMetricValue;
  /**
   * 接口契约字段 free；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  free: ServerMetricValue;
  /**
   * 接口契约字段 usage；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  usage: ServerMetricValue;
}
/**
 * ClrInfo接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface ClrInfo extends MemoryInfo {
  /**
   * 接口契约字段 name；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  name: string;
  /**
   * 接口契约字段 version；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  version: string;
  /**
   * startTime 时间字段，格式以后端返回为准。
   */
  startTime: string;
  /**
   * runTime 时间字段，格式以后端返回为准。
   */
  runTime: string;
  /**
   * 接口契约字段 home；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  home: string;
  /**
   * 接口契约字段 inputArgs；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  inputArgs: string;
  /**
   * 接口契约字段 max；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  max?: ServerMetricValue;
}
/**
 * SysInfo接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface SysInfo {
  /**
   * computerName 名称字段，用于查询、展示或回填。
   */
  computerName: string;
  /**
   * 接口契约字段 computerIp；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  computerIp: string;
  /**
   * osName 名称字段，用于查询、展示或回填。
   */
  osName: string;
  /**
   * 接口契约字段 osArch；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  osArch: string;
  /**
   * 接口契约字段 userDir；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  userDir: string;
}
/**
 * SysFileInfo接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface SysFileInfo {
  /**
   * dirName 名称字段，用于查询、展示或回填。
   */
  dirName: string;
  /**
   * sysTypeName 名称字段，用于查询、展示或回填。
   */
  sysTypeName: string;
  /**
   * typeName 名称字段，用于查询、展示或回填。
   */
  typeName: string;
  /**
   * 接口契约字段 total；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  total: string;
  /**
   * 接口契约字段 free；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  free: string;
  /**
   * 接口契约字段 used；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  used: string;
  /**
   * 接口契约字段 usage；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  usage: number;
}
/**
 * 服务监控返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface ServerVO {
  /**
   * CPU 监控信息。
   */
  cpu?: CpuInfo;
  /**
   * 内存监控信息。
   */
  mem?: MemoryInfo;
  /**
   * 接口契约字段 clr；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  clr?: ClrInfo;
  /**
   * 系统监控信息。
   */
  sys?: SysInfo;
  /**
   * 磁盘分区监控列表。
   */
  sysFiles?: SysFileInfo[];
}
