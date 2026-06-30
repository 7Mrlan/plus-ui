<template>
  <el-form
    ref="formRef"
    v-loading="loading"
    :model="model"
    :rules="resolvedRules"
    :label-width="labelWidth"
    :validate-on-rule-change="validateOnRuleChange"
    class="hyn-form"
  >
    <div class="hyn-form__grid" :style="gridStyle">
      <el-form-item
        v-for="field in visibleFields"
        :key="field.key"
        :prop="field.prop"
        class="hyn-form__item"
        :class="getFieldClass(field)"
      >
        <template #label>
          <span class="hyn-form__label">
            <el-tooltip v-if="field.tooltip" :content="field.tooltip" placement="top">
              <el-icon class="hyn-form__label-icon"><QuestionFilled /></el-icon>
            </el-tooltip>
            <span>{{ field.label }}</span>
          </span>
        </template>

        <div class="hyn-form__content" :class="getContentClass(field)">
          <slot
            v-if="field.type === 'slot'"
            :name="resolveSlotName(field)"
            :field="field"
            :model="model"
            :disabled="isFieldDisabled(field)"
          />
          <hyn-form-field v-else :field="field" :model="formModel" :disabled="isFieldDisabled(field)" />
        </div>
      </el-form-item>
    </div>
  </el-form>
</template>

<script setup lang="ts">
import type { FormItemRule, FormRules } from 'element-plus';
import type { CSSProperties } from 'vue';
import { QuestionFilled } from '@element-plus/icons-vue';
import { useAppI18n } from '@/utils/i18n';
import type { HynFormExpose, HynFormField as FormField, HynFormFieldSpan, HynFormModel } from './types';
import HynFormField from './HynFormField.vue';
import { isFormFieldVisible, resolveFormFieldSpan, resolveFormFieldState, resolveFormRuleTrigger } from './utils';

const props = withDefaults(
  defineProps<{
    model: object;
    fields: unknown[];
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

const { t } = useAppI18n();
const formRef = ref<ElFormInstance>();
const formModel = computed(() => props.model as HynFormModel);
const formFields = computed<FormField[]>(() => props.fields as FormField[]);
const visibleFields = computed(() => formFields.value.filter(field => isFormFieldVisible(field, formModel.value)));

const gridStyle = computed<CSSProperties>(() => ({
  '--hyn-form-columns': String(props.columns)
}));

const resolvedRules = computed<FormRules>(() => {
  const rules: Record<string, FormItemRule | FormItemRule[]> = {
    ...(props.rules as Record<string, FormItemRule | FormItemRule[]> | undefined)
  };
  formFields.value.forEach(field => {
    if (!field.prop) {
      return;
    }
    const fieldRules: FormItemRule[] = [];
    if (field.required) {
      fieldRules.push({
        required: true,
        message: t('app.hynForm.required', { label: field.label }),
        trigger: resolveFormRuleTrigger(field)
      });
    }
    if (field.rules?.length) {
      fieldRules.push(...field.rules);
    }
    if (fieldRules.length) {
      const existingRules = rules[field.prop];
      rules[field.prop] = existingRules
        ? [...(Array.isArray(existingRules) ? existingRules : [existingRules]), ...fieldRules]
        : fieldRules;
    }
  });
  return rules;
});

/** 根据字段配置输出栅格占位类名。 */
function getFieldClass(field: FormField): Record<string, boolean> {
  const span: HynFormFieldSpan = resolveFormFieldSpan(field);
  return {
    'is-full': span === 'full',
    'is-span-2': span === 2
  };
}

/** 解析字段内容布局，让 slot 和内置控件共享同一套对齐协议。 */
function getContentClass(field: FormField): string {
  return `is-${field.contentLayout ?? 'control'}`;
}

/** 解析字段禁用状态，表单 loading 时统一禁用提交型控件。 */
function isFieldDisabled(field: FormField): boolean {
  return props.loading || resolveFormFieldState(field.disabled, formModel.value);
}

/** 解析自定义字段插槽名，未显式配置时回落到字段 key。 */
function resolveSlotName(field: FormField): string {
  if (field.type === 'slot' && field.slot) {
    return field.slot;
  }
  return field.key;
}

/** 从 Element Plus 校验错误对象中提取第一个字段名。 */
function getFirstInvalidProp(errorFields: unknown): string | undefined {
  if (!errorFields || typeof errorFields !== 'object') {
    return undefined;
  }
  const keys = Object.keys(errorFields);
  return keys[0];
}

/** 校验 HYN 表单，失败时按配置滚动到第一个错误字段。 */
async function validate(): Promise<boolean> {
  try {
    await formRef.value?.validate();
    return true;
  } catch (errorFields) {
    const firstInvalidProp = getFirstInvalidProp(errorFields);
    if (props.scrollToError && firstInvalidProp) {
      formRef.value?.scrollToField(firstInvalidProp);
    }
    return false;
  }
}

/** 重置 Element Plus 表单字段。 */
function resetFields(): void {
  formRef.value?.resetFields();
}

/** 清理 Element Plus 表单校验状态。 */
function clearValidate(): void {
  formRef.value?.clearValidate();
}

/** 滚动到指定表单字段。 */
function scrollToField(prop: string): void {
  formRef.value?.scrollToField(prop);
}

/** 返回底层表单实例，供少数复杂业务兼容访问。 */
function getFormRef(): ElFormInstance | undefined {
  return formRef.value;
}

defineExpose<HynFormExpose>({
  validate,
  resetFields,
  clearValidate,
  scrollToField,
  getFormRef
});
</script>
