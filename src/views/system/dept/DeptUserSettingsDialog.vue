<template>
  <hyn-dialog
    v-model="visible"
    :title="dialogTitle"
    width="min(1040px, calc(100vw - 32px))"
    top="5vh"
    destroy-on-close
    :confirm-loading="isDialogBusy"
    @confirm="handleSave"
    @cancel="handleCancel"
    @closed="resetDialog"
  >
    <el-tabs v-model="activeTab" v-loading="settingsLoading" stretch class="dept-user-settings-tabs">
      <el-tab-pane name="manager">
        <template #label>
          <span class="dept-user-settings-tabs__label">
            <el-icon><UserFilled /></el-icon>
            <span>{{ t('app.systemDept.userSettings.managerTab') }}</span>
          </span>
        </template>
        <dept-manager-settings-tab
          ref="managerSettingsTabRef"
          :visible="visible"
          :dept-options="deptOptions"
          :entry-dept-id="targetDeptId"
          :initial-manager-user-ids="initialManagerUserIds"
          :initial-manager-users="initialManagerUsers"
        />
      </el-tab-pane>
      <el-tab-pane name="defaultRole">
        <template #label>
          <span class="dept-user-settings-tabs__label">
            <el-icon><KeyIcon /></el-icon>
            <span>{{ t('app.systemDept.userSettings.defaultRoleTab') }}</span>
          </span>
        </template>
        <dept-default-role-settings-tab
          ref="defaultRoleSettingsTabRef"
          :dept-id="targetDeptId"
          :dept-name="targetDeptName"
          :initial-default-role-id="initialDefaultRoleId"
        />
      </el-tab-pane>
    </el-tabs>
  </hyn-dialog>
</template>

<script setup name="DeptUserSettingsDialog" lang="ts">
import { Key as KeyIcon, UserFilled } from '@element-plus/icons-vue';
import type { HynEntityKey, HynTableKey } from '@/components/Hyn/types';
import { userEntityAdapter } from '@/components/Hyn/adapters/system';
import { getDept, setDeptDefaultRole } from '@/api/system/dept';
import type { DeptTreeVO, DeptVO } from '@/api/system/dept/types';
import { listDeptUsers, replaceDeptAdmins } from '@/api/system/deptUser';
import { deptTreeSelect } from '@/api/system/user';
import type { UserVO } from '@/api/system/user/types';
import modal from '@/plugins/modal';
import { useAppI18n } from '@/utils/i18n';
import DeptDefaultRoleSettingsTab from './DeptDefaultRoleSettingsTab.vue';
import DeptManagerSettingsTab from './DeptManagerSettingsTab.vue';

type DeptUserSettingsTab = 'manager' | 'defaultRole';

const emit = defineEmits<{
  /** 默认角色或管理员保存成功后通知父页面刷新部门列表。 */
  saved: [];
}>();

const { t } = useAppI18n();
const visible = ref(false);
const settingsLoading = ref(false);
const saveLoading = ref(false);
const activeTab = ref<DeptUserSettingsTab>('manager');
const entryDept = ref<DeptVO>();
// 部门选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const deptOptions = ref<DeptTreeVO[]>([]);
const initialManagerUserIds = ref<HynTableKey[]>([]);
const initialManagerUsers = ref<UserVO[]>([]);
const initialDefaultRoleId = ref<HynEntityKey | null>(null);
const managerSettingsTabRef = ref<InstanceType<typeof DeptManagerSettingsTab>>();
const defaultRoleSettingsTabRef = ref<InstanceType<typeof DeptDefaultRoleSettingsTab>>();
let settingsRequestId = 0;

const targetDeptId = computed<HynTableKey | ''>(() => entryDept.value?.deptId ?? '');
const targetDeptName = computed(() => resolveDeptName(targetDeptId.value));
const dialogTitle = computed(() => t('app.systemDept.userSettings.title', { name: targetDeptName.value }));
const isDialogBusy = computed(() => settingsLoading.value || saveLoading.value);

