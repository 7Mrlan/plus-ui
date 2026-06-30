<template>
  <div class="p-2 app-container auth-role-page">
    <el-card shadow="hover" class="search-panel auth-role-info">
      <template #header>
        <div class="panel-heading">
          <div>
            <h3>{{ t('app.systemUser.authRole.basicInfo') }}</h3>
          </div>
        </div>
      </template>
      <el-form :model="form" :inline="true" class="query-form auth-role-form">
        <el-form-item :label="t('app.systemUser.field.nickName')" prop="nickName">
          <el-input v-model="form.nickName" disabled />
        </el-form-item>
        <el-form-item :label="t('app.systemUser.field.loginAccount')" prop="userName">
          <el-input v-model="form.userName" disabled />
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <h3>{{ t('app.systemUser.authRole.roleInfo') }}</h3>
          </div>
          <div class="toolbar-actions">
            <el-button type="primary" @click="submitForm()">{{ t('app.common.submit') }}</el-button>
            <el-button @click="close()">{{ t('app.common.back') }}</el-button>
          </div>
        </div>
      </template>
      <hyn-virtual-table
        v-model:selected-row-keys="roleIds"
        :rows="pagedRoles"
        :columns="authRoleTableColumns"
        :row-key="getRoleRowKey"
        :loading="loading"
        :row-disabled="isAuthRoleDisabled"
        selection
        :empty-text="t('app.systemUser.authRole.emptyRoles')"
        @row-click="clickRow"
        @selection-change="handleRoleSelectionChange"
        @select-all-change="handleRoleSelectAllChange"
      >
        <template #index="{ rowIndex }">
          <span>{{ (pageNum - 1) * pageSize + rowIndex + 1 }}</span>
        </template>
      </hyn-virtual-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" />
    </el-card>
  </div>
</template>

<script setup name="AuthRole" lang="ts">
import { RouteLocationNormalized } from 'vue-router';
import type {
  HynVirtualTableColumn,
  HynVirtualTableKey,
  HynVirtualTableSelectAllChange,
  HynVirtualTableSelectionChange
} from '@/components/Hyn/types';
import { RoleVO } from '@/api/system/role/types';
import { getAuthRole, updateAuthRole } from '@/api/system/user';
import { UserForm } from '@/api/system/user/types';
import modal from '@/plugins/modal';
import tab from '@/plugins/tab';
import { useAppI18n } from '@/utils/i18n';

const route = useRoute();
const { t } = useAppI18n();

const loading = ref(true);
const total = ref(0);
const pageNum = ref(1);
const pageSize = ref(10);
const roleIds = ref<Array<string | number>>([]);
const roles = ref<RoleVO[]>([]);
const form = ref<Partial<UserForm>>({
  nickName: undefined,
  userName: '',
  userId: undefined
});

const pagedRoles = computed(() =>
  roles.value.slice((pageNum.value - 1) * pageSize.value, pageNum.value * pageSize.value)
);
const authRoleTableColumns = computed<HynVirtualTableColumn<RoleVO>[]>(() => [
  { key: 'index', title: t('app.systemUser.authRole.index'), width: 70, align: 'center', slot: 'index' },
  { key: 'roleId', title: t('app.systemUser.authRole.roleId'), field: 'roleId', minWidth: 120, align: 'center' },
  { key: 'roleName', title: t('app.systemUser.authRole.roleName'), field: 'roleName', minWidth: 140, align: 'center' },
  { key: 'roleKey', title: t('app.systemUser.authRole.roleKey'), field: 'roleKey', minWidth: 160, align: 'center' },
  { key: 'createTime', title: t('app.systemUser.field.createTime'), field: 'createTime', width: 180, align: 'center' }
]);

/** 单击选中行数据 */
const clickRow = (row: RoleVO) => {
  if (checkSelectable(row)) {
    const roleId = getRoleRowKey(row);
    const selected = roleIds.value.some(item => String(item) === String(roleId));
    roleIds.value = selected
      ? roleIds.value.filter(item => String(item) !== String(roleId))
      : [...roleIds.value, roleId];
  }
};

/** 同步单行选择变化，保留跨分页已选角色。 */
const handleRoleSelectionChange = (payload: HynVirtualTableSelectionChange<RoleVO>): void => {
  roleIds.value = payload.selectedRowKeys;
};

/** 同步当前页全选变化，保留跨分页已选角色。 */
const handleRoleSelectAllChange = (payload: HynVirtualTableSelectAllChange<RoleVO>): void => {
  roleIds.value = payload.selectedRowKeys;
};

/** 返回角色列表稳定主键，供 HynVirtualTable 维护跨页选择。 */
const getRoleRowKey = (row: RoleVO): HynVirtualTableKey => {
  return row.roleId;
};
/** 检查角色状态 */
const checkSelectable = (row: RoleVO): boolean => {
  return row.status === '0';
};

/** 停用角色不可授权，迁移到 HYN 虚拟表的行级禁用能力。 */
const isAuthRoleDisabled = (row: RoleVO): boolean => {
  return !checkSelectable(row);
};
/** 关闭按钮 */
const close = () => {
  const obj: RouteLocationNormalized = {
    fullPath: '',
    hash: '',
    matched: [],
    meta: undefined,
    name: undefined,
    params: undefined,
    query: undefined,
    redirectedFrom: undefined,
    path: '/system/user'
  };
  tab.closeOpenPage(obj as any);
};
/** 提交按钮 */
const submitForm = async () => {
  const userId = form.value.userId;
  const rIds = roleIds.value.join(',');
  await updateAuthRole({ userId: userId as string, roleIds: rIds });
  modal.msgSuccess(t('app.systemUser.authRole.grantSuccess'));
  close();
};

const getList = async () => {
  const userId = route.params && route.params.userId;
  if (userId) {
    loading.value = true;
    const res = await getAuthRole(userId as string);
    const data = res.data;
    Object.assign(form.value, data.user);
    roles.value = data.roles ?? [];
    total.value = roles.value.length;
    roleIds.value = roles.value.filter(row => row?.flag).map(row => row.roleId);
    loading.value = false;
  }
};
onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
.auth-role-form :deep(.el-form-item) {
  margin-bottom: 0;
}

.auth-role-form :deep(.el-input) {
  width: 220px;
}

.auth-role-info :deep(.el-card__body) {
  padding-top: 14px !important;
}
</style>
