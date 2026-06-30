<template>
  <div class="p-2 app-container monitor-logininfo-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">{{ t('app.monitorLoginInfo.searchKicker') }}</span>
              <h3>{{ t('app.monitorLoginInfo.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.monitorLoginInfo.field.ipaddr')" prop="ipaddr">
            <el-input
              v-model="queryParams.ipaddr"
              :placeholder="t('app.monitorLoginInfo.placeholder.ipaddr')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.monitorLoginInfo.field.userName')" prop="userName">
            <el-input
              v-model="queryParams.userName"
              :placeholder="t('app.monitorLoginInfo.placeholder.userName')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.common.status')" prop="status">
            <el-select v-model="queryParams.status" :placeholder="t('app.monitorLoginInfo.placeholder.status')" clearable>
              <el-option v-for="dict in sys_common_status" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item :label="t('app.monitorLoginInfo.field.loginTime')" style="width: 308px">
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
            <span class="panel-kicker">{{ t('app.monitorLoginInfo.listKicker') }}</span>
            <h3>{{ t('app.monitorLoginInfo.listTitle') }}</h3>
            <p>{{ t('app.monitorLoginInfo.listSummary', { total }) }}</p>
          </div>
          <div class="toolbar-actions">
            <el-button
              v-hasPermi="['monitor:logininfor:remove']"
              type="danger"
              plain
              icon="Delete"
              :disabled="multiple"
              @click="handleDelete()"
            >
              {{ t('app.common.delete') }}
            </el-button>
            <el-button v-hasPermi="['monitor:logininfor:remove']" type="danger" plain icon="Delete" @click="handleClean">
              {{ t('app.common.clear') }}
            </el-button>
            <el-button
              v-hasPermi="['monitor:logininfor:unlock']"
              type="primary"
              plain
              icon="Unlock"
              :disabled="single"
              @click="handleUnlock"
            >
              {{ t('app.monitorLoginInfo.action.unlock') }}
            </el-button>
            <el-button
              v-hasPermi="['monitor:logininfor:export']"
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
        ref="loginInfoTableRef"
        v-model:selected-row-keys="selectedRowKeys"
        :rows="loginInfoList"
        :columns="loginInfoTableColumns"
        :row-key="getLoginInfoRowKey"
        :loading="loading"
        :default-sort="defaultSort"
        selection
        :empty-text="t('app.monitorLoginInfo.emptyText')"
        @selection-change="handleSelectionChange"
        @sort-change="handleSortChange"
      >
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
  </div>
</template>

<script setup name="LoginInfo" lang="ts">
import { list, delLoginInfo, cleanLoginInfo, unlockLoginInfo } from '@/api/monitor/logininfor';
import { LoginInfoQuery, LoginInfoVO } from '@/api/monitor/logininfor/types';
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

const { sys_common_status } = toRefs<any>(useDict('sys_common_status'));
const { t } = useAppI18n();

const loginInfoList = ref<LoginInfoVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const { dateRange, applyDateRange, resetDateRange } = useDateRangeQuery();

const queryFormRef = ref<ElFormInstance>();
const loginInfoTableRef = ref<HynTableExpose>();
const selectedRowKeys = ref<HynTableKey[]>([]);
// 查询参数
const queryParams = ref<LoginInfoQuery>({
  pageNum: 1,
  pageSize: 10,
  ipaddr: '',
  userName: '',
  status: '',
  orderByColumn: 'loginTime',
  isAsc: 'descending'
});
const {
  ids,
  selectedRows,
  single,
  multiple,
  handleSelectionChange: handleTableSelectionChange
} = useTableSelection<LoginInfoVO>(item => item.infoId);
const selectName = computed(() => selectedRows.value.map(item => item.userName));
const loginInfoTableColumns = computed<HynTableColumn<LoginInfoVO>[]>(() => [
  { key: 'infoId', label: t('app.monitorLoginInfo.field.infoId'), prop: 'infoId', width: 100 },
  {
    key: 'userName',
    label: t('app.monitorLoginInfo.field.userName'),
    prop: 'userName',
    minWidth: 140,
    sortable: 'custom',
    sortOrders: ['descending', 'ascending']
  },
  { key: 'ipaddr', label: t('app.monitorLoginInfo.field.address'), prop: 'ipaddr', minWidth: 140 },
  { key: 'loginLocation', label: t('app.monitorLoginInfo.field.loginLocation'), prop: 'loginLocation', minWidth: 140 },
  { key: 'os', label: t('app.monitorLoginInfo.field.os'), prop: 'os', minWidth: 130 },
  { key: 'browser', label: t('app.monitorLoginInfo.field.browser'), prop: 'browser', minWidth: 130 },
  { key: 'status', label: t('app.monitorLoginInfo.field.status'), prop: 'status', width: 100, slot: 'status' },
  { key: 'msg', label: t('app.monitorLoginInfo.field.msg'), prop: 'msg', minWidth: 180 },
  {
    key: 'loginTime',
    label: t('app.monitorLoginInfo.field.accessTime'),
    prop: 'loginTime',
    type: 'date',
    width: 180,
    sortable: 'custom',
    sortOrders: ['descending', 'ascending']
  }
]);

/** 查询登录日志列表 */
const getList = async () => {
  await withLoading(async () => {
    const res = await list(applyDateRange(queryParams.value));
    loginInfoList.value = res.data.rows;
    total.value = res.data.total;
  });
};
const { defaultSort, handleSortChange, resetSort } = useTableSortQuery<LoginInfoQuery>({
  queryParams,
  tableRef: loginInfoTableRef,
  defaultSort: { prop: 'loginTime', order: 'descending' },
  onSortChange: getList
});
/** 搜索按钮操作 */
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

/** 返回登录日志稳定主键，供 HynTable 维护选择状态。 */
const getLoginInfoRowKey = (row: LoginInfoVO): HynTableKey => row.infoId;

/** 同步 HynTable 选择结果到批量删除和解锁按钮状态。 */
const handleSelectionChange = (payload: HynTableSelectionChange<LoginInfoVO>): void => {
  handleTableSelectionChange(payload.selectedRows);
};
/** 删除按钮操作 */
const handleDelete = async (row?: LoginInfoVO) => {
  const infoIds = row?.infoId || ids.value;
  await modal.confirm(t('app.monitorLoginInfo.deleteConfirm', { ids: String(infoIds) }));
  await delLoginInfo(infoIds);
  await getList();
  modal.msgSuccess(t('app.common.deleteSuccess'));
};
/** 清空按钮操作 */
const handleClean = async () => {
  await modal.confirm(t('app.monitorLoginInfo.cleanConfirm'));
  await cleanLoginInfo();
  await getList();
  modal.msgSuccess(t('app.monitorLoginInfo.cleanSuccess'));
};
/** 解锁按钮操作 */
const handleUnlock = async () => {
  const username = selectName.value;
  await modal.confirm(t('app.monitorLoginInfo.unlockConfirm', { name: username.join(', ') }));
  await unlockLoginInfo(username);
  modal.msgSuccess(t('app.monitorLoginInfo.unlockSuccess', { name: username.join(', ') }));
};
/** 导出按钮操作 */
const handleExport = () => {
  requestDownload(
    'monitor/logininfor/export',
    {
      ...queryParams.value
    },
    `logininfo_${new Date().getTime()}.xlsx`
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
