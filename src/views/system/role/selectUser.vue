<template>
  <hyn-entity-picker
    v-model="selectedUserIds"
    v-model:visible="visible"
    title="选择用户"
    :adapter="adapter"
    :columns="userColumns"
    :search-fields="searchFields"
    empty-text="暂无可分配用户"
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
import HynEntityPicker from '@/components/HynEntityPicker/index.vue';
import type {
  HynEntityAdapter,
  HynEntityKey,
  HynEntityPickerColumn,
  HynEntitySearchField
} from '@/components/HynEntityPicker/types';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { parseTime } from '@/utils/platform';

const props = defineProps<{
  roleId: string | number;
}>();

const emit = defineEmits<{
  ok: [];
}>();

const { sys_normal_disable } = toRefs(useDict('sys_normal_disable'));
const visible = ref(false);
const selectedUserIds = ref<HynEntityKey[]>([]);

const userColumns: HynEntityPickerColumn<UserVO>[] = [
  { key: 'userName', title: '用户名称', field: 'userName', minWidth: 150 },
  { key: 'nickName', title: '用户昵称', field: 'nickName', minWidth: 150 },
  { key: 'email', title: '邮箱', field: 'email', minWidth: 180 },
  { key: 'phonenumber', title: '手机', field: 'phonenumber', minWidth: 140 },
  { key: 'status', title: '状态', field: 'status', width: 100, align: 'center', slot: 'status' },
  { key: 'createTime', title: '创建时间', field: 'createTime', minWidth: 170, align: 'center', slot: 'createTime' }
];

const searchFields: HynEntitySearchField<UserQuery>[] = [
  { key: 'userName', label: '用户名称', placeholder: '请输入用户名称' },
  { key: 'phonenumber', label: '手机号码', placeholder: '请输入手机号码' }
];

const adapter: HynEntityAdapter<UserVO, UserQuery> = {
  async fetchPage(query): Promise<PageResult<UserVO>> {
    const response = await unallocatedUserList({
      ...query,
      roleId: props.roleId
    });
    return response.data ?? { rows: [], total: 0 };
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
    modal.msgError('请选择要分配的用户');
    return;
  }
  await authUserSelectAll({ roleId: props.roleId, userIds: ids });
  modal.msgSuccess('分配成功');
  emit('ok');
  visible.value = false;
}

defineExpose({
  show
});
</script>

