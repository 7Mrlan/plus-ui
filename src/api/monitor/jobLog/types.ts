/**
 * 调度日志返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface JobLogVO extends BaseEntity {
  /**
   * 调度日志主键。
   */
  jobLogId: string | number;
  /**
   * 定时任务名称。
   */
  jobName: string;
  /**
   * 任务分组。
   */
  jobGroup: string;
  /**
   * 任务调用目标字符串。
   */
  invokeTarget: string;
  /**
   * 调度日志消息。
   */
  jobMessage: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 状态展示文本。
   */
  statusDesc?: string;
  /**
   * 异常信息。
   */
  exceptionInfo?: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark?: string;
  /**
   * 后端兼容的扩展参数容器；前端仅透传，不在本层拼装业务含义。
   */
  params?: Record<string, unknown>;
  /**
   * 后端兼容的查询扩展参数容器；前端仅透传。
   */
  queryParam?: Record<string, unknown>;
  /**
   * 后端兼容的表单扩展参数容器；前端仅透传。
   */
  formParam?: Record<string, unknown>;
}
/**
 * 调度日志列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface JobLogQuery extends PageQuery {
  /**
   * 调度日志主键。
   */
  jobLogId?: string | number;
  /**
   * 定时任务名称。
   */
  jobName?: string;
  /**
   * 任务分组。
   */
  jobGroup?: string;
  /**
   * 任务调用目标字符串。
   */
  invokeTarget?: string;
  /**
   * 调度日志消息。
   */
  jobMessage?: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: string;
  /**
   * 状态展示文本。
   */
  statusDesc?: string;
  /**
   * 异常信息。
   */
  exceptionInfo?: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark?: string;
  /**
   * 后端兼容的扩展参数容器；前端仅透传，不在本层拼装业务含义。
   */
  params?: Record<string, unknown>;
  /**
   * 后端兼容的查询扩展参数容器；前端仅透传。
   */
  queryParam?: Record<string, unknown>;
  /**
   * 后端兼容的表单扩展参数容器；前端仅透传。
   */
  formParam?: Record<string, unknown>;
}
