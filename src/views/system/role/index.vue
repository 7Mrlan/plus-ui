<template>
  <div class="p-2 system-role-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">{{ t('app.systemRole.searchKicker') }}</span>
              <h3>{{ t('app.systemRole.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.systemRole.field.roleName')" prop="roleName">
            <el-input
              v-model="queryParams.roleName"
              :placeholder="t('app.systemRole.placeholder.roleName')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemRole.field.roleKey')" prop="roleKey">
            <el-input
              v-model="queryParams.roleKey"
              :placeholder="t('app.systemRole.placeholder.roleKey')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemRole.field.status')" prop="status">
            <el-select v-model="queryParams.status" :placeholder="t('app.systemRole.placeholder.status')" clearable>
              <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item :label="t('app.systemRole.field.createTime')" style="width: 308px">
            <el-date-picker
              v-model="dateRange"
              value-format="YYYY-MM-DD HH:mm:ss"
              type="daterange"
              range-separator="-"
              :start-placeholder="t('app.systemRole.placeholder.startDate')"
              :end-placeholder="t('app.systemRole.placeholder.endDate')"
              :default-time="[new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)]"
            ></el-date-picker>
          </el-form-item>

          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">{{ t('app.common.search') }}</el-button>
            <el-button icon="Refresh" @click="resetQuery">{{ t('app.common.reset') }}</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <span class="panel-kicker">{{ t('app.systemRole.listKicker') }}</span>
            <h3>{{ t('app.systemRole.listTitle') }}</h3>
            <p>{{ t('app.systemRole.listSummary', { total }) }}</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['system:role:add']" type="primary" plain icon="Plus" @click="handleAdd()">
              {{ t('app.common.add') }}
            </el-button>
            <el-button
              v-hasPermi="['system:role:edit']"
              type="success"
              plain
              :disabled="single || hasSelectedProtectedAdminRole"
              icon="Edit"
              @click="handleUpdate()"
            >
              {{ t('app.common.edit') }}
            </el-button>
            <el-button
              v-hasPermi="['system:role:remove']"
              type="danger"
              plain
              :disabled="ids.length === 0 || hasSelectedProtectedAdminRole"
              icon="Delete"
              @click="handleDelete()"
            >
              {{ t('app.common.delete') }}
            </el-button>
            <el-button v-hasPermi="['system:role:export']" type="warning" plain icon="Download" @click="handleExport">
              {{ t('app.common.export') }}
            </el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>

      <hyn-table
        v-model:selected-row-keys="selectedRowKeys"
        :rows="roleList"
        :columns="roleTableColumns"
        :row-key="getRoleRowKey"
        :loading="loading"
        selection
        :empty-text="t('app.systemRole.emptyText')"
        @selection-change="handleRoleSelectionChange"
      >
        <template #status="{ row }">
          <el-switch
            v-model="row.status"
            active-value="0"
            inactive-value="1"
            :disabled="isProtectedAdminRole(row)"
            @change="handleStatusChange(row)"
          ></el-switch>
        </template>
      </hyn-table>

      <pagination
        v-if="total > 0"
        v-model:total="total"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        @pagination="getList"
      />
    </el-card>

    <hyn-dialog
      ref="roleDialogRef"
      v-model="dialog.visible"
      :title="dialog.title"
      width="720px"
      :model="form"
      :fields="roleFormFields"
      :rules="rules"
      label-width="100px"
      :form-loading="dialogLoading"
      :confirm-loading="dialogLoading"
      @submit="submitForm"
      @cancel="cancel"
      @closed="reset"
    />

    <!-- 分配角色权限对话框 -->
    <hyn-dialog
      v-model="openDataScope"
      :title="dialog.title"
      width="760px"
      :confirm-loading="permissionLoading"
      @confirm="submitDataScope"
      @cancel="cancelDataScope"
      @closed="cancelDataScope"
    >
      <role-permission-panel
        ref="permissionPanelRef"
        v-model:permission-tab="permissionTab"
        v-model:menu-expand="menuExpand"
        v-model:menu-node-all="menuNodeAll"
        v-model:dept-expand="deptExpand"
        v-model:dept-node-all="deptNodeAll"
        :form="form"
        :permission-loading="permissionLoading"
        :menu-options="menuOptions"
        :dept-options="deptOptions"
        :data-scope-options="dataScopeOptions"
        :is-menu-permission-hidden="isMenuPermissionHidden"
        :is-permission-checked="isPermissionChecked"
        :handle-menu-tree-check="handleMenuTreeCheck"
        :handle-button-permission-change="handleButtonPermissionChange"
        :handle-checked-tree-expand="handleCheckedTreeExpand"
        :handle-checked-tree-node-all="handleCheckedTreeNodeAll"
        :handle-checked-tree-connect="handleCheckedTreeConnect"
        :data-scope-select-change="dataScopeSelectChange"
      />
    </hyn-dialog>
  </div>
</template>

<script setup name="Role" lang="ts">
import type { FormRules } from 'element-plus';
import { CircleCheck, Delete, Edit, User as UserIcon } from '@element-plus/icons-vue';
import { useRouter } from 'vue-router';
import type {
  HynDialogExpose,
  HynDialogField,
  HynTableColumn,
  HynTableKey,
  HynTableSelectionChange
} from '@/components/Hyn/types';
import { roleAppMenuTreeselect } from '@/api/system/menu';
import {
  MenuTreeOption,
  RoleAppMenuGroup,
  RoleAppMenuTree,
  RoleMenuButtonOption
} from '@/api/system/menu/types';
import {
  addRole,
  authMenu,
  changeRoleStatus,
  delRole,
  getRole,
  listRole,
  dataScope,
  updateRole,
  deptTreeSelect
} from '@/api/system/role';
import {
  RoleVO,
  RoleForm,
  RoleQuery,
  DeptTreeOption,
  RoleDeptTree,
  RoleMenuAppMap,
  RoleSubmitForm
} from '@/api/system/role/types';
import { MenuTypeEnum } from '@/enums/MenuTypeEnum';
import { useLoading } from '@/hooks/async/useLoading';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import { useDateRangeQuery } from '@/hooks/form/useDateRangeQuery';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { parseTime } from '@/utils/platform';
import { download as requestDownload } from '@/utils/request';
import RolePermissionPanel from './RolePermissionPanel.vue';

const router = useRouter();
const { t } = useAppI18n();
const { sys_normal_disable } = toRefs<any>(useDict('sys_normal_disable'));

type RoleMenuPermissionNodeType = 'app' | 'menu';

/**
 * 角色菜单权限树节点。
 *
 * @remarks
 * 页面会把后端应用维度菜单包装成虚拟应用分组节点，真实菜单节点再附带按钮权限，用于同时展示菜单勾选和按钮勾选。
 */
interface RoleMenuPermissionOption extends MenuTreeOption {
  nodeType: RoleMenuPermissionNodeType;
  appId?: string | number;
  buttonPermissions: RoleMenuButtonOption[];
  disabled?: boolean;
  children?: RoleMenuPermissionOption[];
}

/**
 * 角色权限树的运行期索引。
 *
 * @remarks
 * 这些 Map/Set 用来在菜单树、按钮权限和后端 `menuAppMap` 之间快速互相映射，不能只依赖树组件的 checkedKeys。
 */
interface RoleMenuPermissionMeta {
  treeOptions: RoleMenuPermissionOption[];
  appIds: Array<string | number>;
  buttonIds: Set<string>;
  disabledButtonIds: Set<string>;
  buttonParentMap: Map<string, string>;
  permissionAppIdMap: Map<string, string | number>;
  menuAncestorMap: Map<string, Array<string | number>>;
  menuButtonIdsMap: Map<string, Array<string | number>>;
}

const APP_PERMISSION_NODE_PREFIX = 'app:';

// 角色列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const roleList = ref<RoleVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const { dateRange, applyDateRange, resetDateRange } = useDateRangeQuery();
const menuPermissionMeta = ref<RoleMenuPermissionMeta>({
  treeOptions: [],
  appIds: [],
  buttonIds: new Set<string>(),
  disabledButtonIds: new Set<string>(),
  buttonParentMap: new Map<string, string>(),
  permissionAppIdMap: new Map<string, string | number>(),
  menuAncestorMap: new Map<string, Array<string | number>>(),
  menuButtonIdsMap: new Map<string, Array<string | number>>()
});
const menuExpand = ref(false);
const menuNodeAll = ref(false);
const deptExpand = ref(true);
const deptNodeAll = ref(false);
// 部门选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const deptOptions = ref<DeptTreeOption[]>([]);
const openDataScope = ref(false);
const permissionLoading = ref(false);
const deptPermissionLoaded = ref(false);
const deptPermissionLoading = ref(false);
const dataPermissionTouched = ref(false);
/**
 * 权限分配弹窗 Tab：
 * data=数据权限，menu=菜单权限
 */
const permissionTab = ref<'data' | 'menu'>('menu');

/** 数据范围选项。 */
const dataScopeOptions = computed(() => [
  { value: '1', label: t('app.systemRole.dataScope.all') },
  { value: '2', label: t('app.systemRole.dataScope.custom') },
  { value: '3', label: t('app.systemRole.dataScope.dept') },
  { value: '4', label: t('app.systemRole.dataScope.deptAndChildren') },
  { value: '5', label: t('app.systemRole.dataScope.self') }
]);

// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();
const roleDialogRef = ref<HynDialogExpose>();
const permissionPanelRef = ref<InstanceType<typeof RolePermissionPanel>>();
const selectedMenuPermissionIds = ref<Array<string | number>>([]);
const selectedButtonPermissionIds = ref<Array<string | number>>([]);
/** 记录上一次树组件实际勾选的菜单键，用于识别本次新增勾选并同步默认按钮权限。 */
const lastCheckedMenuKeys = ref<string[]>([]);
// 菜单树同步标记用于屏蔽程序性回填触发的 watch，避免编辑角色时把旧授权写回表单。
const syncingMenuTree = ref(false);
let deptPermissionLoadPromise: Promise<void> | undefined;

// 菜单选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const menuOptions = computed(() => menuPermissionMeta.value.treeOptions);

/** 生成权限树中的应用分组节点主键，避免与真实菜单主键冲突。 */
const createAppPermissionNodeId = (appId: string | number): string => `${APP_PERMISSION_NODE_PREFIX}${String(appId)}`;

/** 判断权限树主键是否为前端生成的应用分组节点。 */
const isAppPermissionKey = (permissionId: string | number): boolean => {
  return String(permissionId).startsWith(APP_PERMISSION_NODE_PREFIX);
};

/** 判断权限树节点是否为应用分组节点。 */
const isAppPermissionNode = (node: RoleMenuPermissionOption): boolean => node.nodeType === 'app';

/** 判断当前角色行是否为后端保护的管理员角色。 */
const isProtectedAdminRole = (row: Partial<RoleVO>): boolean => {
  return String(row.roleId) === '1' || row.roleKey === 'admin';
};

/** 判断角色集合里是否包含后端保护的超级管理员角色。 */
const includesProtectedAdminRole = (roles: Array<Partial<RoleVO>>): boolean => {
  return roles.some(isProtectedAdminRole);
};

/** 判断角色编号集合里是否包含后端保护的超级管理员角色。 */
const includesProtectedAdminRoleId = (roleIds: Array<string | number>): boolean => {
  return roleIds.some(roleId => String(roleId) === '1');
};

/**
 * 判断权限主键是否属于按钮权限。
 *
 * @remarks
 * 按钮权限不会直接出现在菜单树 checkedKeys 里，必须通过运行期索引单独维护。
 */
const isButtonPermission = (permissionId: string | number) => {
  return menuPermissionMeta.value.buttonIds.has(String(permissionId));
};

/** 判断按钮权限是否因自身或祖先菜单禁用而不可选。 */
const isButtonPermissionDisabled = (permissionId: string | number) => {
  return menuPermissionMeta.value.disabledButtonIds.has(String(permissionId));
};

/** 判断按钮权限是否已经进入当前角色的待提交选择集。 */
const isPermissionChecked = (permissionId: string | number) => {
  return selectedButtonPermissionIds.value.some(menuId => String(menuId) === String(permissionId));
};

const isMenuPermissionHidden = (menu: MenuTreeOption) => menu.visible === '1';

/**
 * 读取树组件中真实菜单节点的全选与半选状态。
 *
 * @remarks
 * 应用分组节点是前端生成的虚拟节点，不能提交给后端，所以读取时必须过滤。
 */
const getCheckedMenuKeys = () => {
  const checkedKeys = permissionPanelRef.value?.getMenuCheckedKeys(false) ?? [];
  const halfCheckedKeys = permissionPanelRef.value?.getMenuHalfCheckedKeys() ?? [];
  // 过滤虚拟应用分组，保留后端能识别的真实菜单权限主键。
  const realCheckedKeys = checkedKeys.filter(key => !isAppPermissionKey(key));
  const realHalfCheckedKeys = halfCheckedKeys.filter(key => !isAppPermissionKey(key));
  return {
    checkedKeys: realCheckedKeys,
    halfCheckedKeys: realHalfCheckedKeys,
    allCheckedKeys: [...realHalfCheckedKeys, ...realCheckedKeys]
  };
};

/** 创建空权限索引，供重置表单和权限接口未返回前使用。 */
const createEmptyMenuPermissionMeta = (): RoleMenuPermissionMeta => ({
  treeOptions: [],
  appIds: [],
  buttonIds: new Set<string>(),
  disabledButtonIds: new Set<string>(),
  buttonParentMap: new Map<string, string>(),
  permissionAppIdMap: new Map<string, string | number>(),
  menuAncestorMap: new Map<string, Array<string | number>>(),
  menuButtonIdsMap: new Map<string, Array<string | number>>()
});

const isMenuPermissionDisabledByStatus = (menu: MenuTreeOption) => menu.status === '1';

/**
 * 把单个应用下的菜单树转换成角色权限树节点。
 *
 * @remarks
 * 目录禁用会向下影响子菜单和按钮；按钮节点从菜单 children 中抽出单独渲染，避免树组件把按钮当普通菜单提交。
 */
const buildRoleMenuPermissionOptions = (
  menuTree: MenuTreeOption[],
  disabledButtonIds: Set<string>,
  buttonIds: Set<string>,
  buttonParentMap: Map<string, string>,
  permissionAppIdMap: Map<string, string | number>,
  appId: string | number,
  ancestorDirectoryDisabled = false
): RoleMenuPermissionOption[] => {
  return menuTree.reduce<RoleMenuPermissionOption[]>((options, menu) => {
    if (menu.menuType === MenuTypeEnum.F) {
      return options;
    }

    // 禁用态需要沿目录链路继承，否则禁用目录下的按钮仍可能被误选。
    const selfDisabled = isMenuPermissionDisabledByStatus(menu);
    const nextDirectoryDisabled = ancestorDirectoryDisabled || (menu.menuType === MenuTypeEnum.M && selfDisabled);
    const nodeDisabled = ancestorDirectoryDisabled || selfDisabled;
    const buttonPermissions =
      menu.children
        ?.filter(child => child.menuType === MenuTypeEnum.F)
        .map(button => {
          const buttonDisabled = nodeDisabled || isMenuPermissionDisabledByStatus(button);
          buttonIds.add(String(button.id));
          buttonParentMap.set(String(button.id), String(menu.id));
          permissionAppIdMap.set(String(button.id), appId);
          if (buttonDisabled) {
            disabledButtonIds.add(String(button.id));
          }
          return {
            menuId: button.id,
            menuName: button.label,
            parentId: button.parentId,
            perms: button.perms,
            status: button.status,
            disabled: buttonDisabled
          };
        }) ?? [];
    const children = menu.children?.length
      ? buildRoleMenuPermissionOptions(
          menu.children,
          disabledButtonIds,
          buttonIds,
          buttonParentMap,
          permissionAppIdMap,
          appId,
          nextDirectoryDisabled
        )
      : [];
    permissionAppIdMap.set(String(menu.id), appId);
    options.push({
      ...menu,
      nodeType: 'menu',
      appId,
      disabled: nodeDisabled,
      buttonPermissions,
      children
    });
    return options;
  }, []);
};

/**
 * 构建角色权限树和所有反查索引。
 *
 * @remarks
 * 后端按应用返回菜单，页面按树展示；保存时又要按应用提交，所以这里一次性生成菜单、按钮、祖先和应用映射。
 */
const buildMenuPermissionMeta = (apps: RoleAppMenuGroup[]): RoleMenuPermissionMeta => {
  const appIds = apps.map(app => app.appId);
  const buttonIds = new Set<string>();
  const disabledButtonIds = new Set<string>();
  const buttonParentMap = new Map<string, string>();
  const permissionAppIdMap = new Map<string, string | number>();
  const treeOptions = apps.map((app, index): RoleMenuPermissionOption => {
    const appNodeId = createAppPermissionNodeId(app.appId);
    const children = buildRoleMenuPermissionOptions(
      app.menus,
      disabledButtonIds,
      buttonIds,
      buttonParentMap,
      permissionAppIdMap,
      app.appId
    );

    return {
      id: appNodeId,
      label: app.appName,
      parentId: 0,
      orderNum: index,
      nodeType: 'app',
      appId: app.appId,
      disabled: children.length === 0,
      buttonPermissions: [],
      children: children.length ? children : undefined
    };
  });
  const menuAncestorMap = new Map<string, Array<string | number>>();
  const menuButtonIdsMap = new Map<string, Array<string | number>>();

  const collectMenuMeta = (nodes: RoleMenuPermissionOption[], ancestors: Array<string | number> = []) => {
    return nodes.reduce<Array<string | number>>((permissionIds, node) => {
      menuAncestorMap.set(String(node.id), ancestors);
      // 应用分组不是后端菜单，不能作为按钮祖先参与自动推导。
      const childAncestors = isAppPermissionNode(node) ? ancestors : [...ancestors, node.id];
      const childButtonIds = node.children?.length ? collectMenuMeta(node.children, childAncestors) : [];
      const ownButtonIds = isAppPermissionNode(node) ? [] : node.buttonPermissions.map(button => button.menuId);
      const currentButtonIds = [...ownButtonIds, ...childButtonIds];
      menuButtonIdsMap.set(String(node.id), currentButtonIds);
      permissionIds.push(...currentButtonIds);
      return permissionIds;
    }, []);
  };

  collectMenuMeta(treeOptions);
  return {
    treeOptions,
    appIds,
    buttonIds,
    disabledButtonIds,
    buttonParentMap,
    permissionAppIdMap,
    menuAncestorMap,
    menuButtonIdsMap
  };
};

/**
 * 收集真实菜单节点主键。
 *
 * @remarks
 * 全选菜单时不能包含应用虚拟节点；`includeDisabled` 用于区分展示状态和真正可提交状态。
 */
const collectMenuNodeIds = (
  nodes: RoleMenuPermissionOption[] = menuOptions.value,
  includeDisabled = true
): Array<string | number> => {
  return nodes.reduce<Array<string | number>>((nodeIds, node) => {
    if (!isAppPermissionNode(node) && (includeDisabled || !node.disabled)) {
      nodeIds.push(node.id);
    }
    if (node.children?.length) {
      nodeIds.push(...collectMenuNodeIds(node.children, includeDisabled));
    }
    return nodeIds;
  }, []);
};

/**
 * 收集当前权限树中的按钮权限主键。
 *
 * @remarks
 * 按钮权限不直接挂到树 checkedKeys，批量全选和提交前合并必须从 `menuButtonIdsMap` 读取。
 */
const collectButtonPermissionIds = (includeDisabled = true) => {
  const buttonIds = new Set<string | number>();
  // Map 中同一个按钮可能被多个祖先菜单引用，Set 用来保证提交集合去重。
  menuPermissionMeta.value.menuButtonIdsMap.forEach(ids => {
    ids.forEach(id => {
      if (includeDisabled || !isButtonPermissionDisabled(id)) {
        buttonIds.add(id);
      }
    });
  });
  return [...buttonIds];
};

/** 读取当前手动维护的按钮权限选择集。 */
const getSelectedButtonPermissionIds = () => {
  return selectedButtonPermissionIds.value;
};

/** 读取当前手动维护的菜单权限选择集。 */
const getSelectedMenuPermissionIds = () => {
  return selectedMenuPermissionIds.value;
};

/**
 * 按字符串等价关系去重权限主键。
 *
 * @remarks
 * 后端和树组件可能混用数字与字符串主键，提交前必须按字符串语义去重，同时保留第一次出现的原始值类型。
 */
const normalizePermissionIds = (permissionIds: Iterable<string | number>) => {
  const normalizedIds = new Map<string, string | number>();
  for (const permissionId of permissionIds) {
    normalizedIds.set(String(permissionId), permissionId);
  }
  return [...normalizedIds.values()];
};

/** 合并菜单和按钮两类权限，供树回显与保存前构建 `menuAppMap` 使用。 */
const getPermissionStateIds = () => {
  return normalizePermissionIds([...getSelectedMenuPermissionIds(), ...getSelectedButtonPermissionIds()]);
};

/**
 * 根据已选按钮推导必须展示为选中的菜单祖先。
 *
 * @remarks
 * 父子不联动时按钮可以独立选择，但树上仍要让所属菜单显示为选中/半选，否则用户看不到按钮选择来源。
 */
const getDerivedMenuIdsFromButtons = (buttonIds: Iterable<string | number> = getSelectedButtonPermissionIds()) => {
  if (!form.value.menuCheckStrictly) {
    return [];
  }

  const derivedMenuIds = new Map<string, string | number>();
  for (const buttonId of buttonIds) {
    const parentMenuId = menuPermissionMeta.value.buttonParentMap.get(String(buttonId));
    if (!parentMenuId) {
      continue;
    }
    // 同时补父菜单和祖先菜单，保证折叠状态下也能看到权限链路。
    derivedMenuIds.set(String(parentMenuId), parentMenuId);
    menuPermissionMeta.value.menuAncestorMap.get(parentMenuId)?.forEach(ancestorId => {
      derivedMenuIds.set(String(ancestorId), ancestorId);
    });
  }
  return [...derivedMenuIds.values()];
};

/** 写入按钮权限选择集并按后端主键语义去重。 */
const setSelectedButtonPermissionIds = (permissionIds: Iterable<string | number>) => {
  selectedButtonPermissionIds.value = normalizePermissionIds(permissionIds);
};

/** 写入菜单权限选择集并按后端主键语义去重。 */
const setSelectedMenuPermissionIds = (permissionIds: Iterable<string | number>) => {
  selectedMenuPermissionIds.value = normalizePermissionIds(permissionIds);
};

/**
 * 把当前选择同步到表单的 `menuAppMap`。
 *
 * @remarks
 * 菜单和按钮状态分开维护，但后端保存接口只接收按应用分组的 `menuAppMap`。
 */
const syncFormMenuAppMap = () => {
  const permissionIds = getMenuAllCheckedKeys();
  form.value.menuAppMap = buildRoleMenuAppMap(
    permissionIds,
    menuPermissionMeta.value.appIds,
    menuPermissionMeta.value.permissionAppIdMap
  );
};

/** 判断当前数据权限 Tab 是否需要部门树。 */
const shouldLoadDeptPermissionTree = (): boolean => {
  return openDataScope.value && permissionTab.value === 'data' && form.value.dataScope === '2';
};

/** 判断本次确认是否需要提交数据权限接口。 */
const shouldSubmitDataPermission = (): boolean => {
  return dataPermissionTouched.value || deptPermissionLoaded.value;
};

/**
 * 使用后端已授权权限初始化页面内部选择状态。
 *
 * @remarks
 * 后端返回的是菜单与按钮混合集合，页面必须拆成两份状态，否则按钮权限会被树组件过滤掉。
 */
const initPermissionState = (permissionIds: Array<string | number>) => {
  setSelectedMenuPermissionIds(permissionIds.filter(permissionId => !isButtonPermission(permissionId)));
  setSelectedButtonPermissionIds(permissionIds.filter(permissionId => isButtonPermission(permissionId)));
};

/**
 * 刷新菜单权限“全选”开关状态。
 *
 * @remarks
 * 全选成立要求所有可选菜单和所有可选按钮都已选中，不能只看树组件 checkedKeys。
 */
const updateMenuCheckAllState = () => {
  const checkedMenuIds = new Set(getCheckedMenuKeys().checkedKeys.map(menuId => String(menuId)));
  const allMenuIds = collectMenuNodeIds(menuOptions.value, false);
  const allButtonIds = collectButtonPermissionIds(false);
  // 禁用权限不参与全选判断，避免受保护节点导致开关永远无法勾满。
  menuNodeAll.value =
    allMenuIds.length > 0 &&
    allMenuIds.every(menuId => checkedMenuIds.has(String(menuId))) &&
    allButtonIds.every(buttonId =>
      selectedButtonPermissionIds.value.some(permissionId => String(permissionId) === String(buttonId))
    );
};

const updateMenuPermissionOptions = (apps: RoleAppMenuGroup[]) => {
  menuPermissionMeta.value = buildMenuPermissionMeta(apps);
};

/** 收集应用菜单树里每个权限主键所属的应用，供角色保存时构建 menuAppMap。 */
const buildPermissionAppIdMapFromApps = (apps: RoleAppMenuGroup[]): Map<string, string | number> => {
  const permissionAppIdMap = new Map<string, string | number>();

  const collectPermissionAppIds = (nodes: MenuTreeOption[], appId: string | number): void => {
    nodes.forEach(node => {
      permissionAppIdMap.set(String(node.id), appId);
      if (node.children?.length) {
        // 应用归属沿菜单树向下传递，按钮和子菜单保存时都要落回同一个应用。
        collectPermissionAppIds(node.children, appId);
      }
    });
  };

  apps.forEach(app => {
    collectPermissionAppIds(app.menus, app.appId);
  });
  return permissionAppIdMap;
};

/** 创建包含所有应用键的空权限映射，确保取消某个应用全部权限时后端能收到空数组。 */
const createEmptyRoleMenuAppMap = (appIds: Array<string | number>): RoleMenuAppMap => {
  return appIds.reduce<RoleMenuAppMap>((menuAppMap, appId) => {
    menuAppMap[String(appId)] = [];
    return menuAppMap;
  }, {});
};

/**
 * 将已勾选的菜单和按钮权限按应用分组为后端保存结构。
 *
 * @throws 当已选权限无法映射到应用时抛错，避免把跨应用权限静默丢失。
 */
const buildRoleMenuAppMap = (
  permissionIds: Iterable<string | number>,
  appIds: Array<string | number>,
  permissionAppIdMap: Map<string, string | number>
): RoleMenuAppMap => {
  const menuAppMap = createEmptyRoleMenuAppMap(appIds);
  const missingPermissionIds: Array<string | number> = [];

  // 先创建所有应用键，确保某个应用权限全取消时后端也能收到空数组。
  normalizePermissionIds(permissionIds)
    .filter(permissionId => !isAppPermissionKey(permissionId))
    .forEach(permissionId => {
      const appId = permissionAppIdMap.get(String(permissionId));
      if (appId === undefined) {
        missingPermissionIds.push(permissionId);
        return;
      }
      menuAppMap[String(appId)].push(permissionId);
    });

  if (missingPermissionIds.length > 0) {
    throw new Error(`Role menu application mapping is missing. Unable to submit permissions: ${missingPermissionIds.slice(0, 20).join(', ')}`);
  }

  return menuAppMap;
};

/** 根据角色应用菜单接口响应构建保存请求中的 menuAppMap。 */
const buildRoleMenuAppMapFromTree = (roleAppMenuTree: RoleAppMenuTree): RoleMenuAppMap => {
  return buildRoleMenuAppMap(
    roleAppMenuTree.checkedKeys,
    roleAppMenuTree.apps.map(app => app.appId),
    buildPermissionAppIdMapFromApps(roleAppMenuTree.apps)
  );
};

/**
 * 计算树组件需要展示为勾选的菜单键。
 *
 * @remarks
 * 父子不联动时按钮权限独立保存，但展示层仍要勾住父菜单，避免按钮被选中却看不出所属菜单。
 */
const getDisplayCheckedMenuKeys = (checkedKeys: Array<string | number>) => {
  const displayMenuKeys = new Set<string | number>();

  checkedKeys.forEach(key => {
    if (form.value.menuCheckStrictly && isButtonPermission(key)) {
      const parentMenuId = menuPermissionMeta.value.buttonParentMap.get(String(key));
      if (parentMenuId) {
        // 按钮权限不直接展示在树上，回显时用父菜单承载可见勾选状态。
        displayMenuKeys.add(parentMenuId);
      }
      return;
    }
    displayMenuKeys.add(key);
  });

  return [...displayMenuKeys];
};

/**
 * 将内部权限状态回写到树组件。
 *
 * @remarks
 * 先清空再逐个设置可以避免 Element Plus 树保留旧半选状态；`syncingMenuTree` 用来屏蔽由程序回写触发的 check 事件。
 */
const applyMenuTreeCheckedState = (checkedKeys: Array<string | number>) => {
  const panel = permissionPanelRef.value;
  if (!panel) {
    return;
  }

  syncingMenuTree.value = true;
  panel.setMenuCheckedKeys([]);
  // 按展示键回写，按钮权限会先转换为其父菜单显示态。
  getDisplayCheckedMenuKeys(checkedKeys).forEach(key => {
    panel.setMenuChecked(key, true, false);
  });
  syncingMenuTree.value = false;
};

/**
 * 计算菜单变化后的按钮权限集合。
 *
 * @remarks
 * 父子联动关闭时按钮可独立存在；父子联动开启时只保留仍属于已选菜单的按钮，并为新选菜单补默认按钮。
 */
const buildCheckedButtonPermissionIds = (
  selectedButtonIds: Iterable<string | number>,
  newlyCheckedMenuIds: Array<string | number> = []
) => {
  const { allCheckedKeys } = getCheckedMenuKeys();
  const activeMenuIds = new Set(allCheckedKeys.map(key => String(key)));
  const nextButtonIds = new Set<string | number>();

  for (const buttonId of selectedButtonIds) {
    if (!form.value.menuCheckStrictly) {
      nextButtonIds.add(buttonId);
      continue;
    }
    const parentMenuId = menuPermissionMeta.value.buttonParentMap.get(String(buttonId));
    if (parentMenuId && activeMenuIds.has(parentMenuId)) {
      nextButtonIds.add(buttonId);
    }
  }
  if (form.value.menuCheckStrictly) {
    // 新勾选菜单时默认带上该菜单下可选按钮，保留旧版“菜单授权即含按钮”的操作体验。
    newlyCheckedMenuIds.forEach(menuId => {
      menuPermissionMeta.value.menuButtonIdsMap.get(String(menuId))?.forEach(buttonId => nextButtonIds.add(buttonId));
    });
  }

  return [...nextButtonIds];
};

/**
 * 根据菜单树勾选变化同步按钮权限。
 *
 * @remarks
 * 只对本次新增的菜单补默认按钮，已手动取消的按钮不会因为普通刷新被重新选上。
 */
const syncButtonPermissionStateFromTree = () => {
  const previousCheckedMenuIds = new Set(lastCheckedMenuKeys.value);
  const checkedMenuIds = getCheckedMenuKeys().checkedKeys;
  // 只识别本次新增菜单，避免刷新树状态时把用户手动取消的按钮重新带回。
  const newlyCheckedMenuIds = checkedMenuIds.filter(menuId => !previousCheckedMenuIds.has(String(menuId)));
  const selectedButtonIds = getSelectedButtonPermissionIds();

  setSelectedButtonPermissionIds(buildCheckedButtonPermissionIds(selectedButtonIds, newlyCheckedMenuIds));
  updateMenuCheckAllState();
  lastCheckedMenuKeys.value = checkedMenuIds.map(key => String(key));
};

const refreshMenuTreeCheckedState = (checkedKeys: Array<string | number>) => {
  applyMenuTreeCheckedState(checkedKeys);
  updateMenuCheckAllState();
  lastCheckedMenuKeys.value = getCheckedMenuKeys().checkedKeys.map(key => String(key));
};

/**
 * 处理菜单树勾选变化。
 *
 * @remarks
 * 页面要区分“用户手动选中的菜单”和“由按钮推导出的菜单”，否则取消按钮后可能错误清掉用户手动选择的菜单权限。
 */
const handleMenuTreeCheck = () => {
  if (syncingMenuTree.value) {
    return;
  }

  const previousEffectiveMenuIds = new Set([
    ...getSelectedMenuPermissionIds().map(menuId => String(menuId)),
    ...getDerivedMenuIdsFromButtons().map(menuId => String(menuId))
  ]);
  const currentMenuIds = getCheckedMenuKeys().allCheckedKeys;
  const currentMenuIdSet = new Set(currentMenuIds.map(menuId => String(menuId)));
  const nextManualMenuIds = new Set(getSelectedMenuPermissionIds().map(menuId => String(menuId)));

  // 本轮新增的树勾选进入手动菜单集合。
  currentMenuIds.forEach(menuId => {
    const normalizedMenuId = String(menuId);
    if (!previousEffectiveMenuIds.has(normalizedMenuId)) {
      nextManualMenuIds.add(normalizedMenuId);
    }
  });

  // 本轮从树上取消的菜单从手动集合移除，按钮推导出的展示态不反向污染手动选择。
  previousEffectiveMenuIds.forEach(menuId => {
    if (!currentMenuIdSet.has(menuId)) {
      nextManualMenuIds.delete(menuId);
    }
  });

  setSelectedMenuPermissionIds(currentMenuIds.filter(menuId => nextManualMenuIds.has(String(menuId))));
  syncButtonPermissionStateFromTree();
};

/**
 * 处理单个按钮权限勾选变化。
 *
 * @remarks
 * 按钮权限使用独立状态保存，变更后再刷新菜单树展示态，让父菜单能体现按钮选择来源。
 */
const handleButtonPermissionChange = (
  _parentMenuId: string | number,
  buttonMenuId: string | number,
  checked: string | number | boolean
) => {
  if (isButtonPermissionDisabled(buttonMenuId)) {
    return;
  }

  const selectedButtonIds = new Set(getSelectedButtonPermissionIds());

  if (checked) {
    selectedButtonIds.add(buttonMenuId);
  } else {
    selectedButtonIds.delete(buttonMenuId);
  }

  setSelectedButtonPermissionIds(selectedButtonIds);
  refreshMenuTreeCheckedState(getPermissionStateIds());
};

/** 角色表单初始值，菜单权限和数据权限共用该模型但提交时会按接口拆分。 */
const initForm: RoleForm = {
  roleId: undefined,
  roleSort: 1,
  status: '0',
  roleName: '',
  roleKey: '',
  menuCheckStrictly: true,
  deptCheckStrictly: true,
  remark: '',
  dataScope: '1',
  menuAppMap: {},
  deptIds: []
};

// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
const data = reactive<PageData<RoleForm, RoleQuery>>({
  form: { ...initForm },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    roleName: '',
    roleKey: '',
    status: ''
  },
  rules: {}
});
const { form, queryParams } = toRefs(data);
// 角色表单校验保护角色编码、排序和权限范围，错误配置会影响后续菜单和数据权限。
const rules = computed<FormRules>(() => ({
  roleName: [{ required: true, message: t('app.systemRole.rule.roleName'), trigger: 'blur' }],
  roleKey: [{ required: true, message: t('app.systemRole.rule.roleKey'), trigger: 'blur' }],
  roleSort: [{ required: true, message: t('app.systemRole.rule.roleSort'), trigger: 'blur' }]
}));
const { ids, selectedRows, single, handleSelectionChange } = useTableSelection<RoleVO>(item => item.roleId);
const { dialog, dialogLoading, openDialog, closeDialog, setTitle, withDialogLoading } = useDialogState();
/** HynTable 的受控选中键，批量删除和受保护角色判断都依赖它与 `ids` 同步。 */
const selectedRowKeys = ref<HynTableKey[]>([]);
// 角色表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
const roleFormFields = computed<HynDialogField<RoleForm>[]>(() => [
  {
    key: 'roleName',
    label: t('app.systemRole.field.roleName'),
    prop: 'roleName',
    type: 'input',
    placeholder: t('app.systemRole.placeholder.roleName')
  },
  {
    key: 'roleKey',
    label: t('app.systemRole.field.roleKey'),
    prop: 'roleKey',
    type: 'input',
    placeholder: t('app.systemRole.placeholder.roleKey'),
    tooltip: t('app.systemRole.tooltip.roleKey')
  },
  { key: 'roleSort', label: t('app.systemRole.field.roleSort'), prop: 'roleSort', type: 'number', min: 0 },
  { key: 'status', label: t('app.systemRole.field.status'), prop: 'status', type: 'radio', options: sys_normal_disable.value },
  {
    key: 'remark',
    label: t('app.systemRole.field.remark'),
    prop: 'remark',
    type: 'textarea',
    placeholder: t('app.systemRole.placeholder.remark'),
    rows: 3
  }
]);

// 角色表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const roleTableColumns = computed<HynTableColumn<RoleVO>[]>(() => [
  { key: 'roleName', label: t('app.systemRole.field.roleName'), prop: 'roleName', minWidth: 180 },
  { key: 'roleKey', label: t('app.systemRole.field.roleKey'), prop: 'roleKey', minWidth: 220 },
  { key: 'roleSort', label: t('app.systemRole.field.displayOrder'), prop: 'roleSort', width: 100 },
  { key: 'status', label: t('app.systemRole.field.status'), prop: 'status', width: 100, slot: 'status' },
  { key: 'createTime', label: t('app.systemRole.field.createTime'), prop: 'createTime', type: 'date', width: 180 },
  {
    key: 'action',
    label: t('app.common.action'),
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'edit',
        label: t('app.common.edit'),
        icon: Edit,
        permissions: ['system:role:edit'],
        visible: row => !isProtectedAdminRole(row),
        onClick: handleUpdate
      },
      {
        key: 'delete',
        label: t('app.common.delete'),
        icon: Delete,
        type: 'danger',
        permissions: ['system:role:remove'],
        visible: row => !isProtectedAdminRole(row),
        onClick: handleDelete
      },
      {
        key: 'dataScope',
        label: t('app.systemRole.action.assignPermission'),
        icon: CircleCheck,
        permissions: ['system:role:edit'],
        visible: row => !isProtectedAdminRole(row),
        onClick: handleDataScope
      },
      {
        key: 'authUser',
        label: t('app.systemRole.action.assignUser'),
        icon: UserIcon,
        permissions: ['system:role:edit'],
        visible: row => !isProtectedAdminRole(row),
        onClick: handleAuthUser
      }
    ]
  }
]);

