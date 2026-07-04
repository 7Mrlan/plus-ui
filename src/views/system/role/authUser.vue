<template>
  <div class="p-2 app-container role-auth-user-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div><h3>{{ t('app.systemRoleAuthUser.filterTitle') }}</h3></div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.systemRoleAuthUser.field.userName')" prop="userName">
            <el-input
              v-model="queryParams.userName"
              :placeholder="t('app.systemRoleAuthUser.placeholder.userName')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemRoleAuthUser.field.phonenumber')" prop="phonenumber">
            <el-input
              v-model="queryParams.phonenumber"
              :placeholder="t('app.systemRoleAuthUser.placeholder.phonenumber')"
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
            <h3>{{ t('app.systemRoleAuthUser.listTitle') }}</h3>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['system:role:add']" type="primary" plain icon="Plus" @click="openSelectUser">
              {{ t('app.systemRoleAuthUser.action.addUser') }}
            </el-button>
            <el-button
              v-hasPermi="['system:role:remove']"
              type="danger"
              plain
              icon="CircleClose"
              :disabled="multiple"
              @click="cancelAuthUserAll"
            >
              {{ t('app.systemRoleAuthUser.action.cancelBatch') }}
            </el-button>
            <el-button type="warning" plain icon="Close" @click="handleClose">{{ t('app.common.close') }}</el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>
      <hyn-table
        v-model:selected-row-keys="selectedRowKeys"
        :rows="userList"
        :columns="authUserTableColumns"
        :row-key="getUserRowKey"
        :loading="loading"
        selection
        :empty-text="t('app.systemRoleAuthUser.emptyText')"
        @selection-change="handleAuthUserSelectionChange"
      >
        <template #status="{ row }">
          <dict-tag :options="sys_normal_disable" :value="row.status" />
        </template>
      </hyn-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
      <select-user ref="selectRef" :role-id="queryParams.roleId" @ok="handleQuery" />
    </el-card>
  </div>
</template>

<script setup name="AuthUser" lang="ts">
import { CircleClose } from '@element-plus/icons-vue';
import { RouteLocationNormalized } from 'vue-router';
import { allocatedUserList, authUserCancel, authUserCancelAll } from '@/api/system/role';
import { UserQuery } from '@/api/system/user/types';
import { UserVO } from '@/api/system/user/types';
import type { HynTableColumn, HynTableKey, HynTableSelectionChange } from '@/components/Hyn/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import tab from '@/plugins/tab';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import SelectUser from './selectUser.vue';

const route = useRoute();
const { t } = useAppI18n();
const { sys_normal_disable } = toRefs<any>(useDict('sys_normal_disable'));

// 用户列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const userList = ref<UserVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);

// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();
const selectRef = ref<InstanceType<typeof SelectUser>>();
/** HynTable 的受控选中键，批量取消授权依赖它与 `userIds` 同步。 */
const selectedRowKeys = ref<HynTableKey[]>([]);

// 已授权用户查询条件绑定当前角色 id，搜索和分页都不能脱离该角色上下文。
const queryParams = reactive<UserQuery>({
  pageNum: 1,
  pageSize: 10,
  roleId: route.params.roleId as string,
  userName: undefined,
  phonenumber: undefined
});
const { ids: userIds, multiple, handleSelectionChange } = useTableSelection<UserVO>(item => item.userId);
// 已授权用户表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const authUserTableColumns = computed<HynTableColumn<UserVO>[]>(() => [
  { key: 'userName', label: t('app.systemRoleAuthUser.field.userName'), prop: 'userName', minWidth: 140 },
  { key: 'nickName', label: t('app.systemRoleAuthUser.field.nickName'), prop: 'nickName', minWidth: 140 },
  { key: 'email', label: t('app.systemRoleAuthUser.field.email'), prop: 'email', minWidth: 180 },
  { key: 'phonenumber', label: t('app.systemRoleAuthUser.field.phone'), prop: 'phonenumber', width: 120 },
  { key: 'status', label: t('app.systemRoleAuthUser.field.status'), prop: 'status', width: 100, slot: 'status' },
  { key: 'createTime', label: t('app.systemRoleAuthUser.field.createTime'), prop: 'createTime', type: 'date', width: 180 },
  {
    key: 'action',
    label: t('app.common.action'),
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'cancelAuth',
        label: t('app.systemRoleAuthUser.action.cancelAuth'),
        icon: CircleClose,
        permissions: ['system:role:remove'],
        onClick: cancelAuthUser
      }
    ]
  }
]);

/** 返回授权用户列表稳定主键，供 HynTable 维护选择和行复用。 */
const getUserRowKey = (row: UserVO): HynTableKey => row.userId;

/** 同步 HynTable 选择结果到批量取消授权按钮状态。 */
const handleAuthUserSelectionChange = (payload: HynTableSelectionChange<UserVO>): void => {
  handleSelectionChange(payload.selectedRows);
};

/**
 * 查询当前角色已授权用户列表。
 *
 * @remarks
 * `roleId` 来自路由参数，列表刷新只更新已授权用户快照，不会改变选择用户弹窗里的候选条件。
 */
const getList = async () => {
  await withLoading(async () => {
    const res = await allocatedUserList(queryParams);
    userList.value = res.data.rows;
    total.value = res.data.total;
  });
};
// 返回按钮
/**
 * 关闭授权用户页签并回到角色管理。
 *
 * @remarks
 * 使用 `closeOpenPage` 指定目标页，避免 TagsView 留下角色授权临时页签。
 */
const handleClose = () => {
  const obj: RouteLocationNormalized = {
    path: '/system/role',
    fullPath: '',
    hash: '',
    matched: [],
    meta: undefined,
    name: undefined,
    params: undefined,
    query: undefined,
    redirectedFrom: undefined
  };
  tab.closeOpenPage(obj as any);
};
/** 提交已授权用户筛选条件，并回到第一页避免旧页码越过新结果集。 */
const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};
const { resetQuery } = useSearchReset({
  queryFormRef,
  afterReset: () => {
    handleQuery();
  }
});
/** 打开授权用户表弹窗 */
const openSelectUser = () => {
  selectRef.value?.show();
};
/** 取消单个用户的当前角色授权，成功后刷新已授权用户列表。 */
const cancelAuthUser = async (row: Partial<UserVO>) => {
  await modal.confirm(t('app.systemRoleAuthUser.cancelConfirm', { name: String(row.userName ?? '') }));
  await authUserCancel({ userId: row.userId, roleId: queryParams.roleId });
  await getList();
  modal.msgSuccess(t('app.systemRoleAuthUser.cancelSuccess'));
};
/** 批量取消当前选中用户的角色授权，提交的是用户主键集合和当前路由角色主键。 */
const cancelAuthUserAll = async () => {
  const roleId = queryParams.roleId;
  const uIds = userIds.value.join(',');
  await modal.confirm(t('app.systemRoleAuthUser.cancelBatchConfirm'));
  await authUserCancelAll({ roleId: roleId, userIds: uIds });
  await getList();
  modal.msgSuccess(t('app.systemRoleAuthUser.cancelSuccess'));
};

onMounted(() => {
  getList();
});
</script>
