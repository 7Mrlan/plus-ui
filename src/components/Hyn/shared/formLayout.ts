import type { HynFormFieldType } from '../HynForm/types';
import { measureHynTextWidth } from './overflow';

export const HYN_FORM_COLUMN_GAP = 16;
export const HYN_FORM_REGULAR_CONTROL_MIN_WIDTH = 160;
export const HYN_FORM_WIDE_CONTROL_MIN_WIDTH = 320;
export const HYN_FORM_STACKED_LABEL_BREAKPOINT = 520;
export const HYN_FORM_INLINE_LABEL_SAFE_GAP = 32;
export const HYN_FORM_LABEL_BASE_INLINE_PADDING = 18;
export const HYN_FORM_LABEL_REQUIRED_MARKER_WIDTH = 12;
export const HYN_FORM_LABEL_TOOLTIP_ICON_WIDTH = 20;
export const HYN_FORM_CHOICE_OPTION_GAP = 16;
export const HYN_FORM_CHOICE_INDICATOR_LABEL_WIDTH = 22;
export const HYN_FORM_CHOICE_INLINE_SAFE_WIDTH = 8;
export const HYN_FORM_SELECT_CHROME_WIDTH = 52;
export const HYN_FORM_SELECT_TEXT_SAFE_WIDTH = 8;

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

/** HYN 弹窗自然宽度计算输入，选择类字段必须传入当前语言下的真实展示文本。 */
export interface HynFormFieldControlMinWidthInput {
  fieldType: HynFormFieldType;
  optionLabels: string[];
  measureFont: string;
}

/** HYN 单选/复选控件宽度计算输入，用于让选项文本参与弹窗自然宽度决策。 */
interface HynFormChoiceControlMinWidthInput {
  fieldType: 'radio' | 'checkbox';
  optionLabels: string[];
  measureFont: string;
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

/** 根据字段类型和真实展示文本返回弹窗期望控件宽度，避免选择类字段被普通输入框宽度错误挤压。 */
export function getHynFormFieldControlMinWidth(input: HynFormFieldControlMinWidthInput): number {
  const baseWidth = getHynFormControlMinWidth(input.fieldType);
  if (input.fieldType === 'select') {
    return Math.max(baseWidth, getHynFormSelectControlMinWidth(input.optionLabels, input.measureFont));
  }
  if (input.fieldType !== 'radio' && input.fieldType !== 'checkbox') {
    return baseWidth;
  }
  return Math.max(
    baseWidth,
    getHynFormChoiceControlMinWidth({
      fieldType: input.fieldType,
      optionLabels: input.optionLabels,
      measureFont: input.measureFont
    })
  );
}

/** 计算下拉选择器完整展示当前语言 placeholder、选项和已选值所需的期望宽度。 */
function getHynFormSelectControlMinWidth(optionLabels: string[], measureFont: string): number {
  if (optionLabels.length === 0) {
    return HYN_FORM_REGULAR_CONTROL_MIN_WIDTH;
  }
  const maxTextWidth = optionLabels.reduce((maxWidth, label) => {
    return Math.max(maxWidth, measureHynTextWidth(label, measureFont));
  }, 0);
  return Math.ceil(maxTextWidth + HYN_FORM_SELECT_CHROME_WIDTH + HYN_FORM_SELECT_TEXT_SAFE_WIDTH);
}

/** 计算 choice 字段在优先横排时需要的宽度；复选允许多行，因此只把常用行宽作为目标宽度。 */
function getHynFormChoiceControlMinWidth(input: HynFormChoiceControlMinWidthInput): number {
  if (input.optionLabels.length === 0) {
    return HYN_FORM_REGULAR_CONTROL_MIN_WIDTH;
  }

  const optionWidths = input.optionLabels.map(
    label => measureHynTextWidth(label, input.measureFont) + HYN_FORM_CHOICE_INDICATOR_LABEL_WIDTH
  );
  const widestOptionWidth = optionWidths.reduce((maxWidth, width) => Math.max(maxWidth, width), 0);
  const inlineWidth =
    optionWidths.reduce((totalWidth, width) => totalWidth + width, 0) +
    Math.max(0, optionWidths.length - 1) * HYN_FORM_CHOICE_OPTION_GAP +
    HYN_FORM_CHOICE_INLINE_SAFE_WIDTH;

  if (input.fieldType === 'radio') {
    return Math.ceil(inlineWidth);
  }
  return Math.ceil(Math.max(widestOptionWidth, Math.min(inlineWidth, HYN_FORM_WIDE_CONTROL_MIN_WIDTH)));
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
