/**
 * 定时任务返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface JobVO extends BaseEntity {
  /**
   * 定时任务主键。
   */
  jobId: string | number;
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
   * Quartz Cron 调度表达式，用于定义任务触发周期。
   */
  cronExpression: string;
  /**
   * 计划错过执行策略，取值以后端调度契约为准。
   */
  misfirePolicy: string;
  /**
   * 计划错过执行策略展示文本。
   */
  misfirePolicyDesc?: string;
  /**
   * 是否允许并发执行，取值以后端调度契约为准。
   */
  concurrent: string;
  /**
   * 并发执行策略展示文本。
   */
  concurrentDesc?: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 状态展示文本。
   */
  statusDesc?: string;
  /**
   * 下一次有效执行时间。
   */
  nextValidTime?: string;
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
 * 定时任务新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface JobForm {
  /**
   * 定时任务主键。
   */
  jobId?: string | number;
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
   * Quartz Cron 调度表达式，用于定义任务触发周期。
   */
  cronExpression: string;
  /**
   * 计划错过执行策略，取值以后端调度契约为准。
   */
  misfirePolicy: string;
  /**
   * 是否允许并发执行，取值以后端调度契约为准。
   */
  concurrent: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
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
 * 定时任务列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface JobQuery extends PageQuery {
  /**
   * 定时任务主键。
   */
  jobId?: string | number;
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
   * Quartz Cron 调度表达式，用于定义任务触发周期。
   */
  cronExpression?: string;
  /**
   * 计划错过执行策略，取值以后端调度契约为准。
   */
  misfirePolicy?: string;
  /**
   * 计划错过执行策略展示文本。
   */
  misfirePolicyDesc?: string;
  /**
   * 是否允许并发执行，取值以后端调度契约为准。
   */
  concurrent?: string;
  /**
   * 并发执行策略展示文本。
   */
  concurrentDesc?: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: string;
  /**
   * 状态展示文本。
   */
  statusDesc?: string;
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
