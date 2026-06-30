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

interface DefaultRoleForm {
  currentDept: string;
  defaultRoleId: HynEntityKey | null;
  roleRemark: string;
}

const props = defineProps<{
  deptId: HynTableKey | '';
  deptName: string;
}>();

const { t } = useAppI18n();
const defaultRoleIdByDeptKey = ref<Map<string, HynEntityKey | null>>(new Map());
const roleRemarkByDeptKey = ref<Map<string, string>>(new Map());
const selectedRoleNameByDeptKey = ref<Map<string, string>>(new Map());

const activeDeptKey = computed(() => normalizeDeptKey(props.deptId));
const roleForm = reactive<DefaultRoleForm>({
  currentDept: '',
  defaultRoleId: null,
  roleRemark: ''
});
const hasDefaultRole = computed(() => roleForm.defaultRoleId !== null && roleForm.defaultRoleId !== '');
const selectedRoleName = computed(() => selectedRoleNameByDeptKey.value.get(activeDeptKey.value) || '-');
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
  },
  {
    key: 'roleRemark',
    label: t('app.systemDept.userSettings.roleDescription'),
    prop: 'roleRemark',
    type: 'textarea',
    rows: 4,
    maxlength: 100,
    showWordLimit: true,
    placeholder: t('app.systemDept.userSettings.roleDescriptionPlaceholder')
  }
]);

watch(
  () => [props.deptId, props.deptName] as const,
  () => {
    syncFormFromActiveDept();
  },
  { immediate: true }
);

watch(
  () => roleForm.defaultRoleId,
  roleId => {
    const nextMap = new Map(defaultRoleIdByDeptKey.value);
    if (activeDeptKey.value) {
      nextMap.set(activeDeptKey.value, roleId);
    }
    defaultRoleIdByDeptKey.value = nextMap;
    void syncSelectedRoleName(roleId);
  }
);

watch(
  () => roleForm.roleRemark,
  remark => {
    const nextMap = new Map(roleRemarkByDeptKey.value);
    if (activeDeptKey.value) {
      nextMap.set(activeDeptKey.value, remark);
    }
    roleRemarkByDeptKey.value = nextMap;
  }
);

/** 按当前活动部门回填默认角色表单，切换部门时互不覆盖已编辑值。 */
function syncFormFromActiveDept(): void {
  roleForm.currentDept = props.deptName || '-';
  roleForm.defaultRoleId = defaultRoleIdByDeptKey.value.get(activeDeptKey.value) ?? null;
  roleForm.roleRemark = roleRemarkByDeptKey.value.get(activeDeptKey.value) ?? '';
}

/** 根据默认角色主键回显角色名称，用于下方已选信息卡。 */
async function syncSelectedRoleName(roleId: HynEntityKey | null): Promise<void> {
  const deptKey = activeDeptKey.value;
  if (!deptKey) {
    return;
  }
  const nextMap = new Map(selectedRoleNameByDeptKey.value);
  if (roleId === null || roleId === '') {
    nextMap.delete(deptKey);
    selectedRoleNameByDeptKey.value = nextMap;
    return;
  }
  const [role] = await roleEntityAdapter.fetchByKeys([roleId]);
  if (defaultRoleIdByDeptKey.value.get(deptKey) !== roleId) {
    return;
  }
  if (!role) {
    nextMap.delete(deptKey);
    selectedRoleNameByDeptKey.value = nextMap;
    return;
  }
  nextMap.set(deptKey, roleEntityAdapter.getLabel(role));
  selectedRoleNameByDeptKey.value = nextMap;
}

/** 将部门主键归一化为字符串，供不同来源的部门值稳定比较。 */
function normalizeDeptKey(deptId: unknown): string {
  if (deptId === null || deptId === undefined || deptId === '') {
    return '';
  }
  return String(deptId);
}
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
