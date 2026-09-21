<template>
  <div class="p-2 app-container auth-role-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel auth-role-info">
        <template #header>
          <div class="panel-heading">
            <div>
              <h2 class="auth-role-heading">{{ t('app.systemUser.authRole.basicInfo') }}</h2>
            </div>
          </div>
        </template>
        <div class="auth-role-info__content">
          <div class="auth-role-info__tags" role="list" :aria-label="t('app.systemUser.authRole.basicInfo')">
            <el-tag class="auth-role-info__tag" effect="plain" role="listitem">
              <span class="auth-role-info__tag-label">{{ t('app.systemUser.field.nickName') }}</span>
              <span class="auth-role-info__tag-value">{{ form.nickName }}</span>
            </el-tag>
            <el-tag class="auth-role-info__tag" effect="plain" role="listitem">
              <span class="auth-role-info__tag-label">{{ t('app.systemUser.field.loginAccount') }}</span>
              <span class="auth-role-info__tag-value">{{ form.userName }}</span>
            </el-tag>
          </div>
          <el-form
            :model="roleNameForm"
            :inline="true"
            class="query-form auth-role-search-form"
            @submit.prevent="handleRoleNameSearch"
          >
            <el-form-item :label="t('app.systemRole.field.roleName')" prop="roleName">
              <el-input
                v-model="roleNameForm.roleName"
                :placeholder="t('app.systemRole.placeholder.roleName')"
                clearable
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" icon="Search" native-type="button" @click="handleRoleNameSearch">
                {{ t('app.common.search') }}
              </el-button>
              <el-button icon="Refresh" native-type="button" @click="resetRoleNameSearch">
                {{ t('app.common.reset') }}
              </el-button>
            </el-form-item>
          </el-form>
        </div>
      </el-card>
    </div>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <h2 class="auth-role-heading">{{ t('app.systemUser.authRole.roleInfo') }}</h2>
          </div>
          <div class="toolbar-actions">
            <el-button type="primary" @click="submitForm()">{{ t('app.common.submit') }}</el-button>
            <el-button @click="close()">{{ t('app.common.back') }}</el-button>
          </div>
        </div>
      </template>
      <div class="auth-role-selected">
        <div class="auth-role-selected__title">
          <strong>{{ t('app.systemUser.authRole.selectedSummary', { total: roleIds.length }) }}</strong>
          <div class="auth-role-selected__actions">
            <el-button
              v-if="hasSelectedRoleOverflow"
              class="auth-role-selected__toggle"
              text
              type="primary"
              :icon="selectedRolesExpanded ? ArrowUp : ArrowDown"
              @click="toggleSelectedRolesExpanded"
            >
              {{
                selectedRolesExpanded
                  ? t('app.systemUser.authRole.collapseSelected')
                  : t('app.systemUser.authRole.showMoreSelected')
              }}
            </el-button>
            <el-button v-if="hasRemovableSelectedRoles" text type="primary" @click="clearSelectedRoles">
              {{ t('app.common.clear') }}
            </el-button>
          </div>
        </div>
        <div
          v-if="selectedRoleTags.length"
          class="auth-role-selected__tag-shell"
          :class="{ 'is-expanded': selectedRolesExpanded }"
        >
          <div ref="selectedTagsRef" class="auth-role-selected__tags">
            <el-tag
              v-for="tag in selectedRoleTags"
              :key="tag.id"
              :closable="canRemoveRoleTag(tag.id)"
              @close="removeRoleById(tag.id)"
            >
              {{ tag.label }}
            </el-tag>
          </div>
        </div>
        <span v-else class="auth-role-selected__empty">{{ t('app.systemUser.authRole.noSelectedRoles') }}</span>
      </div>
      <hyn-virtual-table
        class="data-table"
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
import type { LocationQueryRaw, LocationQueryValue } from 'vue-router';
import { ArrowDown, ArrowUp } from '@element-plus/icons-vue';
import type { RoleVO } from '@/api/system/role/types';
import type { UserAuthRolePayload, UserForm } from '@/api/system/user/types';
import type {
  HynVirtualTableColumn,
  HynVirtualTableKey,
  HynVirtualTableSelectAllChange,
  HynVirtualTableSelectionChange
} from '@/components/Hyn/types';
import { getAuthRole, updateAuthRole } from '@/api/system/user';
import modal from '@/plugins/modal';
import tab from '@/plugins/tab';
import { useAppI18n } from '@/utils/i18n';

