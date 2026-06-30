<template>
  <el-dialog
    :model-value="modelValue"
    :title="title"
    :width="dialogWidth"
    :top="top"
    :destroy-on-close="destroyOnClose"
    :close-on-click-modal="closeOnClickModal"
    append-to-body
    :class="dialogClass"
    @update:model-value="value => emit('update:modelValue', value)"
    @close="handleClose"
    @closed="emit('closed')"
  >
    <div class="hyn-dialog__body" :class="bodyClassList">
      <hyn-form
        v-if="isConfigForm"
        ref="formRef"
        :model="formModel"
        :fields="fields"
        :rules="rules"
        :label-width="labelWidth"
        :label-overflow-mode="labelOverflowMode"
        :columns="columns"
        :loading="formLoading"
        :scroll-to-error="scrollToError"
        :validate-on-rule-change="validateOnRuleChange"
      >
        <template v-for="slotName in forwardedSlotNames" #[slotName]="slotProps">
          <slot :name="slotName" v-bind="slotProps" />
        </template>
      </hyn-form>
      <slot v-else />
    </div>
    <template v-if="showFooter" #footer>
      <slot name="footer">
        <div class="dialog-footer">
          <el-button type="primary" :loading="confirmLoading" @click="handleConfirm">{{ resolvedConfirmText }}</el-button>
          <el-button @click="handleCancel">{{ resolvedCancelText }}</el-button>
        </div>
      </slot>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import type { FormItemRule } from 'element-plus';
import type {
  HynDialogEmits,
  HynDialogExpose,
  HynDialogField,
  HynDialogModel,
  HynDialogProps
} from './types';
import HynForm from '../HynForm/index.vue';
import type { HynFormExpose, HynFormField, HynFormFieldSpan } from '../HynForm/types';
import { isFormFieldVisible, resolveFormFieldSpan } from '../HynForm/utils';
import {
  measureHynTextWidth,
  parseHynCssSizeToPixels,
  resolveHynTextOverflowMode,
  type HynTextOverflowMode
} from '../shared/overflow';
import {
  getHynFormControlMinWidth,
  HYN_FORM_COLUMN_GAP,
  HYN_FORM_LABEL_BASE_INLINE_PADDING,
  HYN_FORM_LABEL_REQUIRED_MARKER_WIDTH,
  HYN_FORM_LABEL_TOOLTIP_ICON_WIDTH,
  HYN_FORM_REGULAR_CONTROL_MIN_WIDTH
} from '../shared/formLayout';
import { useAppI18n } from '@/utils/i18n';

const props = withDefaults(defineProps<HynDialogProps>(), {
  width: undefined,
  top: undefined,
  bodyClass: undefined,
  scrollMode: 'auto',
  confirmText: undefined,
  cancelText: undefined,
  confirmLoading: false,
  showFooter: true,
  destroyOnClose: false,
  closeOnClickModal: true,
  model: undefined,
  fields: undefined,
  rules: undefined,
  labelWidth: '92px',
  columns: 2,
  autoWidth: true,
  labelOverflowMode: 'fit',
  formLoading: false,
  scrollToError: true,
  validateOnRuleChange: false
});

const emit = defineEmits<HynDialogEmits>();
const slots = useSlots();
const formRef = ref<HynFormExpose>();
const { t } = useAppI18n();
const viewportWidth = ref(typeof window === 'undefined' ? 0 : window.innerWidth);
const formMeasureFont = 'normal normal 500 14px Arial, sans-serif';
const defaultConfigDialogWidth = 640;
const defaultSlotDialogWidth = 560;
const dialogViewportGutter = 40;
const dialogMobileViewportGutter = 16;
const dialogBodyHorizontalPadding = 40;

