<template>
  <div class="dept-manager-settings">
    <div class="dept-manager-settings__notice">
      <el-icon><InfoFilled /></el-icon>
      <span>{{ t('app.systemDept.userSettings.managerNotice') }}</span>
    </div>

    <div class="dept-manager-settings__selected">
      <div class="dept-manager-settings__selected-title">
        <strong>{{ t('app.systemDept.userSettings.managerSummary', { total: managerUserIds.length }) }}</strong>
        <el-button v-if="managerUserIds.length" text type="primary" @click="clearManagers">
          {{ t('app.systemDept.userSettings.clearManagers') }}
        </el-button>
      </div>
      <div v-if="managerTags.length" class="dept-manager-settings__tags">
        <el-tag v-for="tag in managerTags" :key="tag.id" closable @close="removeManagerById(tag.id)">
          {{ tag.label }}
        </el-tag>
      </div>
      <span v-else class="dept-manager-settings__empty">{{ t('app.systemDept.userSettings.noManagers') }}</span>
    </div>

    <div class="dept-manager-settings__query" @keydown.enter.prevent="handleQuery">
      <hyn-form
        :model="userQuery"
        :fields="userSearchFields"
        label-width="76px"
        :columns="2"
        class="dept-manager-settings__query-form"
      />
      <div class="dept-manager-settings__query-actions">
        <el-button type="primary" icon="Search" @click="handleQuery">{{ t('app.common.search') }}</el-button>
        <el-button icon="Refresh" @click="resetQuery">{{ t('app.common.reset') }}</el-button>
      </div>
    </div>

    <div class="dept-manager-settings__table-title">{{ t('app.systemDept.userSettings.availableUsers') }}</div>
    <hyn-table
      :selected-row-keys="managerUserIds"
      :rows="users"
      :columns="userColumns"
      :row-key="getUserRowKey"
      :loading="usersLoading"
      selection
      :empty-text="t('app.systemUser.emptyText')"
      height="100%"
      @selection-change="handleManagerSelectionChange"
    >
      <template #status="{ row }">
        <dict-tag :options="sys_normal_disable" :value="row.status" />
      </template>
    </hyn-table>
    <pagination
      v-show="usersTotal > 0"
      v-model:page="userQuery.pageNum"
      v-model:limit="userQuery.pageSize"
      :total="usersTotal"
      @pagination="loadUsers"
    />
  </div>
</template>

<script setup name="DeptManagerSettingsTab" lang="ts">
import { InfoFilled } from '@element-plus/icons-vue';
import type { HynFormField, HynTableColumn, HynTableKey, HynTableSelectionChange } from '@/components/Hyn/types';
import type { DeptTreeVO } from '@/api/system/dept/types';
import { listUser } from '@/api/system/user';
import type { UserQuery, UserVO } from '@/api/system/user/types';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';

/** 已选部门管理员标签，保存主键和可读名称用于跨分页展示。 */
interface ManagerTag {
  id: HynTableKey;
  label: string;
}

const props = defineProps<{
  /** 弹窗入口部门主键，管理员保存始终写回该部门，不跟随筛选条件漂移。 */
  entryDeptId?: HynTableKey;
  /** 打开弹窗时后端回显的管理员主键集合，作为保存差异比较基线。 */
  initialManagerUserIds: HynTableKey[];
  /** 初始管理员详情，用于跨分页标签回显昵称。 */
  initialManagerUsers: UserVO[];
  /** 部门筛选树选项，复用用户管理部门树接口。 */
  deptOptions: DeptTreeVO[];
  /** 弹窗可见状态；切换为 true 时刷新候选用户分页。 */
  visible: boolean;
}>();

const { t } = useAppI18n();
const { sys_normal_disable } = toRefs(useDict('sys_normal_disable'));
const users = ref<UserVO[]>([]);
const usersTotal = ref(0);
const usersLoading = ref(false);
const managerUserIdsByDeptKey = ref<Map<string, HynTableKey[]>>(new Map());
const managerUserMap = ref<Map<string, UserVO>>(new Map());
const managerLimit = 10;

