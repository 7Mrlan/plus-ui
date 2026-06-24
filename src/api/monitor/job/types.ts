export interface JobVO extends BaseEntity {
  jobId: string | number;
  jobName: string;
  jobGroup: string;
  invokeTarget: string;
  cronExpression: string;
  misfirePolicy: string;
  misfirePolicyDesc?: string;
  concurrent: string;
  concurrentDesc?: string;
  status: string;
  statusDesc?: string;
  nextValidTime?: string;
  remark?: string;
  params?: Record<string, unknown>;
  queryParam?: Record<string, unknown>;
  formParam?: Record<string, unknown>;
}

export interface JobForm {
  jobId?: string | number;
  jobName: string;
  jobGroup: string;
  invokeTarget: string;
  cronExpression: string;
  misfirePolicy: string;
  concurrent: string;
  status: string;
  remark?: string;
  params?: Record<string, unknown>;
  queryParam?: Record<string, unknown>;
  formParam?: Record<string, unknown>;
}

export interface JobQuery extends PageQuery {
  jobId?: string | number;
  jobName?: string;
  jobGroup?: string;
  invokeTarget?: string;
  cronExpression?: string;
  misfirePolicy?: string;
  misfirePolicyDesc?: string;
  concurrent?: string;
  concurrentDesc?: string;
  status?: string;
  statusDesc?: string;
  remark?: string;
  params?: Record<string, unknown>;
  queryParam?: Record<string, unknown>;
  formParam?: Record<string, unknown>;
}