const isConfigForm = computed(() => Boolean(props.model && props.fields?.length));
const fields = computed<HynDialogField[]>(() => (props.fields ?? []) as HynDialogField[]);
const formModel = computed(() => (props.model ?? {}) as HynDialogModel);
const labelOverflowMode = computed<HynTextOverflowMode>(() => resolveHynTextOverflowMode(props.labelOverflowMode, 'fit'));
const dialogWidth = computed(() => resolveDialogWidth());
const dialogClass = computed(() => ['hyn-dialog', `is-scroll-${props.scrollMode}`]);
const bodyClassList = computed(() => [props.bodyClass, `is-scroll-${props.scrollMode}`]);
const resolvedConfirmText = computed(() => props.confirmText ?? t('common.confirm'));
const resolvedCancelText = computed(() => props.cancelText ?? t('common.cancel'));
const forwardedSlotNames = computed(() =>
  Object.keys(slots).filter(slotName => !['default', 'footer'].includes(slotName))
);

/** 记录当前视口宽度，弹窗打开和窗口缩放时重新计算配置化表单的可用空间。 */
function updateViewportWidth(): void {
  viewportWidth.value = typeof window === 'undefined' ? 0 : window.innerWidth;
}

/** 把 HynDialog 的宽度配置转成像素，autoWidth 下宽度是目标下限而不是硬上限。 */
function parseDialogWidth(width: string | undefined): number | undefined {
  if (width === undefined) {
    return undefined;
  }
  const parsedWidth = parseHynCssSizeToPixels(width, viewportWidth.value);
  if (parsedWidth === undefined) {
    throw new Error(`HynDialog autoWidth only supports numeric, px, or percent width values, received: ${width}`);
  }
  return parsedWidth;
}

/** 解析 label 配置宽度，和 HynForm 保持相同的公共边界。 */
function parseDialogLabelWidth(labelWidth: string | number): number {
  if (typeof labelWidth === 'number') {
    return labelWidth;
  }
  const matchedWidth = labelWidth.trim().match(/^(\d+(?:\.\d+)?)px$/);
  if (!matchedWidth) {
    throw new Error(`HynDialog labelWidth only supports pixel values, received: ${labelWidth}`);
  }
  return Number(matchedWidth[1]);
}

/** 根据当前语言字段 label 计算配置化表单需要的 label 宽度。 */
function getMeasuredDialogLabelWidth(visibleFields: HynFormField[]): number {
  if (labelOverflowMode.value !== 'fit') {
    return parseDialogLabelWidth(props.labelWidth);
  }
  const maxTextWidth = visibleFields.reduce((maxWidth, field) => {
    return Math.max(maxWidth, measureHynTextWidth(field.label, formMeasureFont) + getFieldLabelExtraWidth(field));
  }, 0);
  return Math.ceil(Math.max(parseDialogLabelWidth(props.labelWidth), maxTextWidth));
}

/** 根据字段类型推导控件最小宽度，避免长 label 把输入框挤成不可用宽度。 */
function getFieldControlMinWidth(field: HynFormField): number {
  return getHynFormControlMinWidth(field.type);
}

/** 判断字段是否会由表单规则渲染必填星号。 */
function isFieldRequired(field: HynFormField): boolean {
  if (field.required) {
    return true;
  }
  if (!field.prop) {
    return false;
  }
  const fieldRules = props.rules?.[field.prop] as FormItemRule | FormItemRule[] | undefined;
  if (Array.isArray(fieldRules)) {
    return fieldRules.some(rule => rule.required === true);
  }
  return fieldRules?.required === true;
}

/** 计算 label 文案之外的必填星号、帮助图标和安全间距，保持弹窗宽度估算与 HynForm 实际排版一致。 */
function getFieldLabelExtraWidth(field: HynFormField): number {
  return (
    HYN_FORM_LABEL_BASE_INLINE_PADDING +
    (isFieldRequired(field) ? HYN_FORM_LABEL_REQUIRED_MARKER_WIDTH : 0) +
    (field.tooltip ? HYN_FORM_LABEL_TOOLTIP_ICON_WIDTH : 0)
  );
}

/** 归一化字段跨列规则，用于估算两列和整行字段分别需要的宽度。 */
function getDialogFieldSpan(field: HynFormField): HynFormFieldSpan {
  return resolveFormFieldSpan(field);
}

