/**
 * 通知公告返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface NoticeVO extends BaseEntity {
  /**
   * 公告主键。
   */
  noticeId: number;
  /**
   * 公告标题。
   */
  noticeTitle: string;
  /**
   * 公告类型。
   */
  noticeType: string;
  /**
   * 公告内容。
   */
  noticeContent: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark: string;
  /**
   * createByName 名称字段，用于查询、展示或回填。
   */
  createByName: string;
}
/**
 * 通知公告列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface NoticeQuery extends PageQuery {
  /**
   * 公告标题。
   */
  noticeTitle: string;
  /**
   * createByName 名称字段，用于查询、展示或回填。
   */
  createByName: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 公告类型。
   */
  noticeType: string;
}
/**
 * 通知公告新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface NoticeForm {
  /**
   * 公告主键。
   */
  noticeId: number | string | undefined;
  /**
   * 公告标题。
   */
  noticeTitle: string;
  /**
   * 公告类型。
   */
  noticeType: string;
  /**
   * 公告内容。
   */
  noticeContent: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark: string;
  /**
   * createByName 名称字段，用于查询、展示或回填。
   */
  createByName: string;
}
