/**
 * GenTemplateCategory接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export type GenTemplateCategory = 'crud' | 'tree' | 'sub';
/**
 * GenType接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export type GenType = '0' | '1';
/**
 * GenColumnFlag接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export type GenColumnFlag = '0' | '1';
/**
 * GenQueryType接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export type GenQueryType = 'EQ' | 'NE' | 'GT' | 'GTE' | 'LT' | 'LTE' | 'LIKE' | 'BETWEEN';
/**
 * GenHtmlType接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export type GenHtmlType =
  | 'input'
  | 'textarea'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'datetime'
  | 'imageUpload'
  | 'fileUpload'
  | 'editor';
/**
 * GenNetType接口类型。
 *
 * @remarks
 * 当前前端按后端契约使用该类型，不在类型层推断未确认语义。
 */
export type GenNetType = 'long' | 'string' | 'int' | 'double' | 'decimal' | 'DateTime' | 'bool';
/**
 * 数据表返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface TableVO extends BaseEntity {
  /**
   * 代码生成表主键。
   */
  tableId: string | number;
  /**
   * 数据库表名。
   */
  tableName: string;
  /**
   * 数据库表描述。
   */
  tableComment: string;
  /**
   * 关联子表名称。
   */
  subTableName?: string;
  /**
   * 关联子表外键。
   */
  subTableFkName?: string;
  /**
   * 生成类名。
   */
  className: string;
  /**
   * 使用的生成模板分类。
   */
  tplCategory: GenTemplateCategory;
  /**
   * 后端包名。
   */
  packageName: string;
  /**
   * 生成代码所属模块名，用于拼接包名、路径和权限前缀。
   */
  moduleName: string;
  /**
   * 生成代码所属业务名，用于拼接文件路径和接口前缀。
   */
  businessName: string;
  /**
   * 生成功能显示名称，用于页面标题、菜单和注释模板。
   */
  functionName: string;
  /**
   * 功能作者。
   */
  functionAuthor: string;
  /**
   * 生成方式。
   */
  genType: GenType;
  /**
   * 生成路径。
   */
  genPath: string;
  /**
   * 生成配置 JSON。
   */
  options?: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark?: string;
}
/**
 * 数据表列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface TableQuery extends PageQuery {
  /**
   * 数据库表名。
   */
  tableName: string;
  /**
   * 数据库表描述。
   */
  tableComment: string;
}
/**
 * DbColumn返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface DbColumnVO extends BaseEntity {
  /**
   * 字段配置主键。
   */
  columnId: string | number;
  /**
   * 代码生成表主键。
   */
  tableId: string | number;
  /**
   * 数据库字段名。
   */
  columnName: string;
  /**
   * 字段描述。
   */
  columnComment: string;
  /**
   * 数据库字段类型。
   */
  columnType: string;
  /**
   * netType 类型字段，具体取值以后端字典或接口契约为准。
   */
  netType: GenNetType;
  /**
   * 接口契约字段 netField；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  netField: string;
  /**
   * 是否主键。
   */
  isPk: GenColumnFlag;
  /**
   * 是否自增。
   */
  isIncrement: GenColumnFlag;
  /**
   * 是否必填。
   */
  isRequired: GenColumnFlag;
  /**
   * 是否新增字段。
   */
  isInsert: GenColumnFlag;
  /**
   * 是否编辑字段。
   */
  isEdit: GenColumnFlag;
  /**
   * 是否列表字段。
   */
  isList: GenColumnFlag;
  /**
   * 是否查询字段。
   */
  isQuery: GenColumnFlag;
  /**
   * 查询方式。
   */
  queryType: GenQueryType;
  /**
   * 前端控件类型。
   */
  htmlType: GenHtmlType;
  /**
   * 字典类型编码。
   */
  dictType: string;
  /**
   * 排序值，数值越小通常越靠前，最终规则以后端处理为准。
   */
  sort: number;
}
/**
 * DbTable返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface DbTableVO extends TableVO {
  /**
   * 主键字段配置。
   */
  pkColumn?: DbColumnVO;
  /**
   * 表字段配置列表。
   */
  columns: DbColumnVO[];
  /**
   * 后端兼容的扩展参数容器；前端仅透传，不在本层拼装业务含义。
   */
  params?: DbParamForm;
  /**
   * 上级菜单主键。
   */
  parentMenuId?: string | number;
  /**
   * 上级菜单名称。
   */
  parentMenuName?: string;
  /**
   * 树编码字段。
   */
  treeCode?: string;
  /**
   * 树父级字段。
   */
  treeParentCode?: string;
  /**
   * 树名称字段。
   */
  treeName?: string;
}
/**
 * DbTable列表查询参数。
 *
 * @remarks
 * 字段与当前后端查询契约保持一致，分页接口通常通过 query string 发送。
 */
