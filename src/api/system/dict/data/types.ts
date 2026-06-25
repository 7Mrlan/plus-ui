/**
 * 字典数据列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface DictDataQuery extends PageQuery {
  /**
   * dictName 名称字段，用于查询、展示或回填。
   */
  dictName: string;
  /**
   * 字典类型编码。
   */
  dictType: string;
  /**
   * 字典标签。
   */
  dictLabel: string;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
}
/**
 * 字典数据返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface DictDataVO extends BaseEntity {
  /**
   * 字典数据主键。
   */
  dictCode: string;
  /**
   * 字典标签。
   */
  dictLabel: string;
  /**
   * 字典提交值，通常对应后端 dictValue。
   */
  dictValue: string;
  /**
   * 字典样式 class。
   */
  cssClass: string;
  /**
   * 字典标签样式类型。
   */
  listClass: ElTagType | 'default' | '';
  /**
   * 字典排序值。
   */
  dictSort: number;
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
 * 字典数据新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface DictDataForm {
  /**
   * 字典类型编码。
   */
  dictType?: string;
  /**
   * 字典数据主键。
   */
  dictCode: string | undefined;
  /**
   * 字典标签。
   */
  dictLabel: string;
  /**
   * 字典提交值，通常对应后端 dictValue。
   */
  dictValue: string;
  /**
   * 字典样式 class。
   */
  cssClass: string;
  /**
   * 字典标签样式类型。
   */
  listClass: ElTagType | 'default' | '';
  /**
   * 字典排序值。
   */
  dictSort: number;
  /**
   * 状态值；具体枚举或字典以当前后端契约为准。
   */
  status: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark: string;
}
