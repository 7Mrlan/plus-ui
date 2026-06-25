/**
 * 字典类型返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface DictTypeVO extends BaseEntity {
  /**
   * dictId 主键字段；具体实体含义以当前接口契约为准。
   */
  dictId: number | string;
  /**
   * dictName 名称字段，用于查询、展示或回填。
   */
  dictName: string;
  /**
   * 字典类型编码。
   */
  dictType: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status?: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark: string;
}
/**
 * 字典类型新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface DictTypeForm {
  /**
   * dictId 主键字段；具体实体含义以当前接口契约为准。
   */
  dictId: number | string | undefined;
  /**
   * dictName 名称字段，用于查询、展示或回填。
   */
  dictName: string;
  /**
   * 字典类型编码。
   */
  dictType: string;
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
 * 字典类型列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface DictTypeQuery extends PageQuery {
  /**
   * dictName 名称字段，用于查询、展示或回填。
   */
  dictName: string;
  /**
   * 字典类型编码。
   */
  dictType: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
}
