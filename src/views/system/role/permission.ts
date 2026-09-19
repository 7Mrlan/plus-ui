import type { MenuTreeOption, RoleAppMenuGroup, RoleAppMenuTree, RoleMenuButtonOption } from '@/api/system/menu/types';
import type { RoleMenuAppMap, RoleVO } from '@/api/system/role/types';
import { MenuTypeEnum } from '@/enums/MenuTypeEnum';

type RoleMenuPermissionNodeType = 'app' | 'menu';

const APP_PERMISSION_NODE_PREFIX = 'app:';

/**
 * 角色菜单权限树节点。
 *
 * @remarks
 * 页面会把后端应用维度菜单包装成虚拟应用分组节点，真实菜单节点再附带按钮权限，用于同时展示菜单勾选和按钮勾选。
 */
export interface RoleMenuPermissionOption extends MenuTreeOption {
  /** 节点来源类型：应用分组是前端虚拟节点，菜单节点对应后端真实权限。 */
  nodeType: RoleMenuPermissionNodeType;
  /** 当前权限节点所属应用主键，保存时用于回填 `menuAppMap`。 */
  appId?: string | number;
  /** 当前菜单节点下可独立勾选的按钮权限集合。 */
  buttonPermissions: RoleMenuButtonOption[];
  /** 当前菜单节点是否因自身或祖先状态禁用而不可选。 */
  disabled?: boolean;
  /** 已过滤按钮节点后的子级菜单权限节点。 */
  children?: RoleMenuPermissionOption[];
}

/**
 * 角色权限树的运行期索引。
 *
 * @remarks
 * 这些 Map/Set 用来在菜单树、按钮权限和后端 `menuAppMap` 之间快速互相映射，不能只依赖树组件的 checkedKeys。
 */
export interface RoleMenuPermissionMeta {
  /** 权限面板实际渲染的应用分组树。 */
  treeOptions: RoleMenuPermissionOption[];
  /** 应用分组虚拟节点主键，供应用级勾选和全选状态维护使用。 */
  appPermissionNodeIds: string[];
  /** 当前接口返回的应用主键集合，用于提交空权限应用。 */
  appIds: Array<string | number>;
  /** 所有按钮权限主键集合，用于把后端 checkedKeys 拆成菜单和按钮两类状态。 */
  buttonIds: Set<string>;
  /** 禁用按钮权限主键集合，全选和自动补按钮时必须排除。 */
  disabledButtonIds: Set<string>;
  /** 按钮权限主键到所属菜单主键的映射，用于回显父菜单勾选状态。 */
  buttonParentMap: Map<string, string>;
  /** 权限主键到应用主键的映射，用于保存时构建 `menuAppMap`。 */
  permissionAppIdMap: Map<string, string | number>;
  /** 菜单主键到真实祖先菜单主键的映射，应用虚拟节点不参与提交。 */
  menuAncestorMap: Map<string, Array<string | number>>;
  /** 菜单主键到其下所有按钮权限主键的映射，用于全选和新增菜单默认按钮。 */
  menuButtonIdsMap: Map<string, Array<string | number>>;
}

/**
 * 构建空权限索引，供重置表单和权限接口未返回前使用。
 */
export function createEmptyMenuPermissionMeta(): RoleMenuPermissionMeta {
  return {
    treeOptions: [],
    /** 空权限状态不包含任何应用虚拟节点，供弹窗重置时建立明确的初始索引。 */
    appPermissionNodeIds: [],
    appIds: [],
    buttonIds: new Set<string>(),
    disabledButtonIds: new Set<string>(),
    buttonParentMap: new Map<string, string>(),
    permissionAppIdMap: new Map<string, string | number>(),
    menuAncestorMap: new Map<string, Array<string | number>>(),
    menuButtonIdsMap: new Map<string, Array<string | number>>()
  };
}

/** 生成权限树中的应用分组节点主键，避免与真实菜单主键冲突。 */
export function getAppPermissionNodeId(appId: string | number): string {
  return `${APP_PERMISSION_NODE_PREFIX}${String(appId)}`;
}

