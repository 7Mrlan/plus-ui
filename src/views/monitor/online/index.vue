<template>
  <div class="p-2 app-container monitor-online-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel">
        <template #header>
          <div class="panel-heading">
            <div>
              <span class="panel-kicker">Search Filters</span>
              <h3>筛选条件</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item label="登录地址" prop="ipaddr">
            <el-input v-model="queryParams.ipaddr" placeholder="请输入登录地址" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="用户名称" prop="userName">
            <el-input
              v-model="queryParams.userName"
              placeholder="请输入用户名称"
              clearable
              @keyup.enter="handleQuery"
            />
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
            <span class="panel-kicker">Online Sessions</span>
            <h3>在线用户</h3>
            <p>共 {{ total }} 条记录，支持按账号或地址检索并执行会话强退。</p>
          </div>
        </div>
      </template>
      <hyn-table
        :rows="pagedOnlineList"
        :columns="onlineTableColumns"
        :row-key="getOnlineRowKey"
        :loading="loading"
        empty-text="暂无在线用户数据"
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
import HynTable from '@/components/HynTable/index.vue';
import type { HynTableColumn, HynTableKey } from '@/components/HynTable/types';
import modal from '@/plugins/modal';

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
    label: '序号',
    width: 50,
    tooltip: false,
    formatter: ({ rowIndex }) => String((queryParams.value.pageNum - 1) * queryParams.value.pageSize + rowIndex + 1)
  },
  { key: 'tokenId', label: '会话编号', prop: 'tokenId', minWidth: 180 },
  { key: 'userName', label: '登录名称', prop: 'userName', minWidth: 120 },
  { key: 'deptName', label: '所属部门', prop: 'deptName', minWidth: 140 },
  { key: 'ipaddr', label: '主机', prop: 'ipaddr', minWidth: 140 },
  { key: 'loginLocation', label: '登录地点', prop: 'loginLocation', minWidth: 140 },
  { key: 'os', label: '操作系统', prop: 'os', minWidth: 130 },
  { key: 'browser', label: '浏览器', prop: 'browser', minWidth: 130 },
  { key: 'loginTime', label: '登录时间', prop: 'loginTime', type: 'date', width: 180 },
  {
    key: 'action',
    label: '操作',
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'forceLogout',
        label: '强退',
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
  onlineList.value = res.data?.rows;
  total.value = res.data?.total;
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
  const [err] = await to(modal.confirm('是否确认强退名称为"' + row.userName + '"的用户?') as any);
  if (!err) {
    await forceLogout(row.tokenId);
    await getList();
    modal.msgSuccess('删除成功');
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
