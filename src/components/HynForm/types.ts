import type { DatePickerType, FormItemRule, FormRules, ModelValueType } from 'element-plus';
import type { Component } from 'vue';
import type { HynEntityAdapter, HynEntityPageQuery } from '@/components/HynEntityPicker/types';
import type { UploadExtraData } from '@/utils/upload';

export type HynFormModel = Record<string, unknown>;

export type HynFormFieldType =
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
  | 'cron'
  | 'display'
  | 'slot';

export type HynFormFieldSpan = 1 | 2 | 'full';

export type HynFormContentLayout = 'control' | 'inline' | 'section';

export type HynFormFieldState<TModel extends object> = boolean | ((model: TModel) => boolean);

export type HynFormOptionValue = string | number | boolean;

export type HynFormCheckboxValue = string | number;

export type HynFormDateValue = ModelValueType;

export interface HynFormOption<TValue extends HynFormOptionValue = HynFormOptionValue> {
  label: string;
  value: TValue;
  disabled?: boolean;
}

export type HynFormOptionSource<TModel extends object, TValue extends HynFormOptionValue = HynFormOptionValue> =
  | HynFormOption<TValue>[]
  | ((model: TModel) => HynFormOption<TValue>[]);

export interface HynFormBaseField<TModel extends object> {
  key: string;
  label: string;
  prop?: Extract<keyof TModel, string>;
  type: HynFormFieldType;
  span?: HynFormFieldSpan;
  visible?: HynFormFieldState<TModel>;
  disabled?: HynFormFieldState<TModel>;
  contentLayout?: HynFormContentLayout;
  tooltip?: string;
  required?: boolean;
  rules?: FormItemRule[];
}

export interface HynFormModelField<TModel extends object> extends HynFormBaseField<TModel> {
  prop: Extract<keyof TModel, string>;
}

export interface HynFormInputField<TModel extends object> extends HynFormModelField<TModel> {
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

export interface HynFormTextareaField<TModel extends object> extends HynFormModelField<TModel> {
  type: 'textarea';
  placeholder?: string;
  rows?: number;
  maxlength?: number;
  showWordLimit?: boolean;
}

export interface HynFormNumberField<TModel extends object> extends HynFormModelField<TModel> {
  type: 'number';
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  placeholder?: string;
}

export interface HynFormSelectField<TModel extends object> extends HynFormModelField<TModel> {
  type: 'select';
  options: HynFormOptionSource<TModel>;
  placeholder?: string;
  clearable?: boolean;
  multiple?: boolean;
  filterable?: boolean;
  collapseTags?: boolean;
  maxCollapseTags?: number;
}

export interface HynFormRadioField<TModel extends object> extends HynFormModelField<TModel> {
  type: 'radio';
  options: HynFormOptionSource<TModel>;
}

export interface HynFormCheckboxField<TModel extends object> extends HynFormModelField<TModel> {
  type: 'checkbox';
  options: HynFormOptionSource<TModel, HynFormCheckboxValue>;
}

export interface HynFormSwitchField<TModel extends object> extends HynFormModelField<TModel> {
  type: 'switch';
  activeValue?: HynFormOptionValue;
  inactiveValue?: HynFormOptionValue;
  activeText?: string;
  inactiveText?: string;
}

export interface HynFormDateField<TModel extends object> extends HynFormModelField<TModel> {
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

export interface HynFormTreeSelectField<TModel extends object> extends HynFormModelField<TModel> {
  type: 'treeSelect';
  data: unknown[];
  props?: Record<string, unknown>;
  valueKey?: string;
  placeholder?: string;
  checkStrictly?: boolean;
  clearable?: boolean;
}

export interface HynFormRemoteSelectField<
  TModel extends object,
  TRow = unknown,
  TQuery extends HynEntityPageQuery = HynEntityPageQuery
> extends HynFormModelField<TModel> {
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

export interface HynFormIconSelectField<TModel extends object> extends HynFormModelField<TModel> {
  type: 'iconSelect';
}

export interface HynFormEditorField<TModel extends object> extends HynFormModelField<TModel> {
  type: 'editor';
  minHeight?: number;
}

export interface HynFormImageUploadField<TModel extends object> extends HynFormModelField<TModel> {
  type: 'imageUpload';
  limit?: number;
  fileSize?: number;
  fileType?: string[];
  uploadExtraData?: UploadExtraData;
}

export interface HynFormFileUploadField<TModel extends object> extends HynFormModelField<TModel> {
  type: 'fileUpload';
  limit?: number;
  fileSize?: number;
  fileType?: string[];
}

export interface HynFormCronField<TModel extends object> extends HynFormModelField<TModel> {
  type: 'cron';
  placeholder?: string;
  buttonText?: string;
}

export interface HynFormDisplayField<TModel extends object> extends HynFormBaseField<TModel> {
  type: 'display';
  prop?: Extract<keyof TModel, string>;
  value?: string | number;
  formatter?: (model: TModel) => string | number;
}

export interface HynFormSlotField<TModel extends object> extends HynFormBaseField<TModel> {
  type: 'slot';
  slot?: string;
}

export type HynFormField<TModel extends object = HynFormModel> =
  | HynFormInputField<TModel>
  | HynFormTextareaField<TModel>
  | HynFormNumberField<TModel>
  | HynFormSelectField<TModel>
  | HynFormRadioField<TModel>
  | HynFormCheckboxField<TModel>
  | HynFormSwitchField<TModel>
  | HynFormDateField<TModel>
  | HynFormTreeSelectField<TModel>
  | HynFormRemoteSelectField<TModel>
  | HynFormIconSelectField<TModel>
  | HynFormEditorField<TModel>
  | HynFormImageUploadField<TModel>
  | HynFormFileUploadField<TModel>
  | HynFormCronField<TModel>
  | HynFormDisplayField<TModel>
  | HynFormSlotField<TModel>;

export interface HynFormProps<TModel extends object = HynFormModel> {
  model: TModel;
  fields: HynFormField<TModel>[];
  rules?: FormRules;
  labelWidth?: string | number;
  columns?: 1 | 2;
  loading?: boolean;
  scrollToError?: boolean;
  validateOnRuleChange?: boolean;
}

export interface HynFormExpose {
  validate: () => Promise<boolean>;
  resetFields: () => void;
  clearValidate: () => void;
  scrollToField: (prop: string) => void;
  getFormRef: () => ElFormInstance | undefined;
}

export interface HynFormRendererProps {
  field: HynFormField;
  model: HynFormModel;
  disabled: boolean;
}
