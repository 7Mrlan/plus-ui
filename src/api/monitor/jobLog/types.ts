export interface JobLogVO extends BaseEntity {
  jobLogId: string | number;
  jobName: string;
  jobGroup: string;
  invokeTarget: string;
  jobMessage: string;
  status: string;
  exceptionInfo?: string;
}

export interface JobLogQuery extends PageQuery {
  jobName?: string;
  jobGroup?: string;
  status?: string;
  params?: Record<string, unknown>;
}