/** 返回角色列表稳定主键，供 HynTable 维护选择和行复用。 */
const getRoleRowKey = (row: RoleVO): HynTableKey => row.roleId;

/** 同步 HynTable 选择结果到批量按钮状态和受保护角色判断。 */
const handleRoleSelectionChange = (payload: HynTableSelectionChange<RoleVO>): void => {
  handleSelectionChange(payload.selectedRows);
};

/** 获取当前行或表格选中的目标角色。 */
const getTargetRoleRows = (row: Partial<RoleVO> | undefined): Array<Partial<RoleVO>> => {
  if (row) {
    return [row];
  }
  const targetRoleIds = new Set(ids.value.map(roleId => String(roleId)));
  return selectedRows.value.filter(item => targetRoleIds.has(String(item.roleId)));
};

/** 获取当前行或单选工具栏操作对应的目标角色。 */
const getTargetRoleRow = (row: Partial<RoleVO> | undefined): Partial<RoleVO> | undefined => {
  return getTargetRoleRows(row)[0];
};

/** 判断当前表格选中项是否包含受保护的超级管理员角色。 */
const hasSelectedProtectedAdminRole = computed((): boolean => {
  return includesProtectedAdminRole(selectedRows.value) || includesProtectedAdminRoleId(ids.value);
});