/** 已选角色标签，保存主键和展示名用于跨分页回显。 */
interface RoleTag {
  id: HynVirtualTableKey;
  label: string;
}

/** 返回用户列表时允许带回的查询字段白名单，避免授权页内部状态污染列表筛选。 */
const userListReturnQueryKeys = [
  'userName',
  'nickName',
  'phonenumber',
  'status',
  'deptId',
  'roleId',
  'pageNum',
  'pageSize',
  'beginTime',
  'endTime'
] as const;

const route = useRoute();
const router = useRouter();
const { t } = useAppI18n();

const loading = ref(true);
/** 角色名称表单只保存输入态，筛选结果在用户明确提交查询后更新。 */
const roleNameForm = reactive({
  /** 保留尚未提交的角色名称输入，允许用户编辑或重置搜索条件。 */
  roleName: ''
});
/** 已提交的角色名称关键词，仅在接口返回的可授权候选角色中匹配。 */
const roleNameFilter = ref('');
const pageNum = ref(1);
const pageSize = ref(10);
const roleIds = ref<HynVirtualTableKey[]>([]);
const roles = ref<RoleVO[]>([]);
const selectedRoles = ref<RoleVO[]>([]);
const selectedRolesExpanded = ref(false);
const hasSelectedRoleOverflow = ref(false);
const selectedTagsRef = ref<HTMLElement | null>(null);
/** 当前授权目标用户资料，只承载页面标题和提交所需的用户主键。 */
const form = ref<Partial<UserForm>>({
  nickName: undefined,
  userName: '',
  userId: undefined
});
let selectedTagsResizeObserver: ResizeObserver | null = null;
let selectedTagsMeasureFrame: number | null = null;
let selectedTagsMeasureTimer: number | null = null;
let selectedTagsMeasurementActive = false;
let selectedTagsWindowResizeBound = false;

/** 按已提交的名称关键词过滤候选角色；空角色名不匹配，且不会阻断搜索。 */
const filteredRoles = computed(() => {
  const keyword = roleNameFilter.value;
  return keyword ? roles.value.filter(role => role.roleName?.toLowerCase().includes(keyword) ?? false) : roles.value;
});
/** 分页总数始终对应当前筛选结果，避免过滤后分页器仍显示未筛选数量。 */
const total = computed(() => filteredRoles.value.length);
/** 对筛选结果切片，确保角色名称查询与现有前端分页使用同一候选集合。 */
const pagedRoles = computed(() =>
  filteredRoles.value.slice((pageNum.value - 1) * pageSize.value, pageNum.value * pageSize.value)
);
const roleMap = computed(() => {
  const nextMap = new Map<string, RoleVO>();
  roles.value.forEach(role => nextMap.set(String(role.roleId), role));
  selectedRoles.value.forEach(role => nextMap.set(String(role.roleId), role));
  return nextMap;
});
const selectedRoleTags = computed<RoleTag[]>(() =>
  roleIds.value.map(id => ({
    id,
    label: resolveRoleLabel(id)
  }))
);
const selectedRoleTagSignature = computed(() =>
  selectedRoleTags.value.map(tag => `${String(tag.id)}:${tag.label}`).join('|')
);
const hasRemovableSelectedRoles = computed(() => roleIds.value.some(roleId => canRemoveRoleTag(roleId)));
// 授权角色列协议只展示当前用户可分配角色，勾选结果会作为用户角色绑定提交。
const authRoleTableColumns = computed<HynVirtualTableColumn<RoleVO>[]>(() => [
  { key: 'index', title: t('app.systemUser.authRole.index'), width: 70, align: 'center', slot: 'index' },
  { key: 'roleId', title: t('app.systemUser.authRole.roleId'), field: 'roleId', minWidth: 120, align: 'center' },
  { key: 'roleName', title: t('app.systemUser.authRole.roleName'), field: 'roleName', minWidth: 140, align: 'center' },
  { key: 'roleKey', title: t('app.systemUser.authRole.roleKey'), field: 'roleKey', minWidth: 160, align: 'center' },
  { key: 'createTime', title: t('app.systemUser.field.createTime'), field: 'createTime', width: 180, align: 'center' }
]);

/** 应用角色名称筛选条件，并将结果分页重置到第一页。 */
function handleRoleNameSearch(): void {
  roleNameFilter.value = roleNameForm.roleName.trim().toLowerCase();
  pageNum.value = 1;
}

