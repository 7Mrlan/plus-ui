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

    <p class="dept-default-role-settings__inheritance-hint">
      <el-icon aria-hidden="true"><InfoFilled /></el-icon>
      <span>{{ t('app.systemDept.userSettings.defaultRoleInheritanceHint') }}</span>
    </p>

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
                ? t('app.systemDept.userSettings.selectedRoleReadyTitle', { role: selectedRoleNames.join(', ') || '-' })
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
 * `currentDept` 只用于只读展示，父弹窗保存的是 `defaultRoleIds` 最终集合。
 */
interface DefaultRoleForm {
  /** 当前设置目标部门的只读名称。 */
  currentDept: string;
  /** 新成员加入部门时自动分配的角色主键集合。 */
  defaultRoleIds: HynEntityKey[];
}

const props = defineProps<{
  /** 当前设置目标部门主键；空字符串表示弹窗尚未完成入口部门初始化。 */
  deptId: HynTableKey | '';
  /** 当前设置目标部门名称，用于只读展示和提示文案。 */
  deptName: string;
  /** 打开弹窗时部门详情回显的默认角色集合。 */
  initialDefaultRoleIds: HynEntityKey[];
}>();

const { t } = useAppI18n();
/** 下方信息卡展示已选角色名称，异步回显时由请求序号保护。 */
const selectedRoleNames = ref<string[]>([]);
let selectedRoleRequestId = 0;

/** 当前活动部门的默认角色表单状态，随父弹窗切换部门时整体回填。 */
const roleForm = reactive<DefaultRoleForm>({
  currentDept: '',
  defaultRoleIds: []
});
/** 清空选择时直接呈现未设置状态。 */
const hasDefaultRole = computed(() => roleForm.defaultRoleIds.length > 0);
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
    key: 'defaultRoleIds',
    label: t('app.systemDept.userSettings.defaultRole'),
    prop: 'defaultRoleIds',
    type: 'remoteSelect',
    multiple: true,
    adapter: roleEntityAdapter,
    searchParam: 'roleName',
    pageSize: 20,
    placeholder: t('app.systemDept.userSettings.defaultRolePlaceholder'),
    clearable: true,
    teleported: true
  }
]);

watch(
  () => [props.deptId, props.deptName, props.initialDefaultRoleIds] as const,
  () => {
    syncFormFromActiveDept();
  },
  { immediate: true }
);

watch(
  () => [...roleForm.defaultRoleIds],
  roleIds => {
    void syncSelectedRoleNames(roleIds);
  },
  { immediate: true }
);

/** 按当前目标部门回填默认角色集合，避免编辑时改动部门详情的原数组。 */
function syncFormFromActiveDept(): void {
  roleForm.currentDept = props.deptName || '-';
  roleForm.defaultRoleIds = [...props.initialDefaultRoleIds];
}

/** 根据所选角色主键回显名称，过期响应不得覆盖最新选择。 */
async function syncSelectedRoleNames(roleIds: HynEntityKey[]): Promise<void> {
  const requestId = ++selectedRoleRequestId;
  // 新角色名称尚未返回时先清空旧展示，避免切换选择后短暂显示上一次的角色。
  selectedRoleNames.value = [];
  if (roleIds.length === 0) {
    return;
  }
  const roles = await roleEntityAdapter.fetchByKeys(roleIds);
  if (requestId !== selectedRoleRequestId) {
    return;
  }
  selectedRoleNames.value = roles.map(role => roleEntityAdapter.getLabel(role));
}

/** 返回默认角色最终集合，供父弹窗与初始集合比较后提交。 */
function getDefaultRoleIds(): HynEntityKey[] {
  return [...roleForm.defaultRoleIds];
}

defineExpose({
  getDefaultRoleIds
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

.dept-default-role-settings__inheritance-hint {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: -8px 0 8px 96px;
  color: var(--el-text-color-regular);
  font-size: 12px;
  line-height: 1.6;
}

.dept-default-role-settings__inheritance-hint .el-icon {
  flex: none;
  margin-top: 3px;
  color: var(--el-color-primary);
  font-size: 14px;
}

.dept-default-role-settings__form.is-label-stacked + .dept-default-role-settings__inheritance-hint {
  margin-left: 0;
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
