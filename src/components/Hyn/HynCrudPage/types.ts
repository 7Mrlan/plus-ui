import type { Component } from 'vue';
import type { FormItemRule, FormRules } from 'element-plus';
import type { HynFormField, HynFormFieldType, HynFormOption } from '../HynForm/types';
import type {
  HynTableActionType,
  HynTableAlign,
  HynTableFormatter,
  HynTableKey,
  HynTableSortable,
  HynTableSortOrder
} from '../HynTable/types';
import type { HynTextOverflowMode } from '../shared/overflow';

/**
 * 通用 CRUD 页面处理的行数据。
 *
 * @remarks
 * 页面 schema 不绑定具体 VO，字段访问以 `rowKey` 和列配置里的 `prop` 为准。
 */
export type HynCrudRow = Record<string, any>;

/** 行对象上的字段名；传入具体 VO 后，schema 里的 prop 会被约束到真实字段。 */
export type HynCrudFieldKey<TRow extends object> = Extract<keyof TRow, string>;

/** 渲染器内置的标准动作。 */
export type HynCrudStandardActionKey = 'add' | 'edit' | 'delete' | 'export';

/**
 * 工具栏或行内动作配置。
 *
 * @remarks
 * `key` 是标准动作名或业务自定义名。标准动作由渲染器接管，自定义动作交给
 * `handlers` 处理；后端下发 schema 时 `icon` 只能使用字符串图标名。
 */
export interface HynCrudActionConfig<TRow extends object = HynCrudRow> {
  /** 动作标识；`add`、`edit`、`delete`、`export` 由渲染器内置处理。 */
  key: string;
  /** 按钮文案的 i18n key；标准动作不传时使用 `app.common.*`。 */
  label?: string;
  /** Element Plus 按钮视觉类型。 */
  type?: HynTableActionType;
  /** 按钮图标，支持组件或全局图标名。 */
  icon?: string | Component;
  /** 权限标识；不传时按资源路径推导。 */
  permission?: string;
  /** 行级可见性；仅前端运行时 schema 可用，后端下发时移除。 */
  visible?: (row: TRow) => boolean;
  /** 行级禁用态；仅前端运行时 schema 可用，后端下发时移除。 */
  disabled?: boolean | ((row: TRow) => boolean);
}

/** 自定义动作触发载荷。 */
export interface HynCrudActionPayload<TRow extends object = HynCrudRow> {
  /** 动作标识。 */
  key: string;
  /** 行内动作触发时的当前行。 */
  row?: TRow;
  /** 触发时表格已选中的主键。 */
  selectedRowKeys: HynTableKey[];
}

/** 自定义动作处理函数。 */
export type HynCrudActionHandler<TRow extends object = HynCrudRow> = (
  payload: HynCrudActionPayload<TRow>
) => void | Promise<void>;

/** 搜索区字段配置。 */
export interface HynCrudSearchField<TRow extends object = HynCrudRow> {
  /** 查询参数字段名。 */
  prop: HynCrudFieldKey<TRow>;
  /** 字段标签的 i18n key。 */
  label: string;
  /** 控件类型，默认普通输入框。 */
  type?: 'input' | 'select' | 'date' | 'dateRange';
  /** 下拉字段使用的字典编码。 */
  dict?: string;
  /** 日期范围的参数前缀；不传时写 `params.beginTime` / `params.endTime`。 */
  rangeProp?: string;
  /** 占位文案的 i18n key。 */
  placeholder?: string;
  /** 初始查询值。 */
  defaultValue?: unknown;
}

/** 表格列配置，可直接序列化为 JSON。 */
export interface HynCrudColumnConfig<TRow extends object = HynCrudRow> {
  /** 绑定到行对象的字段名，同时作为列唯一标识的默认值。 */
  prop: HynCrudFieldKey<TRow>;
  /** 表头文案的 i18n key。 */
  label: string;
  /** 列唯一标识；不传时使用 `prop`。 */
  key?: string;
  /** 内置列类型，默认普通文本。 */
  type?: 'text' | 'index' | 'date';
  /** 固定列宽。 */
  width?: string | number;
  /** 最小列宽。 */
  minWidth?: string | number;
  /** 对齐方式。 */
  align?: HynTableAlign;
  /** 固定列位置。 */
  fixed?: boolean | 'left' | 'right';
  /** 排序模式；`custom` 表示交给后端排序。 */
  sortable?: HynTableSortable;
  /** 日期列展示格式，配合 `type: 'date'` 使用。 */
  dateFormat?: string;
  /** 文本溢出策略。 */
  overflowMode?: HynTextOverflowMode;
  /** 字典编码；存在时渲染为字典标签。 */
  dict?: string;
  /** 自定义插槽名，作为复杂单元格的逃生口；通用路由页没有父组件传 slot 时不可用。 */
  slot?: string;
  /** 单元格格式化函数；仅前端运行时 schema 可用，后端下发时移除。 */
  formatter?: HynTableFormatter<TRow>;
}