/** 管理员候选用户查询条件，deptId 默认跟随当前打开的部门。 */
const userQuery = reactive<UserQuery>({
  pageNum: 1,
  pageSize: 10,
  userName: '',
  nickName: '',
  status: '',
  deptId: '',
  roleId: ''
});

const targetDeptKey = computed(() => normalizeDeptKey(props.entryDeptId));
const managerUserIds = computed<HynTableKey[]>({
  get: () => managerUserIdsByDeptKey.value.get(targetDeptKey.value) ?? [],
  set: ids => {
    setManagerUserIds(ids);
  }
});
const managerTags = computed<ManagerTag[]>(() =>
  managerUserIds.value.map(id => ({
    id,
    label: resolveManagerLabel(id)
  }))
);
// 部门负责人搜索字段只服务用户选择弹窗，避免把主页面筛选条件带入负责人绑定流程。
const userSearchFields = computed<HynFormField<UserQuery>[]>(() => [
  {
    key: 'deptId',
    label: t('app.systemUser.field.dept'),
    prop: 'deptId',
    type: 'treeSelect',
    data: props.deptOptions,
    props: { value: 'id', label: 'label', children: 'children' },
    valueKey: 'id',
    placeholder: t('app.systemUser.placeholder.dept'),
    clearable: false
  },
  {
    key: 'userName',
    label: t('app.systemUser.field.userName'),
    prop: 'userName',
    type: 'input',
    placeholder: t('app.systemUser.placeholder.userName'),
    clearable: true
  },
  {
    key: 'nickName',
    label: t('app.systemUser.field.nickName'),
    prop: 'nickName',
    type: 'input',
    placeholder: t('app.systemUser.placeholder.nickName'),
    clearable: true
  }
]);
// 用户表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const userColumns = computed<HynTableColumn<UserVO>[]>(() => [
  { key: 'userName', label: t('app.systemUser.field.userName'), prop: 'userName', minWidth: 150, overflowMode: 'ellipsis' },
  { key: 'nickName', label: t('app.systemUser.field.nickName'), prop: 'nickName', minWidth: 150, overflowMode: 'ellipsis' },
  { key: 'phonenumber', label: t('app.systemUser.field.phonenumber'), prop: 'phonenumber', minWidth: 140 },
  { key: 'status', label: t('app.systemUser.field.status'), prop: 'status', width: 100, slot: 'status' }
]);

watch(
  () => props.visible,
  visible => {
    if (!visible) {
      return;
    }
    resetQueryState(props.entryDeptId ?? '');
    void loadUsers();
  },
  { immediate: true }
);

watch(
  () => props.entryDeptId,
  deptId => {
    if (!props.visible || normalizeDeptKey(userQuery.deptId) === normalizeDeptKey(deptId)) {
      return;
    }
    resetQueryState(deptId ?? '');
    void loadUsers();
  }
);

watch(
  () => props.initialManagerUserIds,
  userIds => {
    setInitialManagerUserIds(userIds);
  },
  { immediate: true }
);

watch(
  () => props.initialManagerUsers,
  users => {
    cacheUsers(users);
  },
  { immediate: true }
);

watch(
  () => userQuery.deptId,
  (deptId, previousDeptId) => {
    if (!props.visible || normalizeDeptKey(deptId) === normalizeDeptKey(previousDeptId)) {
      return;
    }
    userQuery.pageNum = 1;
    void loadUsers();
  }
);

/** 返回用户列表稳定主键，供表格选择和分页刷新后保持一致判断。 */
const getUserRowKey = (row: UserVO): HynTableKey => row.userId;

/** 加载当前归属部门筛选条件下的用户分页。 */
async function loadUsers(): Promise<void> {
  usersLoading.value = true;
  try {
    const response = await listUser({ ...userQuery });
    // 候选列表刷新后缓存用户详情，跨分页已选标签仍能显示昵称。
    users.value = response.data.rows;
    usersTotal.value = response.data.total;
    cacheUsers(response.data.rows);
  } finally {
    usersLoading.value = false;
  }
}

