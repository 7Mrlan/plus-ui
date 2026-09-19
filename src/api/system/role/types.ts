/**
 * 菜单树形结构类型
 */
export interface DeptTreeOption {
  /**
   * 通用主键；具体来源以当前接口返回为准。
   */
  id: string;
  /**
   * 接口契约字段 label；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  label: string;
  /**
   * 父级节点主键。
   */
  parentId: string;
  /**
   * 接口契约字段 weight；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  weight: number;
  /**
   * 子节点列表。
   */
  children?: DeptTreeOption[];
}
/**
 * RoleDeptTree接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface RoleDeptTree {
  /**
   * 接口契约字段 checkedKeys；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  checkedKeys: string[];
  /**
   * 接口契约字段 depts；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  depts: DeptTreeOption[];
}
/**
 * 角色菜单权限按应用分组的提交结构。
 *
 * @remarks
 * key 为后端返回的 appId 字符串，value 为该应用下已勾选的菜单和按钮权限主键。
 */
export type RoleMenuAppMap = Record<string, Array<string | number>>;
/**
 * 角色返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface RoleVO extends BaseEntity {
  /**
   * 角色主键。
   */
  roleId: string | number;
  /**
   * 角色名称。
   */
  roleName: string;
  /**
   * 角色权限字符串。
   */
  roleKey: string;
  /**
   * 角色显示排序值。
   */
  roleSort: number;
  /**
   * 角色归属部门主键或主键集合，基础信息弹窗通过部门下拉树回填。
   */
  deptId?: string | number | Array<string | number> | null;
  /**
   * 角色列表返回的归属部门名称，多个部门由后端按展示格式拼接。
   */
  deptName?: string;
  /**
   * 数据权限范围，具体取值以后端权限契约为准。
   */
  dataScope: string;
  /**
   * 菜单树父子是否严格关联。
   */
  menuCheckStrictly: boolean;
  /**
   * 部门树父子是否严格关联。
   */
  deptCheckStrictly: boolean;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 删除标记，具体取值以后端契约为准。
   */
  delFlag: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark?: string;
  /**
   * 接口契约字段 flag；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  flag: boolean;
  /**
   * 部门主键集合。
   */
  deptIds?: Array<string | number>;
  /** RuoYi.Net 列表不保证返回该字段，超级管理员角色判断以 roleId/roleKey 为准。 */
  admin?: boolean;
}
/**
 * 角色列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface RoleQuery extends PageQuery {
  /**
   * 角色名称。
   */
  roleName: string;
  /**
   * 角色权限字符串。
   */
  roleKey: string;
  /**
   * 后端用于模糊筛选角色权限字符的查询参数。
   */
  perms?: string;
  /**
   * 归属部门主键；为空时不按部门筛选角色。
   */
  deptId?: string | number;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
}
/**
 * 角色新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface RoleForm {
  /**
   * 角色名称。
   */
  roleName: string;
  /**
   * 角色权限字符串。
   */
  roleKey: string;
  /**
   * 角色显示排序值。
   */
  roleSort: number;
  /**
   * 角色归属部门主键或主键集合，随角色基础信息保存接口提交。
   */
  deptId?: string | number | Array<string | number> | null;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 菜单树父子是否严格关联。
   */
  menuCheckStrictly: boolean;
  /**
   * 部门树父子是否严格关联。
   */
  deptCheckStrictly: boolean;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark: string;
  /**
   * 数据权限范围，具体取值以后端权限契约为准。
   */
  dataScope?: string;
  /**
   * 角色主键。
   */
  roleId: string | number | undefined;
  /** 当前角色已选中的应用主键集合，应用级授权与菜单权限分开提交。 */
  appIds: Array<string | number>;
  /**
   * 按应用分组提交的菜单和按钮权限主键。
   */
  menuAppMap: RoleMenuAppMap;
  /**
   * 部门主键集合。
   */
  deptIds: Array<string | number>;
}
/**
 * 角色保存请求体。
 *
 * @remarks
 * 当前后端使用 appIds 接收应用权限、menuAppMap 接收菜单权限，deptIds 保留给数据权限接口。
 */
export interface RoleSubmitForm extends Omit<RoleForm, 'deptIds'> {}
/**
 * 批量设置角色归属部门请求体。
 *
 * @remarks
 * `PUT /system/role/ownedDept/batch` 会将同一份部门主键集合写入全部目标角色。
 */
export interface RoleOwnedDeptBatchPayload {
  /** 需要设置归属部门的角色主键集合。 */
  roleIds: Array<string | number>;
  /** 写入到每个目标角色的归属部门主键集合。 */
  deptIds: Array<string | number>;
}
/**
 * AuthUserCancelPayload接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface AuthUserCancelPayload {
  /**
   * 用户主键。
   */
  userId: string | number;
  /**
   * 角色主键。
   */
  roleId: string | number;
}
/**
 * AuthUserBatchPayload接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export interface AuthUserBatchPayload {
  /**
   * 角色主键。
   */
  roleId: string | number;
  /**
   * 用户主键集合，支持批量查询或批量操作。
   */
  userIds: string;
}
