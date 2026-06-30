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
import type {
  HynDialogEmits,
  HynDialogExpose,
  HynDialogField,
  HynDialogModel,
  HynDialogProps
} from './types';
import HynForm from '../HynForm/index.vue';
import type { HynFormExpose } from '../HynForm/types';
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
  formLoading: false,
  scrollToError: true,
  validateOnRuleChange: false
});

const emit = defineEmits<HynDialogEmits>();
const slots = useSlots();
const formRef = ref<HynFormExpose>();
const { t } = useAppI18n();

const isConfigForm = computed(() => Boolean(props.model && props.fields?.length));
const fields = computed<HynDialogField[]>(() => (props.fields ?? []) as HynDialogField[]);
const formModel = computed(() => (props.model ?? {}) as HynDialogModel);
const dialogWidth = computed(() => props.width ?? (isConfigForm.value ? '640px' : '560px'));
const dialogClass = computed(() => ['hyn-dialog', `is-scroll-${props.scrollMode}`]);
const bodyClassList = computed(() => [props.bodyClass, `is-scroll-${props.scrollMode}`]);
const resolvedConfirmText = computed(() => props.confirmText ?? t('common.confirm'));
const resolvedCancelText = computed(() => props.cancelText ?? t('common.cancel'));
const forwardedSlotNames = computed(() =>
  Object.keys(slots).filter(slotName => !['default', 'footer'].includes(slotName))
);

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

defineExpose<HynDialogExpose>({
  validate,
  resetFields,
  clearValidate,
  scrollToField,
  getFormRef
});
</script>