/**
 * 查询角色列表
 */
/**
 * 查询角色列表。
 *
 * @remarks
 * 列表查询包含日期范围和排序条件；这里只刷新 rows/total，权限弹窗状态由独立表单维护，避免列表刷新污染弹窗。
 */
const getList = () => {
  withLoading(async () => {
    const res = await listRole(applyDateRange(queryParams.value));
    roleList.value = res.data.rows;
    total.value = res.data.total;
  });
};

/**
 * 搜索按钮操作
 */
/** 提交角色筛选条件，并回到第一页避免旧页码越过新结果集。 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  resetExtras: () => {
    resetDateRange();
  },
  afterReset: () => {
    handleQuery();
  }
});
/**
 * 删除角色。
 *
 * @remarks
 * 单行和批量删除共用该入口；超级管理员角色禁止从前端发起删除，成功后刷新当前筛选结果。
 */
const handleDelete = async (row?: Partial<RoleVO>) => {
  const roleids = row?.roleId ?? ids.value;
  const targetRoleIds = row?.roleId === undefined ? ids.value : [row.roleId];
  const targetRoleRows = getTargetRoleRows(row);
  if (includesProtectedAdminRole(targetRoleRows) || includesProtectedAdminRoleId(targetRoleIds)) {
    modal.msgWarning(t('app.systemRole.protectedAdmin.delete'));
    return;
  }
  await modal.confirm(t('app.systemRole.deleteConfirm', { ids: String(roleids) }));
  await delRole(roleids);
  getList();
  modal.msgSuccess(t('app.systemRole.deleteSuccess'));
};