/** 用户查询时重置到第一页。 */
function handleQuery(): void {
  userQuery.pageNum = 1;
  void loadUsers();
}

/** 重置用户查询条件，并回到打开弹窗时的部门。 */
function resetQuery(): void {
  const resetDeptId = props.entryDeptId ?? '';
  const shouldLoadAfterReset = normalizeDeptKey(userQuery.deptId) === normalizeDeptKey(resetDeptId);
  resetQueryState(resetDeptId);
  if (shouldLoadAfterReset) {
    void loadUsers();
  }
}

/** 同步表格勾选结果，并缓存已选用户详情用于标签展示。 */
function handleManagerSelectionChange(payload: HynTableSelectionChange<UserVO>): void {
  cacheUsers(payload.selectedRows);
  const nextUserIds = mergeCurrentPageManagerSelection(payload.selectedRowKeys);
  if (isSameManagerUserIdSet(nextUserIds, managerUserIds.value)) {
    return;
  }
  setManagerUserIds(nextUserIds);
}

/** 按用户主键移除管理员，供标签关闭复用。 */
function removeManagerById(userId: HynTableKey): void {
  setManagerUserIds(managerUserIds.value.filter(id => String(id) !== String(userId)));
}

/** 清空当前部门管理员选择。 */
function clearManagers(): void {
  setManagerUserIds([]);
}

/** 合并当前页勾选结果，避免表格只返回当前页数据时覆盖跨页或初始回显选择。 */
function mergeCurrentPageManagerSelection(selectedPageUserIds: HynTableKey[]): HynTableKey[] {
  const currentPageUserKeySet = new Set(getCurrentPageUserKeys().map(userId => String(userId)));
  return [
    ...managerUserIds.value.filter(userId => !currentPageUserKeySet.has(String(userId))),
    ...selectedPageUserIds
  ];
}

/** 返回当前用户分页里的主键集合，用于判断本次表格事件影响的选择范围。 */
function getCurrentPageUserKeys(): HynTableKey[] {
  return users.value.map(user => getUserRowKey(user));
}

/** 按集合语义比较管理员主键，避免表格回显事件重复写回并触发人数限制。 */
function isSameManagerUserIdSet(leftUserIds: HynTableKey[], rightUserIds: HynTableKey[]): boolean {
  const leftKeys = new Set(uniqueUserIds(leftUserIds).map(userId => String(userId)));
  const rightKeys = new Set(uniqueUserIds(rightUserIds).map(userId => String(userId)));
  if (leftKeys.size !== rightKeys.size) {
    return false;
  }
  // 管理员顺序没有业务含义，只要集合相同就不触发保存状态变化。
  return Array.from(leftKeys).every(userId => rightKeys.has(userId));
}

/** 写入目标部门的管理员主键集合，搜索筛选部门变化不会影响保存目标。 */
function setManagerUserIds(userIds: HynTableKey[]): void {
  const normalizedUserIds = normalizeManagerUserIds(userIds);
  const nextMap = new Map(managerUserIdsByDeptKey.value);
  if (targetDeptKey.value) {
    nextMap.set(targetDeptKey.value, normalizedUserIds);
  }
  managerUserIdsByDeptKey.value = nextMap;
}

/** 按后端回显初始化目标部门管理员集合，不因历史数据超过 UI 限制而截断。 */
function setInitialManagerUserIds(userIds: HynTableKey[]): void {
  const nextMap = new Map(managerUserIdsByDeptKey.value);
  if (targetDeptKey.value) {
    nextMap.set(targetDeptKey.value, uniqueUserIds(userIds));
  }
  managerUserIdsByDeptKey.value = nextMap;
}

/** 限制管理员选择数量，与页面提示和后端预期容量保持一致。 */
function normalizeManagerUserIds(userIds: HynTableKey[]): HynTableKey[] {
  const uniqueIds = uniqueUserIds(userIds);
  if (uniqueIds.length <= managerLimit) {
    return uniqueIds;
  }
  modal.msgWarning(t('app.systemDept.userSettings.managerLimitWarning', { max: managerLimit }));
  return uniqueIds.slice(0, managerLimit);
}

