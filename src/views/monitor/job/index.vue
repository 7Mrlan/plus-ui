<template>
  <div class="p-2 app-container monitor-job-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">Search Filters</span>
              <h3>筛选条件</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item label="任务名称" prop="jobName">
            <el-input v-model="queryParams.jobName" placeholder="请输入任务名称" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="任务组名" prop="jobGroup">
            <el-select v-model="queryParams.jobGroup" placeholder="请选择任务组名" clearable>
              <el-option v-for="dict in sys_job_group" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="任务状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="请选择任务状态" clearable>
              <el-option v-for="dict in sys_job_status" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <span class="panel-kicker">Scheduler Jobs</span>
            <h3>定时任务</h3>
            <p>共 {{ total }} 条记录，支持任务维护、启停、立即执行和调度日志查看。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['monitor:job:add']" type="primary" plain icon="Plus" @click="handleAdd">
              新增
            </el-button>
            <el-button
              v-hasPermi="['monitor:job:edit']"
              type="success"
              plain
              icon="Edit"
              :disabled="single"
              @click="handleUpdate()"
            >
              修改
            </el-button>
            <el-button
              v-hasPermi="['monitor:job:remove']"
              type="danger"
              plain
              icon="Delete"
              :disabled="multiple"
              @click="handleDelete()"
            >
              删除
            </el-button>
            <el-button v-hasPermi="['monitor:job:export']" type="warning" plain icon="Download" @click="handleExport">
              导出
            </el-button>
            <el-button v-hasPermi="['monitor:job:query']" type="info" plain icon="Tickets" @click="openJobLog()">
              日志
            </el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>

      <el-table v-loading="loading" border class="data-table" :data="jobList" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="任务编号" width="100" align="center" prop="jobId" />
        <el-table-column label="任务名称" align="center" prop="jobName" :show-overflow-tooltip="true" />
        <el-table-column label="任务组名" align="center" prop="jobGroup">
          <template #default="scope">
            <dict-tag :options="sys_job_group" :value="scope.row.jobGroup" />
          </template>
        </el-table-column>
        <el-table-column label="调用目标字符串" align="center" prop="invokeTarget" :show-overflow-tooltip="true" />
        <el-table-column label="cron执行表达式" align="center" prop="cronExpression" :show-overflow-tooltip="true" />
        <el-table-column label="状态" align="center">
          <template #default="scope">
            <el-switch
              v-model="scope.row.status"
              active-value="0"
              inactive-value="1"
              @change="handleStatusChange(scope.row)"
            ></el-switch>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="220" class-name="small-padding fixed-width">
          <template #default="scope">
            <el-tooltip content="修改" placement="top">
              <el-button
                v-hasPermi="['monitor:job:edit']"
                link
                type="primary"
                icon="Edit"
                @click="handleUpdate(scope.row)"
              />
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button
                v-hasPermi="['monitor:job:remove']"
                link
                type="primary"
                icon="Delete"
                @click="handleDelete(scope.row)"
              />
            </el-tooltip>
            <el-tooltip content="执行一次" placement="top">
              <el-button
                v-hasPermi="['monitor:job:changeStatus']"
                link
                type="primary"
                icon="CaretRight"
                @click="handleRun(scope.row)"
              />
            </el-tooltip>
            <el-tooltip content="详情" placement="top">
              <el-button v-hasPermi="['monitor:job:query']" link type="primary" icon="View" @click="handleView(scope.row)" />
            </el-tooltip>
            <el-tooltip content="日志" placement="top">
              <el-button
                v-hasPermi="['monitor:job:query']"
                link
                type="primary"
                icon="Tickets"
                @click="openJobLog(scope.row)"
              />
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="760px" append-to-body>
      <el-form ref="jobFormRef" :model="form" :rules="rules" label-width="120px" class="dialog-form">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="任务名称" prop="jobName">
              <el-input v-model="form.jobName" placeholder="请输入任务名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="任务分组" prop="jobGroup">
              <el-select v-model="form.jobGroup" placeholder="请选择任务分组">
                <el-option v-for="dict in sys_job_group" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="调用方法" prop="invokeTarget">
              <el-input v-model="form.invokeTarget" placeholder="请输入调用目标字符串" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="cron表达式" prop="cronExpression">
              <el-input v-model="form.cronExpression" placeholder="请输入cron执行表达式" />
            </el-form-item>
          </el-col>
          <el-col v-if="form.jobId !== undefined" :span="24">
            <el-form-item label="状态">
              <el-radio-group v-model="form.status">
                <el-radio v-for="dict in sys_job_status" :key="dict.value" :value="dict.value">
                  {{ dict.label }}
                </el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="执行策略" prop="misfirePolicy">
              <el-radio-group v-model="form.misfirePolicy">
                <el-radio-button value="1">立即执行</el-radio-button>
                <el-radio-button value="2">执行一次</el-radio-button>
                <el-radio-button value="3">放弃执行</el-radio-button>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="是否并发" prop="concurrent">
              <el-radio-group v-model="form.concurrent">
                <el-radio-button value="0">允许</el-radio-button>
                <el-radio-button value="1">禁止</el-radio-button>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="submitForm">确 定</el-button>
          <el-button @click="cancel">取 消</el-button>
        </div>
      </template>
    </el-dialog>

    <el-dialog v-model="viewDialog.visible" title="任务详细" width="700px" append-to-body>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="任务编号">{{ viewForm.jobId }}</el-descriptions-item>
        <el-descriptions-item label="任务名称">{{ viewForm.jobName }}</el-descriptions-item>
        <el-descriptions-item label="任务分组">
          <dict-tag :options="sys_job_group" :value="viewForm.jobGroup" />
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ viewForm.createTime }}</el-descriptions-item>
        <el-descriptions-item label="cron表达式">{{ viewForm.cronExpression }}</el-descriptions-item>
        <el-descriptions-item label="下次执行时间">{{ parseTime(viewForm.nextValidTime) }}</el-descriptions-item>
        <el-descriptions-item label="调用目标方法" :span="2">{{ viewForm.invokeTarget }}</el-descriptions-item>
        <el-descriptions-item label="任务状态">
          <dict-tag :options="sys_job_status" :value="viewForm.status" />
        </el-descriptions-item>
        <el-descriptions-item label="是否并发">{{ viewForm.concurrent === '0' ? '允许' : '禁止' }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>

    <el-dialog v-model="logDialog.visible" title="调度日志" width="90%" top="5vh" append-to-body>
      <el-form ref="logQueryFormRef" :model="logQueryParams" :inline="true" class="query-form">
        <el-form-item label="任务名称" prop="jobName">
          <el-input v-model="logQueryParams.jobName" placeholder="请输入任务名称" clearable @keyup.enter="getJobLogList" />
        </el-form-item>
        <el-form-item label="任务组名" prop="jobGroup">
          <el-select v-model="logQueryParams.jobGroup" placeholder="请选择任务组名" clearable>
            <el-option v-for="dict in sys_job_group" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="执行状态" prop="status">
          <el-select v-model="logQueryParams.status" placeholder="请选择执行状态" clearable>
            <el-option v-for="dict in sys_common_status" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="handleLogQuery">搜索</el-button>
          <el-button icon="Refresh" @click="resetLogQuery">重置</el-button>
        </el-form-item>
      </el-form>
      <div class="toolbar-actions log-toolbar">
        <el-button v-hasPermi="['monitor:job:remove']" type="danger" plain icon="Delete" :disabled="logMultiple" @click="handleLogDelete">
          删除
        </el-button>
        <el-button v-hasPermi="['monitor:job:remove']" type="danger" plain icon="Delete" @click="handleLogClean">
          清空
        </el-button>
        <el-button v-hasPermi="['monitor:job:export']" type="warning" plain icon="Download" @click="handleLogExport">
          导出
        </el-button>
      </div>
      <el-table v-loading="logLoading" border class="data-table" :data="jobLogList" @selection-change="handleLogSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="日志编号" width="90" align="center" prop="jobLogId" />
        <el-table-column label="任务名称" align="center" prop="jobName" :show-overflow-tooltip="true" />
        <el-table-column label="任务组名" align="center" prop="jobGroup">
          <template #default="scope">
            <dict-tag :options="sys_job_group" :value="scope.row.jobGroup" />
          </template>
        </el-table-column>
        <el-table-column label="调用目标字符串" align="center" prop="invokeTarget" :show-overflow-tooltip="true" />
        <el-table-column label="日志信息" align="center" prop="jobMessage" :show-overflow-tooltip="true" />
        <el-table-column label="执行状态" align="center" prop="status">
          <template #default="scope">
            <dict-tag :options="sys_common_status" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="执行时间" align="center" prop="createTime" width="180" />
        <el-table-column label="操作" align="center" width="90" class-name="small-padding fixed-width">
          <template #default="scope">
            <el-tooltip content="详细" placement="top">
              <el-button link type="primary" icon="View" @click="handleLogView(scope.row)" />
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination
        v-show="logTotal > 0"
        v-model:page="logQueryParams.pageNum"
        v-model:limit="logQueryParams.pageSize"
        :total="logTotal"
        @pagination="getJobLogList"
      />
    </el-dialog>

    <el-dialog v-model="logViewDialog.visible" title="调度日志详细" width="700px" append-to-body>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="日志序号">{{ logForm.jobLogId }}</el-descriptions-item>
        <el-descriptions-item label="任务名称">{{ logForm.jobName }}</el-descriptions-item>
        <el-descriptions-item label="任务分组">{{ logForm.jobGroup }}</el-descriptions-item>
        <el-descriptions-item label="执行时间">{{ logForm.createTime }}</el-descriptions-item>
        <el-descriptions-item label="调用方法" :span="2">{{ logForm.invokeTarget }}</el-descriptions-item>
        <el-descriptions-item label="日志信息" :span="2">{{ logForm.jobMessage }}</el-descriptions-item>
        <el-descriptions-item label="执行状态">
          <dict-tag :options="sys_common_status" :value="logForm.status" />
        </el-descriptions-item>
        <el-descriptions-item v-if="logForm.status === '1'" label="异常信息" :span="2">
          {{ logForm.exceptionInfo }}
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup name="Job" lang="ts">
import { addJob, changeJobStatus, delJob, getJob, listJob, runJob, updateJob } from '@/api/monitor/job';
import type { JobForm, JobQuery, JobVO } from '@/api/monitor/job/types';
import { cleanJobLog, delJobLog, listJobLog } from '@/api/monitor/jobLog';
import type { JobLogQuery, JobLogVO } from '@/api/monitor/jobLog/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { download as requestDownload } from '@/utils/request';
import { parseTime } from '@/utils/platform';

const { sys_job_group, sys_job_status, sys_common_status } = toRefs(
  useDict('sys_job_group', 'sys_job_status', 'sys_common_status')
);

const jobList = ref<JobVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const queryFormRef = ref<ElFormInstance>();
const jobFormRef = ref<ElFormInstance>();
const { ids, single, multiple, handleSelectionChange } = useTableSelection<JobVO>(item => item.jobId);

const initFormData: JobForm = {
  jobId: undefined,
  jobName: '',
  jobGroup: '',
  invokeTarget: '',
  cronExpression: '',
  misfirePolicy: '1',
  concurrent: '1',
  status: '0'
};

const data = reactive<PageData<JobForm, JobQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    jobName: '',
    jobGroup: '',
    status: ''
  },
  rules: {
    jobName: [{ required: true, message: '任务名称不能为空', trigger: 'blur' }],
    jobGroup: [{ required: true, message: '任务分组不能为空', trigger: 'change' }],
    invokeTarget: [{ required: true, message: '调用目标字符串不能为空', trigger: 'blur' }],
    cronExpression: [{ required: true, message: 'cron执行表达式不能为空', trigger: 'blur' }]
  }
});
const { form, queryParams, rules } = toRefs(data);
const { dialog, resetForm, openDialog, showDialog, closeDialog } = useFormDialog({
  form,
  formRef: jobFormRef,
  initialFormData: initFormData
});
const { dialog: viewDialog, openDialog: openViewDialog } = useDialogState('任务详细');
const viewForm = ref<Partial<JobVO>>({});