/** 按当前筛选条件导出角色数据，文件名使用时间戳避免覆盖本地下载。 */
const handleExport = () => {
  requestDownload(
    'system/role/export',
    {
      ...queryParams.value
    },
    `role_${new Date().getTime()}.xlsx`
  );
};
/** 角色状态修改 */
const handleStatusChange = async (row: Partial<RoleVO>) => {
  if (isProtectedAdminRole(row)) {
    modal.msgWarning(t('app.systemRole.protectedAdmin.disable'));
    return;
  }
  const action = row.status === '0' ? t('app.systemRole.statusAction.enable') : t('app.systemRole.statusAction.disable');
  try {
    await modal.confirm(t('app.systemRole.statusChangeConfirm', { action, name: String(row.roleName ?? '') }));
    await changeRoleStatus(row.roleId, row.status);
    modal.msgSuccess(t('app.systemRole.statusChangeSuccess', { action }));
  } catch {
    // Switch 已先变更界面值，取消确认或接口失败时必须回滚到原状态。
    row.status = row.status === '0' ? '1' : '0';
  }
};

/** 分配用户 */
const handleAuthUser = (row: Partial<RoleVO>) => {
  if (isProtectedAdminRole(row)) {
    modal.msgWarning(t('app.systemRole.protectedAdmin.assignUser'));
    return;
  }
  router.push('/system/role-auth/user/' + row.roleId);
};

