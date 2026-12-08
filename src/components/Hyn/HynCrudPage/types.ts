import type { Component } from 'vue';
import type { FormItemRule, FormRules } from 'element-plus';
import type { HynFormField, HynFormOption } from '../HynForm/types';
import type {
  HynTableActionType,
  HynTableAlign,
  HynTableFormatter,
  HynTableKey,
  HynTableSortable,
  HynTableSortOrder
} from '../HynTable/types';
import type { HynTextOverflowMode } from '../shared/overflow';
import type { HynCrudAdvancedFieldType } from './constants';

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
export type HynCrudStandardActionKey = 'add' | 'edit' | 'delete' | 'export' | 'detail';

/** 动作可见性或禁用态的运行时上下文。 */
export interface HynCrudActionContext<TRow extends object = HynCrudRow> {
  /** 行内动作触发时的当前行；工具栏动作没有行数据。 */
  row?: TRow;
  /** 触发时表格已选中的主键。 */
  selectedRowKeys: HynTableKey[];
  /** 已加载并选中的行数据，可能包含之前页；未加载页只有主键。 */
  selectedRows: TRow[];
}

/**
 * 工具栏或行内动作配置。
 *
 * @remarks
 * `key` 是标准动作名或业务自定义名。标准动作由渲染器接管，自定义动作交给
 * `handlers` 处理；后端下发 schema 时 `icon` 只能使用字符串图标名。
 */
export interface HynCrudActionConfig<TRow extends object = HynCrudRow> {
  /** 动作标识；`add`、`edit`、`delete`、`export`、`detail` 由渲染器内置处理。 */
  key: string;
  /** 按钮文案的 i18n key；标准动作不传时使用 `app.common.*`。 */
  label?: string;
  /** Element Plus 按钮视觉类型。 */
  type?: HynTableActionType;
  /** 按钮图标，支持组件或全局图标名。 */
  icon?: string | Component;
  /** 权限标识；不传时按资源路径推导。 */
  permission?: string;
  /** 动作可见性；仅前端运行时 schema 可用，后端下发时移除。 */
  visible?: boolean | ((context: HynCrudActionContext<TRow>) => boolean);
  /** 动作禁用态；仅前端运行时 schema 可用，后端下发时移除。 */
  disabled?: boolean | ((context: HynCrudActionContext<TRow>) => boolean);
}

/** 自定义动作触发载荷。 */
export interface HynCrudActionPayload<TRow extends object = HynCrudRow> {
  /** 动作标识。 */
  key: string;
  /** 行内动作触发时的当前行。 */
  row?: TRow;
  /** 触发时表格已选中的主键。 */
  selectedRowKeys: HynTableKey[];
  /** 已加载并选中的行数据，可能包含之前页；未加载页只有主键。 */
  selectedRows: TRow[];
  /** 重新查询当前列表；自定义动作改完数据后调用。 */
  refresh: () => Promise<void>;
  /** 清空表格选择；自定义动作删除数据后调用。 */
  clearSelection: () => void;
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
  /** 自定义单元格插槽名；渲染器会加上 `cell:` 前缀，列表页没有 wrapper 时不可用。 */
  slot?: string;
  /** 单元格格式化函数；仅前端运行时 schema 可用，后端下发时移除。 */
  formatter?: HynTableFormatter<TRow>;
}

/**
 * 查看弹窗的展示字段。
 *
 * @remarks
 * 字段不参与表单提交，只负责把行数据按可读格式展示出来。
 */
export interface HynCrudDetailField<TRow extends object = HynCrudRow> {
  /** 绑定到行对象的字段名。 */
  prop: HynCrudFieldKey<TRow>;
  /** 字段标签的 i18n key。 */
  label: string;
  /** 字典编码；存在时渲染为字典标签。 */
  dict?: string;
  /** 展示类型，默认普通文本。 */
  type?: 'text' | 'date';
  /** 日期展示格式，配合 `type: 'date'` 使用。 */
  dateFormat?: string;
  /** 自定义格式化函数；仅前端运行时 schema 可用。 */
  formatter?: HynTableFormatter<TRow>;
  /** 在描述列表中占用的列数；`full` 表示占满整行。 */
  span?: 1 | 2 | 'full';
}

/** 查看内容的展示形态。 */
export type HynCrudDetailMode = 'form' | 'descriptions';

/** 查看弹窗配置；默认跟随页面表单，没有表单时用描述列表。 */
export interface HynCrudDetailConfig<TRow extends object = HynCrudRow> {
  /**
   * 查看内容形态。
   *
   * @remarks
   * 不传时有 `form` 用 `form`，否则用 `descriptions`。`form` 复用 `form.fields`，
   * 整体禁用展示；`descriptions` 用表格列或 `fields` 生成只读描述列表。
   */
  mode?: HynCrudDetailMode;
  /** 弹窗标题的 i18n key；不传时使用 `app.crud.detailTitle`。 */
  title?: string;
  /** 弹窗宽度；`form` 模式默认跟随 `form.width`，`descriptions` 模式默认 700px。 */
  width?: string;
  /** 弹窗列数；`form` 模式默认跟随 `form.columns`，`descriptions` 模式默认 1 列。 */
  columns?: 1 | 2;
  /** 是否按主键重新查询详情，默认使用当前行数据。 */
  fetch?: boolean;
  /** 查看权限；不传时按资源路径推导 `:query`。 */
  permission?: string;
  /** 描述列表的展示字段；仅 `descriptions` 模式生效，不传时复用表格列。 */
  fields?: HynCrudDetailField<TRow>[];
}

