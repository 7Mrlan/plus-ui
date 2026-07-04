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

// 定时任务列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const jobList = ref<JobVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();
const jobDialogRef = ref<HynDialogExpose>();
const {
  ids,
  single,
  multiple,
  handleSelectionChange: handleJobSelectionChange
} = useTableSelection<JobVO>(item => item.jobId);
/** 任务列表受控选中主键，和 HynTable row-key 对齐后用于批量删除和工具栏禁用态。 */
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

// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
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
// 定时任务规则保护调用目标、Cron 表达式和执行策略，错误配置会直接影响调度行为。
const rules = computed<FormRules>(() => ({
  jobName: [{ required: true, message: t('app.monitorJob.rule.jobName'), trigger: 'blur' }],
  jobGroup: [{ required: true, message: t('app.monitorJob.rule.jobGroup'), trigger: 'change' }],
  invokeTarget: [{ required: true, message: t('app.monitorJob.rule.invokeTarget'), trigger: 'blur' }],
  cronExpression: [{ required: true, message: t('app.monitorJob.rule.cronExpression'), trigger: 'blur' }]
}));
// 错过执行策略选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const misfirePolicyOptions = computed<HynDialogOption[]>(() => [
  { label: t('app.monitorJob.misfirePolicy.immediate'), value: '1' },
  { label: t('app.monitorJob.misfirePolicy.once'), value: '2' },
  { label: t('app.monitorJob.misfirePolicy.abandon'), value: '3' }
]);
// 并发执行选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const concurrentOptions = computed<HynDialogOption[]>(() => [
  { label: t('app.monitorJob.concurrent.allow'), value: '0' },
  { label: t('app.monitorJob.concurrent.forbid'), value: '1' }
]);
// 定时任务表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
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
/** 任务详情弹窗只展示后端返回快照，不复用编辑表单，避免详情态误写入保存 payload。 */
const viewForm = ref<Partial<JobVO>>({});

// 日志弹窗状态独立于主列表查询，避免打开详情或日志时污染当前筛选条件。
const logDialog = reactive<DialogOption>({
  title: '',
  visible: false
});
// 日志详情弹窗只展示单条执行结果，和日志列表弹窗分开避免覆盖分页状态。
const logViewDialog = reactive<DialogOption>({
  title: '',
  visible: false
});
// 日志查询表单实例只服务任务日志弹窗，不能和主任务列表查询表单混用。
const logQueryFormRef = ref<ElFormInstance>();
// 任务日志列表是日志弹窗的数据快照，独立分页避免主任务列表刷新时丢失日志上下文。
const jobLogList = ref<JobLogVO[]>([]);
const logTotal = ref(0);
const logLoading = ref(false);
/** 日志详情弹窗数据快照，独立于日志列表查询条件。 */
const logForm = ref<Partial<JobLogVO>>({});
const logQueryParams = ref<JobLogQuery>({
  pageNum: 1,
  pageSize: 10,
  jobName: '',
  jobGroup: '',
  status: ''
});
/** 调度日志受控选中主键，只在日志弹窗内用于批量删除。 */
const selectedLogRowKeys = ref<HynTableKey[]>([]);
const logIds = computed<HynTableKey[]>(() => selectedLogRowKeys.value);
const logMultiple = computed<boolean>(() => selectedLogRowKeys.value.length === 0);
// 定时任务表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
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
// 任务日志列协议独立于任务列表，便于展示执行结果和异常信息而不影响任务配置列。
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

/** 按当前查询条件加载定时任务列表，并同步分页总数和表格 loading。 */
const getList = async () => {
  await withLoading(async () => {
    const res = await listJob(queryParams.value);
    jobList.value = res.data.rows;
    total.value = res.data.total;
  });
};

/** 搜索任务时回到第一页，避免沿用旧页码导致新条件下列表为空。 */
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

/** 打开新增任务弹窗，使用初始表单数据而不是当前详情快照。 */
const handleAdd = () => {
  jobDialogTitleKey.value = 'app.monitorJob.form.addTitle';
  openDialog();
};

/** 打开编辑任务弹窗；启用中的任务必须先停用，防止修改正在调度的任务。 */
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

/** 保存任务前先校验 Cron 表达式，成功后按 jobId 决定新增或更新。 */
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

