export interface JobVO extends BaseEntity {
  jobId: string | number;
  jobName: string;
  jobGroup: string;
  invokeTarget: string;
  cronExpression: string;
  misfirePolicy: string;
  concurrent: string;
  status: string;
  nextValidTime?: string;
  remark?: string;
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
}

export interface JobQuery extends PageQuery {
  jobName?: string;
  jobGroup?: string;
  status?: string;
}