const logDialog = reactive<DialogOption>({
  title: '调度日志',
  visible: false
});
const logViewDialog = reactive<DialogOption>({
  title: '调度日志详细',
  visible: false
});
const logQueryFormRef = ref<ElFormInstance>();
const jobLogList = ref<JobLogVO[]>([]);
const logTotal = ref(0);
const logLoading = ref(false);
const logForm = ref<Partial<JobLogVO>>({});
const logQueryParams = ref<JobLogQuery>({
  pageNum: 1,
  pageSize: 10,
  jobName: '',
  jobGroup: '',
  status: ''
});
const {
  ids: logIds,
  multiple: logMultiple,
  handleSelectionChange: handleLogSelectionChange
} = useTableSelection<JobLogVO>(item => item.jobLogId);

const getList = async () => {
  await withLoading(async () => {
    const res = await listJob(queryParams.value);
    jobList.value = res.data?.rows;
    total.value = res.data?.total;
  });
};

const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  afterReset: () => {
    handleQuery();
  }
});

const cancel = () => {
  closeDialog();
  resetForm();
};

const handleAdd = () => {
  openDialog('添加任务');
};

const handleUpdate = async (row?: Partial<JobVO>) => {
  resetForm();
  const jobId = row?.jobId || ids.value[0];
  const res = await getJob(jobId);
  Object.assign(form.value, res.data);
  showDialog('修改任务');
};

