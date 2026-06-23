import type { DatePickerType, FormItemRule, FormRules, ModelValueType } from 'element-plus';
import type { Component } from 'vue';
import type { HynEntityAdapter, HynEntityModelValue, HynEntityPageQuery } from '@/components/HynEntityPicker/types';
import type { UploadExtraData } from '@/utils/upload';

export type HynDialogModel = Record<string, unknown>;

export type HynDialogFieldType =
  | 'input'
  | 'textarea'
  | 'number'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'switch'
  | 'date'
  | 'dateRange'
  | 'treeSelect'
  | 'remoteSelect'
  | 'iconSelect'
  | 'editor'
  | 'imageUpload'
  | 'fileUpload'
  | 'display'
  | 'slot';

export type HynDialogFieldSpan = 1 | 2 | 'full';

export type HynDialogFieldState<TModel extends object> = boolean | ((model: TModel) => boolean);

export type HynDialogOptionValue = string | number | boolean;

export type HynDialogCheckboxValue = string | number;

export type HynDialogDateValue = ModelValueType;

export interface HynDialogOption<TValue extends HynDialogOptionValue = HynDialogOptionValue> {
  label: string;
  value: TValue;
  disabled?: boolean;
}

export type HynDialogOptionSource<TModel extends object, TValue extends HynDialogOptionValue = HynDialogOptionValue> =
  | HynDialogOption<TValue>[]
  | ((model: TModel) => HynDialogOption<TValue>[]);

export interface HynDialogBaseField<TModel extends object> {
  key: string;
  label: string;
  prop?: Extract<keyof TModel, string>;
  type: HynDialogFieldType;
  span?: HynDialogFieldSpan;
  visible?: HynDialogFieldState<TModel>;
  disabled?: HynDialogFieldState<TModel>;
  tooltip?: string;
  required?: boolean;
  rules?: FormItemRule[];
}

export interface HynDialogModelField<TModel extends object> extends HynDialogBaseField<TModel> {
  prop: Extract<keyof TModel, string>;
}

export interface HynDialogInputField<TModel extends object> extends HynDialogModelField<TModel> {
  type: 'input';
  placeholder?: string;
  clearable?: boolean;
  maxlength?: number;
  showPassword?: boolean;
  autocomplete?: string;
  name?: string;
  readonly?: boolean;
  prefixIcon?: Component | string;
  suffixIcon?: Component | string;
}

export interface HynDialogTextareaField<TModel extends object> extends HynDialogModelField<TModel> {
  type: 'textarea';
  placeholder?: string;
  rows?: number;
  maxlength?: number;
  showWordLimit?: boolean;
}

export interface HynDialogNumberField<TModel extends object> extends HynDialogModelField<TModel> {
  type: 'number';
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  placeholder?: string;
}

export interface HynDialogSelectField<TModel extends object> extends HynDialogModelField<TModel> {
  type: 'select';
  options: HynDialogOptionSource<TModel>;
  placeholder?: string;
  clearable?: boolean;
  multiple?: boolean;
  filterable?: boolean;
  collapseTags?: boolean;
  maxCollapseTags?: number;
}

export interface HynDialogRadioField<TModel extends object> extends HynDialogModelField<TModel> {
  type: 'radio';
  options: HynDialogOptionSource<TModel>;
}

export interface HynDialogCheckboxField<TModel extends object> extends HynDialogModelField<TModel> {
  type: 'checkbox';
  options: HynDialogOptionSource<TModel, HynDialogCheckboxValue>;
}

export interface HynDialogSwitchField<TModel extends object> extends HynDialogModelField<TModel> {
  type: 'switch';
  activeValue?: HynDialogOptionValue;
  inactiveValue?: HynDialogOptionValue;
  activeText?: string;
  inactiveText?: string;
}

export interface HynDialogDateField<TModel extends object> extends HynDialogModelField<TModel> {
  type: 'date' | 'dateRange';
  dateType?: DatePickerType;
  valueFormat?: string;
  format?: string;
  placeholder?: string;
  startPlaceholder?: string;
  endPlaceholder?: string;
  rangeSeparator?: string;
  defaultTime?: Date | [Date, Date];
  clearable?: boolean;
}

