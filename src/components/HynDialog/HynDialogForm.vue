<template>
  <hyn-form
    ref="formRef"
    :model="model"
    :fields="fields"
    :rules="rules"
    :label-width="labelWidth"
    :columns="columns"
    :loading="loading"
    :scroll-to-error="scrollToError"
    :validate-on-rule-change="validateOnRuleChange"
  >
    <template v-for="slotName in forwardedSlotNames" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps" />
    </template>
  </hyn-form>
</template>

<script setup lang="ts">
import type { FormRules } from 'element-plus';
import HynForm from '@/components/HynForm/index.vue';
import type { HynFormExpose, HynFormField, HynFormModel } from '@/components/HynForm/types';

withDefaults(
  defineProps<{
    model: HynFormModel;
    fields: HynFormField[];
    rules?: FormRules;
    labelWidth?: string | number;
    columns?: 1 | 2;
    loading?: boolean;
    scrollToError?: boolean;
    validateOnRuleChange?: boolean;
  }>(),
  {
    rules: undefined,
    labelWidth: '96px',
    columns: 2,
    loading: false,
    scrollToError: true,
    validateOnRuleChange: false
  }
);

const slots = useSlots();
const formRef = ref<HynFormExpose>();
const forwardedSlotNames = computed(() => Object.keys(slots));

/** 校验兼容旧 HynDialogForm 调用方，实际委托给 HynForm。 */
async function validate(): Promise<boolean> {
  return (await formRef.value?.validate()) ?? true;
}

/** 重置兼容旧 HynDialogForm 调用方，实际委托给 HynForm。 */
function resetFields(): void {
  formRef.value?.resetFields();
}

/** 清理校验兼容旧 HynDialogForm 调用方，实际委托给 HynForm。 */
function clearValidate(): void {
  formRef.value?.clearValidate();
}

/** 滚动字段兼容旧 HynDialogForm 调用方，实际委托给 HynForm。 */
function scrollToField(prop: string): void {
  formRef.value?.scrollToField(prop);
}

/** 返回底层表单实例，兼容旧 HynDialogForm 调用方。 */
function getFormRef(): ElFormInstance | undefined {
  return formRef.value?.getFormRef();
}

defineExpose<HynFormExpose>({
  validate,
  resetFields,
  clearValidate,
  scrollToField,
  getFormRef
});
</script>
