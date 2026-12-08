<template>
  <editor v-model="modelValue" :min-height="editorField.minHeight || 192" :read-only="props.disabled" />
</template>

<script setup lang="ts">
import Editor from '@/components/Editor/index.vue';
import type { HynFormEditorField, HynFormModel, HynFormRendererProps } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();

// 将通用 HYN 字段收敛为当前渲染器的字段契约，避免模板读取不属于该控件的配置。
const editorField = computed(() => props.field as HynFormEditorField<HynFormModel>);

// 渲染器和 HYN 表单 model 的 v-model 桥接点，Element Plus 写回必须落到 field.key 对应字段。
const modelValue = computed<string>({
  get: () => String(getFormFieldValue(props.model, props.field) ?? ''),
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