/** 所有部门节点数据 */
const getDeptAllCheckedKeys = (): Array<string | number> => {
  // 目前被选中的部门节点
  const checkedKeys = permissionPanelRef.value?.getDeptCheckedKeys() ?? [];
  // 半选中的部门节点
  const halfCheckedKeys = permissionPanelRef.value?.getDeptHalfCheckedKeys() ?? [];
  if (halfCheckedKeys) {
    checkedKeys.unshift(...halfCheckedKeys);
  }
  return checkedKeys;
};
/** 重置新增的表单以及其他数据  */
const reset = () => {
  permissionPanelRef.value?.setMenuCheckedKeys([]);
  menuPermissionMeta.value = createEmptyMenuPermissionMeta();
  setSelectedMenuPermissionIds([]);
  setSelectedButtonPermissionIds([]);
  deptOptions.value = [];
  deptPermissionLoaded.value = false;
  deptPermissionLoading.value = false;
  deptPermissionLoadPromise = undefined;
  dataPermissionTouched.value = false;
  lastCheckedMenuKeys.value = [];
  syncingMenuTree.value = false;
  menuExpand.value = false;
  menuNodeAll.value = false;
  deptExpand.value = true;
  deptNodeAll.value = false;
  permissionLoading.value = false;
  form.value = { ...initForm };
  roleDialogRef.value?.resetFields();
};

