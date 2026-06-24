export interface JobLogVO extends BaseEntity {
  jobLogId: string | number;
  jobName: string;
  jobGroup: string;
  invokeTarget: string;
  jobMessage: string;
  status: string;
  statusDesc?: string;
  exceptionInfo?: string;
  remark?: string;
  params?: Record<string, unknown>;
  queryParam?: Record<string, unknown>;
  formParam?: Record<string, unknown>;
}

export interface JobLogQuery extends PageQuery {
  jobLogId?: string | number;
  jobName?: string;
  jobGroup?: string;
  invokeTarget?: string;
  jobMessage?: string;
  status?: string;
  statusDesc?: string;
  exceptionInfo?: string;
  remark?: string;
  params?: Record<string, unknown>;
  queryParam?: Record<string, unknown>;
  formParam?: Record<string, unknown>;
}
