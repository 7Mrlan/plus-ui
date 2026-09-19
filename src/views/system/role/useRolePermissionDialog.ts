import { computed, nextTick, ref, watch, type Ref } from 'vue';
import type { RoleAppMenuTree } from '@/api/system/menu/types';
import type { DeptTreeOption, RoleForm, RoleSubmitForm, RoleVO } from '@/api/system/role/types';
import { roleAppMenuTreeselect } from '@/api/system/menu';
import { authMenu, dataScope, deptTreeSelect, getRole } from '@/api/system/role';
import modal from '@/plugins/modal';
import { useAppI18n } from '@/utils/i18n';
import {
  buildCheckedButtonPermissionIds,
  buildMenuPermissionMeta,
  buildRoleMenuAppMap,
  collectButtonPermissionIds,
  collectMenuNodeIds,
  createEmptyMenuPermissionMeta,
  getDerivedMenuIdsFromButtons,
  getDisplayCheckedMenuKeys,
  getAppPermissionNodeId,
  isAppPermissionKey,
  isButtonPermission,
  isButtonPermissionDisabled,
  isMenuPermissionHidden,
  isProtectedAdminRole,
  normalizePermissionIds,
  type RoleMenuPermissionMeta,
  type RoleMenuPermissionOption
} from './permission';
import RolePermissionPanel from './RolePermissionPanel.vue';

interface UseRolePermissionDialogOptions {
  /** 角色表单模型，权限弹窗会写入菜单权限、数据范围和部门范围。 */
  form: Ref<RoleForm>;
  /** 角色表单初始值，关闭权限弹窗和切换角色时用于清理旧状态。 */
  initForm: RoleForm;
  /** 写入外层 HynDialog 标题，权限弹窗复用角色页统一弹窗状态。 */
  setTitle: (title: string) => void;
  /** 保存成功后刷新角色列表。 */
  refreshRoleList: () => void;
  /** 创建角色保存接口请求体，确保权限提交不把只属于数据权限的字段提交给菜单接口。 */
  createRoleSubmitForm: (roleForm: RoleForm) => RoleSubmitForm;
}

/**
 * 管理角色“分配权限”弹窗的菜单权限、数据权限和树组件同步流程。
 *
 * @remarks
 * 该组合式函数只服务角色管理页面，不承担角色基础信息新增/编辑；应用权限、菜单权限和数据权限接口在这里集中提交，避免 `index.vue` 同时维护列表、表单和两棵权限树。
 */