/** 添加角色 */
const handleAdd = () => {
  reset();
  setTitle(t('app.systemRole.dialog.create'));
  openDialog();
};
/**
 * 打开角色基础信息编辑弹窗。
 *
 * @remarks
 * 菜单授权已经迁移到“分配权限”弹窗；这里读取并保存 `menuAppMap` 只是为了基础信息保存时不误清空已有菜单权限。
 */
const handleUpdate = async (row?: Partial<RoleVO>) => {
  const targetRoleRow = getTargetRoleRow(row);
  const roleId = targetRoleRow?.roleId || ids.value[0];
  if (targetRoleRow && isProtectedAdminRole(targetRoleRow)) {
    modal.msgWarning(t('app.systemRole.protectedAdmin.edit'));
    return;
  }
  if (String(roleId) === '1') {
    modal.msgWarning(t('app.systemRole.protectedAdmin.edit'));
    return;
  }
  reset();
  setTitle(t('app.systemRole.dialog.edit'));
  openDialog();
  await withDialogLoading(async () => {
    const [roleResponse, menuResponse] = await Promise.all([getRole(roleId), roleAppMenuTreeselect(roleId)]);
    Object.assign(form.value, roleResponse.data);
    form.value.roleSort = Number(form.value.roleSort);
    // 菜单分配已迁移到“分配权限”弹窗，这里预置已有权限，避免基础信息保存时误清空菜单权限。
    form.value.menuAppMap = buildRoleMenuAppMapFromTree(menuResponse.data);
  });
};
/** 根据角色ID查询菜单树结构 */
const getRoleAppMenuTreeselect = (roleId: string | number): Promise<RoleAppMenuTree> => {
  return roleAppMenuTreeselect(roleId).then((roleAppMenuResponse): RoleAppMenuTree => {
    const data = roleAppMenuResponse.data;
    updateMenuPermissionOptions(data.apps);
    form.value.menuAppMap = buildRoleMenuAppMap(
      data.checkedKeys,
      menuPermissionMeta.value.appIds,
      menuPermissionMeta.value.permissionAppIdMap
    );
    return data;
  });
};
/** 根据角色ID查询部门树结构 */
const getRoleDeptTreeSelect = async (roleId: string | number) => {
  const response = await deptTreeSelect(roleId);
  return response.data;
};

