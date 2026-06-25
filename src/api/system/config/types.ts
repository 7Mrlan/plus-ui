/**
 * 参数配置返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface ConfigVO extends BaseEntity {
  /**
   * 参数配置主键。
   */
  configId: number | string;
  /**
   * 参数名称。
   */
  configName: string;
  /**
   * 参数键名。
   */
  configKey: string;
  /**
   * 参数键值。
   */
  configValue: string;
  /**
   * 参数类型。
   */
  configType: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark: string;
}
/**
 * 参数配置新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface ConfigForm {
  /**
   * 参数配置主键。
   */
  configId: number | string | undefined;
  /**
   * 参数名称。
   */
  configName: string;
  /**
   * 参数键名。
   */
  configKey: string;
  /**
   * 参数键值。
   */
  configValue: string;
  /**
   * 参数类型。
   */
  configType: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark: string;
}
/**
 * 参数配置列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface ConfigQuery extends PageQuery {
  /**
   * 参数名称。
   */
  configName: string;
  /**
   * 参数键名。
   */
  configKey: string;
  /**
   * 参数类型。
   */
  configType: string;
}
