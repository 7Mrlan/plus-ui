<template>
  <hyn-entity-picker
    v-model="selectedUserIds"
    v-model:visible="visible"
    :title="t('app.systemRoleSelectUser.title')"
    :adapter="adapter"
    :columns="userColumns"
    :search-fields="searchFields"
    :empty-text="t('app.systemRoleSelectUser.emptyText')"
    @confirm="handleSelectUser"
  >
    <template #status="{ row }">
      <dict-tag :options="sys_normal_disable" :value="row.status" />
    </template>
    <template #createTime="{ row }">
      <span>{{ parseTime(row.createTime) }}</span>
    </template>
  </hyn-entity-picker>
</template>

<script setup name="SelectUser" lang="ts">
import type { PageResult } from '@/api/types';
import { authUserSelectAll, unallocatedUserList } from '@/api/system/role';
import { UserQuery, UserVO } from '@/api/system/user/types';
import type {
  HynEntityAdapter,
  HynEntityKey,
  HynEntityPickerColumn,
  HynEntitySearchField
} from '@/components/Hyn/types';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { parseTime } from '@/utils/platform';

const props = defineProps<{
  /** 当前要分配用户的角色主键，列表查询和授权提交都必须带该值。 */
  roleId: string | number;
}>();

const emit = defineEmits<{
  /** 授权成功后通知父页刷新已授权用户列表。 */
  ok: [];
}>();

const { sys_normal_disable } = toRefs(useDict('sys_normal_disable'));
const { t } = useAppI18n();
const visible = ref(false);
const selectedUserIds = ref<HynEntityKey[]>([]);

// 用户表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const userColumns = computed<HynEntityPickerColumn<UserVO>[]>(() => [
  { key: 'userName', title: t('app.systemRoleAuthUser.field.userName'), field: 'userName', minWidth: 96 },
  { key: 'nickName', title: t('app.systemRoleAuthUser.field.nickName'), field: 'nickName', minWidth: 92 },
  { key: 'email', title: t('app.systemRoleAuthUser.field.email'), field: 'email', minWidth: 112 },
  { key: 'phonenumber', title: t('app.systemRoleAuthUser.field.phone'), field: 'phonenumber', minWidth: 72 },
  { key: 'status', title: t('app.systemRoleAuthUser.field.status'), field: 'status', width: 74, align: 'center', slot: 'status' },
  {
    key: 'createTime',
    title: t('app.systemRoleAuthUser.field.createTime'),
    field: 'createTime',
    width: 180,
    align: 'center',
    slot: 'createTime'
  }
]);

// 分配用户弹窗的搜索字段只筛选未授权用户，不复用角色列表的查询条件。
const searchFields = computed<HynEntitySearchField<UserQuery>[]>(() => [
  {
    key: 'userName',
    label: t('app.systemRoleAuthUser.field.userName'),
    placeholder: t('app.systemRoleAuthUser.placeholder.userName')
  },
  {
    key: 'phonenumber',
    label: t('app.systemRoleAuthUser.field.phonenumber'),
    placeholder: t('app.systemRoleAuthUser.placeholder.phonenumber')
  }
]);

const adapter: HynEntityAdapter<UserVO, UserQuery> = {
  async fetchPage(query): Promise<PageResult<UserVO>> {
    const response = await unallocatedUserList({
      ...query,
      roleId: props.roleId
    });
    return response.data;
  },
  async fetchByKeys(): Promise<UserVO[]> {
    return [];
  },
  getKey: row => row.userId,
  getLabel: row => row.nickName || row.userName,
  getDisabled: row => row.status === '1',
  createInitialQuery: () => ({
    pageNum: 1,
    pageSize: 10,
    roleId: props.roleId,
    userName: '',
    phonenumber: ''
  })
};

/** 打开授权用户选择弹窗。 */
function show(): void {
  selectedUserIds.value = [];
  visible.value = true;
}

/** 选择授权用户操作。 */
async function handleSelectUser(): Promise<void> {
  const ids = selectedUserIds.value.join(',');
  if (ids === '') {
    modal.msgError(t('app.systemRoleSelectUser.selectRequired'));
    return;
  }
  await authUserSelectAll({ roleId: props.roleId, userIds: ids });
  modal.msgSuccess(t('app.systemRoleSelectUser.assignSuccess'));
  emit('ok');
  visible.value = false;
}

defineExpose({
  show
});
</script>
