<template>
  <hyn-dialog
    v-model="visible"
    :title="dialogTitle"
    width="min(1040px, calc(100vw - 32px))"
    top="5vh"
    destroy-on-close
    @confirm="handleSave"
    @cancel="handleCancel"
    @closed="resetDialog"
  >
    <el-tabs v-model="activeTab" stretch class="dept-user-settings-tabs">
      <el-tab-pane name="manager">
        <template #label>
          <span class="dept-user-settings-tabs__label">
            <el-icon><UserFilled /></el-icon>
            <span>{{ t('app.systemDept.userSettings.managerTab') }}</span>
          </span>
        </template>
        <dept-manager-settings-tab
          v-model:dept-id="activeDeptId"
          :visible="visible"
          :dept-options="deptOptions"
          :entry-dept-id="entryDept?.deptId"
        />
      </el-tab-pane>
      <el-tab-pane name="defaultRole">
        <template #label>
          <span class="dept-user-settings-tabs__label">
            <el-icon><KeyIcon /></el-icon>
            <span>{{ t('app.systemDept.userSettings.defaultRoleTab') }}</span>
          </span>
        </template>
        <dept-default-role-settings-tab :dept-id="activeDeptId" :dept-name="activeDeptName" />
      </el-tab-pane>
    </el-tabs>
  </hyn-dialog>
</template>

<script setup name="DeptUserSettingsDialog" lang="ts">
import { Key as KeyIcon, UserFilled } from '@element-plus/icons-vue';
import type { HynTableKey } from '@/components/Hyn/types';
import type { DeptTreeVO, DeptVO } from '@/api/system/dept/types';
import { deptTreeSelect } from '@/api/system/user';
import modal from '@/plugins/modal';
import { useAppI18n } from '@/utils/i18n';
import DeptDefaultRoleSettingsTab from './DeptDefaultRoleSettingsTab.vue';
import DeptManagerSettingsTab from './DeptManagerSettingsTab.vue';

type DeptUserSettingsTab = 'manager' | 'defaultRole';

const { t } = useAppI18n();
const visible = ref(false);
const activeTab = ref<DeptUserSettingsTab>('manager');
const entryDept = ref<DeptVO>();
const activeDeptId = ref<HynTableKey | ''>('');
const deptOptions = ref<DeptTreeVO[]>([]);

const activeDeptName = computed(() => resolveDeptName(activeDeptId.value));
const dialogTitle = computed(() => t('app.systemDept.userSettings.title', { name: activeDeptName.value }));

/** 打开部门用户设置弹窗，并将入口部门作为默认活动部门。 */
async function openDialog(dept: DeptVO): Promise<void> {
  resetDialog();
  entryDept.value = dept;
  activeDeptId.value = dept.deptId;
  activeTab.value = 'manager';
  visible.value = true;
  await loadDeptOptions();
}

/** 加载部门树筛选项，复用用户管理部门树接口。 */
async function loadDeptOptions(): Promise<void> {
  if (deptOptions.value.length > 0) {
    return;
  }
  const response = await deptTreeSelect();
  deptOptions.value = response.data;
}

/** 保存部门用户设置；真实接口发布前不向占位路径发起请求。 */
function handleSave(): void {
  modal.msgWarning(t('app.systemDept.userSettings.apiPending'));
}

/** 取消弹窗。 */
function handleCancel(): void {
  visible.value = false;
}

/** 关闭后清理弹窗内状态，避免下次打开继承旧部门。 */
function resetDialog(): void {
  activeTab.value = 'manager';
  entryDept.value = undefined;
  activeDeptId.value = '';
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
