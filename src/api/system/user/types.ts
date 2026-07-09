import type { PostVO } from '@/api/system/post/types';
import type { RoleVO } from '@/api/system/role/types';

/**
 * 用户信息
 */
export interface UserInfo {
  /**
   * 接口契约字段 user；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  user: UserVO;
  /**
   * 接口契约字段 roles；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  roles: string[];
  /**
   * 接口契约字段 permissions；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  permissions: string[];
}

/**
 * 用户查询对象类型
 */
export interface UserQuery extends PageQuery {
  /**
   * 用户登录账号。
   */
  userName?: string;
  /**
   * 用户昵称。
   */
  nickName?: string;
  /**
   * 手机号码。
   */
  phonenumber?: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: string;
  /**
   * 部门主键。
   */
  deptId?: string | number;
  /**
   * 角色主键。
   */
  roleId?: string | number;
  /**
   * 用户主键集合，支持批量查询或批量操作。
   */
  userIds?: string | number | (string | number)[] | undefined;
}

/**
 * AD 用户同步请求体。
 *
 * @remarks
 * 该请求体只用于同步指定部门范围内的域账号用户，不触发部门同步。
 */
export interface SyncUserFromAdRequest {
  /** 作为同步范围的部门主键，来自部门树表当前选中行。 */
  deptId: string | number;
  /** AD 组织过滤 DN；当前页面按已确认接口示例传空字符串。 */
  orgFilterDn: string;
  /** 是否同步选中部门下级部门用户。 */
  includeChildren: boolean;
  /** 是否包含禁用用户或禁用部门下用户，具体删除/停用语义以后端为准。 */
  includeDisabled: boolean;
}

/**
 * 用户列表和详情中嵌套返回的部门对象。
 */
export interface UserDeptInfo extends BaseEntity {
  /**
   * 部门主键。
   */
  deptId: string | number;
  /**
   * 父级部门主键。
   */
  parentId?: string | number | null;
  /**
   * 祖级部门链路。
   */
  ancestors?: string | null;
  /**
   * 部门名称。
   */
  deptName: string;
  /**
   * 显示排序值。
   */
  orderNum?: number | null;
  /**
   * 部门负责人姓名或账号。
   */
  leader?: string | null;
  /**
   * 联系电话。
   */
  phone?: string | null;
  /**
   * 邮箱地址。
   */
  email?: string | null;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: string | null;
  /**
   * AD 对象全局唯一标识，来自目录同步结果；前端只用于展示和透传，不根据该值推断账号状态。
   */
  objectGuid?: string | null;
  /**
   * AD distinguishedName 完整路径，供目录定位或过滤使用；层级含义以 AD/后端同步契约为准。
   */
  distinguishedName?: string | null;
  /**
   * 部门默认角色主键；新成员加入该部门时由后端按该字段分配默认角色。
   */
  defaultRoleId?: string | number | null;
  /**
   * 父级部门名称。
   */
  parentName?: string | null;
  /**
   * 子部门列表。
   */
  children?: UserDeptInfo[];
  /**
   * 删除标记，具体取值以后端契约为准。
   */
  delFlag?: string | number | null;
}

/**
 * 用户类型枚举值。
 *
 * @remarks
 * 后端契约确认：0 表示系统用户，1 表示域账号。域账号资料由目录同步维护，编辑弹窗只允许查看资料或切回系统用户后再编辑。
 */
export type UserType = 0 | 1;

/**
 * 用户返回对象
 */
export interface UserVO extends BaseEntity {
  /**
   * 用户主键。
   */
  userId: string | number;
  /**
   * 部门主键。
   */
  deptId: string | number;
  /**
   * 用户登录账号。
   */
  userName: string;
  /**
   * 用户昵称。
   */
  nickName: string;
  /**
   * 用户类型；0 表示系统用户，1 表示域账号。
   */
  userType: UserType;
  /**
   * 邮箱地址。
   */
  email: string | null;
  /**
   * 手机号码。
   */
  phonenumber: string | null;
  /**
   * 性别字典值。
   */
  sex: string | null;
  /**
   * 头像资源路径。
   */
  avatar: string | null;
  /**
   * 密码字段；列表和详情仅按后端返回值透传，表单提交使用 UserForm。
   */
  password?: string | null;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 删除标记，具体取值以后端契约为准。
   */
  delFlag: string | number;
  /**
   * 最近登录 IP。
   */
  loginIp: string | null;
  /**
   * 最近登录时间。
   */
  loginDate: string | null;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark: string | null;
  /**
   * 旧接口或局部缓存中的顶层部门名称；用户管理列表展示以 dept.deptName 为准。
   */
  deptName?: string | null;
  /**
   * 后端用户列表和详情返回的嵌套部门对象。
   */
  dept: UserDeptInfo | null;
  /**
   * 接口契约字段 roles；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  roles?: RoleVO[];
  /**
   * 角色主键集合。
   */
  roleIds?: Array<string | number>;
  /**
   * 岗位主键集合。
   */
  postIds?: Array<string | number>;
  /**
   * 角色主键。
   */
  roleId?: string | number;
  /** RuoYi.Net 列表不保证返回该字段，超级管理员判断以 userId 为准。 */
  admin?: boolean;
}

/**
 * 用户表单类型
 */
export interface UserForm {
  /**
   * 用户主键。
   */
  userId?: string | number;
  /**
   * 部门主键。
   */
  deptId?: number | string | null;
  /**
   * 用户登录账号。
   */
  userName: string;
  /**
   * 用户昵称。
   */
  nickName?: string;
  /**
   * 用户类型；0 表示系统用户，1 表示域账号。
   */
  userType: UserType;
  /**
   * 用户密码字段；提交时由对应接口处理加密或校验。
   */
  password: string;
  /**
   * 手机号码。
   */
  phonenumber?: string;
  /**
   * 邮箱地址。
   */
  email?: string;
  /**
   * 性别字典值。
   */
  sex?: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark?: string;
  /**
   * 岗位主键集合。
   */
  postIds: Array<string | number> | null;
  /**
   * 角色主键集合。
   */
  roleIds: Array<string | number> | null;
}

/** 用户详情接口业务数据。 */
export interface UserDetailOptions {
  /**
   * 接口契约字段 user；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  user?: UserVO;
  /**
   * 接口契约字段 roles；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  roles?: RoleVO[];
  /**
   * 角色主键集合。
   */
  roleIds?: Array<string | number>;
  /**
   * 接口契约字段 posts；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  posts?: PostVO[];
  /**
   * 岗位主键集合。
   */
  postIds?: Array<string | number>;
}

/** 用户详情接口业务数据，必须整体放在标准 ApiResult.data 内返回。 */
export interface UserDetailPayload extends UserDetailOptions {}

/**
 * 用户授权角色接口业务数据。
 *
 * @remarks
 * `roles` 表示可授权角色全集，`roleIds` 和用户对象上的 `roleIds` / `roles` 表达当前用户已授权角色。
 */
export interface UserAuthRolePayload {
  /** 当前被授权的用户对象。 */
  user: UserVO;
  /** 可授权角色全集，页面按角色状态控制是否允许勾选。 */
  roles: RoleVO[];
  /** 当前用户已授权角色主键集合，空数组表示未授权任何角色。 */
  roleIds?: Array<string | number>;
}

/** 个人资料接口业务数据，必须整体放在标准 ApiResult.data 内返回。 */
export interface UserProfilePayload {
  /** 当前用户资料对象。 */
  user: UserVO;
  /**
   * 接口契约字段 roleGroup；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  roleGroup?: string;
  /**
   * 接口契约字段 postGroup；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  postGroup?: string;
}

/** 头像上传接口业务数据。 */
export interface AvatarUploadPayload {
  /** 后端保留的文件名字段，头像接口当前可能返回 null。 */
  fileName: string | null;
  /** 后端保存后的头像资源路径。 */
  url: string;
}

/**
 * 第三方账号来源类型。
 *
 * @remarks
 * 后端契约确认：1 表示钉钉，2 表示企业微信。
 */
export type UserSocialSourceType = 1 | 2;

/**
 * 当前用户第三方账号行。
 *
 * @remarks
 * `/system/user/social-accounts` 返回 lower camelCase 字段；解绑接口请求体也提交 `sourceType`。
 */
export interface UserSocialAccountVO {
  /** 第三方来源类型：1 钉钉，2 企业微信。 */
  sourceType: UserSocialSourceType;
  /** 第三方来源编码。 */
  source: string;
  /** 后端返回的第三方来源展示名，存在时页面优先展示该字段。 */
  sourceName: string;
  /** 当前用户是否已经绑定该来源账号。 */
  bound: boolean;
  /** 第三方平台用户唯一标识，未绑定时为 null。 */
  uuid: string | null;
  /** 绑定时间。 */
  bindTime: string | null;
}

/**
 * 当前用户第三方账号解绑请求体。
 *
 * @remarks
 * 用户身份由当前登录态确定，页面只提交第三方来源类型，避免暴露或猜测更多账号内部主键。
 */
export interface UserSocialAccountUnbindRequest {
  /** 需要解绑的第三方来源类型：1 钉钉，2 企业微信。 */
  sourceType: UserSocialSourceType;
}