const submitForm = () => {
  jobFormRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      form.value.jobId ? await updateJob(form.value) : await addJob(form.value);
      modal.msgSuccess('操作成功');
      closeDialog();
      await getList();
    }
  });
};

const handleDelete = async (row?: Partial<JobVO>) => {
  const jobIds = row?.jobId || ids.value;
  await modal.confirm('是否确认删除定时任务编号为"' + jobIds + '"的数据项？');
  await delJob(jobIds);
  await getList();
  modal.msgSuccess('删除成功');
};

const handleStatusChange = async (row: Partial<JobVO>) => {
  const text = row.status === '0' ? '启用' : '停用';
  try {
    await modal.confirm('确认要"' + text + '""' + row.jobName + '"任务吗？');
    await changeJobStatus(row.jobId, row.status);
    modal.msgSuccess(text + '成功');
  } catch {
    row.status = row.status === '0' ? '1' : '0';
  }
};

const handleRun = async (row: Partial<JobVO>) => {
  await modal.confirm('确认要立即执行一次"' + row.jobName + '"任务吗？');
  await runJob(row.jobId, row.jobGroup);
  modal.msgSuccess('执行成功');
};

const handleView = async (row: Partial<JobVO>) => {
  const res = await getJob(row.jobId);
  viewForm.value = res.data;
  openViewDialog();
};

