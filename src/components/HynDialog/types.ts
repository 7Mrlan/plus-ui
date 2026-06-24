import type { FormRules } from 'element-plus';
import type { HynEntityPageQuery } from '@/components/HynEntityPicker/types';
import type {
  HynFormBaseField,
  HynFormCheckboxField,
  HynFormCheckboxValue,
  HynFormCronField,
  HynFormDateField,
  HynFormDateValue,
  HynFormDisplayField,
  HynFormEditorField,
  HynFormExpose,
  HynFormField,
  HynFormFieldSpan,
  HynFormFieldState,
  HynFormFieldType,
  HynFormFileUploadField,
  HynFormIconSelectField,
  HynFormImageUploadField,
  HynFormInputField,
  HynFormModel,
  HynFormModelField,
  HynFormNumberField,
  HynFormOption,
  HynFormOptionSource,
  HynFormOptionValue,
  HynFormRadioField,
  HynFormRemoteSelectField,
  HynFormRendererProps,
  HynFormSelectField,
  HynFormSlotField,
  HynFormSwitchField,
  HynFormTextareaField,
  HynFormTreeSelectField
} from '@/components/HynForm/types';

export type HynDialogModel = HynFormModel;
export type HynDialogFieldType = HynFormFieldType;
export type HynDialogFieldSpan = HynFormFieldSpan;
export type HynDialogFieldState<TModel extends object> = HynFormFieldState<TModel>;
export type HynDialogOptionValue = HynFormOptionValue;
export type HynDialogCheckboxValue = HynFormCheckboxValue;
export type HynDialogDateValue = HynFormDateValue;
export type HynDialogOption<TValue extends HynDialogOptionValue = HynDialogOptionValue> = HynFormOption<TValue>;
export type HynDialogOptionSource<TModel extends object, TValue extends HynDialogOptionValue = HynDialogOptionValue> =
  HynFormOptionSource<TModel, TValue>;
export type HynDialogBaseField<TModel extends object> = HynFormBaseField<TModel>;
export type HynDialogModelField<TModel extends object> = HynFormModelField<TModel>;
export type HynDialogInputField<TModel extends object> = HynFormInputField<TModel>;
export type HynDialogTextareaField<TModel extends object> = HynFormTextareaField<TModel>;
export type HynDialogNumberField<TModel extends object> = HynFormNumberField<TModel>;
export type HynDialogSelectField<TModel extends object> = HynFormSelectField<TModel>;
export type HynDialogRadioField<TModel extends object> = HynFormRadioField<TModel>;
export type HynDialogCheckboxField<TModel extends object> = HynFormCheckboxField<TModel>;
export type HynDialogCronField<TModel extends object> = HynFormCronField<TModel>;
export type HynDialogSwitchField<TModel extends object> = HynFormSwitchField<TModel>;
export type HynDialogDateField<TModel extends object> = HynFormDateField<TModel>;
export type HynDialogTreeSelectField<TModel extends object> = HynFormTreeSelectField<TModel>;
export type HynDialogRemoteSelectField<
  TModel extends object,
  TRow = unknown,
  TQuery extends HynEntityPageQuery = HynEntityPageQuery
> = HynFormRemoteSelectField<TModel, TRow, TQuery>;
export type HynDialogIconSelectField<TModel extends object> = HynFormIconSelectField<TModel>;
export type HynDialogEditorField<TModel extends object> = HynFormEditorField<TModel>;
export type HynDialogImageUploadField<TModel extends object> = HynFormImageUploadField<TModel>;
export type HynDialogFileUploadField<TModel extends object> = HynFormFileUploadField<TModel>;
export type HynDialogDisplayField<TModel extends object> = HynFormDisplayField<TModel>;
export type HynDialogSlotField<TModel extends object> = HynFormSlotField<TModel>;
export type HynDialogField<TModel extends object = HynDialogModel> = HynFormField<TModel>;

export interface HynDialogProps {
  modelValue: boolean;
  title: string;
  width?: string;
  top?: string;
  bodyClass?: string;
  scrollMode?: 'auto' | 'none';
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

export interface HynDialogFormExpose extends HynFormExpose {}

export interface HynDialogExpose extends HynFormExpose {}

export type HynDialogRendererProps = HynFormRendererProps;