export interface HynDialogTreeSelectField<TModel extends object> extends HynDialogModelField<TModel> {
  type: 'treeSelect';
  data: unknown[];
  props?: Record<string, unknown>;
  valueKey?: string;
  placeholder?: string;
  checkStrictly?: boolean;
  clearable?: boolean;
}

export interface HynDialogRemoteSelectField<
  TModel extends object,
  TRow = unknown,
  TQuery extends HynEntityPageQuery = HynEntityPageQuery
> extends HynDialogModelField<TModel> {
  type: 'remoteSelect';
  adapter: HynEntityAdapter<TRow, TQuery>;
  searchParam: string;
  pageSize?: number;
  placeholder?: string;
  multiple?: boolean;
  clearable?: boolean;
  collapseTags?: boolean;
  maxCollapseTags?: number;
  teleported?: boolean;
}

export interface HynDialogIconSelectField<TModel extends object> extends HynDialogModelField<TModel> {
  type: 'iconSelect';
}

export interface HynDialogEditorField<TModel extends object> extends HynDialogModelField<TModel> {
  type: 'editor';
  minHeight?: number;
}

export interface HynDialogImageUploadField<TModel extends object> extends HynDialogModelField<TModel> {
  type: 'imageUpload';
  limit?: number;
  fileSize?: number;
  fileType?: string[];
  uploadExtraData?: UploadExtraData;
}

export interface HynDialogFileUploadField<TModel extends object> extends HynDialogModelField<TModel> {
  type: 'fileUpload';
  limit?: number;
  fileSize?: number;
  fileType?: string[];
}

export interface HynDialogDisplayField<TModel extends object> extends HynDialogBaseField<TModel> {
  type: 'display';
  prop?: Extract<keyof TModel, string>;
  value?: string | number;
  formatter?: (model: TModel) => string | number;
}

export interface HynDialogSlotField<TModel extends object> extends HynDialogBaseField<TModel> {
  type: 'slot';
  slot?: string;
}

export type HynDialogField<TModel extends object = HynDialogModel> =
  | HynDialogInputField<TModel>
  | HynDialogTextareaField<TModel>
  | HynDialogNumberField<TModel>
  | HynDialogSelectField<TModel>
  | HynDialogRadioField<TModel>
  | HynDialogCheckboxField<TModel>
  | HynDialogSwitchField<TModel>
  | HynDialogDateField<TModel>
  | HynDialogTreeSelectField<TModel>
  | HynDialogRemoteSelectField<TModel>
  | HynDialogIconSelectField<TModel>
  | HynDialogEditorField<TModel>
  | HynDialogImageUploadField<TModel>
  | HynDialogFileUploadField<TModel>
  | HynDialogDisplayField<TModel>
  | HynDialogSlotField<TModel>;

export interface HynDialogProps {
  modelValue: boolean;
  title: string;
  width?: string;
  top?: string;
  confirmText?: string;
  cancelText?: string;
  confirmLoading?: boolean;
  showFooter?: boolean;
  destroyOnClose?: boolean;
  closeOnClickModal?: boolean;
  model?: object;
  fields?: unknown[];
  rules?: FormRules;
  labelWidth?: string | number;
  columns?: 1 | 2;
  formLoading?: boolean;
  scrollToError?: boolean;
  validateOnRuleChange?: boolean;
}

export interface HynDialogEmits {
  'update:modelValue': [value: boolean];
  confirm: [];
  submit: [model: object];
  cancel: [];
  close: [];
  closed: [];
}

export interface HynDialogFormExpose {
  validate: () => Promise<boolean>;
  resetFields: () => void;
  clearValidate: () => void;
  scrollToField: (prop: string) => void;
  getFormRef: () => ElFormInstance | undefined;
}

export interface HynDialogExpose extends HynDialogFormExpose {}

export interface HynDialogRendererProps {
  field: HynDialogField;
  model: HynDialogModel;
  disabled: boolean;
}
