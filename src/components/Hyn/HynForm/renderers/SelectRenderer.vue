<template>
  <el-select
    v-model="modelValue"
    :placeholder="resolvedPlaceholder"
    :clearable="selectField.clearable !== false"
    :multiple="selectField.multiple"
    :filterable="selectField.filterable"
    :collapse-tags="selectField.collapseTags !== false"
    :max-collapse-tags="selectField.maxCollapseTags || 1"
    collapse-tags-tooltip
    :disabled="disabled"
  >
    <el-option
      v-for="option in options"
      :key="String(option.value)"
      :label="option.label"
      :value="option.value"
      :disabled="option.disabled"
    />
  </el-select>
</template>

<script setup lang="ts">
import { useAppI18n } from '@/utils/i18n';
import type { HynFormModel, HynFormOptionValue, HynFormRendererProps, HynFormSelectField } from '../types';
import { getFormFieldValue, resolveFormOptions, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();
const { t } = useAppI18n();

const selectField = computed(() => props.field as HynFormSelectField<HynFormModel>);
const options = computed(() => resolveFormOptions(selectField.value.options, props.model));
const resolvedPlaceholder = computed(
  () => selectField.value.placeholder || t('app.hynForm.selectPlaceholder', { label: selectField.value.label })
);

const modelValue = computed<HynFormOptionValue | HynFormOptionValue[] | undefined>({
  get: () => getFormFieldValue(props.model, props.field) as HynFormOptionValue | HynFormOptionValue[] | undefined,
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
