<template>
  <div class="p-2 app-container monitor-job-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">{{ t('app.monitorJob.searchKicker') }}</span>
              <h3>{{ t('app.monitorJob.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.monitorJob.field.jobName')" prop="jobName">
            <el-input
              v-model="queryParams.jobName"
              :placeholder="t('app.monitorJob.placeholder.jobName')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.monitorJob.field.jobGroupName')" prop="jobGroup">
            <el-select v-model="queryParams.jobGroup" :placeholder="t('app.monitorJob.placeholder.jobGroupName')" clearable>
              <el-option v-for="dict in sys_job_group" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item :label="t('app.monitorJob.field.jobStatus')" prop="status">
            <el-select v-model="queryParams.status" :placeholder="t('app.monitorJob.placeholder.jobStatus')" clearable>
              <el-option v-for="dict in sys_job_status" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">{{ t('app.common.search') }}</el-button>
            <el-button icon="Refresh" @click="resetQuery">{{ t('app.common.reset') }}</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <span class="panel-kicker">{{ t('app.monitorJob.listKicker') }}</span>
            <h3>{{ t('app.monitorJob.listTitle') }}</h3>
            <p>{{ t('app.monitorJob.listSummary', { total }) }}</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['monitor:job:add']" type="primary" plain icon="Plus" @click="handleAdd">
              {{ t('app.common.add') }}
            </el-button>
            <el-button
              v-hasPermi="['monitor:job:edit']"
              type="success"
              plain
              icon="Edit"
              :disabled="single"
              @click="handleUpdate()"
            >
              {{ t('app.common.edit') }}
            </el-button>
            <el-button
              v-hasPermi="['monitor:job:remove']"
              type="danger"
              plain
              icon="Delete"
              :disabled="multiple"
              @click="handleDelete()"
            >
              {{ t('app.common.delete') }}
            </el-button>
            <el-button v-hasPermi="['monitor:job:export']" type="warning" plain icon="Download" @click="handleExport">
              {{ t('app.common.export') }}
            </el-button>
            <el-button v-hasPermi="['monitor:job:query']" type="info" plain icon="Tickets" @click="openJobLog()">
              {{ t('app.monitorJob.action.log') }}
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
        :empty-text="t('app.monitorJob.emptyText')"
        @selection-change="handleSelectionChange"
      >
        <template #jobGroup="{ row }">
          <dict-tag :options="sys_job_group" :value="row.jobGroup" />
        </template>
        <template #status="{ row }">
          <el-switch
            v-hasPermi="['monitor:job:changeStatus']"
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
      ref="jobDialogRef"
      v-model="dialog.visible"
      :title="t(jobDialogTitleKey)"
      width="760px"
      :model="form"
      :fields="jobFormFields"
      :rules="rules"
      label-width="120px"
      :form-loading="dialogLoading"
      :confirm-loading="dialogLoading"
      @submit="submitForm"
      @cancel="cancel"
      @closed="resetForm"
    />

    <hyn-dialog v-model="viewDialog.visible" :title="t('app.monitorJob.detailTitle')" width="700px" :show-footer="false">
      <el-descriptions :column="2" border>
        <el-descriptions-item :label="t('app.monitorJob.field.jobId')">{{ viewForm.jobId }}</el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.jobName')">{{ viewForm.jobName }}</el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.jobGroup')">
          <dict-tag :options="sys_job_group" :value="viewForm.jobGroup" />
        </el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.createTime')">{{ viewForm.createTime }}</el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.cronExpression')">{{ viewForm.cronExpression }}</el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.nextValidTime')">{{ parseTime(viewForm.nextValidTime) }}</el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.invokeTarget')" :span="2">{{ viewForm.invokeTarget }}</el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.jobStatus')">
          <dict-tag :options="sys_job_status" :value="viewForm.status" />
        </el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.concurrent')">
          {{ viewForm.concurrent === '0' ? t('app.monitorJob.concurrent.allow') : t('app.monitorJob.concurrent.forbid') }}
        </el-descriptions-item>
      </el-descriptions>
    </hyn-dialog>

    <hyn-table-dialog
      v-model="logDialog.visible"
      :title="t('app.monitorJob.logTitle')"
      width="min(1240px, calc(100vw - 48px))"
      :loading="logLoading"
      :total="logTotal"
      :selected-count="selectedLogRowKeys.length"
    >
      <template #filters>
        <el-form ref="logQueryFormRef" :model="logQueryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.monitorJob.field.jobName')" prop="jobName">
            <el-input
              v-model="logQueryParams.jobName"
              :placeholder="t('app.monitorJob.placeholder.jobName')"
              clearable
              @keyup.enter="handleLogQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.monitorJob.field.jobGroupName')" prop="jobGroup">
            <el-select v-model="logQueryParams.jobGroup" :placeholder="t('app.monitorJob.placeholder.jobGroupName')" clearable>
              <el-option v-for="dict in sys_job_group" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item :label="t('app.monitorJob.field.executionStatus')" prop="status">
            <el-select v-model="logQueryParams.status" :placeholder="t('app.monitorJob.placeholder.executionStatus')" clearable>
              <el-option v-for="dict in sys_common_status" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleLogQuery">{{ t('app.common.search') }}</el-button>
            <el-button icon="Refresh" @click="resetLogQuery">{{ t('app.common.reset') }}</el-button>
          </el-form-item>
        </el-form>
      </template>

      <template #actions>
        <el-button
          v-hasPermi="['monitor:job:remove']"
          type="danger"
          plain
          icon="Delete"
          :disabled="logMultiple"
          @click="handleLogDelete"
        >
          {{ t('app.common.delete') }}
        </el-button>
        <el-button v-hasPermi="['monitor:job:remove']" type="danger" plain icon="Delete" @click="handleLogClean">
          {{ t('app.common.clear') }}
        </el-button>
        <el-button v-hasPermi="['monitor:job:export']" type="warning" plain icon="Download" @click="handleLogExport">
          {{ t('app.common.export') }}
        </el-button>
      </template>

      <template #table>
        <hyn-table
          v-model:selected-row-keys="selectedLogRowKeys"
          :rows="jobLogList"
          :columns="jobLogTableColumns"
          :row-key="getJobLogRowKey"
          :loading="logLoading"
          selection
          :empty-text="t('app.monitorJob.logEmptyText')"
        >
          <template #jobGroup="{ row }">
            <dict-tag :options="sys_job_group" :value="row.jobGroup" />
          </template>
          <template #status="{ row }">
            <dict-tag :options="sys_common_status" :value="row.status" />
          </template>
        </hyn-table>
      </template>

      <template #pagination>
        <pagination
          v-show="logTotal > 0"
          v-model:page="logQueryParams.pageNum"
          v-model:limit="logQueryParams.pageSize"
          :total="logTotal"
          @pagination="getJobLogList"
        />
      </template>
    </hyn-table-dialog>

    <hyn-dialog v-model="logViewDialog.visible" :title="t('app.monitorJob.logDetailTitle')" width="700px" :show-footer="false">
      <el-descriptions :column="2" border>
        <el-descriptions-item :label="t('app.monitorJob.field.jobLogId')">{{ logForm.jobLogId }}</el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.jobName')">{{ logForm.jobName }}</el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.jobGroup')">{{ logForm.jobGroup }}</el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.executionTime')">{{ logForm.createTime }}</el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.invokeMethod')" :span="2">{{ logForm.invokeTarget }}</el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.jobMessage')" :span="2">{{ logForm.jobMessage }}</el-descriptions-item>
        <el-descriptions-item :label="t('app.monitorJob.field.executionStatus')">
          <dict-tag :options="sys_common_status" :value="logForm.status" />
        </el-descriptions-item>
        <el-descriptions-item v-if="logForm.status === '1'" :label="t('app.monitorJob.field.exceptionInfo')" :span="2">
          {{ logForm.exceptionInfo }}
        </el-descriptions-item>
      </el-descriptions>
    </hyn-dialog>
  </div>
