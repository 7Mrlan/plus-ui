/**
 * 菜单树形结构类型
 */
export interface DeptTreeOption {
  id: string;
  label: string;
  parentId: string;
  weight: number;
  children?: DeptTreeOption[];
}

export interface RoleDeptTree {
  checkedKeys: string[];
  depts: DeptTreeOption[];
}

export interface RoleVO extends BaseEntity {
  roleId: string | number;
  roleName: string;
  roleKey: string;
  roleSort: number;
  dataScope: string;
  menuCheckStrictly: boolean;
  deptCheckStrictly: boolean;
  status: string;
  delFlag: string;
  remark?: string;
  flag: boolean;
  menuIds?: Array<string | number>;
  deptIds?: Array<string | number>;
  /** RuoYi.Net 列表不保证返回该字段，超级管理员角色判断以 roleId/roleKey 为准。 */
  admin?: boolean;
}

export interface RoleQuery extends PageQuery {
  roleName: string;
  roleKey: string;
  status: string;
}

export interface RoleForm {
  roleName: string;
  roleKey: string;
  roleSort: number;
  status: string;
  menuCheckStrictly: boolean;
  deptCheckStrictly: boolean;
  remark: string;
  dataScope?: string;
  roleId: string | number | undefined;
  menuIds: Array<string | number>;
  deptIds: Array<string | number>;
}

export interface AuthUserCancelPayload {
  userId: string | number;
  roleId: string | number;
}

export interface AuthUserBatchPayload {
  roleId: string | number;
  userIds: string;
}
