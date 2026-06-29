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
  deptId: number;
  /**
   * 用户登录账号。
   */
  userName: string;
  /**
   * 用户昵称。
   */
  nickName: string;
  /**
   * 用户类型，具体取值以后端用户体系为准。
   */
  userType: string;
  /**
   * 邮箱地址。
   */
  email: string;
  /**
   * 手机号码。
   */
  phonenumber: string;
  /**
   * 性别字典值。
   */
  sex: string;
  /**
   * 头像资源路径。
   */
  avatar: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 删除标记，具体取值以后端契约为准。
   */
  delFlag: string;
  /**
   * 最近登录 IP。
   */
  loginIp: string;
  /**
   * 最近登录时间。
   */
  loginDate: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark: string;
  /**
   * 部门名称。
   */
  deptName: string;
  /** 详情接口可能返回嵌套部门 */
  dept?: { deptName?: string };
  /**
   * 接口契约字段 roles；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  roles: RoleVO[];
  /**
   * 角色主键集合。
   */
  roleIds: Array<string | number>;
  /**
   * 岗位主键集合。
   */
  postIds: Array<string | number>;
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

/**
 * 个人资料表单类型
 */
export interface UserProfileForm {
  /**
   * 用户昵称。
   */
  nickName?: string;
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
   * 头像资源路径。
   */
  avatar?: string;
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
  /** 后端保存后的头像资源路径。 */
  imgUrl: string;
}
/**
 * ResetPwd新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface ResetPwdForm {
  /**
   * 修改密码时输入的原密码。
   */
  oldPassword: string;
  /**
   * 修改密码时输入的新密码。
   */
  newPassword: string;
  /**
   * 确认密码，用于前端和后端一致性校验。
   */
  confirmPassword: string;
}
