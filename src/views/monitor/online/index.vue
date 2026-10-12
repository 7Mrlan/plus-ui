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
// 在线用户列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const onlineList = ref<OnlineVO[]>([]);
const loading = ref(true);
const total = ref(0);

// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();

// 在线用户查询条件只用于前端分页和后端会话筛选，重置时必须同步回第一页。
const queryParams = ref<OnlineQuery>({
  pageNum: 1,
  pageSize: 10,
  ipaddr: '',
  userName: ''
});
// 在线用户列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const pagedOnlineList = computed(() => {
  const start = (queryParams.value.pageNum - 1) * queryParams.value.pageSize;
  const end = queryParams.value.pageNum * queryParams.value.pageSize;
  return onlineList.value.slice(start, end);
});
// 在线用户表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const onlineTableColumns = computed<HynTableColumn<OnlineVO>[]>(() => [
  {
    key: 'index',
    label: t('app.monitorOnline.field.index'),
    width: 50,
    formatter: ({ rowIndex }) => String((queryParams.value.pageNum - 1) * queryParams.value.pageSize + rowIndex + 1)
  },
  { key: 'userName', label: t('app.monitorOnline.field.loginName'), prop: 'userName', minWidth: 120 },
  { key: 'deptName', label: t('app.monitorOnline.field.deptName'), prop: 'deptName', minWidth: 140 },
  { key: 'ipaddr', label: t('app.monitorOnline.field.host'), prop: 'ipaddr', minWidth: 140 },
  { key: 'loginLocation', label: t('app.monitorOnline.field.loginLocation'), prop: 'loginLocation', minWidth: 140 },
  { key: 'os', label: t('app.monitorOnline.field.os'), prop: 'os', minWidth: 130 },
  { key: 'browser', label: t('app.monitorOnline.field.browser'), prop: 'browser', minWidth: 130 },
  { key: 'loginTime', label: t('app.monitorOnline.field.loginTime'), prop: 'loginTime', type: 'date', width: 180 },
  { key: 'expireTime', label: t('app.monitorOnline.field.expireTime'), prop: 'expireTime', type: 'date', width: 180 },
  { key: 'tokenId', label: t('app.monitorOnline.field.tokenId'), prop: 'tokenId', minWidth: 180 },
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

/**
 * 查询当前在线会话列表。
 *
 * @remarks
 * 该页展示的是可被强退的 token 会话，不是历史登录日志；刷新只替换后端返回的当前快照，避免前端缓存过期在线状态。
 */
const getList = async () => {
  loading.value = true;
  const res = await initData(queryParams.value);
  onlineList.value = res.data.rows;
  total.value = res.data.total;
  loading.value = false;
};
/** 提交在线用户筛选条件，并回到第一页读取当前会话快照。 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  handleQuery();
};
/** 强退指定在线会话；取消确认时不刷新列表，避免误导用户会话已变更。 */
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
