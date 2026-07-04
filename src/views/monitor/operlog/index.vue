<template>
  <div class="p-2 app-container monitor-operlog-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">{{ t('app.monitorOperlog.searchKicker') }}</span>
              <h3>{{ t('app.monitorOperlog.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.monitorOperlog.field.operIp')" prop="operIp">
            <el-input
              v-model="queryParams.operIp"
              :placeholder="t('app.monitorOperlog.placeholder.operIp')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.monitorOperlog.field.title')" prop="title">
            <el-input
              v-model="queryParams.title"
              :placeholder="t('app.monitorOperlog.placeholder.title')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.monitorOperlog.field.operName')" prop="operName">
            <el-input
              v-model="queryParams.operName"
              :placeholder="t('app.monitorOperlog.placeholder.operName')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.monitorOperlog.field.type')" prop="businessType">
            <el-select v-model="queryParams.businessType" :placeholder="t('app.monitorOperlog.placeholder.businessType')" clearable>
              <el-option v-for="dict in sys_oper_type" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item :label="t('app.common.status')" prop="status">
            <el-select v-model="queryParams.status" :placeholder="t('app.monitorOperlog.placeholder.status')" clearable>
              <el-option v-for="dict in sys_common_status" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item :label="t('app.monitorOperlog.field.operTime')" style="width: 308px">
            <el-date-picker
              v-model="dateRange"
              value-format="YYYY-MM-DD HH:mm:ss"
              type="daterange"
              range-separator="-"
              :start-placeholder="t('app.common.startDate')"
              :end-placeholder="t('app.common.endDate')"
              :default-time="[new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)]"
            ></el-date-picker>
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
            <span class="panel-kicker">{{ t('app.monitorOperlog.listKicker') }}</span>
            <h3>{{ t('app.monitorOperlog.listTitle') }}</h3>
            <p>{{ t('app.monitorOperlog.listSummary', { total }) }}</p>
          </div>
          <div class="toolbar-actions">
            <el-button
              v-hasPermi="['monitor:operlog:remove']"
              type="danger"
              plain
              icon="Delete"
              :disabled="multiple"
              @click="handleDelete()"
            >
              {{ t('app.common.delete') }}
            </el-button>
            <el-button
              v-hasPermi="['monitor:operlog:remove']"
              type="danger"
              plain
              icon="WarnTriangleFilled"
              @click="handleClean"
            >
              {{ t('app.common.clear') }}
            </el-button>
            <el-button
              v-hasPermi="['monitor:operlog:export']"
              type="warning"
              plain
              icon="Download"
              @click="handleExport"
            >
              {{ t('app.common.export') }}
            </el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>

      <hyn-table
        ref="operLogTableRef"
        v-model:selected-row-keys="selectedRowKeys"
        :rows="operlogList"
        :columns="operLogTableColumns"
        :row-key="getOperLogRowKey"
        :loading="loading"
        :default-sort="defaultSort"
        selection
        :empty-text="t('app.monitorOperlog.emptyText')"
        @selection-change="handleSelectionChange"
        @sort-change="handleSortChange"
      >
        <template #businessType="{ row }">
          <dict-tag :options="sys_oper_type" :value="row.businessType" />
        </template>
        <template #status="{ row }">
          <dict-tag :options="sys_common_status" :value="row.status" />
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
    <!-- 操作日志详细 -->
    <OperInfoDialog ref="operInfoDialogRef" />
  </div>
</template>

<script setup name="Operlog" lang="ts">
import { View } from '@element-plus/icons-vue';
import { list, delOperlog, cleanOperlog } from '@/api/monitor/operlog';
import { OperLogForm, OperLogQuery, OperLogVO } from '@/api/monitor/operlog/types';
import type {
  HynTableColumn,
  HynTableExpose,
  HynTableKey,
  HynTableSelectionChange
} from '@/components/Hyn/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useDateRangeQuery } from '@/hooks/form/useDateRangeQuery';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import { useTableSortQuery } from '@/hooks/table/useTableSortQuery';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { download as requestDownload } from '@/utils/request';
import OperInfoDialog from './operInfoDialog.vue';

const { sys_oper_type, sys_common_status } = toRefs<any>(useDict('sys_oper_type', 'sys_common_status'));
const { t } = useAppI18n();

// 操作日志列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const operlogList = ref<OperLogVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const { dateRange, applyDateRange, resetDateRange } = useDateRangeQuery();

const operLogTableRef = ref<HynTableExpose>();
// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();
/** HynTable 的受控选中键，批量删除依赖它和业务主键 `operId` 保持一致。 */
const selectedRowKeys = ref<HynTableKey[]>([]);

// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
const data = reactive<PageData<OperLogForm, OperLogQuery>>({
  form: {
    operId: undefined,
    title: '',
    businessType: 0,
    businessTypes: undefined,
    method: '',
    requestMethod: '',
    operatorType: 0,
    operName: '',
    deptName: '',
    operUrl: '',
    operIp: '',
    operLocation: '',
    operParam: '',
    jsonResult: '',
    status: 0,
    errorMsg: '',
    operTime: '',
    costTime: 0
  },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    operIp: '',
    title: '',
    operName: '',
    businessType: '',
    status: '',
    orderByColumn: 'operTime',
    isAsc: 'descending'
  },
  rules: {}
});

const { queryParams } = toRefs(data);
const {
  ids,
  multiple,
  handleSelectionChange: handleTableSelectionChange
} = useTableSelection<OperLogVO>(item => item.operId);
// 操作日志表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const operLogTableColumns = computed<HynTableColumn<OperLogVO>[]>(() => [
  { key: 'operId', label: t('app.monitorOperlog.field.operId'), prop: 'operId', width: 100 },
  { key: 'title', label: t('app.monitorOperlog.field.title'), prop: 'title', minWidth: 140 },
  { key: 'businessType', label: t('app.monitorOperlog.field.businessType'), prop: 'businessType', width: 110, slot: 'businessType' },
  {
    key: 'operName',
    label: t('app.monitorOperlog.field.operName'),
    prop: 'operName',
    width: 110,
    sortable: 'custom',
    sortOrders: ['descending', 'ascending']
  },
  { key: 'deptName', label: t('app.monitorOperlog.field.deptName'), prop: 'deptName', width: 130 },
  { key: 'operIp', label: t('app.monitorOperlog.field.operIp'), prop: 'operIp', width: 130 },
  { key: 'status', label: t('app.monitorOperlog.field.status'), prop: 'status', width: 100, slot: 'status' },
  {
    key: 'operTime',
    label: t('app.monitorOperlog.field.operDate'),
    prop: 'operTime',
    type: 'date',
    width: 180,
    sortable: 'custom',
    sortOrders: ['descending', 'ascending']
  },
  {
    key: 'costTime',
    label: t('app.monitorOperlog.field.costTime'),
    prop: 'costTime',
    width: 110,
    sortable: 'custom',
    sortOrders: ['descending', 'ascending'],
    formatter: ({ value }) => t('app.monitorOperlog.costTimeValue', { value: String(value ?? '') })
  },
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
        permissions: ['monitor:operlog:query'],
        onClick: handleView
      }
    ]
  }
]);