export interface DbTableQuery extends PageQuery {
  /**
   * 数据库表名。
   */
  tableName: string;
  /**
   * 数据库表描述。
   */
  tableComment: string;
}

/**
 * 代码生成表详情接口 data 结构。
 */
export interface GenTableDetailPayload {
  /**
   * Redis 信息文本或信息对象。
   */
  info: DbTableVO;
  /**
   * 接口契约字段 rows；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  rows: DbColumnVO[];
  /**
   * 接口契约字段 tables；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  tables?: DbTableVO[];
}
/**
 * DbColumn新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface DbColumnForm extends BaseEntity {
  /**
   * 字段配置主键。
   */
  columnId: string | number;
  /**
   * 代码生成表主键。
   */
  tableId: string | number;
  /**
   * 数据库字段名。
   */
  columnName: string;
  /**
   * 字段描述。
   */
  columnComment: string;
  /**
   * 数据库字段类型。
   */
  columnType: string;
  /**
   * netType 类型字段，具体取值以后端字典或接口契约为准。
   */
  netType: GenNetType;
  /**
   * 接口契约字段 netField；前端按后端返回或提交形态透传，具体业务语义以 Swagger/OpenAPI 为准。
   */
  netField: string;
  /**
   * 是否主键。
   */
  isPk: GenColumnFlag;
  /**
   * 是否自增。
   */
  isIncrement: GenColumnFlag;
  /**
   * 是否必填。
   */
  isRequired: GenColumnFlag;
  /**
   * 是否新增字段。
   */
  isInsert: GenColumnFlag;
  /**
   * 是否编辑字段。
   */
  isEdit: GenColumnFlag;
  /**
   * 是否列表字段。
   */
  isList: GenColumnFlag;
  /**
   * 是否查询字段。
   */
  isQuery: GenColumnFlag;
  /**
   * 查询方式。
   */
  queryType: GenQueryType;
  /**
   * 前端控件类型。
   */
  htmlType: GenHtmlType;
  /**
   * 字典类型编码。
   */
  dictType: string;
  /**
   * 排序值，数值越小通常越靠前，最终规则以后端处理为准。
   */
  sort: number;
}
/**
 * DbParam新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface DbParamForm {
  /**
   * 树编码字段。
   */
  treeCode?: string;
  /**
   * 树名称字段。
   */
  treeName?: string;
  /**
   * 树父级字段。
   */
  treeParentCode?: string;
  /**
   * 上级菜单主键。
   */
  parentMenuId?: string | number;
}
/**
 * DbTable新增和编辑表单对象。
 *
 * @remarks
 * 字段用于提交到后端保存接口，主键字段存在时表示编辑。
 */
export interface DbTableForm extends BaseEntity {
  /**
   * 代码生成表主键。
   */
  tableId: string | number;
  /**
   * 数据库表名。
   */
  tableName: string;
  /**
   * 数据库表描述。
   */
  tableComment: string;
  /**
   * 关联子表名称。
   */
  subTableName?: string;
  /**
   * 关联子表外键。
   */
  subTableFkName?: string;
  /**
   * 生成类名。
   */
  className: string;
  /**
   * 使用的生成模板分类。
   */
  tplCategory: GenTemplateCategory;
  /**
   * 后端包名。
   */
  packageName: string;
  /**
   * 生成代码所属模块名，用于拼接包名、路径和权限前缀。
   */
  moduleName: string;
  /**
   * 生成代码所属业务名，用于拼接文件路径和接口前缀。
   */
  businessName: string;
  /**
   * 生成功能显示名称，用于页面标题、菜单和注释模板。
   */
  functionName: string;
  /**
   * 功能作者。
   */
  functionAuthor: string;
  /**
   * 生成方式。
   */
  genType: GenType;
  /**
   * 生成路径。
   */
  genPath: string;
  /**
   * 表字段配置列表。
   */
  columns: DbColumnForm[];
  /**
   * 生成配置 JSON。
   */
  options?: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark?: string;
  /**
   * 树编码字段。
   */
  treeCode?: string;
  /**
   * 树父级字段。
   */
  treeParentCode?: string;
  /**
   * 树名称字段。
   */
  treeName?: string;
  /**
   * 上级菜单主键。
   */
  parentMenuId?: string | number;
  /**
   * 后端兼容的扩展参数容器；前端仅透传，不在本层拼装业务含义。
   */
  params: DbParamForm;
}
