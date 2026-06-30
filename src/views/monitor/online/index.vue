<template>
  <div class="p-2 app-container monitor-online-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel">
        <template #header>
          <div class="panel-heading">
            <div>
              <span class="panel-kicker">{{ t('app.monitorOnline.searchKicker') }}</span>
              <h3>{{ t('app.monitorOnline.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.monitorOnline.field.loginAddress')" prop="ipaddr">
            <el-input
              v-model="queryParams.ipaddr"
              :placeholder="t('app.monitorOnline.placeholder.ipaddr')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.monitorOnline.field.userName')" prop="userName">
            <el-input
              v-model="queryParams.userName"
              :placeholder="t('app.monitorOnline.placeholder.userName')"
              clearable
              @keyup.enter="handleQuery"
            />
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
            <span class="panel-kicker">{{ t('app.monitorOnline.listKicker') }}</span>
            <h3>{{ t('app.monitorOnline.listTitle') }}</h3>
            <p>{{ t('app.monitorOnline.listSummary', { total }) }}</p>
          </div>
        </div>
      </template>
      <hyn-table
        :rows="pagedOnlineList"
        :columns="onlineTableColumns"
        :row-key="getOnlineRowKey"
        :loading="loading"
        :empty-text="t('app.monitorOnline.emptyText')"
      />

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
      />
    </el-card>
  </div>
</template>

<script setup name="Online" lang="ts">
import { to } from 'await-to-js';
import { Delete } from '@element-plus/icons-vue';
import { forceLogout, list as initData } from '@/api/monitor/online';
import { OnlineQuery, OnlineVO } from '@/api/monitor/online/types';
import type { HynTableColumn, HynTableKey } from '@/components/Hyn/types';
import modal from '@/plugins/modal';
import { useAppI18n } from '@/utils/i18n';

const { t } = useAppI18n();
const onlineList = ref<OnlineVO[]>([]);
const loading = ref(true);
const total = ref(0);

const queryFormRef = ref<ElFormInstance>();

const queryParams = ref<OnlineQuery>({
  pageNum: 1,
  pageSize: 10,
  ipaddr: '',
  userName: ''
});
const pagedOnlineList = computed(() => {
  const start = (queryParams.value.pageNum - 1) * queryParams.value.pageSize;
  const end = queryParams.value.pageNum * queryParams.value.pageSize;
  return onlineList.value.slice(start, end);
});
const onlineTableColumns = computed<HynTableColumn<OnlineVO>[]>(() => [
  {
    key: 'index',
    label: t('app.monitorOnline.field.index'),
    width: 50,
    tooltip: false,
    formatter: ({ rowIndex }) => String((queryParams.value.pageNum - 1) * queryParams.value.pageSize + rowIndex + 1)
  },
  { key: 'tokenId', label: t('app.monitorOnline.field.tokenId'), prop: 'tokenId', minWidth: 180 },
  { key: 'userName', label: t('app.monitorOnline.field.loginName'), prop: 'userName', minWidth: 120 },
  { key: 'deptName', label: t('app.monitorOnline.field.deptName'), prop: 'deptName', minWidth: 140 },
  { key: 'ipaddr', label: t('app.monitorOnline.field.host'), prop: 'ipaddr', minWidth: 140 },
  { key: 'loginLocation', label: t('app.monitorOnline.field.loginLocation'), prop: 'loginLocation', minWidth: 140 },
  { key: 'os', label: t('app.monitorOnline.field.os'), prop: 'os', minWidth: 130 },
  { key: 'browser', label: t('app.monitorOnline.field.browser'), prop: 'browser', minWidth: 130 },
  { key: 'loginTime', label: t('app.monitorOnline.field.loginTime'), prop: 'loginTime', type: 'date', width: 180 },
  {
    key: 'action',
    label: t('app.common.action'),
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'forceLogout',
        label: t('app.monitorOnline.action.forceLogout'),
        icon: Delete,
        permissions: ['monitor:online:forceLogout'],
        onClick: handleForceLogout
      }
    ]
  }
]);

/** 返回在线用户稳定主键，供 HynTable 维护行复用。 */
const getOnlineRowKey = (row: OnlineVO): HynTableKey => row.tokenId;

/** 查询登录日志列表 */
const getList = async () => {
  loading.value = true;
  const res = await initData(queryParams.value);
  onlineList.value = res.data.rows;
  total.value = res.data.total;
  loading.value = false;
};
/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};
/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  handleQuery();
};
/** 强退按钮操作 */
const handleForceLogout = async (row: Partial<OnlineVO>) => {
  const [err] = await to(modal.confirm(t('app.monitorOnline.forceLogoutConfirm', { name: String(row.userName ?? '') })) as any);
  if (!err) {
    await forceLogout(row.tokenId);
    await getList();
    modal.msgSuccess(t('app.monitorOnline.forceLogoutSuccess'));
  }
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;
</style>
