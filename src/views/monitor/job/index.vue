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

      <hyn-table
        v-model:selected-row-keys="selectedJobRowKeys"
        :rows="jobList"
        :columns="jobTableColumns"
        :row-key="getJobRowKey"
        :loading="loading"
        selection
        empty-text="暂无定时任务数据"
        @selection-change="handleSelectionChange"
      >
        <template #jobGroup="{ row }">
          <dict-tag :options="sys_job_group" :value="row.jobGroup" />
        </template>
        <template #status="{ row }">
          <el-switch
            v-model="row.status"
            active-value="0"
            inactive-value="1"
            @change="handleStatusChange(row)"
          ></el-switch>
        </template>
      </hyn-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </el-card>

    <hyn-dialog
      v-model="dialog.visible"
      :title="dialog.title"
      width="760px"
      @confirm="submitForm"
      @cancel="cancel"
      @closed="resetForm"
    >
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
    </hyn-dialog>

    <hyn-dialog v-model="viewDialog.visible" title="任务详细" width="700px" :show-footer="false">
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
    </hyn-dialog>

    <hyn-dialog v-model="logDialog.visible" title="调度日志" width="90%" top="5vh" :show-footer="false">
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
      <hyn-table
        v-model:selected-row-keys="selectedLogRowKeys"
        :rows="jobLogList"
        :columns="jobLogTableColumns"
        :row-key="getJobLogRowKey"
        :loading="logLoading"
        selection
        empty-text="暂无调度日志数据"
        @selection-change="handleLogSelectionChange"
      >
        <template #jobGroup="{ row }">
          <dict-tag :options="sys_job_group" :value="row.jobGroup" />
        </template>
        <template #status="{ row }">
          <dict-tag :options="sys_common_status" :value="row.status" />
        </template>
      </hyn-table>
      <pagination
        v-show="logTotal > 0"
        v-model:page="logQueryParams.pageNum"
        v-model:limit="logQueryParams.pageSize"
        :total="logTotal"
        @pagination="getJobLogList"
      />
    </hyn-dialog>

    <hyn-dialog v-model="logViewDialog.visible" title="调度日志详细" width="700px" :show-footer="false">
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
    </hyn-dialog>
  </div>
</template>

<script setup name="Job" lang="ts">
import { CaretRight, Delete, Edit, Tickets, View } from '@element-plus/icons-vue';
import { addJob, changeJobStatus, delJob, getJob, listJob, runJob, updateJob } from '@/api/monitor/job';
import type { JobForm, JobQuery, JobVO } from '@/api/monitor/job/types';
import { cleanJobLog, delJobLog, listJobLog } from '@/api/monitor/jobLog';
import type { JobLogQuery, JobLogVO } from '@/api/monitor/jobLog/types';
import HynDialog from '@/components/HynDialog/index.vue';
import HynTable from '@/components/HynTable/index.vue';
import type { HynTableColumn, HynTableKey, HynTableSelectionChange } from '@/components/HynTable/types';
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
const {
  ids,
  single,
  multiple,
  handleSelectionChange: handleJobSelectionChange
} = useTableSelection<JobVO>(item => item.jobId);
const selectedJobRowKeys = ref<HynTableKey[]>([]);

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
  handleSelectionChange: handleJobLogSelectionChange
} = useTableSelection<JobLogVO>(item => item.jobLogId);
const selectedLogRowKeys = ref<HynTableKey[]>([]);
const jobTableColumns = computed<HynTableColumn<JobVO>[]>(() => [
  { key: 'jobId', label: '任务编号', prop: 'jobId', width: 100 },
  { key: 'jobName', label: '任务名称', prop: 'jobName', minWidth: 150 },
  { key: 'jobGroup', label: '任务组名', prop: 'jobGroup', width: 120, slot: 'jobGroup' },
  { key: 'invokeTarget', label: '调用目标字符串', prop: 'invokeTarget', minWidth: 220 },
  { key: 'cronExpression', label: 'cron执行表达式', prop: 'cronExpression', minWidth: 160 },
  { key: 'status', label: '状态', prop: 'status', width: 90, slot: 'status' },
  {
    key: 'action',
    label: '操作',
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'edit',
        label: '修改',
        icon: Edit,
        permissions: ['monitor:job:edit'],
        onClick: handleUpdate
      },
      {
        key: 'delete',
        label: '删除',
        icon: Delete,
        type: 'danger',
        permissions: ['monitor:job:remove'],
        onClick: handleDelete
      },
      {
        key: 'run',
        label: '执行一次',
        icon: CaretRight,
        permissions: ['monitor:job:changeStatus'],
        onClick: handleRun
      },
      {
        key: 'view',
        label: '详情',
        icon: View,
        permissions: ['monitor:job:query'],
        onClick: handleView
      },
      {
        key: 'log',
        label: '日志',
        icon: Tickets,
        permissions: ['monitor:job:query'],
        onClick: openJobLog
      }
    ]
  }
]);
const jobLogTableColumns = computed<HynTableColumn<JobLogVO>[]>(() => [
  { key: 'jobLogId', label: '日志编号', prop: 'jobLogId', width: 90 },
  { key: 'jobName', label: '任务名称', prop: 'jobName', minWidth: 150 },
  { key: 'jobGroup', label: '任务组名', prop: 'jobGroup', width: 120, slot: 'jobGroup' },
  { key: 'invokeTarget', label: '调用目标字符串', prop: 'invokeTarget', minWidth: 220 },
  { key: 'jobMessage', label: '日志信息', prop: 'jobMessage', minWidth: 180 },
  { key: 'status', label: '执行状态', prop: 'status', width: 100, slot: 'status' },
  { key: 'createTime', label: '执行时间', prop: 'createTime', type: 'date', width: 180 },
  {
    key: 'action',
    label: '操作',
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'view',
        label: '详细',
        icon: View,
        onClick: handleLogView
      }
    ]
  }
]);

/** 返回定时任务稳定主键，供 HynTable 维护选择状态。 */
const getJobRowKey = (row: JobVO): HynTableKey => row.jobId;

/** 返回调度日志稳定主键，供 HynTable 维护选择状态。 */
const getJobLogRowKey = (row: JobLogVO): HynTableKey => row.jobLogId;

/** 同步定时任务 HynTable 选择结果到批量按钮状态。 */
const handleSelectionChange = (payload: HynTableSelectionChange<JobVO>): void => {
  handleJobSelectionChange(payload.selectedRows);
};

/** 同步调度日志 HynTable 选择结果到批量按钮状态。 */
const handleLogSelectionChange = (payload: HynTableSelectionChange<JobLogVO>): void => {
  handleJobLogSelectionChange(payload.selectedRows);
};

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