/** 表单字段公共配置。 */
export interface HynCrudFormFieldBase<TRow extends object = HynCrudRow> {
  /** 绑定到表单模型的字段名。 */
  prop: HynCrudFieldKey<TRow>;
  /** 字段标签的 i18n key。 */
  label: string;
  /** 是否必填；为 true 时自动生成校验规则。 */
  required?: boolean;
  /** 两列布局中的跨度。 */
  span?: 1 | 2 | 'full';
  /** 占位文案的 i18n key。 */
  placeholder?: string;
  /** 字段级初始值；initialValues 已提供同名键时不覆盖。 */
  defaultValue?: unknown;
  /** 字段级校验规则，追加在自动生成的必填规则之后。 */
  rules?: FormItemRule[];
}

/** 常规输入类字段。 */
export interface HynCrudBasicFormField<TRow extends object = HynCrudRow> extends HynCrudFormFieldBase<TRow> {
  /** HYN 字段类型。 */
  type: 'input' | 'textarea' | 'switch' | 'date' | 'dateRange' | 'display';
}

/** 数字字段。 */
export interface HynCrudNumberFormField<TRow extends object = HynCrudRow> extends HynCrudFormFieldBase<TRow> {
  /** HYN 字段类型。 */
  type: 'number';
  /** 允许的最小值。 */
  min?: number;
  /** 允许的最大值。 */
  max?: number;
  /** 数字输入框的步进值；不传时使用 HynForm 的控件默认值。 */
  step?: number;
  /** 数字输入框保留的小数位数；不传时不限制精度。 */
  precision?: number;
}

/** 字典选项字段。 */
export interface HynCrudDictFormField<TRow extends object = HynCrudRow> extends HynCrudFormFieldBase<TRow> {
  /** HYN 字段类型。 */
  type: 'select' | 'radio' | 'checkbox';
  /** 字典编码。 */
  dict: string;
  /** 字典字段不接受静态选项。 */
  options?: never;
}

/** 静态选项字段。 */
export interface HynCrudOptionsFormField<TRow extends object = HynCrudRow> extends HynCrudFormFieldBase<TRow> {
  /** HYN 字段类型。 */
  type: 'select' | 'radio' | 'checkbox';
  /** 静态选项。 */
  options: HynFormOption[];
  /** 静态选项字段不接受字典编码。 */
  dict?: never;
}

/** 分布式 Omit，保留 HynFormField 联合各分支的判别字段。 */
type HynCrudOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/**
 * 复杂控件配置。
 *
 * @remarks
 * 按字段类型取出对应的 HynFormField 分支；key 和 label 由渲染器按 prop 和 i18n 覆盖。
 */
export type HynCrudAdvancedFieldConfig<
  TType extends HynCrudAdvancedFieldType = HynCrudAdvancedFieldType
> = HynCrudOmit<Extract<HynFormField, { type: TType }>, 'key' | 'label'> & {
  key?: string;
  label?: string;
};

/** 需要完整 HYN 字段配置的复杂控件；config.type 必须和字段 type 一致。 */
export type HynCrudAdvancedFormField<TRow extends object = HynCrudRow> = {
  [TType in HynCrudAdvancedFieldType]: HynCrudFormFieldBase<TRow> & {
    /** HYN 字段类型。 */
    type: TType;
    /** 完整 HYN 字段配置，key 和 label 由渲染器覆盖。 */
    config: HynCrudAdvancedFieldConfig<TType>;
  };
}[HynCrudAdvancedFieldType];

/** 完全由页面插槽接管的字段。 */
export interface HynCrudSlotFormField<TRow extends object = HynCrudRow> extends HynCrudFormFieldBase<TRow> {
  /** HYN 字段类型。 */
  type: 'slot';
}

/** 表单字段配置，按控件类型收窄可选属性。 */
export type HynCrudFormFieldConfig<TRow extends object = HynCrudRow> =
  | HynCrudBasicFormField<TRow>
  | HynCrudNumberFormField<TRow>
  | HynCrudDictFormField<TRow>
  | HynCrudOptionsFormField<TRow>
  | HynCrudAdvancedFormField<TRow>
  | HynCrudSlotFormField<TRow>;

/** 新增/编辑弹窗的字段、布局和校验配置；不传 form 时渲染器隐藏新增和编辑。 */
export interface HynCrudFormConfig<TRow extends object = HynCrudRow> {
  /** 字段列表。 */
  fields: HynCrudFormFieldConfig<TRow>[];
  /** 新增弹窗的初始模型；字段级 defaultValue 只填充这里缺失的键。 */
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
  /** 新增动作权限标识；不传时按 resource 推导 `system:post:add`。 */
  add?: string;
  /** 编辑权限。 */
  edit?: string;
  /** 删除动作权限标识；不传时按 resource 推导 `system:post:remove`。 */
  remove?: string;
  /** 导出权限。 */
  export?: string;
  /** 查看权限。 */
  query?: string;
}

/**
 * 通用 CRUD 页面 schema。
 *
 * @remarks
 * 基础字段可序列化，适合后续由后端下发。以下成员属于前端运行时逃生口，
 * 下发前必须剔除或替换：`handlers`、字段 `config`、列 `formatter`、
 * 查看字段 `formatter`、动作 `visible` / `disabled`、schema `rowDisabled`，
 * 以及动作 `icon` 的组件写法。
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
  /** 表格列配置；至少一列，字典列优先于自定义 slot。 */
  columns: HynCrudColumnConfig<TRow>[];
  /** 新增/编辑弹窗配置；不传时不渲染新增和编辑入口。 */
  form?: HynCrudFormConfig<TRow>;
  /** 查看弹窗配置；行内动作里出现 `detail` 时才使用。 */
  detail?: HynCrudDetailConfig<TRow>;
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
