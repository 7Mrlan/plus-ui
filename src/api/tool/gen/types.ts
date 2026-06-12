export type GenTemplateCategory = 'crud' | 'tree' | 'sub';
export type GenType = '0' | '1';
export type GenColumnFlag = '0' | '1';
export type GenQueryType = 'EQ' | 'NE' | 'GT' | 'GTE' | 'LT' | 'LTE' | 'LIKE' | 'BETWEEN';
export type GenHtmlType = 'input' | 'textarea' | 'select' | 'radio' | 'checkbox' | 'datetime' | 'imageUpload' | 'fileUpload' | 'editor';
export type GenNetType = 'long' | 'string' | 'int' | 'double' | 'decimal' | 'DateTime' | 'bool';

export interface TableVO extends BaseEntity {
  tableId: string | number;
  tableName: string;
  tableComment: string;
  subTableName?: string;
  subTableFkName?: string;
  className: string;
  tplCategory: GenTemplateCategory;
  packageName: string;
  moduleName: string;
  businessName: string;
  functionName: string;
  functionAuthor: string;
  genType: GenType;
  genPath: string;
  options?: string;
  remark?: string;
}

export interface TableQuery extends PageQuery {
  tableName: string;
  tableComment: string;
}

export interface DbColumnVO extends BaseEntity {
  columnId: string | number;
  tableId: string | number;
  columnName: string;
  columnComment: string;
  columnType: string;
  netType: GenNetType;
  netField: string;
  isPk: GenColumnFlag;
  isIncrement: GenColumnFlag;
  isRequired: GenColumnFlag;
  isInsert: GenColumnFlag;
  isEdit: GenColumnFlag;
  isList: GenColumnFlag;
  isQuery: GenColumnFlag;
  queryType: GenQueryType;
  htmlType: GenHtmlType;
  dictType: string;
  sort: number;
}

export interface DbTableVO extends TableVO {
  pkColumn?: DbColumnVO;
  columns: DbColumnVO[];
  params?: DbParamForm;
  parentMenuId?: string | number;
  parentMenuName?: string;
  treeCode?: string;
  treeParentCode?: string;
  treeName?: string;
}

export interface DbTableQuery extends PageQuery {
  tableName: string;
  tableComment: string;
}

/**
 * 代码生成表详情接口 data 结构。
 */
export interface GenTableDetailPayload {
  info: DbTableVO;
  rows: DbColumnVO[];
  tables?: DbTableVO[];
}

export interface DbColumnForm extends BaseEntity {
  columnId: string | number;
  tableId: string | number;
  columnName: string;
  columnComment: string;
  columnType: string;
  netType: GenNetType;
  netField: string;
  isPk: GenColumnFlag;
  isIncrement: GenColumnFlag;
  isRequired: GenColumnFlag;
  isInsert: GenColumnFlag;
  isEdit: GenColumnFlag;
  isList: GenColumnFlag;
  isQuery: GenColumnFlag;
  queryType: GenQueryType;
  htmlType: GenHtmlType;
  dictType: string;
  sort: number;
}

export interface DbParamForm {
  treeCode?: string;
  treeName?: string;
  treeParentCode?: string;
  parentMenuId?: string | number;
}

export interface DbTableForm extends BaseEntity {
  tableId: string | number;
  tableName: string;
  tableComment: string;
  subTableName?: string;
  subTableFkName?: string;
  className: string;
  tplCategory: GenTemplateCategory;
  packageName: string;
  moduleName: string;
  businessName: string;
  functionName: string;
  functionAuthor: string;
  genType: GenType;
  genPath: string;
  columns: DbColumnForm[];
  options?: string;
  remark?: string;
  treeCode?: string;
  treeParentCode?: string;
  treeName?: string;
  parentMenuId?: string | number;
  params: DbParamForm;
}