export function useRolePermissionDialog(options: UseRolePermissionDialogOptions) {
  const { t } = useAppI18n();
  const form = options.form;
  const permissionPanelRef = ref<InstanceType<typeof RolePermissionPanel>>();
  const menuPermissionMeta = ref<RoleMenuPermissionMeta>(createEmptyMenuPermissionMeta());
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
  const permissionTab = ref<'data' | 'menu'>('menu');
  const selectedMenuPermissionIds = ref<Array<string | number>>([]);
  const selectedButtonPermissionIds = ref<Array<string | number>>([]);
  /** 当前角色独立勾选的应用主键集合，与菜单和按钮权限分开提交。 */
  const selectedAppIds = ref<Array<string | number>>([]);
  const lastCheckedMenuKeys = ref<string[]>([]);
  const syncingMenuTree = ref(false);
  let deptPermissionLoadPromise: Promise<void> | undefined;

  /** 数据范围选项直接映射后端角色 `dataScope` 枚举。 */
  const dataScopeOptions = computed(() => [
    { value: '1', label: t('app.systemRole.dataScope.all') },
    { value: '2', label: t('app.systemRole.dataScope.custom') },
    { value: '3', label: t('app.systemRole.dataScope.dept') },
    { value: '4', label: t('app.systemRole.dataScope.deptAndChildren') },
    { value: '5', label: t('app.systemRole.dataScope.self') }
  ]);
  const menuOptions = computed(() => menuPermissionMeta.value.treeOptions);

  /** 判断按钮权限是否已经进入当前角色的待提交选择集。 */
  function isPermissionChecked(permissionId: string | number): boolean {
    return selectedButtonPermissionIds.value.some(menuId => String(menuId) === String(permissionId));
  }

  /**
   * 重置权限弹窗状态和共享表单模型。
   *
   * @remarks
   * 角色基础信息弹窗和权限弹窗共用 `form`，所以切换角色、取消权限分配或打开新增弹窗前都必须清空权限树索引和旧勾选状态。
   */
  function resetPermissionDialog(): void {
    permissionPanelRef.value?.resetFields();
    permissionPanelRef.value?.setMenuCheckedKeys([]);
    menuPermissionMeta.value = createEmptyMenuPermissionMeta();
    selectedMenuPermissionIds.value = [];
    selectedButtonPermissionIds.value = [];
    selectedAppIds.value = [];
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
    permissionTab.value = 'menu';
    openDataScope.value = false;
    form.value = { ...options.initForm };
  }

  /**
   * 读取树组件中真实菜单节点的全选与半选状态。
   *
   * @remarks
   * 应用分组节点是前端生成的虚拟节点，不能提交给后端，所以读取时必须过滤。
   */
  function getCheckedMenuKeys() {
    const checkedKeys = permissionPanelRef.value?.getMenuCheckedKeys(false) ?? [];
    const halfCheckedKeys = permissionPanelRef.value?.getMenuHalfCheckedKeys() ?? [];
    const realCheckedKeys = checkedKeys.filter(key => !isAppPermissionKey(key));
    const realHalfCheckedKeys = halfCheckedKeys.filter(key => !isAppPermissionKey(key));
    return {
      checkedKeys: realCheckedKeys,
      halfCheckedKeys: realHalfCheckedKeys,
      allCheckedKeys: [...realHalfCheckedKeys, ...realCheckedKeys]
    };
  }

  /** 合并应用虚拟节点、菜单和按钮三类状态，供树回显与菜单权限同步使用。 */
  function getPermissionStateIds(): Array<string | number> {
    return normalizePermissionIds([
      ...selectedAppIds.value.map(getAppPermissionNodeId),
      ...selectedMenuPermissionIds.value,
      ...selectedButtonPermissionIds.value
    ]);
  }

  /**
   * 把当前应用选择和菜单选择同步到角色权限请求体。
   *
   * @remarks
   * 应用选择通过 `appIds` 独立提交；菜单和按钮状态分开维护，`menuAppMap` 仍只接收按应用分组的真实权限 ID。
   */
  function syncFormMenuAppMap(): void {
    form.value.appIds = [...selectedAppIds.value];
    form.value.menuAppMap = buildRoleMenuAppMap(
      getMenuAllCheckedKeys(),
      menuPermissionMeta.value.appIds,
      menuPermissionMeta.value.permissionAppIdMap
    );
  }

  /** 根据应用虚拟节点主键定位后端应用主键，避免把树节点 ID直接提交给接口。 */
  function getAppIdByPermissionNodeId(permissionNodeId: string): string | number {
    /** 应用虚拟节点在运行期索引中的位置，用于取回接口需要的真实应用主键。 */
    const appNodeIndex = menuPermissionMeta.value.appPermissionNodeIds.indexOf(permissionNodeId);
    if (appNodeIndex === -1) {
      throw new Error(`应用权限节点无法映射到应用主键: ${permissionNodeId}`);
    }
    return menuPermissionMeta.value.appIds[appNodeIndex];
  }

  /** 只在点击应用行时同步 appIds，菜单行变化不能影响独立的应用授权。 */
  function syncAppPermissionStateFromTree(node: RoleMenuPermissionOption): void {
    if (node.nodeType !== 'app') {
      return;
    }

    /** 当前树中被选中的应用虚拟节点，只保留应用级勾选结果。 */
    const selectedNodeIds = new Set(
      (permissionPanelRef.value?.getMenuCheckedKeys(false) ?? [])
        .filter(isAppPermissionKey)
        .map(permissionId => String(permissionId))
    );
    /** 将树节点主键转换为后端应用主键后再更新表单。 */
    const appId = getAppIdByPermissionNodeId(String(node.id));
    /** 以当前已选集合为基础计算本次应用节点变更后的结果。 */
    const nextAppIds = new Set(selectedAppIds.value);
    if (selectedNodeIds.has(String(node.id))) {
      nextAppIds.add(appId);
    } else {
      nextAppIds.delete(appId);
    }
    selectedAppIds.value = normalizePermissionIds(nextAppIds);
    form.value.appIds = [...selectedAppIds.value];
  }

  /** 判断当前数据权限 Tab 是否需要部门树。 */
  function shouldLoadDeptPermissionTree(): boolean {
    return openDataScope.value && permissionTab.value === 'data' && form.value.dataScope === '2';
  }

  /** 判断本次确认是否需要提交数据权限接口。 */
  function shouldSubmitDataPermission(): boolean {
    return dataPermissionTouched.value || deptPermissionLoaded.value;
  }

  /**
   * 使用后端已授权权限初始化页面内部选择状态。
   *
   * @remarks
   * 应用节点是前端虚拟键，菜单和按钮是后端真实权限，三类状态必须分开维护才能同时支持应用勾选和按钮回显。
   */
  function initPermissionState(permissionIds: Array<string | number>, appIds: Array<string | number>): void {
    selectedAppIds.value = normalizePermissionIds(appIds);
    form.value.appIds = [...selectedAppIds.value];
    selectedMenuPermissionIds.value = normalizePermissionIds(
      permissionIds.filter(
        permissionId => !isAppPermissionKey(permissionId) && !isButtonPermission(menuPermissionMeta.value, permissionId)
      )
    );
    selectedButtonPermissionIds.value = normalizePermissionIds(
      permissionIds.filter(permissionId => isButtonPermission(menuPermissionMeta.value, permissionId))
    );
  }

  /**
   * 刷新菜单权限“全选”开关状态。
   *
   * @remarks
   * 全选成立要求所有可选菜单和所有可选按钮都已选中，不能只看树组件 checkedKeys。
   */
  function updateMenuCheckAllState(): void {
    const checkedMenuIds = new Set(getCheckedMenuKeys().checkedKeys.map(menuId => String(menuId)));
    const allMenuIds = collectMenuNodeIds(menuOptions.value, false);
    const allButtonIds = collectButtonPermissionIds(menuPermissionMeta.value, false);
    menuNodeAll.value =
      allMenuIds.length > 0 &&
      allMenuIds.every(menuId => checkedMenuIds.has(String(menuId))) &&
      allButtonIds.every(buttonId =>
        selectedButtonPermissionIds.value.some(permissionId => String(permissionId) === String(buttonId))
      );
  }

  /**
   * 将内部权限状态回写到树组件。
   *
   * @remarks
   * 先清空再逐个设置可以避免 Element Plus 树保留旧半选状态；`syncingMenuTree` 用来屏蔽由程序回写触发的 check 事件。
   */
  function applyMenuTreeCheckedState(checkedKeys: Array<string | number>): void {
    const panel = permissionPanelRef.value;
    if (!panel) {
      return;
    }

    syncingMenuTree.value = true;
    panel.setMenuCheckedKeys([]);
    getDisplayCheckedMenuKeys(menuPermissionMeta.value, checkedKeys, form.value.menuCheckStrictly).forEach(key => {
      panel.setMenuChecked(key, true, false);
    });
    syncingMenuTree.value = false;
  }

  /**
   * 根据菜单树勾选变化同步按钮权限。
   *
   * @remarks
   * 只对本次新增的菜单补默认按钮，已手动取消的按钮不会因为普通刷新被重新选上。
   */
  function syncButtonPermissionStateFromTree(): void {
    const previousCheckedMenuIds = new Set(lastCheckedMenuKeys.value);
    const checkedMenuIds = getCheckedMenuKeys().checkedKeys;
    const newlyCheckedMenuIds = checkedMenuIds.filter(menuId => !previousCheckedMenuIds.has(String(menuId)));

    selectedButtonPermissionIds.value = normalizePermissionIds(
      buildCheckedButtonPermissionIds(
        menuPermissionMeta.value,
        selectedButtonPermissionIds.value,
        getCheckedMenuKeys().allCheckedKeys,
        newlyCheckedMenuIds,
        form.value.menuCheckStrictly
      )
    );
    updateMenuCheckAllState();
    lastCheckedMenuKeys.value = checkedMenuIds.map(key => String(key));
  }

  /** 刷新菜单树可见勾选状态和全选开关。 */
  function refreshMenuTreeCheckedState(checkedKeys: Array<string | number>): void {
    applyMenuTreeCheckedState(checkedKeys);
    updateMenuCheckAllState();
    lastCheckedMenuKeys.value = getCheckedMenuKeys().checkedKeys.map(key => String(key));
  }

  /**
   * 根据菜单树勾选变化维护手动菜单权限集合。
   *
   * @remarks
   * 页面要区分“用户手动选中的菜单”和“由按钮推导出的菜单”，否则取消按钮后可能错误清掉用户手动选择的菜单权限。
   */
  function handleMenuTreeCheck(node: RoleMenuPermissionOption): void {
    if (syncingMenuTree.value) {
      return;
    }

    syncAppPermissionStateFromTree(node);

    const previousEffectiveMenuIds = new Set([
      ...selectedMenuPermissionIds.value.map(menuId => String(menuId)),
      ...getDerivedMenuIdsFromButtons(
        menuPermissionMeta.value,
        selectedButtonPermissionIds.value,
        form.value.menuCheckStrictly
      ).map(menuId => String(menuId))
    ]);
    const currentMenuIds = getCheckedMenuKeys().allCheckedKeys;
    const currentMenuIdSet = new Set(currentMenuIds.map(menuId => String(menuId)));
    const nextManualMenuIds = new Set(selectedMenuPermissionIds.value.map(menuId => String(menuId)));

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

    selectedMenuPermissionIds.value = normalizePermissionIds(
      currentMenuIds.filter(menuId => nextManualMenuIds.has(String(menuId)))
    );
    syncButtonPermissionStateFromTree();
  }

  /**
   * 处理单个按钮权限勾选变化。
   *
   * @remarks
   * 按钮权限使用独立状态保存，变更后再刷新菜单树展示态，让父菜单能体现按钮选择来源。
   */
  function handleButtonPermissionChange(
    _parentMenuId: string | number,
    buttonMenuId: string | number,
    checked: string | number | boolean
  ): void {
    if (isButtonPermissionDisabled(menuPermissionMeta.value, buttonMenuId)) {
      return;
    }

    const selectedButtonIds = new Set(selectedButtonPermissionIds.value);
    if (checked) {
      selectedButtonIds.add(buttonMenuId);
    } else {
      selectedButtonIds.delete(buttonMenuId);
    }

    selectedButtonPermissionIds.value = normalizePermissionIds(selectedButtonIds);
    refreshMenuTreeCheckedState(getPermissionStateIds());
  }

  /** 返回菜单和按钮权限提交集合。 */
  function getMenuAllCheckedKeys(): Array<string | number> {
    return normalizePermissionIds([...getCheckedMenuKeys().allCheckedKeys, ...selectedButtonPermissionIds.value]);
  }

  /** 返回数据权限部门树中全选和半选节点。 */
  function getDeptAllCheckedKeys(): Array<string | number> {
    const checkedKeys = permissionPanelRef.value?.getDeptCheckedKeys() ?? [];
    const halfCheckedKeys = permissionPanelRef.value?.getDeptHalfCheckedKeys() ?? [];
    if (halfCheckedKeys) {
      checkedKeys.unshift(...halfCheckedKeys);
    }
    return checkedKeys;
  }

  /** 根据角色 ID 查询菜单权限树并刷新权限运行期索引。 */
  function getRoleAppMenuTreeselect(roleId: string | number): Promise<RoleAppMenuTree> {
    return roleAppMenuTreeselect(roleId).then((roleAppMenuResponse): RoleAppMenuTree => {
      const data = roleAppMenuResponse.data;
      menuPermissionMeta.value = buildMenuPermissionMeta(data.apps);
      form.value.appIds = [...data.appIds];
      form.value.menuAppMap = buildRoleMenuAppMap(
        data.checkedKeys,
        menuPermissionMeta.value.appIds,
        menuPermissionMeta.value.permissionAppIdMap
      );
      return data;
    });
  }

  /** 根据角色 ID 查询数据权限部门树。 */
  async function getRoleDeptTreeSelect(roleId: string | number) {
    const response = await deptTreeSelect(roleId);
    return response.data;
  }

  /** 懒加载自定义数据权限部门树，避免打开菜单权限时提前请求数据权限接口。 */
  async function ensureRoleDeptPermissionLoaded(force: boolean): Promise<void> {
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
  }

  /** 批量展开或折叠菜单权限树、数据权限部门树。 */
  function handleCheckedTreeExpand(value: unknown, type: string): void {
    const expanded = Boolean(value);
    if (type === 'menu') {
      const nodeMap = permissionPanelRef.value?.getMenuNodeMap();
      if (nodeMap) {
        Object.keys(nodeMap).forEach(nodeId => {
          nodeMap[nodeId].expanded = expanded;
        });
      }
    } else if (type === 'dept') {
      const treeList = deptOptions.value;
      const nodeMap = permissionPanelRef.value?.getDeptNodeMap();
      for (let i = 0; i < treeList.length; i++) {
        const node = nodeMap?.[String(treeList[i].id)];
        if (node) {
          node.expanded = expanded;
        }
      }
    }
  }

  /** 批量全选或清空菜单权限树、数据权限部门树。 */
  function handleCheckedTreeNodeAll(value: unknown, type: string): void {
    if (type === 'menu') {
      selectedAppIds.value = value ? [...menuPermissionMeta.value.appIds] : [];
      form.value.appIds = [...selectedAppIds.value];
      selectedMenuPermissionIds.value = value ? collectMenuNodeIds(menuOptions.value, false) : [];
      selectedButtonPermissionIds.value = value ? collectButtonPermissionIds(menuPermissionMeta.value, false) : [];
      refreshMenuTreeCheckedState(getPermissionStateIds());
    } else if (type === 'dept') {
      permissionPanelRef.value?.setDeptCheckedNodes(value ? deptOptions.value : []);
    }
  }

  /** 切换菜单或部门树父子联动模式。 */
  async function handleCheckedTreeConnect(value: unknown, type: string): Promise<void> {
    if (type === 'menu') {
      form.value.menuCheckStrictly = Boolean(value);
      await nextTick();
      refreshMenuTreeCheckedState(getPermissionStateIds());
    } else if (type === 'dept') {
      form.value.deptCheckStrictly = Boolean(value);
    }
  }

  /** 数据范围下拉变化时按需加载自定义部门树。 */
  function dataScopeSelectChange(value: string): void {
    dataPermissionTouched.value = true;
    if (value !== '2') {
      permissionPanelRef.value?.setDeptCheckedKeys([]);
      return;
    }
    void ensureRoleDeptPermissionLoaded(false);
  }

  /**
   * 打开角色权限分配弹窗。
   *
   * @remarks
   * 菜单授权固定采用父子联动模式，覆盖历史角色保存的严格勾选值；树组件渲染完成后再回填权限，避免 Element Plus 首帧丢失 checkedKeys。
   */
  async function handleDataScope(row: Partial<RoleVO>): Promise<void> {
    if (isProtectedAdminRole(row)) {
      modal.msgWarning(t('app.systemRole.protectedAdmin.assignPermission'));
      return;
    }
    if (!row.roleId) {
      return;
    }
    resetPermissionDialog();
    permissionTab.value = 'menu';
    openDataScope.value = true;
    options.setTitle(t('app.systemRole.dialog.assignPermission'));
    permissionLoading.value = true;
    try {
      const response = await getRole(row.roleId);
      Object.assign(form.value, response.data);
      form.value.menuCheckStrictly = true;
      const menuRes = await getRoleAppMenuTreeselect(row.roleId);
      await nextTick(() => {
        initPermissionState(menuRes.checkedKeys ?? [], menuRes.appIds);
        syncFormMenuAppMap();
        refreshMenuTreeCheckedState(getPermissionStateIds());
        handleCheckedTreeExpand(menuExpand.value, 'menu');
      });
    } finally {
      permissionLoading.value = false;
    }
  }

  /**
   * 保存角色菜单权限和数据权限。
   *
   * @remarks
   * 后端把应用/菜单权限和数据权限拆成两个接口；数据权限只在用户加载或修改过该面板时提交，避免无意覆盖部门范围。
   */
  async function submitDataScope(): Promise<void> {
    if (!form.value.roleId) {
      return;
    }

    syncFormMenuAppMap();
    await authMenu(options.createRoleSubmitForm(form.value));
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
    options.refreshRoleList();
  }

  /** 取消角色权限分配，清理权限面板表单状态并关闭弹窗。 */
  function cancelDataScope(): void {
    resetPermissionDialog();
  }

  watch([permissionTab, () => form.value.dataScope], async () => {
    await ensureRoleDeptPermissionLoaded(false);
  });

  return {
    permissionPanelRef,
    openDataScope,
    permissionLoading,
    permissionTab,
    menuExpand,
    menuNodeAll,
    deptExpand,
    deptNodeAll,
    menuOptions,
    deptOptions,
    dataScopeOptions,
    isMenuPermissionHidden,
    isPermissionChecked,
    handleMenuTreeCheck,
    handleButtonPermissionChange,
    handleCheckedTreeExpand,
    handleCheckedTreeNodeAll,
    handleCheckedTreeConnect,
    dataScopeSelectChange,
    handleDataScope,
    submitDataScope,
    cancelDataScope,
    resetPermissionDialog
  };
}