/** 懒加载自定义数据权限部门树，避免打开菜单权限时提前请求数据权限接口。 */
const ensureRoleDeptPermissionLoaded = async (force: boolean): Promise<void> => {
  if (!form.value.roleId || deptPermissionLoaded.value || (!force && !shouldLoadDeptPermissionTree())) {
    return;
  }

  if (deptPermissionLoadPromise) {
    await deptPermissionLoadPromise;
    return;
  }

  const roleId = form.value.roleId;
  deptPermissionLoadPromise = (async (): Promise<void> => {
    deptPermissionLoading.value = true;
    permissionLoading.value = true;
    try {
      const data = await getRoleDeptTreeSelect(roleId);
      if (!openDataScope.value || String(form.value.roleId) !== String(roleId)) {
        return;
      }
      deptOptions.value = data.depts;
      await nextTick();
      // 等部门树 DOM 和节点实例生成后再回填 checkedKeys，否则 Element Plus 树会丢失初始勾选。
      permissionPanelRef.value?.setDeptCheckedKeys(data.checkedKeys ?? []);
      handleCheckedTreeExpand(deptExpand.value, 'dept');
      deptPermissionLoaded.value = true;
    } finally {
      deptPermissionLoading.value = false;
      permissionLoading.value = false;
      deptPermissionLoadPromise = undefined;
    }
  })();

  await deptPermissionLoadPromise;
};
/** 树权限（展开/折叠）*/
const handleCheckedTreeExpand = (value: unknown, type: string) => {
  const expanded = Boolean(value);
  if (type == 'menu') {
    const nodeMap = permissionPanelRef.value?.getMenuNodeMap();
    if (nodeMap) {
      // 菜单树可能包含前端应用分组和真实菜单，直接遍历 nodeMap 可覆盖全部可见节点。
      Object.keys(nodeMap).forEach(nodeId => {
        nodeMap[nodeId].expanded = expanded;
      });
    }
  } else if (type == 'dept') {
    const treeList = deptOptions.value;
    const nodeMap = permissionPanelRef.value?.getDeptNodeMap();
    for (let i = 0; i < treeList.length; i++) {
      const node = nodeMap?.[String(treeList[i].id)];
      if (node) {
        node.expanded = expanded;
      }
    }
  }
};
/** 树权限（全选/全不选） */
const handleCheckedTreeNodeAll = (value: unknown, type: string) => {
  if (type == 'menu') {
    setSelectedMenuPermissionIds(value ? collectMenuNodeIds(menuOptions.value, false) : []);
    setSelectedButtonPermissionIds(value ? collectButtonPermissionIds(false) : []);
    refreshMenuTreeCheckedState(getPermissionStateIds());
  } else if (type == 'dept') {
    permissionPanelRef.value?.setDeptCheckedNodes(value ? deptOptions.value : []);
  }
};
/** 树权限（父子联动） */
const handleCheckedTreeConnect = async (value: unknown, type: string) => {
  if (type == 'menu') {
    form.value.menuCheckStrictly = Boolean(value);
    await nextTick();
    refreshMenuTreeCheckedState(getPermissionStateIds());
  } else if (type == 'dept') {
    form.value.deptCheckStrictly = Boolean(value);
  }
};
/** 所有菜单节点数据 */
const getMenuAllCheckedKeys = (): Array<string | number> => {
  return normalizePermissionIds([...getCheckedMenuKeys().allCheckedKeys, ...getSelectedButtonPermissionIds()]);
};
/** 创建角色保存请求体，避免把数据权限字段提交给角色保存接口。 */
const createRoleSubmitForm = (roleForm: RoleForm): RoleSubmitForm => {
  const { deptIds: _deptIds, ...submitForm } = roleForm;
  void _deptIds;
  return submitForm;
};
/** 保存角色基础信息；菜单授权和数据权限由分配权限弹窗的独立接口处理。 */
const submitForm = async () => {
  await withDialogLoading(async () => {
    const submitPayload = createRoleSubmitForm(form.value);
    form.value.roleId ? await updateRole(submitPayload) : await addRole(submitPayload);
  });
  modal.msgSuccess(t('app.common.success'));
  closeDialog();
  getList();
};
const cancel = () => {
  reset();
  closeDialog();
};
/** 选择角色权限范围触发 */
const dataScopeSelectChange = (value: string) => {
  dataPermissionTouched.value = true;
  if (value !== '2') {
    permissionPanelRef.value?.setDeptCheckedKeys([]);
    return;
  }
  void ensureRoleDeptPermissionLoaded(false);
};
/** 分配数据权限操作 */
const handleDataScope = async (row: Partial<RoleVO>) => {
  if (isProtectedAdminRole(row)) {
    modal.msgWarning(t('app.systemRole.protectedAdmin.assignPermission'));
    return;
  }
  if (!row.roleId) {
    return;
  }
  reset();
  permissionTab.value = 'menu';
  openDataScope.value = true;
  setTitle(t('app.systemRole.dialog.assignPermission'));
  permissionLoading.value = true;
  try {
    const response = await getRole(row.roleId);
    Object.assign(form.value, response.data);
    form.value.menuCheckStrictly = true;
    const menuRes = await getRoleAppMenuTreeselect(row.roleId);
    await nextTick(() => {
      // 权限面板渲染完成后再初始化内部状态和树勾选，避免 checkedKeys 在弹窗首帧丢失。
      initPermissionState(menuRes.checkedKeys ?? []);
      syncFormMenuAppMap();
      refreshMenuTreeCheckedState(getPermissionStateIds());
      handleCheckedTreeExpand(menuExpand.value, 'menu');
    });
  } finally {
    permissionLoading.value = false;
  }
};
/** 保存角色菜单权限和数据权限；仅在数据权限被加载或修改时提交部门范围。 */
const submitDataScope = async () => {
  if (form.value.roleId) {
    // 后端将菜单权限和数据范围拆成两个接口，提交时保持两个契约都更新。
    syncFormMenuAppMap();
    await authMenu(createRoleSubmitForm(form.value));
    if (shouldSubmitDataPermission()) {
      if (form.value.dataScope === '2') {
        await ensureRoleDeptPermissionLoaded(true);
        form.value.deptIds = getDeptAllCheckedKeys();
      } else {
        form.value.deptIds = [];
      }
      await dataScope(form.value);
    }
    modal.msgSuccess(t('app.systemRole.permissionUpdateSuccess'));
    openDataScope.value = false;
    getList();
  }
};
/** 取消角色权限分配，清理权限面板表单状态并关闭分配权限弹窗。 */
const cancelDataScope = () => {
  permissionPanelRef.value?.resetFields();
  form.value = { ...initForm };
  permissionLoading.value = false;
  permissionTab.value = 'menu';
  permissionPanelRef.value?.setMenuCheckedKeys([]);
  menuPermissionMeta.value = createEmptyMenuPermissionMeta();
  setSelectedMenuPermissionIds([]);
  setSelectedButtonPermissionIds([]);
  deptOptions.value = [];
  deptPermissionLoaded.value = false;
  deptPermissionLoading.value = false;
  deptPermissionLoadPromise = undefined;
  dataPermissionTouched.value = false;
  lastCheckedMenuKeys.value = [];
  syncingMenuTree.value = false;
  menuExpand.value = false;
  menuNodeAll.value = false;
  deptExpand.value = true;
  deptNodeAll.value = false;
  openDataScope.value = false;
};

watch([permissionTab, () => form.value.dataScope], async () => {
  await ensureRoleDeptPermissionLoaded(false);
});

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;
</style>
