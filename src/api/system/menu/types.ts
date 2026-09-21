import type { MenuTypeEnum } from "@/enums/MenuTypeEnum";

/**
 * 菜单树形结构类型
 */
export interface MenuTreeOption {
  /**
   * 通用主键；具体来源以当前接口返回为准。
   */
  id: string | number;
  /**
   * 接口契约字段 label；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  label: string;
  /**
   * 父级节点主键。
   */
  parentId: string | number;
  /**
   * 显示顺序，来源于当前角色应用菜单树接口的 orderNum 字段。
   */
  orderNum: number;
  /**
   * 菜单所属应用主键，用于角色权限按应用分组展示和提交。
   */
  appId?: string | number;
  /**
   * 路由地址，在角色权限树中仅作后端菜单契约字段保留。
   */
  path?: string;
  /**
   * 前端组件路径，按后端角色权限树原样保留。
   */
  component?: string | null;
  /**
   * 菜单类型字典值。
   */
  menuType?: MenuTypeEnum | string;
  /**
   * 权限标识。
   */
  perms?: string;
  /**
   * 菜单是否可见。
   */
  visible?: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: string;
  /**
   * 接口契约字段 disabled；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  disabled?: boolean;
  /**
   * 子节点列表。
   */
  children?: MenuTreeOption[];
}
/**
 * 角色菜单权限按应用分组的菜单树。
 */
export interface RoleAppMenuGroup {
  /**
   * 应用主键；仅用于区分菜单来源，不作为菜单权限节点提交。
   */
  appId: string | number;
  /**
   * 应用名称。
   */
  appName: string;
  /**
   * 当前应用下的真实菜单树节点。
   */
  menus: MenuTreeOption[];
}

/**
 * 角色应用和菜单权限树接口类型。
 */
export interface RoleAppMenuTree {
  /** 当前角色已选中的应用主键集合；应用没有菜单时仍通过该字段回显。 */
  appIds: Array<string | number>;
  /**
   * 后端返回的已选菜单和按钮权限主键。
   */
  checkedKeys: Array<string | number>;
  /**
   * 按应用分组返回的菜单树集合。
   */
  apps: RoleAppMenuGroup[];
}

/**
 * 角色菜单分配中的按钮节点类型
 */
export interface RoleMenuButtonOption {
  /**
   * 菜单主键。
   */
  menuId: string | number;
  /**
   * 菜单名称。
   */
  menuName: string;
  /**
   * 父级节点主键。
   */
  parentId: string | number;
  /**
   * 权限标识。
   */
  perms?: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: string;
  /**
   * 接口契约字段 disabled；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  disabled?: boolean;
}

/**
 * 菜单外链和缓存字段在 RuoYi.Net 后端中使用 0/1 存储。
 */
export type MenuBinaryFlag = "0" | "1" | 0 | 1;
/**
 * MenuFormBinaryFlag接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export type MenuFormBinaryFlag = "0" | "1";

/**
 * 菜单查询参数类型
 */
export interface MenuQuery {
  /**
   * 应用主键，用于按所属应用筛选菜单。
   */
  appId?: string | number;
  /**
   * 接口契约字段 keywords；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  keywords?: string;
  /**
   * 菜单名称。
   */
  menuName?: string;
  /** 菜单管理按权限字符筛选时随列表请求传递的查询参数。 */
  perms?: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: string;
}

/**
 * 菜单分配角色接口返回的角色摘要。
 *
 * @remarks
 * 字段来自 Swagger 的 `SysRole`；删除确认框只展示角色名称和权限字符。
 */
export interface MenuAssignedRole {
  /** Swagger 的 SysRole 主键字段。 */
  roleId: number;
  /** 角色名称；后端响应允许为空。 */
  roleName: string | null;
  /** 角色权限字符；后端响应允许为空。 */
  roleKey: string | null;
}

/**
 * 菜单视图对象类型
 */
export interface MenuVO extends BaseEntity {
  /**
   * 归属应用主键，来源于 OAuth 应用下拉接口并用于区分不同应用下的菜单树。
   */
  appId?: string | number;
  /**
   * 父级节点名称。
   */
  parentName: string;
  /**
   * 父级节点主键。
   */
  parentId: string | number;
  /**
   * 子节点列表。
   */
  children: MenuVO[];
  /**
   * 菜单主键。
   */
  menuId: string | number;
  /**
   * 菜单名称。
   */
  menuName: string;
  /**
   * 菜单编码；新增或编辑时按后端 `MenuCode` 字段原样透传，可为空。
   */
  MenuCode?: string;
  /**
   * 显示排序值。
   */
  orderNum: number;
  /**
   * 权限标识。
   */
  perms?: string;
  /**
   * 路由地址。
   */
  path: string;
  /**
   * 前端组件路径。
   */
  component: string;
  /**
   * 接口契约字段 query；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  query?: string;
  /**
   * 是否外链菜单。
   */
  isFrame: MenuBinaryFlag;
  /**
   * 是否启用页面缓存。
   */
  isCache: MenuBinaryFlag;
  /**
   * 菜单类型字典值。
   */
  menuType: MenuTypeEnum;
  /**
   * 菜单是否可见。
   */
  visible: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 菜单图标。
   */
  icon: string;
  /**
   * 接口契约字段 activeMenu；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  activeMenu: string;
  /**
   * 接口契约字段 ext；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  ext: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark: string;
}
/**
 * 菜单新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface MenuForm {
  /**
   * 归属应用主键，新增或编辑菜单时提交给后端绑定菜单所属应用。
   */
  appId?: string | number;
  /**
   * 父级节点名称。
   */
  parentName?: string;
  /**
   * 父级节点主键。
   */
  parentId?: string | number;
  /**
   * 子节点列表。
   */
  children?: MenuForm[];
  /**
   * 菜单主键。
   */
  menuId?: string | number;
  /**
   * 菜单名称。
   */
  menuName: string;
  /**
   * 菜单编码；新增或编辑时按后端 `MenuCode` 字段原样透传，可为空。
   */
  menuCode?: string;
  /**
   * 显示排序值。
   */
  orderNum: number;
  /**
   * 路由地址。
   */
  path: string;
  /**
   * 前端组件路径。
   */
  component?: string;
  /**
   * 接口契约字段 query；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  query?: string;
  /**
   * 是否外链菜单。
   */
  isFrame?: MenuFormBinaryFlag;
  /**
   * 是否启用页面缓存。
   */
  isCache?: MenuFormBinaryFlag;
  /**
   * 菜单类型字典值。
   */
  menuType?: MenuTypeEnum;
  /**
   * 菜单是否可见。
   */
  visible?: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: string;
  /**
   * 菜单图标。
   */
  icon?: string;
  /**
   * 接口契约字段 activeMenu；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  activeMenu?: string;
  /**
   * 接口契约字段 ext；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  ext?: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark?: string;
  /**
   * 权限标识。
   */
  perms?: string;
}