/** 判断权限树主键是否为前端生成的应用分组节点。 */
export function isAppPermissionKey(permissionId: string | number): boolean {
  return String(permissionId).startsWith(APP_PERMISSION_NODE_PREFIX);
}

/** 判断权限树节点是否为应用分组节点。 */
function isAppPermissionNode(node: RoleMenuPermissionOption): boolean {
  return node.nodeType === 'app';
}

/** 判断当前角色行是否为后端保护的管理员角色。 */
export function isProtectedAdminRole(row: Partial<RoleVO>): boolean {
  return String(row.roleId) === '1' || row.roleKey === 'admin';
}

/** 判断角色集合里是否包含后端保护的超级管理员角色。 */
export function includesProtectedAdminRole(roles: Array<Partial<RoleVO>>): boolean {
  return roles.some(isProtectedAdminRole);
}

/** 判断角色编号集合里是否包含后端保护的超级管理员角色。 */
export function includesProtectedAdminRoleId(roleIds: Array<string | number>): boolean {
  return roleIds.some(roleId => String(roleId) === '1');
}

/**
 * 判断权限主键是否属于按钮权限。
 *
 * @remarks
 * 按钮权限不会直接出现在菜单树 checkedKeys 里，必须通过运行期索引单独维护。
 */
export function isButtonPermission(meta: RoleMenuPermissionMeta, permissionId: string | number): boolean {
  return meta.buttonIds.has(String(permissionId));
}

/** 判断按钮权限是否因自身或祖先菜单禁用而不可选。 */
export function isButtonPermissionDisabled(meta: RoleMenuPermissionMeta, permissionId: string | number): boolean {
  return meta.disabledButtonIds.has(String(permissionId));
}

/** 判断菜单权限节点是否隐藏。 */
export function isMenuPermissionHidden(menu: MenuTreeOption): boolean {
  return menu.visible === '1';
}

/** 判断菜单或按钮节点是否被后端状态禁用。 */
function isMenuPermissionDisabledByStatus(menu: MenuTreeOption): boolean {
  return menu.status === '1';
}

/**
 * 把单个应用下的菜单树转换成角色权限树节点。
 *
 * @remarks
 * 目录禁用会向下影响子菜单和按钮；按钮节点从菜单 children 中抽出单独渲染，避免树组件把按钮当普通菜单提交。
 */
function buildRoleMenuPermissionOptions(
  menuTree: MenuTreeOption[],
  disabledButtonIds: Set<string>,
  buttonIds: Set<string>,
  buttonParentMap: Map<string, string>,
  permissionAppIdMap: Map<string, string | number>,
  appId: string | number,
  ancestorDirectoryDisabled: boolean
): RoleMenuPermissionOption[] {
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
}

/**
 * 构建角色权限树和所有反查索引。
 *
 * @remarks
 * 后端按应用返回菜单，页面按树展示；保存时又要按应用提交，所以这里一次性生成菜单、按钮、祖先和应用映射。
 */