/** 打开部门用户设置弹窗，并将入口部门作为默认活动部门。 */
async function openDialog(dept: DeptVO): Promise<void> {
  resetDialog();
  const requestId = ++settingsRequestId;
  entryDept.value = dept;
  activeTab.value = 'manager';
  visible.value = true;
  settingsLoading.value = true;
  try {
    // 部门树和当前设置并行加载；requestId 防止快速切换部门时旧响应回写。
    await Promise.all([loadDeptOptions(), loadInitialSettings(dept.deptId, requestId)]);
  } finally {
    if (requestId === settingsRequestId) {
      settingsLoading.value = false;
    }
  }
}

/** 加载部门树筛选项，复用用户管理部门树接口。 */
async function loadDeptOptions(): Promise<void> {
  if (deptOptions.value.length > 0) {
    return;
  }
  const response = await deptTreeSelect();
  deptOptions.value = response.data;
}

/** 加载弹窗初始设置，作为确认保存时的差异比较基线。 */
async function loadInitialSettings(deptId: HynTableKey, requestId: number): Promise<void> {
  const [deptResponse, managerResponse] = await Promise.all([getDept(deptId), listDeptUsers(deptId)]);
  const managerUserIds = managerResponse.data.map(item => item.userId);
  const managerUsers = managerUserIds.length > 0 ? await userEntityAdapter.fetchByKeys(managerUserIds) : [];
  if (requestId !== settingsRequestId) {
    return;
  }
  // 这些初始值是保存时的差异比较基线，不能在子 Tab 内自行覆盖。
  entryDept.value = deptResponse.data;
  initialDefaultRoleId.value = normalizeOptionalKey(deptResponse.data.defaultRoleId);
  initialManagerUserIds.value = managerUserIds;
  initialManagerUsers.value = managerUsers;
}

/** 保存部门用户设置，只提交发生变化的默认角色或管理员最终集合。 */
async function handleSave(): Promise<void> {
  if (isDialogBusy.value) {
    return;
  }
  const deptId = targetDeptId.value;
  if (!deptId) {
    throw new Error('部门用户设置保存失败：缺少入口部门主键');
  }
  const currentDefaultRoleId = normalizeOptionalKey(defaultRoleSettingsTabRef.value?.getDefaultRoleId());
  const currentManagerUserIds = managerSettingsTabRef.value?.getManagerUserIds() ?? [];
  const shouldSaveDefaultRole = !areOptionalKeysEqual(currentDefaultRoleId, initialDefaultRoleId.value);
  const shouldSaveManagers = !areKeySetsEqual(currentManagerUserIds, initialManagerUserIds.value);
  if (!shouldSaveDefaultRole && !shouldSaveManagers) {
    visible.value = false;
    return;
  }
  saveLoading.value = true;
  try {
    // 只提交发生变化的设置，避免无意义请求覆盖后台并发修改。
    if (shouldSaveDefaultRole) {
      await setDeptDefaultRole({
        deptId: toApiIntegerId(deptId, 'deptId'),
        defaultRoleId: currentDefaultRoleId === null ? null : toApiIntegerId(currentDefaultRoleId, 'defaultRoleId')
      });
    }
    if (shouldSaveManagers) {
      await replaceDeptAdmins({
        deptId: toApiIntegerId(deptId, 'deptId'),
        userIds: currentManagerUserIds.map((userId, index) => toApiIntegerId(userId, `userIds[${index}]`))
      });
    }
    modal.msgSuccess(t('app.systemDept.userSettings.saveSuccess'));
    visible.value = false;
    emit('saved');
  } finally {
    saveLoading.value = false;
  }
}

/** 取消弹窗。 */
function handleCancel(): void {
  visible.value = false;
}

/** 关闭后清理弹窗内状态，避免下次打开继承旧部门。 */
function resetDialog(): void {
  settingsRequestId += 1;
  settingsLoading.value = false;
  saveLoading.value = false;
  activeTab.value = 'manager';
  entryDept.value = undefined;
  initialManagerUserIds.value = [];
  initialManagerUsers.value = [];
  initialDefaultRoleId.value = null;
}