/** 计算配置化表单在当前语言下的自然宽度。 */
function getConfigFormDialogWidth(): number {
  const visibleFields = fields.value.filter(field => isFormFieldVisible(field, formModel.value));
  if (visibleFields.length === 0) {
    return defaultConfigDialogWidth;
  }
  const columnCount = props.columns;
  const labelWidth = getMeasuredDialogLabelWidth(visibleFields);
  const columnControlWidth = visibleFields
    .filter(field => getDialogFieldSpan(field) === 1)
    .reduce((maxWidth, field) => Math.max(maxWidth, getFieldControlMinWidth(field)), HYN_FORM_REGULAR_CONTROL_MIN_WIDTH);
  const fullControlWidth = visibleFields
    .filter(field => getDialogFieldSpan(field) !== 1)
    .reduce((maxWidth, field) => Math.max(maxWidth, getFieldControlMinWidth(field)), HYN_FORM_REGULAR_CONTROL_MIN_WIDTH);
  const columnLayoutWidth =
    columnCount === 2
      ? labelWidth * 2 + columnControlWidth * 2 + HYN_FORM_COLUMN_GAP
      : labelWidth + Math.max(columnControlWidth, fullControlWidth);
  const fullFieldWidth = labelWidth + Math.max(fullControlWidth, columnControlWidth);
  return Math.ceil(Math.max(columnLayoutWidth, fullFieldWidth) + dialogBodyHorizontalPadding);
}

/** 读取当前视口允许的弹窗最大宽度，保持桌面和移动端与全局 HYN 弹窗 CSS 一致。 */
function getDialogViewportLimit(): number {
  const width = viewportWidth.value;
  if (width <= 0) {
    return defaultConfigDialogWidth;
  }
  const gutter = width <= 640 ? dialogMobileViewportGutter : dialogViewportGutter;
  return Math.max(320, width - gutter);
}

/** 解析最终传给 Element Plus Dialog 的宽度。 */
function resolveDialogWidth(): string {
  if (!isConfigForm.value || !props.autoWidth) {
    return props.width ?? (isConfigForm.value ? `${defaultConfigDialogWidth}px` : `${defaultSlotDialogWidth}px`);
  }
  const requestedWidth = parseDialogWidth(props.width) ?? defaultConfigDialogWidth;
  const naturalWidth = getConfigFormDialogWidth();
  return `${Math.min(Math.max(requestedWidth, naturalWidth), getDialogViewportLimit())}px`;
}

/** 触发确认动作，配置化表单先校验再提交，普通 slot 弹窗保持原 confirm 行为。 */
async function handleConfirm(): Promise<void> {
  if (!isConfigForm.value) {
    emit('confirm');
    return;
  }
  const valid = await validate();
  if (valid) {
    emit('submit', formModel.value);
  }
}

/** 取消按钮统一关闭弹窗并通知调用方。 */
function handleCancel(): void {
  emit('cancel');
  emit('update:modelValue', false);
}

/** 透出关闭事件，保持调用方清理表单或路由参数的能力。 */
function handleClose(): void {
  emit('close');
}

/** 校验内部配置化表单。 */
async function validate(): Promise<boolean> {
  return (await formRef.value?.validate()) ?? true;
}

/** 重置内部配置化表单字段。 */
function resetFields(): void {
  formRef.value?.resetFields();
}

/** 清理内部配置化表单校验状态。 */
function clearValidate(): void {
  formRef.value?.clearValidate();
}

/** 滚动到内部配置化表单的指定字段。 */
function scrollToField(prop: string): void {
  formRef.value?.scrollToField(prop);
}

/** 返回底层 Element Plus Form 实例。 */
function getFormRef(): ElFormInstance | undefined {
  return formRef.value?.getFormRef();
}

onMounted(() => {
  updateViewportWidth();
  window.addEventListener('resize', updateViewportWidth);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateViewportWidth);
});

watch(
  () => props.modelValue,
  () => {
    nextTick(() => {
      updateViewportWidth();
    });
  },
  { flush: 'post' }
);

defineExpose<HynDialogExpose>({
  validate,
  resetFields,
  clearValidate,
  scrollToField,
  getFormRef
});
</script>