const handleExport = () => {
  requestDownload(
    'monitor/job/export',
    {
      ...queryParams.value
    },
    `job_${new Date().getTime()}.xlsx`
  );
};

const getJobLogList = async () => {
  logLoading.value = true;
  try {
    const res = await listJobLog(logQueryParams.value);
    jobLogList.value = res.data?.rows;
    logTotal.value = res.data?.total;
  } finally {
    logLoading.value = false;
  }
};

const openJobLog = async (row?: Partial<JobVO>) => {
  logQueryParams.value.pageNum = 1;
  logQueryParams.value.jobName = row?.jobName ?? '';
  logQueryParams.value.jobGroup = row?.jobGroup ?? '';
  logQueryParams.value.status = '';
  logDialog.visible = true;
  await getJobLogList();
};

const handleLogQuery = () => {
  logQueryParams.value.pageNum = 1;
  getJobLogList();
};

const resetLogQuery = () => {
  logQueryFormRef.value?.resetFields();
  handleLogQuery();
};

const handleLogView = (row: unknown) => {
  logForm.value = row as JobLogVO;
  logViewDialog.visible = true;
};

const handleLogDelete = async () => {
  await modal.confirm('是否确认删除调度日志编号为"' + logIds.value + '"的数据项？');
  await delJobLog(logIds.value);
  await getJobLogList();
  modal.msgSuccess('删除成功');
};

const handleLogClean = async () => {
  await modal.confirm('是否确认清空所有调度日志数据项？');
  await cleanJobLog();
  await getJobLogList();
  modal.msgSuccess('清空成功');
};

const handleLogExport = () => {
  requestDownload(
    'monitor/jobLog/export',
    {
      ...logQueryParams.value
    },
    `job_log_${new Date().getTime()}.xlsx`
  );
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.log-toolbar {
  margin-bottom: 12px;
}
</style>