/** 将可清空的主键归一化，避免空字符串和 null 被误判为不同设置。 */
function normalizeOptionalKey(key: HynEntityKey | HynTableKey | null | undefined): HynEntityKey | null {
  if (key === null || key === undefined || key === '') {
    return null;
  }
  return key;
}

/** 比较可清空主键，保存时只关心真实业务值是否变化。 */
function areOptionalKeysEqual(left: HynEntityKey | null, right: HynEntityKey | null): boolean {
  return normalizeCompareKey(left) === normalizeCompareKey(right);
}

/** 按集合语义比较主键数组，管理员选择顺序变化不触发保存。 */
function areKeySetsEqual(left: HynTableKey[], right: HynTableKey[]): boolean {
  const leftSet = new Set(left.map(key => String(key)));
  const rightSet = new Set(right.map(key => String(key)));
  if (leftSet.size !== rightSet.size) {
    return false;
  }
  // 管理员保存只关心最终集合，拖动或分页选择造成的顺序变化不应触发保存。
  return [...leftSet].every(key => rightSet.has(key));
}

/** 归一化比较用主键，空值统一视为 null。 */
function normalizeCompareKey(key: HynEntityKey | HynTableKey | null): string | null {
  if (key === null || key === '') {
    return null;
  }
  return String(key);
}

/** 将前端主键转换为 Swagger 契约要求的整数请求字段。 */
function toApiIntegerId(value: HynEntityKey | HynTableKey, fieldName: string): number {
  if (value === '') {
    throw new Error(`部门用户设置参数错误：${fieldName} 不能为空`);
  }
  const numericValue = Number(value);
  if (!Number.isSafeInteger(numericValue)) {
    throw new Error(`部门用户设置参数错误：${fieldName}=${String(value)} 不是有效整数`);
  }
  // Swagger 契约要求整数 ID，这里显式校验后再提交，避免空字符串被 Number 转成 0。
  return numericValue;
}

/** 将部门主键归一化为字符串，供树节点和行数据稳定比较。 */
function normalizeDeptKey(deptId: unknown): string {
  if (deptId === null || deptId === undefined || deptId === '') {
    return '';
  }
  return String(deptId);
}

/** 解析当前活动部门名称，部门树尚未加载时回退到入口部门。 */
function resolveDeptName(deptId: HynTableKey | ''): string {
  const deptKey = normalizeDeptKey(deptId);
  if (!deptKey) {
    return entryDept.value?.deptName || '-';
  }
  const treeNode = findDeptOptionByKey(deptOptions.value, deptKey);
  if (treeNode) {
    return treeNode.label;
  }
  if (entryDept.value && normalizeDeptKey(entryDept.value.deptId) === deptKey) {
    return entryDept.value.deptName;
  }
  return '-';
}

/** 在部门树中递归查找当前选择的部门节点。 */
function findDeptOptionByKey(options: DeptTreeVO[], deptKey: string): DeptTreeVO | undefined {
  for (const option of options) {
    if (normalizeDeptKey(option.id) === deptKey) {
      return option;
    }
    // 部门树深度由后端组织结构决定，递归查找比只查根节点更可靠。
    const matchedChild = findDeptOptionByKey(option.children ?? [], deptKey);
    if (matchedChild) {
      return matchedChild;
    }
  }
  return undefined;
}

defineExpose({
  openDialog
});
</script>

<style lang="scss" scoped>
.dept-user-settings-tabs {
  min-height: 0;
}

.dept-user-settings-tabs__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}

.dept-user-settings-tabs :deep(.el-tabs__header) {
  margin-bottom: 16px;
}

.dept-user-settings-tabs :deep(.el-tabs__nav-wrap::after) {
  height: 1px;
}

.dept-user-settings-tabs :deep(.el-tabs__item) {
  height: 44px;
}
</style>