/**
 * 表单字段配置。
 *
 * @remarks
 * 常用控件由 `dict` 和基础字段描述；树选择、远程选择等需要函数或复杂数据的
 * 控件通过 `config` 传入完整 HYN 字段配置。
 */
export interface HynCrudFormFieldConfig<TRow extends object = HynCrudRow> {
  /** 绑定到表单模型的字段名。 */
  prop: HynCrudFieldKey<TRow>;
  /** 字段标签的 i18n key。 */
  label: string;
  /** HYN 字段类型。 */
  type: HynFormFieldType;
  /** 下拉、单选、多选字段使用的字典编码。 */
  dict?: string;
  /** 是否必填；为 true 时自动生成校验规则。 */
  required?: boolean;
  /** 两列布局中的跨度。 */
  span?: 1 | 2 | 'full';
  /** 占位文案的 i18n key。 */
  placeholder?: string;
  /** 新增时的初始值。 */
  defaultValue?: unknown;
  /** 字段级校验规则，优先级高于自动生成的必填规则。 */
  rules?: FormItemRule[];
  /** 静态选项；传 `dict` 时忽略。 */
  options?: HynFormOption[];
  /** 数字字段允许的最小值。 */
  min?: number;
  /** 数字字段允许的最大值。 */
  max?: number;
  /** 数字字段的步进值。 */
  step?: number;
  /** 数字字段的精度。 */
  precision?: number;
  /** 完整 HYN 字段配置，用于需要函数或复杂数据的控件。 */
  config?: HynFormField;
}

/** 新增/编辑弹窗配置。 */
export interface HynCrudFormConfig<TRow extends object = HynCrudRow> {
  /** 字段列表。 */
  fields: HynCrudFormFieldConfig<TRow>[];
  /** 新增时的初始模型。 */
  initialValues?: Record<string, unknown>;
  /** 表单级校验规则。 */
  rules?: FormRules;
  /** 弹窗宽度。 */
  width?: string;
  /** 表单 label 宽度。 */
  labelWidth?: string;
  /** 表单列数。 */
  columns?: 1 | 2;
  /** 新增弹窗标题的 i18n key；不传时使用 `app.crud.addTitle`。 */
  addTitle?: string;
  /** 编辑弹窗标题的 i18n key；不传时使用 `app.crud.editTitle`。 */
  editTitle?: string;
}

/** 标准动作权限标识。 */
export interface HynCrudPermissions {
  /** 新增权限。 */
  add?: string;
  /** 编辑权限。 */
  edit?: string;
  /** 删除权限。 */
  remove?: string;
  /** 导出权限。 */
  export?: string;
}

/**
 * 通用 CRUD 页面 schema。
 *
 * @remarks
 * 基础字段可序列化，适合后续由后端下发。以下成员属于前端运行时逃生口，
 * 下发前必须剔除或替换：`handlers`、字段 `config`、列 `formatter`、
 * 动作 `visible` / `disabled`、schema `rowDisabled`，以及动作 `icon` 的组件写法。
 */
export interface HynCrudSchema<TRow extends object = HynCrudRow> {
  /** 页面唯一编码，用作菜单和本地注册表的键。 */
  code: string;
  /** 页面标题的 i18n key。 */
  title: string;
  /** 后端资源路径，例如 `system/post`。 */
  resource: string;
  /** 行主键字段名。 */
  rowKey: HynCrudFieldKey<TRow>;
  /** 是否展示多选列。 */
  selection?: boolean;
  /** 行级选择禁用规则；仅前端运行时 schema 可用，后端下发时移除。 */
  rowDisabled?: (row: TRow) => boolean;
  /** 每页条数，默认 10。 */
  pageSize?: number;
  /** 初始排序，首次请求和表头箭头都使用它。 */
  defaultSort?: { prop: string; order: Exclude<HynTableSortOrder, null> };
  /** 搜索区字段。 */
  search?: HynCrudSearchField<TRow>[];
  /** 表格列。 */
  columns: HynCrudColumnConfig<TRow>[];
  /** 新增/编辑弹窗配置；不传时不渲染新增和编辑入口。 */
  form?: HynCrudFormConfig<TRow>;
  /** 工具栏动作；不传时按是否有表单和多选自动生成。 */
  toolbar?: HynCrudActionConfig<TRow>[];
  /** 行内动作；不传时默认编辑和删除。 */
  rowActions?: HynCrudActionConfig<TRow>[];
  /** 标准动作权限标识；不传时按资源路径推导。 */
  permissions?: HynCrudPermissions;
  /** 导出文件名；不传时使用 `code_时间戳.xlsx`。 */
  exportFileName?: string;
  /** 自定义动作处理函数，仅前端 schema 可用。 */
  handlers?: Record<string, HynCrudActionHandler<TRow>>;
}