/** 查询登录日志 */
const getList = async () => {
  await withLoading(async () => {
    const res = await list(applyDateRange(queryParams.value));
    operlogList.value = res.data.rows;
    total.value = res.data.total;
  });
};
const { defaultSort, handleSortChange, resetSort } = useTableSortQuery<OperLogQuery>({
  queryParams,
  tableRef: operLogTableRef,
  defaultSort: { prop: 'operTime', order: 'descending' },
  onSortChange: getList
});
/** 提交操作日志筛选条件，并回到第一页避免旧页码越过新结果集。 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};
const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  resetExtras: () => {
    resetDateRange();
  },
  afterReset: () => {
    resetSort();
  }
});
const operInfoDialogRef = ref<InstanceType<typeof OperInfoDialog>>();
/** 打开操作日志详情弹窗，详情组件消费完整 `OperLogForm` 结构。 */
const handleView = (row: Partial<OperLogVO>) => {
  operInfoDialogRef.value.openDialog(row as OperLogForm);
};

/** 返回操作日志稳定主键，供 HynTable 维护选择状态。 */
const getOperLogRowKey = (row: OperLogVO): HynTableKey => row.operId;

/** 同步 HynTable 选择结果到批量删除按钮状态。 */
const handleSelectionChange = (payload: HynTableSelectionChange<OperLogVO>): void => {
  handleTableSelectionChange(payload.selectedRows);
};

/**
 * 删除操作日志。
 *
 * @remarks
 * 单行和批量删除都先走确认弹窗；成功后刷新当前筛选结果，防止详情弹窗或批量按钮继续引用已删除的 `operId`。
 */
const handleDelete = async (row?: Partial<OperLogVO>) => {
  const operIds = row?.operId || ids.value;
  await modal.confirm(t('app.monitorOperlog.deleteConfirm', { ids: String(operIds) }));
  await delOperlog(operIds);
  await getList();
  modal.msgSuccess(t('app.common.deleteSuccess'));
};

/** 清空操作日志；操作不可按筛选回滚，必须先二次确认并在成功后刷新列表。 */
const handleClean = async () => {
  await modal.confirm(t('app.monitorOperlog.cleanConfirm'));
  await cleanOperlog();
  await getList();
  modal.msgSuccess(t('app.monitorOperlog.cleanSuccess'));
};

/** 按当前筛选条件导出操作日志，文件名使用时间戳避免覆盖本地下载。 */
const handleExport = () => {
  requestDownload(
    'monitor/operlog/export',
    {
      ...queryParams.value
    },
    `config_${new Date().getTime()}.xlsx`
  );
};
onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;
</style>
