import type {
  HynDialogField,
  HynDialogFieldSpan,
  HynDialogModel,
  HynDialogOption,
  HynDialogOptionSource
} from './types';
import {
  getFormFieldValue,
  isFormFieldVisible,
  resolveFormFieldSpan,
  resolveFormFieldState,
  resolveFormOptions,
  resolveFormRuleTrigger,
  setFormFieldValue
} from '@/components/HynForm/utils';

/**
 * 兼容旧 HynDialog 工具入口，实际状态协议统一委托给 HynForm。
 */
export function resolveDialogFieldState(
  state: boolean | ((model: HynDialogModel) => boolean) | undefined,
  model: HynDialogModel
): boolean {
  return resolveFormFieldState(state, model);
}

/**
 * 兼容旧 HynDialog 工具入口，实际可见性协议统一委托给 HynForm。
 */
export function isDialogFieldVisible(field: HynDialogField, model: HynDialogModel): boolean {
  return isFormFieldVisible(field, model);
}

/**
 * 兼容旧 HynDialog 工具入口，实际栅格跨度协议统一委托给 HynForm。
 */
export function resolveDialogFieldSpan(field: HynDialogField): HynDialogFieldSpan {
  return resolveFormFieldSpan(field);
}

/**
 * 兼容旧 HynDialog renderer，实际字段读值协议统一委托给 HynForm。
 */
export function getDialogFieldValue(model: HynDialogModel, field: HynDialogField): unknown {
  return getFormFieldValue(model, field);
}

/**
 * 兼容旧 HynDialog renderer，实际字段写值协议统一委托给 HynForm。
 */
export function setDialogFieldValue(model: HynDialogModel, field: HynDialogField, value: unknown): void {
  setFormFieldValue(model, field, value);
}

/**
 * 兼容旧 HynDialog renderer，实际选项协议统一委托给 HynForm。
 */
export function resolveDialogOptions(
  source: HynDialogOptionSource<HynDialogModel>,
  model: HynDialogModel
): HynDialogOption[] {
  return resolveFormOptions(source, model) as HynDialogOption[];
}

/**
 * 兼容旧 HynDialog 工具入口，实际校验触发协议统一委托给 HynForm。
 */
export function resolveDialogRuleTrigger(field: HynDialogField): 'blur' | 'change' {
  return resolveFormRuleTrigger(field);
}