/** 删除单个或批量任务；必须确认后再调用后端删除接口。 */
const handleDelete = async (row?: Partial<JobVO>) => {
  const jobIds = row?.jobId || ids.value;
  await modal.confirm(t('app.monitorJob.deleteConfirm', { ids: String(jobIds) }));
  await delJob(jobIds);
  await getList();
  modal.msgSuccess(t('app.common.deleteSuccess'));
};

/** 切换任务启停状态；后端或用户取消时回滚 switch 当前值。 */
const handleStatusChange = async (row: Partial<JobVO>) => {
  const action = row.status === '0' ? t('app.monitorJob.action.enable') : t('app.monitorJob.action.disable');
  try {
    await modal.confirm(t('app.monitorJob.statusConfirm', { action, name: String(row.jobName ?? '') }));
    await changeJobStatus(row.jobId, row.status);
    modal.msgSuccess(t('app.monitorJob.statusSuccess', { action }));
  } catch {
    // switch 已经先改了 v-model，取消确认或接口失败时必须恢复到原状态。
    row.status = row.status === '0' ? '1' : '0';
  }
};

/** 手动执行一次任务，和启停状态分离，执行前要求用户确认目标任务。 */
const handleRun = async (row: Partial<JobVO>) => {
  await modal.confirm(t('app.monitorJob.runConfirm', { name: String(row.jobName ?? '') }));
  await runJob(row.jobId, row.jobGroup);
  modal.msgSuccess(t('app.monitorJob.runSuccess'));
};

/** 拉取任务详情并打开只读弹窗，不污染编辑表单。 */
const handleView = async (row: Partial<JobVO>) => {
  const res = await getJob(row.jobId);
  viewForm.value = res.data;
  openViewDialog();
};

/** 按当前任务筛选条件导出 Excel。 */
const handleExport = () => {
  requestDownload(
    'monitor/job/export',
    {
      ...queryParams.value
    },
    `job_${new Date().getTime()}.xlsx`
  );
};

/** 按日志弹窗内的独立查询条件加载调度日志列表。 */
const getJobLogList = async () => {
  logLoading.value = true;
  try {
    // 日志列表和任务列表分页互不影响，避免关闭日志弹窗后改变主表页码。
    const res = await listJobLog(logQueryParams.value);
    jobLogList.value = res.data.rows;
    logTotal.value = res.data.total;
  } finally {
    logLoading.value = false;
  }
};

/** 打开指定任务的日志弹窗，并用任务名称/分组初始化日志查询条件。 */
const openJobLog = async (row?: Partial<JobVO>) => {
  logQueryParams.value.pageNum = 1;
  logQueryParams.value.jobName = row?.jobName ?? '';
  logQueryParams.value.jobGroup = row?.jobGroup ?? '';
  logQueryParams.value.status = '';
  clearLogSelection();
  logDialog.visible = true;
  await getJobLogList();
};

/** 查询调度日志时回到第一页并清空旧选中项。 */
const handleLogQuery = () => {
  logQueryParams.value.pageNum = 1;
  clearLogSelection();
  getJobLogList();
};

const resetLogQuery = () => {
  logQueryFormRef.value?.resetFields();
  handleLogQuery();
};

/** 打开单条调度日志详情，后端返回空数据时给出明确提示。 */
const handleLogView = async (row: JobLogVO) => {
  const res = await getJobLog(row.jobLogId);
  if (!res.data) {
    modal.msgError(t('app.monitorJob.logDetailMissing'));
    return;
  }
  logForm.value = res.data;
  logViewDialog.visible = true;
};

/** 删除选中的调度日志，成功后清空选择并刷新日志列表。 */
const handleLogDelete = async () => {
  await modal.confirm(t('app.monitorJob.logDeleteConfirm', { ids: String(logIds.value) }));
  await delJobLog(logIds.value);
  clearLogSelection();
  await getJobLogList();
  modal.msgSuccess(t('app.common.deleteSuccess'));
};

/** 清空全部调度日志是高风险操作，执行前必须确认并重置当前选择。 */
const handleLogClean = async () => {
  await modal.confirm(t('app.monitorJob.logCleanConfirm'));
  await cleanJobLog();
  clearLogSelection();
  await getJobLogList();
  modal.msgSuccess(t('app.monitorJob.logCleanSuccess'));
};

/** 按日志弹窗当前筛选条件导出调度日志。 */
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
