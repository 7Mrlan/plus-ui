/**
 * 岗位返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface PostVO extends BaseEntity {
  /**
   * 岗位主键。
   */
  postId: number | string;
  /**
   * 岗位编码。
   */
  postCode: string;
  /**
   * 岗位名称。
   */
  postName: string;
  /**
   * 岗位排序值。
   */
  postSort: number;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark: string;
}
/**
 * 岗位新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface PostForm {
  /**
   * 岗位主键。
   */
  postId: number | string | undefined;
  /**
   * 岗位编码。
   */
  postCode: string;
  /**
   * 岗位名称。
   */
  postName: string;
  /**
   * 岗位排序值。
   */
  postSort: number;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark: string;
}
/**
 * 岗位列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface PostQuery extends PageQuery {
  /**
   * 岗位编码。
   */
  postCode?: string;
  /**
   * 岗位名称。
   */
  postName?: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: string;
}