export function buildMenuPermissionMeta(apps: RoleAppMenuGroup[]): RoleMenuPermissionMeta {
  /** 按应用顺序缓存虚拟节点主键，用于构建权限树和回收应用勾选状态。 */
  const appPermissionNodeIds = apps.map(app => getAppPermissionNodeId(app.appId));
  const appIds = apps.map(app => app.appId);
  const buttonIds = new Set<string>();
  const disabledButtonIds = new Set<string>();
  const buttonParentMap = new Map<string, string>();
  const permissionAppIdMap = new Map<string, string | number>();
  const treeOptions = apps.map((app, index): RoleMenuPermissionOption => {
    const children = buildRoleMenuPermissionOptions(
      app.menus,
      disabledButtonIds,
      buttonIds,
      buttonParentMap,
      permissionAppIdMap,
      app.appId,
      false
    );

    return {
      /** 使用预先生成的应用虚拟节点主键，避免把真实菜单主键误当成应用授权节点。 */
      id: appPermissionNodeIds[index],
      label: app.appName,
      parentId: 0,
      orderNum: index,
      nodeType: 'app',
      appId: app.appId,
      // 应用节点承载应用级授权；即使当前没有菜单，也必须保持可勾选，供后续应用状态控制复用。
      disabled: false,
      buttonPermissions: [],
      children: children.length ? children : undefined
    };
  });
  const menuAncestorMap = new Map<string, Array<string | number>>();
  const menuButtonIdsMap = new Map<string, Array<string | number>>();

  const collectMenuMeta = (
    nodes: RoleMenuPermissionOption[],
    ancestors: Array<string | number>
  ): Array<string | number> => {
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

  collectMenuMeta(treeOptions, []);
  return {
    treeOptions,
    /** 返回应用虚拟节点索引，供弹窗同步应用级授权状态。 */
    appPermissionNodeIds,
    appIds,
    buttonIds,
    disabledButtonIds,
    buttonParentMap,
    permissionAppIdMap,
    menuAncestorMap,
    menuButtonIdsMap
  };
}

/**
 * 收集真实菜单节点主键。
 *
 * @remarks
 * 全选菜单时不能包含应用虚拟节点；`includeDisabled` 用于区分展示状态和真正可提交状态。
 */
export function collectMenuNodeIds(
  nodes: RoleMenuPermissionOption[],
  includeDisabled: boolean
): Array<string | number> {
  return nodes.reduce<Array<string | number>>((nodeIds, node) => {
    if (!isAppPermissionNode(node) && (includeDisabled || !node.disabled)) {
      nodeIds.push(node.id);
    }
    if (node.children?.length) {
      nodeIds.push(...collectMenuNodeIds(node.children, includeDisabled));
    }
    return nodeIds;
  }, []);
}

/**
 * 收集当前权限树中的按钮权限主键。
 *
 * @remarks
 * 按钮权限不直接挂到树 checkedKeys，批量全选和提交前合并必须从 `menuButtonIdsMap` 读取。
 */
export function collectButtonPermissionIds(
  meta: RoleMenuPermissionMeta,
  includeDisabled: boolean
): Array<string | number> {
  const buttonIds = new Set<string | number>();
  meta.menuButtonIdsMap.forEach(ids => {
    ids.forEach(id => {
      if (includeDisabled || !isButtonPermissionDisabled(meta, id)) {
        buttonIds.add(id);
      }
    });
  });
  return [...buttonIds];
}

/**
 * 按字符串等价关系去重权限主键。
 *
 * @remarks
 * 后端和树组件可能混用数字与字符串主键，提交前必须按字符串语义去重，同时保留第一次出现的原始值类型。
 */
export function normalizePermissionIds(permissionIds: Iterable<string | number>): Array<string | number> {
  const normalizedIds = new Map<string, string | number>();
  for (const permissionId of permissionIds) {
    normalizedIds.set(String(permissionId), permissionId);
  }
  return [...normalizedIds.values()];
}

/**
 * 根据已选按钮推导必须展示为选中的菜单祖先。
 *
 * @remarks
 * 父子不联动时按钮可以独立选择，但树上仍要让所属菜单显示为选中/半选，否则用户看不到按钮选择来源。
 */
export function getDerivedMenuIdsFromButtons(
  meta: RoleMenuPermissionMeta,
  buttonIds: Iterable<string | number>,
  menuCheckStrictly: boolean
): Array<string | number> {
  if (!menuCheckStrictly) {
    return [];
  }

  const derivedMenuIds = new Map<string, string | number>();
  for (const buttonId of buttonIds) {
    const parentMenuId = meta.buttonParentMap.get(String(buttonId));
    if (!parentMenuId) {
      continue;
    }
    derivedMenuIds.set(String(parentMenuId), parentMenuId);
    meta.menuAncestorMap.get(parentMenuId)?.forEach(ancestorId => {
      derivedMenuIds.set(String(ancestorId), ancestorId);
    });
  }
  return [...derivedMenuIds.values()];
}

/** 收集应用菜单树里每个权限主键所属的应用，供角色保存时构建 menuAppMap。 */
function buildPermissionAppIdMapFromApps(apps: RoleAppMenuGroup[]): Map<string, string | number> {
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
}

/** 创建包含所有应用键的空权限映射，确保取消某个应用全部权限时后端能收到空数组。 */
function createEmptyRoleMenuAppMap(appIds: Array<string | number>): RoleMenuAppMap {
  return appIds.reduce<RoleMenuAppMap>((menuAppMap, appId) => {
    menuAppMap[String(appId)] = [];
    return menuAppMap;
  }, {});
}

/**
 * 将已勾选的菜单和按钮权限按应用分组为后端保存结构。
 *
 * @throws 当已选权限无法映射到应用时抛错，避免把跨应用权限静默丢失。
 */
export function buildRoleMenuAppMap(
  permissionIds: Iterable<string | number>,
  appIds: Array<string | number>,
  permissionAppIdMap: Map<string, string | number>
): RoleMenuAppMap {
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
    throw new Error(
      `Role menu application mapping is missing. Unable to submit permissions: ${missingPermissionIds.slice(0, 20).join(', ')}`
    );
  }

  return menuAppMap;
}

