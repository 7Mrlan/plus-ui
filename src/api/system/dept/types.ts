/**
 * 部门查询参数
 */
export interface DeptQuery extends PageQuery {
  /**
   * 部门名称。
   */
  deptName?: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: number;
}

/**
 * 部门类型
 */
export interface DeptVO extends BaseEntity {
  /**
   * 通用主键；具体来源以当前接口返回为准。
   */
  id: number | string;
  /**
   * 父级节点名称。
   */
  parentName: string;
  /**
   * 父级节点主键。
   */
  parentId: number | string;
  /**
   * 子节点列表。
   */
  children: DeptVO[];
  /**
   * 部门主键。
   */
  deptId: number | string;
  /**
   * 部门名称。
   */
  deptName: string;
  /**
   * 显示排序值。
   */
  orderNum: number;
  /**
   * 部门负责人姓名或账号。
   */
  leader: string;
  /**
   * 联系电话。
   */
  phone: string;
  /**
   * 邮箱地址。
   */
  email: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 删除标记，具体取值以后端契约为准。
   */
  delFlag: string;
  /**
   * 祖级节点链路。
   */
  ancestors: string;
  /**
   * 菜单主键。
   */
  menuId: string | number;
  /**
   * 部门默认角色主键；新成员加入该部门时由后端按该字段分配默认角色。
   */
  defaultRoleId?: number | string | null;
}

/**
 * 部门类型
 */
export interface DeptTreeVO extends BaseEntity {
  /**
   * 通用主键；具体来源以当前接口返回为准。
   */
  id: number | string;
  /**
   * 接口契约字段 label；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  label: string;
  /**
   * 父级节点主键。
   */
  parentId: number | string;
  /**
   * 接口契约字段 weight；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  weight: number;
  /**
   * 子节点列表。
   */
  children: DeptTreeVO[];
  /**
   * 接口契约字段 disabled；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  disabled: boolean;
}

/**
 * 部门表单类型
 */
export interface DeptForm {
  /**
   * 父级节点名称。
   */
  parentName?: string;
  /**
   * 父级节点主键。
   */
  parentId?: number | string;
  /**
   * 子节点列表。
   */
  children?: DeptForm[];
  /**
   * 部门主键。
   */
  deptId?: number | string;
  /**
   * 部门名称。
   */
  deptName?: string;
  /**
   * 显示排序值。
   */
  orderNum?: number;
  /**
   * 部门负责人姓名或账号。
   */
  leader?: string;
  /**
   * 联系电话。
   */
  phone?: string;
  /**
   * 邮箱地址。
   */
  email?: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: string;
  /**
   * 删除标记，具体取值以后端契约为准。
   */
  delFlag?: string;
  /**
   * 祖级节点链路。
   */
  ancestors?: string;
  /**
   * 部门默认角色主键；仅默认角色设置接口提交该字段和部门主键。
   */
  defaultRoleId?: number | string | null;
}

/**
 * 部门默认角色设置请求体。
 *
 * @remarks
 * 对应 `PUT /system/dept/defaultRole`，只表达当前弹窗的默认角色设置语义。
 */
export interface DeptDefaultRolePayload {
  /** 被设置默认角色的部门主键。 */
  deptId: number;
  /** 默认角色主键；传 null 表示清空部门默认角色。 */
  defaultRoleId: number | null;
}