</template>

<script setup name="Job" lang="ts">
import { CaretRight, Delete, Edit, Tickets, View } from '@element-plus/icons-vue';
import type { FormRules } from 'element-plus';
import type { JobForm, JobQuery, JobVO } from '@/api/monitor/job/types';
import type { JobLogQuery, JobLogVO } from '@/api/monitor/jobLog/types';
import type {
  HynDialogExpose,
  HynDialogField,
  HynDialogOption,
  HynTableColumn,
  HynTableKey,
  HynTableSelectionChange
} from '@/components/Hyn/types';
import { addJob, changeJobStatus, delJob, getJob, listJob, runJob, updateJob } from '@/api/monitor/job';
import { cleanJobLog, delJobLog, getJobLog, listJobLog } from '@/api/monitor/jobLog';
import { useLoading } from '@/hooks/async/useLoading';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { parseTime } from '@/utils/platform';
import { download as requestDownload } from '@/utils/request';

const { sys_job_group, sys_job_status, sys_common_status } = toRefs(
  useDict('sys_job_group', 'sys_job_status', 'sys_common_status')
);
const { t } = useAppI18n();

const jobList = ref<JobVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const queryFormRef = ref<ElFormInstance>();
const jobDialogRef = ref<HynDialogExpose>();
const {
  ids,
  single,
  multiple,
  handleSelectionChange: handleJobSelectionChange
} = useTableSelection<JobVO>(item => item.jobId);
const selectedJobRowKeys = ref<HynTableKey[]>([]);
const enabledJobStatus = '0';
const jobDialogTitleKey = ref('app.monitorJob.form.addTitle');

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
  rules: {}
});
const { form, queryParams } = toRefs(data);
const { dialog, dialogLoading, resetForm, openDialog, showDialog, closeDialog, withDialogLoading } = useFormDialog({
  form,
  formRef: jobDialogRef,
  initialFormData: initFormData
});
const rules = computed<FormRules>(() => ({
  jobName: [{ required: true, message: t('app.monitorJob.rule.jobName'), trigger: 'blur' }],
  jobGroup: [{ required: true, message: t('app.monitorJob.rule.jobGroup'), trigger: 'change' }],
  invokeTarget: [{ required: true, message: t('app.monitorJob.rule.invokeTarget'), trigger: 'blur' }],
  cronExpression: [{ required: true, message: t('app.monitorJob.rule.cronExpression'), trigger: 'blur' }]
}));
const misfirePolicyOptions = computed<HynDialogOption[]>(() => [
  { label: t('app.monitorJob.misfirePolicy.immediate'), value: '1' },
  { label: t('app.monitorJob.misfirePolicy.once'), value: '2' },
  { label: t('app.monitorJob.misfirePolicy.abandon'), value: '3' }
]);
const concurrentOptions = computed<HynDialogOption[]>(() => [
  { label: t('app.monitorJob.concurrent.allow'), value: '0' },
  { label: t('app.monitorJob.concurrent.forbid'), value: '1' }
]);
const jobFormFields = computed<HynDialogField<JobForm>[]>(() => [
  {
    key: 'jobName',
    label: t('app.monitorJob.field.jobName'),
    prop: 'jobName',
    type: 'input',
    placeholder: t('app.monitorJob.placeholder.jobName')
  },
  {
    key: 'jobGroup',
    label: t('app.monitorJob.field.jobGroup'),
    prop: 'jobGroup',
    type: 'select',
    options: sys_job_group.value,
    placeholder: t('app.monitorJob.placeholder.jobGroup')
  },
  {
    key: 'invokeTarget',
    label: t('app.monitorJob.field.invokeMethod'),
    prop: 'invokeTarget',
    type: 'input',
    span: 'full',
    placeholder: t('app.monitorJob.placeholder.invokeTarget')
  },
  {
    key: 'cronExpression',
    label: t('app.monitorJob.field.cronExpression'),
    prop: 'cronExpression',
    type: 'cron',
    span: 'full',
    contentLayout: 'inline'
  },
  {
    key: 'status',
    label: t('app.common.status'),
    prop: 'status',
    type: 'radio',
    span: 'full',
    options: sys_job_status.value,
    visible: model => model.jobId !== undefined
  },
  {
    key: 'misfirePolicy',
    label: t('app.monitorJob.field.misfirePolicy'),
    prop: 'misfirePolicy',
    type: 'radio',
    span: 'full',
    contentLayout: 'inline',
    options: misfirePolicyOptions.value
  },
  {
    key: 'concurrent',
    label: t('app.monitorJob.field.concurrent'),
    prop: 'concurrent',
    type: 'radio',
    span: 'full',
    contentLayout: 'inline',
    options: concurrentOptions.value
  }
]);
const { dialog: viewDialog, openDialog: openViewDialog } = useDialogState();
const viewForm = ref<Partial<JobVO>>({});