/** 根据角色应用菜单接口响应构建保存请求中的 menuAppMap。 */
export function buildRoleMenuAppMapFromTree(roleAppMenuTree: RoleAppMenuTree): RoleMenuAppMap {
  return buildRoleMenuAppMap(
    roleAppMenuTree.checkedKeys,
    roleAppMenuTree.apps.map(app => app.appId),
    buildPermissionAppIdMapFromApps(roleAppMenuTree.apps)
  );
}

/**
 * 计算树组件需要展示为勾选的菜单键。
 *
 * @remarks
 * 父子不联动时按钮权限独立保存，但展示层仍要勾住父菜单，避免按钮被选中却看不出所属菜单。
 */
export function getDisplayCheckedMenuKeys(
  meta: RoleMenuPermissionMeta,
  checkedKeys: Array<string | number>,
  menuCheckStrictly: boolean
): Array<string | number> {
  const displayMenuKeys = new Set<string | number>();

  checkedKeys.forEach(key => {
    if (menuCheckStrictly && isButtonPermission(meta, key)) {
      const parentMenuId = meta.buttonParentMap.get(String(key));
      if (parentMenuId) {
        displayMenuKeys.add(parentMenuId);
      }
      return;
    }
    displayMenuKeys.add(key);
  });

  return [...displayMenuKeys];
}

/**
 * 计算菜单变化后的按钮权限集合。
 *
 * @remarks
 * 父子联动关闭时按钮可独立存在；父子联动开启时只保留仍属于已选菜单的按钮，并为新选菜单补默认按钮。
 */
export function buildCheckedButtonPermissionIds(
  meta: RoleMenuPermissionMeta,
  selectedButtonIds: Iterable<string | number>,
  allCheckedMenuKeys: Array<string | number>,
  newlyCheckedMenuIds: Array<string | number>,
  menuCheckStrictly: boolean
): Array<string | number> {
  const activeMenuIds = new Set(allCheckedMenuKeys.map(key => String(key)));
  const nextButtonIds = new Set<string | number>();

  for (const buttonId of selectedButtonIds) {
    if (!menuCheckStrictly) {
      nextButtonIds.add(buttonId);
      continue;
    }
    const parentMenuId = meta.buttonParentMap.get(String(buttonId));
    if (parentMenuId && activeMenuIds.has(parentMenuId)) {
      nextButtonIds.add(buttonId);
    }
  }
  if (menuCheckStrictly) {
    newlyCheckedMenuIds.forEach(menuId => {
      meta.menuButtonIdsMap.get(String(menuId))?.forEach(buttonId => {
        if (!isButtonPermissionDisabled(meta, buttonId)) {
          nextButtonIds.add(buttonId);
        }
      });
    });
  }

  return [...nextButtonIds];
}
