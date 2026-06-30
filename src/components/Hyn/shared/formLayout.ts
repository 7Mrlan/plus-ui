import type { HynFormFieldType } from '../HynForm/types';

export const HYN_FORM_COLUMN_GAP = 16;
export const HYN_FORM_REGULAR_CONTROL_MIN_WIDTH = 160;
export const HYN_FORM_WIDE_CONTROL_MIN_WIDTH = 320;
export const HYN_FORM_STACKED_LABEL_BREAKPOINT = 520;
export const HYN_FORM_INLINE_LABEL_SAFE_GAP = 32;
export const HYN_FORM_LABEL_BASE_INLINE_PADDING = 18;
export const HYN_FORM_LABEL_REQUIRED_MARKER_WIDTH = 12;
export const HYN_FORM_LABEL_TOOLTIP_ICON_WIDTH = 20;

/** HYN 表单列数计算输入，调用方必须传入实际容器宽度和已测量 label 宽度。 */
export interface HynFormColumnLayoutInput {
  requestedColumns: 1 | 2;
  formWidth: number;
  labelWidth: number;
  controlMinWidth: number;
}

/** HYN 表单 label 位置计算输入，用于判断是否需要从横向 label 切换到顶部 label。 */
export interface HynFormLabelPositionInput {
  formWidth: number;
  labelWidth: number;
  controlMinWidth: number;
}

const wideControlFieldTypes = new Set<HynFormFieldType>([
  'dateRange',
  'cron',
  'editor',
  'textarea',
  'imageUpload',
  'fileUpload',
  'filePicker'
]);

/** 根据字段类型返回表单控件的最小可用宽度，用于弹窗估宽和表单列数计算。 */
export function getHynFormControlMinWidth(fieldType: HynFormFieldType): number {
  return wideControlFieldTypes.has(fieldType) ? HYN_FORM_WIDE_CONTROL_MIN_WIDTH : HYN_FORM_REGULAR_CONTROL_MIN_WIDTH;
}

/** 计算 HYN 表单在当前容器宽度下应使用的列数，桌面优先保持双列。 */
export function resolveHynFormColumnCount(input: HynFormColumnLayoutInput): 1 | 2 {
  if (input.requestedColumns === 1) {
    return 1;
  }
  if (input.formWidth <= 0) {
    return input.requestedColumns;
  }
  const columnWidth = (input.formWidth - HYN_FORM_COLUMN_GAP) / 2;
  return columnWidth - input.labelWidth >= input.controlMinWidth ? 2 : 1;
}

/** 计算 HYN 表单 label 是否需要切到顶部，仅在容器确实窄到无法横向排布时堆叠。 */
export function resolveHynFormLabelPosition(input: HynFormLabelPositionInput): 'right' | 'top' {
  if (input.formWidth <= 0) {
    return 'right';
  }
  const inlineMinWidth = Math.max(
    HYN_FORM_STACKED_LABEL_BREAKPOINT,
    input.labelWidth + input.controlMinWidth + HYN_FORM_INLINE_LABEL_SAFE_GAP
  );
  return input.formWidth < inlineMinWidth ? 'top' : 'right';
}
