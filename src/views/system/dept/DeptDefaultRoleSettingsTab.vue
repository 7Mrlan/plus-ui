<template>
  <div class="dept-default-role-settings">
    <header class="dept-default-role-settings__heading">
      <span class="dept-default-role-settings__icon">
        <el-icon><KeyIcon /></el-icon>
      </span>
      <h3>{{ t('app.systemDept.userSettings.defaultRoleTab') }}</h3>
    </header>

    <div class="dept-default-role-settings__notice">
      <el-icon><InfoFilled /></el-icon>
      <span>{{ t('app.systemDept.userSettings.defaultRoleNotice') }}</span>
    </div>

    <hyn-form
      :model="roleForm"
      :fields="roleFormFields"
      label-width="96px"
      :columns="1"
      class="dept-default-role-settings__form"
    />

    <div class="dept-default-role-settings__selected">
      <span class="dept-default-role-settings__selected-title">{{ t('app.systemDept.userSettings.selectedRoleInfo') }}</span>
      <div class="dept-default-role-settings__role-card" :class="{ 'is-ready': hasDefaultRole }">
        <span class="dept-default-role-settings__role-icon">
          <el-icon><UserFilled /></el-icon>
        </span>
        <div>
          <strong>
            {{
              hasDefaultRole
                ? t('app.systemDept.userSettings.selectedRoleReadyTitle', { role: selectedRoleName })
                : t('app.systemDept.userSettings.selectedRoleEmptyTitle')
            }}
          </strong>
          <p>
            {{
              hasDefaultRole
                ? t('app.systemDept.userSettings.selectedRoleReadyDesc')
                : t('app.systemDept.userSettings.selectedRoleEmptyDesc')
            }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup name="DeptDefaultRoleSettingsTab" lang="ts">
import { InfoFilled, Key as KeyIcon, UserFilled } from '@element-plus/icons-vue';
import type { HynEntityKey, HynFormField, HynTableKey } from '@/components/Hyn/types';
import { roleEntityAdapter } from '@/components/Hyn/adapters/system';
import { useAppI18n } from '@/utils/i18n';

/**
 * 部门默认角色设置表单。
 *
 * @remarks
 * `currentDept` 只用于只读展示，真正保存给父弹窗的是可清空的 `defaultRoleId`。
 */
interface DefaultRoleForm {
  currentDept: string;
  defaultRoleId: HynEntityKey | null;
}

const props = defineProps<{
  /** 当前设置目标部门主键；空字符串表示弹窗尚未完成入口部门初始化。 */
  deptId: HynTableKey | '';
  /** 当前设置目标部门名称，用于只读展示和提示文案。 */
  deptName: string;
  /** 打开弹窗时后端回显的默认角色主键，作为保存差异比较基线。 */
  initialDefaultRoleId: HynEntityKey | null;
}>();

const { t } = useAppI18n();
const selectedRoleName = ref('-');
let selectedRoleRequestId = 0;

/** 当前活动部门的默认角色表单状态，随父弹窗切换部门时整体回填。 */
const roleForm = reactive<DefaultRoleForm>({
  currentDept: '',
  defaultRoleId: null
});
const hasDefaultRole = computed(() => roleForm.defaultRoleId !== null && roleForm.defaultRoleId !== '');
// 角色表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
const roleFormFields = computed<HynFormField<DefaultRoleForm>[]>(() => [
  {
    key: 'currentDept',
    label: t('app.systemDept.userSettings.currentDeptLabel'),
    prop: 'currentDept',
    type: 'input',
    readonly: true,
    disabled: true
  },
  {
    key: 'defaultRoleId',
    label: t('app.systemDept.userSettings.defaultRole'),
    prop: 'defaultRoleId',
    type: 'remoteSelect',
    adapter: roleEntityAdapter,
    searchParam: 'roleName',
    pageSize: 20,
    placeholder: t('app.systemDept.userSettings.defaultRolePlaceholder'),
    clearable: true,
    teleported: true
  }
]);

watch(
  () => [props.deptId, props.deptName, props.initialDefaultRoleId] as const,
  () => {
    syncFormFromActiveDept();
  },
  { immediate: true }
);

watch(
  () => roleForm.defaultRoleId,
  roleId => {
    void syncSelectedRoleName(roleId);
  }
);

/** 按当前目标部门回填默认角色表单，初始值来自部门详情的 defaultRoleId。 */
function syncFormFromActiveDept(): void {
  roleForm.currentDept = props.deptName || '-';
  roleForm.defaultRoleId = normalizeDefaultRoleId(props.initialDefaultRoleId);
}

/** 根据默认角色主键回显角色名称，用于下方已选信息卡。 */
async function syncSelectedRoleName(roleId: HynEntityKey | null): Promise<void> {
  const requestId = ++selectedRoleRequestId;
  const normalizedRoleId = normalizeDefaultRoleId(roleId);
  if (normalizedRoleId === null) {
    selectedRoleName.value = '-';
    return;
  }
  const [role] = await roleEntityAdapter.fetchByKeys([normalizedRoleId]);
  if (requestId !== selectedRoleRequestId || normalizeRoleCompareKey(roleForm.defaultRoleId) !== normalizeRoleCompareKey(normalizedRoleId)) {
    return;
  }
  selectedRoleName.value = role ? roleEntityAdapter.getLabel(role) : '-';
}

/** 将清空态统一为 null，保存差异比较和接口提交都按同一语义处理。 */
function normalizeDefaultRoleId(roleId: HynEntityKey | null | undefined): HynEntityKey | null {
  if (roleId === null || roleId === undefined || roleId === '') {
    return null;
  }
  return roleId;
}

/** 将默认角色主键转为比较 key，避免数字和字符串形态导致回显请求被误判为过期。 */
function normalizeRoleCompareKey(roleId: HynEntityKey | null | undefined): string | null {
  const normalizedRoleId = normalizeDefaultRoleId(roleId);
  return normalizedRoleId === null ? null : String(normalizedRoleId);
}

/** 返回当前选择的默认角色主键，供父弹窗确认保存时计算差异。 */
function getDefaultRoleId(): HynEntityKey | null {
  return normalizeDefaultRoleId(roleForm.defaultRoleId);
}

defineExpose({
  getDefaultRoleId
});
</script>

<style lang="scss" scoped>
.dept-default-role-settings {
  display: flex;
  max-height: calc(90vh - 190px);
  flex-direction: column;
  overflow: auto;
}

.dept-default-role-settings__heading {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dept-default-role-settings__heading h3 {
  margin: 0;
  color: var(--el-text-color-primary);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0;
}

.dept-default-role-settings__icon {
  display: inline-flex;
  width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-size: 17px;
}

.dept-default-role-settings__notice {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  padding: 9px 12px;
  border: 1px solid var(--el-color-primary-light-7);
  border-radius: 6px;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-size: 13px;
}

.dept-default-role-settings__notice .el-icon {
  flex: none;
}

.dept-default-role-settings__form {
  margin-top: 16px;
}

.dept-default-role-settings__selected {
  margin-top: 8px;
  padding: 16px;
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
}

.dept-default-role-settings__selected-title {
  display: block;
  margin-bottom: 12px;
  color: var(--el-text-color-regular);
  font-size: 13px;
}

.dept-default-role-settings__role-card {
  display: flex;
  gap: 12px;
  align-items: center;
  min-height: 76px;
}

.dept-default-role-settings__role-icon {
  display: inline-flex;
  width: 42px;
  height: 42px;
  flex: none;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--el-color-primary-light-8);
  color: var(--el-color-primary);
  font-size: 20px;
}

.dept-default-role-settings__role-card.is-ready .dept-default-role-settings__role-icon {
  background: var(--el-color-success-light-8);
  color: var(--el-color-success);
}

.dept-default-role-settings__role-card strong {
  display: block;
  color: var(--el-text-color-primary);
  font-size: 14px;
  font-weight: 600;
}

.dept-default-role-settings__role-card p {
  margin: 4px 0 0;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.5;
}
</style>
