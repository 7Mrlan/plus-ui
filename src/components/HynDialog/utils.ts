import type {
  HynDialogField,
  HynDialogFieldSpan,
  HynDialogModel,
  HynDialogOption,
  HynDialogOptionSource
} from './types';

const fullSpanFieldTypes = new Set<HynDialogField['type']>([
  'textarea',
  'treeSelect',
  'editor',
  'imageUpload',
  'fileUpload'
]);

/**
 * 解析字段布尔状态，支持静态值和依赖当前表单模型的函数。
 */
export function resolveDialogFieldState(
  state: boolean | ((model: HynDialogModel) => boolean) | undefined,
  model: HynDialogModel
): boolean {
  if (typeof state === 'function') {
    return state(model);
  }
  return state === true;
}

/**
 * 判断字段是否应该渲染，默认所有字段可见。
 */
export function isDialogFieldVisible(field: HynDialogField, model: HynDialogModel): boolean {
  if (field.visible === undefined) {
    return true;
  }
  return resolveDialogFieldState(field.visible, model);
}

/**
 * 解析字段在弹窗表单网格里的占位，复杂控件默认独占整行。
 */
export function resolveDialogFieldSpan(field: HynDialogField): HynDialogFieldSpan {
  if (field.span !== undefined) {
    return field.span;
  }
  return fullSpanFieldTypes.has(field.type) ? 'full' : 1;
}

/**
 * 从表单模型读取字段值，供 renderer 统一绑定 Element Plus 控件。
 */
export function getDialogFieldValue(model: HynDialogModel, field: HynDialogField): unknown {
  if (!field.prop) {
    return undefined;
  }
  return model[field.prop];
}

/**
 * 将控件值写回表单模型，这是 Vue 表单 v-model 的集中入口。
 */
export function setDialogFieldValue(model: HynDialogModel, field: HynDialogField, value: unknown): void {
  if (!field.prop) {
    return;
  }
  model[field.prop] = value;
}

/**
 * 解析字段选项，允许字典和业务选项跟随当前模型动态变化。
 */
export function resolveDialogOptions(
  source: HynDialogOptionSource<HynDialogModel>,
  model: HynDialogModel
): HynDialogOption[] {
  if (typeof source === 'function') {
    return source(model);
  }
  return source;
}

/**
 * 根据字段类型生成默认校验触发时机。
 */
export function resolveDialogRuleTrigger(field: HynDialogField): 'blur' | 'change' {
  if (field.type === 'input' || field.type === 'textarea' || field.type === 'number') {
    return 'blur';
  }
  return 'change';
}
