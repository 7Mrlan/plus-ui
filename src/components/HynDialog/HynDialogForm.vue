<template>
  <el-form
    ref="formRef"
    v-loading="loading"
    :model="model"
    :rules="resolvedRules"
    :label-width="labelWidth"
    :validate-on-rule-change="validateOnRuleChange"
    class="hyn-dialog-form"
  >
    <div class="hyn-dialog-form__grid" :style="gridStyle">
      <el-form-item
        v-for="field in visibleFields"
        :key="field.key"
        :prop="field.prop"
        class="hyn-dialog-form__item"
        :class="getFieldClass(field)"
      >
        <template #label>
          <span class="hyn-dialog-form__label">
            <el-tooltip v-if="field.tooltip" :content="field.tooltip" placement="top">
              <el-icon class="hyn-dialog-form__label-icon"><QuestionFilled /></el-icon>
            </el-tooltip>
            <span>{{ field.label }}</span>
          </span>
        </template>

        <slot
          v-if="field.type === 'slot'"
          :name="resolveSlotName(field)"
          :field="field"
          :model="model"
          :disabled="isFieldDisabled(field)"
        />
        <hyn-dialog-field v-else :field="field" :model="model" :disabled="isFieldDisabled(field)" />
      </el-form-item>
    </div>
  </el-form>
</template>

<script setup lang="ts">
import type { FormItemRule, FormRules } from 'element-plus';
import type { CSSProperties } from 'vue';
import { QuestionFilled } from '@element-plus/icons-vue';
import type { HynDialogField as DialogField, HynDialogFieldSpan, HynDialogModel } from './types';
import HynDialogField from './HynDialogField.vue';
import {
  isDialogFieldVisible,
  resolveDialogFieldSpan,
  resolveDialogFieldState,
  resolveDialogRuleTrigger
} from './utils';

const props = withDefaults(
  defineProps<{
    model: HynDialogModel;
    fields: DialogField[];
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

const formRef = ref<ElFormInstance>();

const visibleFields = computed(() => props.fields.filter(field => isDialogFieldVisible(field, props.model)));

const gridStyle = computed<CSSProperties>(() => ({
  '--hyn-dialog-form-columns': String(props.columns)
}));

const resolvedRules = computed<FormRules>(() => {
  const rules: Record<string, FormItemRule | FormItemRule[]> = {
    ...(props.rules as Record<string, FormItemRule | FormItemRule[]> | undefined)
  };
  props.fields.forEach(field => {
    if (!field.prop) {
      return;
    }
    const fieldRules: FormItemRule[] = [];
    if (field.required) {
      fieldRules.push({
        required: true,
        message: `${field.label}不能为空`,
        trigger: resolveDialogRuleTrigger(field)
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

/**
 * 根据字段配置输出网格占位类名。
 */
function getFieldClass(field: DialogField): Record<string, boolean> {
  const span = resolveDialogFieldSpan(field);
  return {
    'is-full': span === 'full',
    'is-span-2': span === 2
  };
}

/**
 * 解析字段禁用态，弹窗 loading 时整体禁用提交类控件。
 */
function isFieldDisabled(field: DialogField): boolean {
  return props.loading || resolveDialogFieldState(field.disabled, props.model);
}

/**
 * 解析自定义字段插槽名称。
 */
function resolveSlotName(field: DialogField): string {
  if (field.type === 'slot' && field.slot) {
    return field.slot;
  }
  return field.key;
}

/**
 * 从 Element Plus 校验错误对象中提取第一个字段名。
 */
function getFirstInvalidProp(errorFields: unknown): string | undefined {
  if (!errorFields || typeof errorFields !== 'object') {
    return undefined;
  }
  const keys = Object.keys(errorFields);
  return keys[0];
}

/**
 * 校验配置化表单；失败时滚动到第一个错误字段。
 */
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

/**
 * 重置 Element Plus 表单字段。
 */
function resetFields(): void {
  formRef.value?.resetFields();
}

/**
 * 清理 Element Plus 表单校验状态。
 */
function clearValidate(): void {
  formRef.value?.clearValidate();
}

/**
 * 滚动到指定表单字段。
 */
function scrollToField(prop: string): void {
  formRef.value?.scrollToField(prop);
}

/**
 * 返回底层表单实例，供少数复杂业务兼容访问。
 */
function getFormRef(): ElFormInstance | undefined {
  return formRef.value;
}

defineExpose({
  validate,
  resetFields,
  clearValidate,
  scrollToField,
  getFormRef
});
</script>
