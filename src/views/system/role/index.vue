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
import { listMenu, roleAppMenuTreeselect } from '@/api/system/menu';
import {
  MenuTreeOption,
  MenuVO,
  RoleAppMenuGroup,
  RoleAppMenuTree,
  RoleMenuButtonOption
} from '@/api/system/menu/types';
import {
  addRole,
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

interface RoleMenuPermissionOption extends MenuTreeOption {
  nodeType: RoleMenuPermissionNodeType;
  appId?: string | number;
  buttonPermissions: RoleMenuButtonOption[];
  disabled?: boolean;
  children?: RoleMenuPermissionOption[];
}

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

const queryFormRef = ref<ElFormInstance>();
const roleDialogRef = ref<HynDialogExpose>();
const permissionPanelRef = ref<InstanceType<typeof RolePermissionPanel>>();
const selectedMenuPermissionIds = ref<Array<string | number>>([]);
const selectedButtonPermissionIds = ref<Array<string | number>>([]);
const lastCheckedMenuKeys = ref<string[]>([]);
const syncingMenuTree = ref(false);
let deptPermissionLoadPromise: Promise<void> | undefined;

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

const isButtonPermission = (permissionId: string | number) => {
  return menuPermissionMeta.value.buttonIds.has(String(permissionId));
};

const isButtonPermissionDisabled = (permissionId: string | number) => {
  return menuPermissionMeta.value.disabledButtonIds.has(String(permissionId));
};

const isPermissionChecked = (permissionId: string | number) => {
  return selectedButtonPermissionIds.value.some(menuId => String(menuId) === String(permissionId));
};

const isMenuPermissionHidden = (menu: MenuTreeOption) => menu.visible === '1';

const getCheckedMenuKeys = () => {
  const checkedKeys = permissionPanelRef.value?.getMenuCheckedKeys(false) ?? [];
  const halfCheckedKeys = permissionPanelRef.value?.getMenuHalfCheckedKeys() ?? [];
  const realCheckedKeys = checkedKeys.filter(key => !isAppPermissionKey(key));
  const realHalfCheckedKeys = halfCheckedKeys.filter(key => !isAppPermissionKey(key));
  return {
    checkedKeys: realCheckedKeys,
    halfCheckedKeys: realHalfCheckedKeys,
    allCheckedKeys: [...realHalfCheckedKeys, ...realCheckedKeys]
  };
};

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

const buildMenuPermissionMeta = (
  apps: RoleAppMenuGroup[],
  metadataMap: Map<string, MenuVO>
): RoleMenuPermissionMeta => {
  const appIds = apps.map(app => app.appId);
  const buttonIds = new Set<string>();
  const disabledButtonIds = new Set<string>();
  const buttonParentMap = new Map<string, string>();
  const permissionAppIdMap = new Map<string, string | number>();
  const treeOptions = apps.map((app, index): RoleMenuPermissionOption => {
    const appNodeId = createAppPermissionNodeId(app.appId);
    const children = buildRoleMenuPermissionOptions(
      app.menus.map(menu => normalizeRoleAppMenuNode(menu, metadataMap, 0)),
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
      weight: index,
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

const collectButtonPermissionIds = (includeDisabled = true) => {
  const buttonIds = new Set<string | number>();
  menuPermissionMeta.value.menuButtonIdsMap.forEach(ids => {
    ids.forEach(id => {
      if (includeDisabled || !isButtonPermissionDisabled(id)) {
        buttonIds.add(id);
      }
    });
  });
  return [...buttonIds];
};

const getSelectedButtonPermissionIds = () => {
  return selectedButtonPermissionIds.value;
};

const getSelectedMenuPermissionIds = () => {
  return selectedMenuPermissionIds.value;
};

const normalizePermissionIds = (permissionIds: Iterable<string | number>) => {
  const normalizedIds = new Map<string, string | number>();
  for (const permissionId of permissionIds) {
    normalizedIds.set(String(permissionId), permissionId);
  }
  return [...normalizedIds.values()];
};

const getPermissionStateIds = () => {
  return normalizePermissionIds([...getSelectedMenuPermissionIds(), ...getSelectedButtonPermissionIds()]);
};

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
    derivedMenuIds.set(String(parentMenuId), parentMenuId);
    menuPermissionMeta.value.menuAncestorMap.get(parentMenuId)?.forEach(ancestorId => {
      derivedMenuIds.set(String(ancestorId), ancestorId);
    });
  }
  return [...derivedMenuIds.values()];
};

const setSelectedButtonPermissionIds = (permissionIds: Iterable<string | number>) => {
  selectedButtonPermissionIds.value = normalizePermissionIds(permissionIds);
};

const setSelectedMenuPermissionIds = (permissionIds: Iterable<string | number>) => {
  selectedMenuPermissionIds.value = normalizePermissionIds(permissionIds);
};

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

const initPermissionState = (permissionIds: Array<string | number>) => {
  setSelectedMenuPermissionIds(permissionIds.filter(permissionId => !isButtonPermission(permissionId)));
  setSelectedButtonPermissionIds(permissionIds.filter(permissionId => isButtonPermission(permissionId)));
};

const updateMenuCheckAllState = () => {
  const checkedMenuIds = new Set(getCheckedMenuKeys().checkedKeys.map(menuId => String(menuId)));
  const allMenuIds = collectMenuNodeIds(menuOptions.value, false);
  const allButtonIds = collectButtonPermissionIds(false);
  menuNodeAll.value =
    allMenuIds.length > 0 &&
    allMenuIds.every(menuId => checkedMenuIds.has(String(menuId))) &&
    allButtonIds.every(buttonId =>
      selectedButtonPermissionIds.value.some(permissionId => String(permissionId) === String(buttonId))
    );
};

const updateMenuPermissionOptions = (apps: RoleAppMenuGroup[], metadataMap: Map<string, MenuVO>) => {
  menuPermissionMeta.value = buildMenuPermissionMeta(apps, metadataMap);
};

/**
 * 收集菜单元数据，供角色轻量树补全菜单类型、显隐和停用状态。
 */
const buildMenuMetadataMap = (menus: MenuVO[]): Map<string, MenuVO> => {
  const metadataMap = new Map<string, MenuVO>();

  const collectMetadata = (items: MenuVO[]): void => {
    items.forEach(item => {
      metadataMap.set(String(item.menuId), item);
      if (item.children?.length) {
        collectMetadata(item.children);
      }
    });
  };

  collectMetadata(menus);
  return metadataMap;
};

/**
 * 收集角色应用菜单树中的真实菜单主键，用于校验元数据是否完整。
 */
const collectRoleAppMenuIds = (nodes: MenuTreeOption[]): Array<string | number> => {
  return nodes.reduce<Array<string | number>>((nodeIds, node) => {
    nodeIds.push(node.id);
    if (node.children?.length) {
      nodeIds.push(...collectRoleAppMenuIds(node.children));
    }
    return nodeIds;
  }, []);
};

/**
 * 校验角色菜单树中的节点都能在菜单元数据中找到，避免按钮权限被误渲染为菜单层级。
 */
const assertRoleAppMenuMetadata = (apps: RoleAppMenuGroup[], metadataMap: Map<string, MenuVO>): void => {
  const missingIds = apps
    .flatMap(app => collectRoleAppMenuIds(app.menus))
    .filter(menuId => !metadataMap.has(String(menuId)));

  if (missingIds.length > 0) {
    throw new Error(`Role menu metadata is missing. Unable to build the permission tree: ${missingIds.slice(0, 20).join(', ')}`);
  }
};

/**
 * 将角色应用菜单轻量树补全为权限面板可识别的菜单节点。
 */
const normalizeRoleAppMenuNode = (
  node: MenuTreeOption,
  metadataMap: Map<string, MenuVO>,
  parentId: string | number
): MenuTreeOption => {
  const metadata = metadataMap.get(String(node.id));
  const metadataDisabled = metadata?.status === '1';
  const children = node.children?.map(child => normalizeRoleAppMenuNode(child, metadataMap, node.id));

  return {
    ...node,
    parentId: node.parentId ?? metadata?.parentId ?? parentId,
    weight: node.weight ?? metadata?.orderNum ?? 0,
    menuType: node.menuType ?? metadata?.menuType,
    perms: node.perms ?? metadata?.perms,
    visible: node.visible ?? metadata?.visible,
    status: node.status ?? metadata?.status,
    disabled: node.disabled ?? metadataDisabled,
    children: children?.length ? children : undefined
  };
};

/** 收集应用菜单树里每个权限主键所属的应用，供角色保存时构建 menuAppMap。 */
const buildPermissionAppIdMapFromApps = (apps: RoleAppMenuGroup[]): Map<string, string | number> => {
  const permissionAppIdMap = new Map<string, string | number>();

  const collectPermissionAppIds = (nodes: MenuTreeOption[], appId: string | number): void => {
    nodes.forEach(node => {
      permissionAppIdMap.set(String(node.id), appId);
      if (node.children?.length) {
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

const getDisplayCheckedMenuKeys = (checkedKeys: Array<string | number>) => {
  const displayMenuKeys = new Set<string | number>();

  checkedKeys.forEach(key => {
    if (form.value.menuCheckStrictly && isButtonPermission(key)) {
      const parentMenuId = menuPermissionMeta.value.buttonParentMap.get(String(key));
      if (parentMenuId) {
        displayMenuKeys.add(parentMenuId);
      }
      return;
    }
    displayMenuKeys.add(key);
  });

  return [...displayMenuKeys];
};

const applyMenuTreeCheckedState = (checkedKeys: Array<string | number>) => {
  const panel = permissionPanelRef.value;
  if (!panel) {
    return;
  }

  syncingMenuTree.value = true;
  panel.setMenuCheckedKeys([]);
  getDisplayCheckedMenuKeys(checkedKeys).forEach(key => {
    panel.setMenuChecked(key, true, false);
  });
  syncingMenuTree.value = false;
};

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
    newlyCheckedMenuIds.forEach(menuId => {
      menuPermissionMeta.value.menuButtonIdsMap.get(String(menuId))?.forEach(buttonId => nextButtonIds.add(buttonId));
    });
  }

  return [...nextButtonIds];
};

const syncButtonPermissionStateFromTree = () => {
  const previousCheckedMenuIds = new Set(lastCheckedMenuKeys.value);
  const checkedMenuIds = getCheckedMenuKeys().checkedKeys;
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

  currentMenuIds.forEach(menuId => {
    const normalizedMenuId = String(menuId);
    if (!previousEffectiveMenuIds.has(normalizedMenuId)) {
      nextManualMenuIds.add(normalizedMenuId);
    }
  });

  previousEffectiveMenuIds.forEach(menuId => {
    if (!currentMenuIdSet.has(menuId)) {
      nextManualMenuIds.delete(menuId);
    }
  });

  setSelectedMenuPermissionIds(currentMenuIds.filter(menuId => nextManualMenuIds.has(String(menuId))));
  syncButtonPermissionStateFromTree();
};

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
const rules = computed<FormRules>(() => ({
  roleName: [{ required: true, message: t('app.systemRole.rule.roleName'), trigger: 'blur' }],
  roleKey: [{ required: true, message: t('app.systemRole.rule.roleKey'), trigger: 'blur' }],
  roleSort: [{ required: true, message: t('app.systemRole.rule.roleSort'), trigger: 'blur' }]
}));
const { ids, selectedRows, single, handleSelectionChange } = useTableSelection<RoleVO>(item => item.roleId);
const { dialog, dialogLoading, openDialog, closeDialog, setTitle, withDialogLoading } = useDialogState();
const selectedRowKeys = ref<HynTableKey[]>([]);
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
/**删除按钮操作 */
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

/** 导出按钮操作 */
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
/** 修改角色 */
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
  return Promise.all([roleAppMenuTreeselect(roleId), listMenu()]).then(
    ([roleAppMenuResponse, menuListResponse]): RoleAppMenuTree => {
      const data = roleAppMenuResponse.data;
      const menuList = menuListResponse.data;
      if (!menuList) {
        throw new Error('Menu metadata response is missing data. Unable to build the role permission tree.');
      }
      const metadataMap = buildMenuMetadataMap(menuList);
      assertRoleAppMenuMetadata(data.apps, metadataMap);
      updateMenuPermissionOptions(data.apps, metadataMap);
      form.value.menuAppMap = buildRoleMenuAppMap(
        data.checkedKeys,
        menuPermissionMeta.value.appIds,
        menuPermissionMeta.value.permissionAppIdMap
      );
      return data;
    }
  );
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
/** 提交按钮 */
const submitForm = async () => {
  await withDialogLoading(async () => {
    const submitPayload = createRoleSubmitForm(form.value);
    form.value.roleId ? await updateRole(submitPayload) : await addRole(submitPayload);
  });
  modal.msgSuccess(t('app.common.success'));
  closeDialog();
  getList();
};
/** 取消按钮 */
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
    const menuRes = await getRoleAppMenuTreeselect(row.roleId);
    await nextTick(() => {
      initPermissionState(menuRes.checkedKeys ?? []);
      syncFormMenuAppMap();
      refreshMenuTreeCheckedState(getPermissionStateIds());
      handleCheckedTreeExpand(menuExpand.value, 'menu');
    });
  } finally {
    permissionLoading.value = false;
  }
};
/** 提交按钮（数据权限） */
const submitDataScope = async () => {
  if (form.value.roleId) {
    // 后端将菜单权限和数据范围拆成两个接口，提交时保持两个契约都更新。
    syncFormMenuAppMap();
    await updateRole(createRoleSubmitForm(form.value));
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
/** 取消按钮（数据权限）*/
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