const logDialog = reactive<DialogOption>({
  title: '',
  visible: false
});
const logViewDialog = reactive<DialogOption>({
  title: '',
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
const selectedLogRowKeys = ref<HynTableKey[]>([]);
const logIds = computed<HynTableKey[]>(() => selectedLogRowKeys.value);
const logMultiple = computed<boolean>(() => selectedLogRowKeys.value.length === 0);
const jobTableColumns = computed<HynTableColumn<JobVO>[]>(() => [
  { key: 'jobId', label: t('app.monitorJob.field.jobId'), prop: 'jobId', width: 100 },
  { key: 'jobName', label: t('app.monitorJob.field.jobName'), prop: 'jobName', minWidth: 150 },
  { key: 'jobGroup', label: t('app.monitorJob.field.jobGroupName'), prop: 'jobGroup', width: 120, slot: 'jobGroup' },
  { key: 'invokeTarget', label: t('app.monitorJob.field.invokeTarget'), prop: 'invokeTarget', minWidth: 220 },
  { key: 'cronExpression', label: t('app.monitorJob.field.cronExecuteExpression'), prop: 'cronExpression', minWidth: 160 },
  { key: 'status', label: t('app.common.status'), prop: 'status', width: 90, slot: 'status' },
  {
    key: 'action',
    label: t('app.common.action'),
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'edit',
        label: t('app.common.edit'),
        icon: Edit,
        permissions: ['monitor:job:edit'],
        onClick: handleUpdate
      },
      {
        key: 'delete',
        label: t('app.common.delete'),
        icon: Delete,
        type: 'danger',
        permissions: ['monitor:job:remove'],
        onClick: handleDelete
      },
      {
        key: 'run',
        label: t('app.monitorJob.action.runOnce'),
        icon: CaretRight,
        permissions: ['monitor:job:changeStatus'],
        onClick: handleRun
      },
      {
        key: 'view',
        label: t('app.common.detail'),
        icon: View,
        permissions: ['monitor:job:query'],
        onClick: handleView
      },
      {
        key: 'log',
        label: t('app.monitorJob.action.log'),
        icon: Tickets,
        permissions: ['monitor:job:query'],
        onClick: openJobLog
      }
    ]
  }
]);
const jobLogTableColumns = computed<HynTableColumn<JobLogVO>[]>(() => [
  { key: 'jobLogId', label: t('app.monitorJob.field.jobLogId'), prop: 'jobLogId', width: 90 },
  { key: 'jobName', label: t('app.monitorJob.field.jobName'), prop: 'jobName', minWidth: 150 },
  { key: 'jobGroup', label: t('app.monitorJob.field.jobGroupName'), prop: 'jobGroup', width: 120, slot: 'jobGroup' },
  { key: 'invokeTarget', label: t('app.monitorJob.field.invokeTarget'), prop: 'invokeTarget', minWidth: 220 },
  { key: 'jobMessage', label: t('app.monitorJob.field.jobMessage'), prop: 'jobMessage', minWidth: 180 },
  { key: 'status', label: t('app.monitorJob.field.executionStatus'), prop: 'status', width: 100, slot: 'status' },
  { key: 'createTime', label: t('app.monitorJob.field.executionTime'), prop: 'createTime', type: 'date', width: 180 },
  {
    key: 'action',
    label: t('app.common.action'),
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'view',
        label: t('app.common.detail'),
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

/** 判断任务是否处于启用状态，启用中的任务不允许进入编辑弹窗。 */
const isEnabledJob = (row: Partial<JobVO> | undefined): boolean => row?.status === enabledJobStatus;

/** 获取当前工具栏修改按钮对应的单选任务行，用于在请求详情前拦截启用状态。 */
const getSelectedJobRow = (): JobVO | undefined => {
  const selectedJobId = ids.value[0];
  return jobList.value.find(item => String(item.jobId) === String(selectedJobId));
};

/** 用轻量提示告知用户先停用任务，不打开编辑弹窗打断当前列表视线。 */
const showEnabledJobEditBlockedMessage = (): void => {
  modal.msgWarning(t('app.monitorJob.enabledEditBlocked'));
};


/** 保存任务前校验 Cron 表达式，并把规范化后的表达式写回表单。 */
const validateCronExpressionBeforeSubmit = async (): Promise<boolean> => {
  const { getQuartzCronSummary } = await import('@/components/Hyn/cron');
  const summary = getQuartzCronSummary(form.value.cronExpression);
  if (!summary.valid) {
    modal.msgError(t('app.monitorJob.cronInvalid'));
    jobDialogRef.value?.scrollToField('cronExpression');
    return false;
  }
  form.value.cronExpression = summary.expression;
  return true;
};

const getList = async () => {
  await withLoading(async () => {
    const res = await listJob(queryParams.value);
    jobList.value = res.data.rows;
    total.value = res.data.total;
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
  jobDialogTitleKey.value = 'app.monitorJob.form.addTitle';
  openDialog();
};

const handleUpdate = async (row?: Partial<JobVO>) => {
  const targetRow = row ?? getSelectedJobRow();
  if (isEnabledJob(targetRow)) {
    showEnabledJobEditBlockedMessage();
    return;
  }
  const jobId = targetRow?.jobId ?? ids.value[0];
  const res = await getJob(jobId);
  if (isEnabledJob(res.data)) {
    showEnabledJobEditBlockedMessage();
    return;
  }
  resetForm();
  Object.assign(form.value, res.data);
  jobDialogTitleKey.value = 'app.monitorJob.form.editTitle';
  showDialog();
};

const submitForm = async () => {
  if (!(await validateCronExpressionBeforeSubmit())) {
    return;
  }
  await withDialogLoading(async () => {
    form.value.jobId ? await updateJob(form.value) : await addJob(form.value);
  });
  modal.msgSuccess(t('app.common.success'));
  closeDialog();
  await getList();
};

const handleDelete = async (row?: Partial<JobVO>) => {
  const jobIds = row?.jobId || ids.value;
  await modal.confirm(t('app.monitorJob.deleteConfirm', { ids: String(jobIds) }));
  await delJob(jobIds);
  await getList();
  modal.msgSuccess(t('app.common.deleteSuccess'));
};

const handleStatusChange = async (row: Partial<JobVO>) => {
  const action = row.status === '0' ? t('app.monitorJob.action.enable') : t('app.monitorJob.action.disable');
  try {
    await modal.confirm(t('app.monitorJob.statusConfirm', { action, name: String(row.jobName ?? '') }));
    await changeJobStatus(row.jobId, row.status);
    modal.msgSuccess(t('app.monitorJob.statusSuccess', { action }));
  } catch {
    row.status = row.status === '0' ? '1' : '0';
  }
};

const handleRun = async (row: Partial<JobVO>) => {
  await modal.confirm(t('app.monitorJob.runConfirm', { name: String(row.jobName ?? '') }));
  await runJob(row.jobId, row.jobGroup);
  modal.msgSuccess(t('app.monitorJob.runSuccess'));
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
    jobLogList.value = res.data.rows;
    logTotal.value = res.data.total;
  } finally {
    logLoading.value = false;
  }
};

const openJobLog = async (row?: Partial<JobVO>) => {
  logQueryParams.value.pageNum = 1;
  logQueryParams.value.jobName = row?.jobName ?? '';
  logQueryParams.value.jobGroup = row?.jobGroup ?? '';
  logQueryParams.value.status = '';
  clearLogSelection();
  logDialog.visible = true;
  await getJobLogList();
};

const handleLogQuery = () => {
  logQueryParams.value.pageNum = 1;
  clearLogSelection();
  getJobLogList();
};

const resetLogQuery = () => {
  logQueryFormRef.value?.resetFields();
  handleLogQuery();
};

const handleLogView = async (row: JobLogVO) => {
  const res = await getJobLog(row.jobLogId);
  if (!res.data) {
    modal.msgError(t('app.monitorJob.logDetailMissing'));
    return;
  }
  logForm.value = res.data;
  logViewDialog.visible = true;
};

const handleLogDelete = async () => {
  await modal.confirm(t('app.monitorJob.logDeleteConfirm', { ids: String(logIds.value) }));
  await delJobLog(logIds.value);
  clearLogSelection();
  await getJobLogList();
  modal.msgSuccess(t('app.common.deleteSuccess'));
};

const handleLogClean = async () => {
  await modal.confirm(t('app.monitorJob.logCleanConfirm'));
  await cleanJobLog();
  clearLogSelection();
  await getJobLogList();
  modal.msgSuccess(t('app.monitorJob.logCleanSuccess'));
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

/** 清理调度日志弹窗内的受控选中主键，避免搜索或删除后复用旧选择。 */
const clearLogSelection = (): void => {
  selectedLogRowKeys.value = [];
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

</style>