/** 清除角色名称筛选并返回完整候选角色列表的第一页。 */
function resetRoleNameSearch(): void {
  roleNameForm.roleName = '';
  roleNameFilter.value = '';
  pageNum.value = 1;
}

/** 单击选中行数据 */
const clickRow = (row: RoleVO) => {
  if (checkSelectable(row)) {
    const roleId = getRoleRowKey(row);
    const selected = roleIds.value.some(item => String(item) === String(roleId));
    // 行点击与复选框共享同一选择集合，确保虚拟分页切换后已选角色仍能保留。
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

/** 按角色主键移除授权角色，供已选标签关闭复用。 */
function removeRoleById(roleId: HynVirtualTableKey): void {
  if (!canRemoveRoleTag(roleId)) {
    return;
  }
  roleIds.value = roleIds.value.filter(item => String(item) !== String(roleId));
}

/** 清空当前用户已选角色。 */
function clearSelectedRoles(): void {
  roleIds.value = roleIds.value.filter(roleId => !canRemoveRoleTag(roleId));
}

/** 展开或收起已选角色标签池。 */
function toggleSelectedRolesExpanded(): void {
  selectedRolesExpanded.value = !selectedRolesExpanded.value;
  scheduleSelectedRoleOverflowUpdate();
}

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

/** 返回角色标签文案；角色详情或名称为空时退回角色主键，避免已选集合没有可见回显。 */
function resolveRoleLabel(roleId: HynVirtualTableKey): string {
  const role = roleMap.value.get(String(roleId));
  return role?.roleName?.trim() || String(roleId);
}

/** 保持标签关闭能力与表格行级禁用规则一致，停用角色不允许在前端直接变更授权。 */
function canRemoveRoleTag(roleId: HynVirtualTableKey): boolean {
  const role = roleMap.value.get(String(roleId));
  return role === undefined || checkSelectable(role);
}

/** 归一化角色主键集合，避免接口重复返回导致勾选和提交出现重复 ID。 */
function normalizeRoleIds(ids: Array<string | number> | null | undefined): HynVirtualTableKey[] {
  const knownKeys = new Set<string>();
  return (ids ?? []).filter(id => {
    const key = String(id);
    if (knownKeys.has(key)) {
      return false;
    }
    // 后端和表格可能混用数字/字符串主键，按字符串语义去重。
    knownKeys.add(key);
    return true;
  });
}

/** 从授权角色接口业务数据里解析当前用户已授权角色主键集合。 */
function resolveAuthRoleIds(data: UserAuthRolePayload): HynVirtualTableKey[] {
  const explicitRoleIds = data.roleIds ?? data.user.roleIds;
  if (Array.isArray(explicitRoleIds)) {
    return normalizeRoleIds(explicitRoleIds);
  }
  // 旧响应可能只在 user.roles 或 roles.flag 中携带已授权状态，按优先级解析为统一主键集合。
  if (Array.isArray(data.user.roles)) {
    return normalizeRoleIds(data.user.roles.map(role => role.roleId));
  }
  return normalizeRoleIds((data.roles ?? []).filter(row => row?.flag).map(row => row.roleId));
}

/** 判断展开态标签是否需要超过一行展示。 */
function hasWrappedSelectedRoleTags(element: HTMLElement): boolean {
  const tagElements = Array.from(element.querySelectorAll<HTMLElement>('.el-tag'));
  const firstTag = tagElements[0];
  if (!firstTag) {
    return false;
  }
  const firstTop = firstTag.getBoundingClientRect().top;
  return tagElements.some(tagElement => Math.abs(tagElement.getBoundingClientRect().top - firstTop) > 2);
}

/** 根据真实 DOM 溢出状态控制“展示更多”入口。 */
function updateSelectedRoleOverflow(): void {
  if (!selectedTagsMeasurementActive) {
    return;
  }
  const element = selectedTagsRef.value;
  if (!element || selectedRoleTags.value.length === 0) {
    hasSelectedRoleOverflow.value = false;
    selectedRolesExpanded.value = false;
    return;
  }
  hasSelectedRoleOverflow.value = hasWrappedSelectedRoleTags(element);
  if (!hasSelectedRoleOverflow.value && selectedRolesExpanded.value) {
    selectedRolesExpanded.value = false;
  }
}

/** 在 DOM、字体和按钮显隐都稳定后重算标签可见数量，避免首屏出现半截标签。 */
function scheduleSelectedRoleOverflowUpdate(): void {
  if (!selectedTagsMeasurementActive) {
    return;
  }
  if (selectedTagsMeasureFrame !== null) {
    window.cancelAnimationFrame(selectedTagsMeasureFrame);
    selectedTagsMeasureFrame = null;
  }
  if (selectedTagsMeasureTimer !== null) {
    window.clearTimeout(selectedTagsMeasureTimer);
    selectedTagsMeasureTimer = null;
  }
  void nextTick(() => {
    if (!selectedTagsMeasurementActive) {
      return;
    }
    // 双 RAF 等待 DOM 和布局都稳定，再读取 tag 的真实换行位置，避免 keep-alive 激活首帧误判。
    selectedTagsMeasureFrame = window.requestAnimationFrame(() => {
      selectedTagsMeasureFrame = window.requestAnimationFrame(() => {
        selectedTagsMeasureFrame = null;
        updateSelectedRoleOverflow();
      });
    });
    selectedTagsMeasureTimer = window.setTimeout(() => {
      selectedTagsMeasureTimer = null;
      updateSelectedRoleOverflow();
    }, 180);
    void document.fonts?.ready.then(() => {
      // 字体加载可能改变标签宽度，字体完成后再补一次测量。
      updateSelectedRoleOverflow();
    });
  });
}

/** 监听标签区域尺寸变化，避免窗口宽度变化后“展示更多”状态滞后。 */
function bindSelectedTagsResizeObserver(element: HTMLElement | null): void {
  selectedTagsResizeObserver?.disconnect();
  selectedTagsResizeObserver = null;
  if (!selectedTagsMeasurementActive) {
    return;
  }
  if (!element || typeof ResizeObserver === 'undefined') {
    void nextTick(updateSelectedRoleOverflow);
    return;
  }
  selectedTagsResizeObserver = new ResizeObserver(() => {
    scheduleSelectedRoleOverflowUpdate();
  });
  selectedTagsResizeObserver.observe(element);
  scheduleSelectedRoleOverflowUpdate();
}

/** 统一释放已选角色标签测量资源，覆盖 KeepAlive 失活和真实卸载两种路径。 */
function cleanupSelectedRoleMeasurement(): void {
  selectedTagsMeasurementActive = false;
  selectedTagsResizeObserver?.disconnect();
  selectedTagsResizeObserver = null;
  if (selectedTagsMeasureFrame !== null) {
    window.cancelAnimationFrame(selectedTagsMeasureFrame);
    selectedTagsMeasureFrame = null;
  }
  if (selectedTagsMeasureTimer !== null) {
    window.clearTimeout(selectedTagsMeasureTimer);
    selectedTagsMeasureTimer = null;
  }
  if (selectedTagsWindowResizeBound) {
    window.removeEventListener('resize', scheduleSelectedRoleOverflowUpdate);
    selectedTagsWindowResizeBound = false;
  }
}

/** 激活时重新绑定测量资源；函数保持幂等，避免首次 mounted 与 KeepAlive activated 重复绑定。 */
function activateSelectedRoleMeasurement(): void {
  selectedTagsMeasurementActive = true;
  if (!selectedTagsWindowResizeBound) {
    window.addEventListener('resize', scheduleSelectedRoleOverflowUpdate);
    selectedTagsWindowResizeBound = true;
  }
  bindSelectedTagsResizeObserver(selectedTagsRef.value);
}

/** 读取单值路由参数，数组参数只使用第一个有效值。 */
function readRouteQueryValue(value: LocationQueryValue | LocationQueryValue[] | undefined): string | undefined {
  const firstValue = Array.isArray(value) ? value[0] : value;
  if (firstValue === undefined || firstValue === null || firstValue === '') {
    return undefined;
  }
  return firstValue;
}

/** 只把用户列表可识别的查询态带回，避免授权页内部参数污染列表接口。 */
function buildUserListReturnQuery(): LocationQueryRaw {
  return userListReturnQueryKeys.reduce<LocationQueryRaw>((query, key) => {
    const value = readRouteQueryValue(route.query[key]);
    if (value === undefined) {
      return query;
    }
    // 只回传用户列表能识别的字段，避免把授权页参数写入列表路由。
    return {
      ...query,
      [key]: value
    };
  }, {});
}

/** 关闭当前授权页签并返回用户管理列表，列表页不存在时会重新打开。 */
const close = async (): Promise<void> => {
  const currentRoute = router.currentRoute.value;
  await tab.closePage(currentRoute);
  await router.push({ path: '/system/user', query: buildUserListReturnQuery() });
};
/** 保存用户角色授权，提交当前已选角色主键集合后关闭授权页并回到用户列表。 */
const submitForm = async () => {
  const userId = form.value.userId;
  const rIds = roleIds.value.join(',');
  await updateAuthRole({ userId: userId as string, roleIds: rIds });
  modal.msgSuccess(t('app.systemUser.authRole.grantSuccess'));
  await close();
};

/**
 * 加载用户授权角色数据。
 *
 * @remarks
 * 接口返回角色候选和当前用户已授权集合，页面会合并成虚拟表选择状态并重新测量已选标签区。
 */
const getList = async () => {
  const userId = route.params && route.params.userId;
  if (userId) {
    loading.value = true;
    const res = await getAuthRole(userId as string);
    const data = res.data;
    Object.assign(form.value, data.user);
    roles.value = data.roles ?? [];
    selectedRoles.value = data.user.roles ?? [];
    roleIds.value = resolveAuthRoleIds(data);
    scheduleSelectedRoleOverflowUpdate();
    loading.value = false;
  }
};
onMounted(() => {
  activateSelectedRoleMeasurement();
  void getList();
});

onActivated(() => {
  activateSelectedRoleMeasurement();
});

onDeactivated(() => {
  cleanupSelectedRoleMeasurement();
});

watch(selectedRoleTagSignature, () => {
  scheduleSelectedRoleOverflowUpdate();
});

watch(selectedTagsRef, element => {
  bindSelectedTagsResizeObserver(element);
});

onBeforeUnmount(() => {
  cleanupSelectedRoleMeasurement();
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

.auth-role-info__content {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.auth-role-info__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.auth-role-info__tags :deep(.auth-role-info__tag) {
  height: var(--app-control-height);
  padding: 0 12px;
  border-color: var(--app-surface-border);
  background: var(--app-surface-bg);
  color: var(--app-text-body);
}

.auth-role-info__tag-label {
  color: var(--app-text-title);
  font-size: var(--app-font-size-caption);
}

.auth-role-info__tag-value {
  margin-left: 8px;
  color: var(--app-text-title);
  font-weight: 600;
}

.auth-role-heading {
  margin: 0;
  color: var(--app-text-title);
  font-size: var(--app-font-size-title);
  font-weight: 600;
  line-height: var(--app-line-height-title);
}

.auth-role-search-form {
  flex: 0 0 auto;
  padding-top: 14px;
  border-top: 1px solid var(--app-surface-border);
}

.auth-role-search-form :deep(.el-input) {
  width: 320px;
}

.auth-role-selected {
  padding-bottom: 12px;
}

.auth-role-selected__title {
  display: flex;
  min-height: 28px;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.auth-role-selected__title strong {
  flex: 0 0 auto;
  color: var(--el-text-color-primary);
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
}

.auth-role-selected__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.auth-role-selected__actions :deep(.el-button--primary.is-text) {
  color: var(--app-accent-active);
}

:global(html.dark) .auth-role-selected__actions :deep(.el-button--primary.is-text) {
  color: var(--app-text-title);
}

.auth-role-page :deep(.pagination-container .el-pagination__total),
.auth-role-page :deep(.pagination-container .el-pagination__goto) {
  color: var(--app-text-title);
}

.auth-role-selected__toggle :deep(.el-icon) {
  transition: transform 0.16s ease;
}

.auth-role-selected__tag-shell {
  --auth-role-tag-height: 24px;
  --auth-role-tag-gap: 8px;

  position: relative;
  min-width: 0;
  margin-top: 8px;
}

.auth-role-selected__tags {
  display: flex;
  min-height: 24px;
  max-height: 24px;
  flex-wrap: wrap;
  gap: 8px;
  overflow: hidden;
}

.auth-role-selected__tag-shell.is-expanded .auth-role-selected__tags {
  max-height: calc(var(--auth-role-tag-height) * 3 + var(--auth-role-tag-gap) * 3);
  flex-wrap: wrap;
  overflow: auto;
  scrollbar-gutter: stable;
}

.auth-role-selected__tags :deep(.el-tag) {
  height: var(--auth-role-tag-height);
  max-width: min(180px, 100%);
  flex: 0 1 auto;
  color: var(--app-text-title);
}

.auth-role-selected__tags :deep(.el-tag__content) {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.auth-role-selected__empty {
  display: block;
  margin-top: 4px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
</style>