/** 去重管理员主键，避免分页勾选或回显数据重复导致提交多余 ID。 */
function uniqueUserIds(userIds: HynTableKey[]): HynTableKey[] {
  const knownKeys = new Set<string>();
  return userIds.filter(userId => {
    const key = String(userId);
    if (knownKeys.has(key)) {
      return false;
    }
    // 按字符串去重，兼容表格和接口返回的数字/字符串主键混用。
    knownKeys.add(key);
    return true;
  });
}

/** 缓存用户详情，避免跨分页选择后标签只能显示主键。 */
function cacheUsers(users: UserVO[]): void {
  const nextMap = new Map(managerUserMap.value);
  users.forEach(user => {
    nextMap.set(String(user.userId), user);
  });
  managerUserMap.value = nextMap;
}

/** 返回管理员标签文案，缺少详情时退回用户主键。 */
function resolveManagerLabel(userId: HynTableKey): string {
  const user = managerUserMap.value.get(String(userId));
  return user ? user.nickName || user.userName : String(userId);
}

/** 重置用户查询对象。 */
function resetQueryState(deptId: HynTableKey | ''): void {
  Object.assign(userQuery, {
    pageNum: 1,
    pageSize: 10,
    userName: '',
    nickName: '',
    status: '',
    deptId,
    roleId: ''
  });
}

/** 将部门主键归一化为字符串，供树节点和行数据稳定比较。 */
function normalizeDeptKey(deptId: unknown): string {
  if (deptId === null || deptId === undefined || deptId === '') {
    return '';
  }
  return String(deptId);
}

/** 返回目标部门当前管理员主键集合，供父弹窗确认保存时计算差异。 */
function getManagerUserIds(): HynTableKey[] {
  return managerUserIds.value;
}

defineExpose({
  getManagerUserIds
});
</script>

<style lang="scss" scoped>
.dept-manager-settings {
  display: flex;
  height: calc(90vh - 190px);
  max-height: calc(90vh - 190px);
  flex-direction: column;
  overflow: hidden;
}

.dept-manager-settings__notice {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 12px;
  border: 1px solid var(--el-color-primary-light-7);
  border-radius: 6px;
  background: var(--el-color-primary-light-9);
  color: var(--el-text-color-regular);
  font-size: 13px;
}

.dept-manager-settings__notice .el-icon {
  flex: none;
  color: var(--el-color-primary);
}

.dept-manager-settings__selected {
  padding: 14px 0 12px;
}

.dept-manager-settings__selected-title {
  display: flex;
  min-height: 28px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.dept-manager-settings__selected-title strong {
  color: var(--el-text-color-primary);
  font-size: 14px;
  font-weight: 600;
}

.dept-manager-settings__tags {
  display: flex;
  max-height: 64px;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
  overflow: auto;
}

.dept-manager-settings__empty {
  display: block;
  margin-top: 4px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.dept-manager-settings__query {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
  align-items: end;
  padding: 12px 0;
  border-top: 1px solid var(--app-surface-border);
  border-bottom: 1px solid var(--app-surface-border);
}

.dept-manager-settings__query-form {
  min-width: 0;
}

.dept-manager-settings__query-actions {
  display: flex;
  gap: 8px;
  align-items: center;
  padding-bottom: 16px;
}

.dept-manager-settings__table-title {
  padding: 12px 0 8px;
  color: var(--el-text-color-primary);
  font-size: 13px;
  font-weight: 600;
}

.dept-manager-settings :deep(.el-table.data-table) {
  flex: 1 1 auto;
  min-height: 0;
}

.dept-manager-settings :deep(.pagination-container) {
  margin-bottom: 0;
}

@media (max-width: 760px) {
  .dept-manager-settings__query {
    grid-template-columns: 1fr;
  }

  .dept-manager-settings__query-actions {
    justify-content: stretch;
  }

  .dept-manager-settings__query-actions .el-button {
    flex: 1;
  }
}
</style>
