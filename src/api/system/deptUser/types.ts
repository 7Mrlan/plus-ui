/**
 * 部门管理员关系返回对象。
 *
 * @remarks
 * 数据来自 `GET /system/deptUser/list/{deptId}`，只包含关系主键、部门主键和用户主键；用户展示信息需要通过用户详情接口补齐。
 */
export interface DeptUserVO extends BaseEntity {
  /** 部门管理员关系主键。 */
  id: number | string;
  /** 被设置管理员的部门主键。 */
  deptId: number | string;
  /** 管理员用户主键。 */
  userId: number | string;
}

/**
 * 替换部门管理员请求体。
 *
 * @remarks
 * 对应 `PUT /system/deptUser`。后端按 userIds 最终集合执行：已有跳过、新增插入、集合外删除。
 */
export interface DeptAdminReplacePayload {
  /** 被设置管理员的部门主键。 */
  deptId: number;
  /** 管理员用户主键最终集合，空数组表示清空该部门管理员。 */
  userIds: number[];
}
