<template>
  <label class="cron-number-unit">
    <span class="cron-number-unit__label">{{ label }}</span>
    <el-input-number
      :model-value="modelValue"
      :min="min"
      :max="max"
      :style="inputStyle"
      controls-position="right"
      :disabled="disabled"
      @update:model-value="updateValue"
    />
    <span class="cron-number-unit__unit">{{ unit }}</span>
  </label>
</template>

<script setup lang="ts">
interface Props {
  modelValue: number;
  label: string;
  unit: string;
  min: number;
  max: number;
  disabled: boolean;
  inputWidth: string;
}

interface Emits {
  'update:modelValue': [value: number];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const inputStyle = computed<Record<string, string>>(() => ({
  width: props.inputWidth
}));

/** 数字框清空时回到合法下限，避免生成 undefined Cron 字段。 */
function updateValue(value: number | undefined): void {
  const nextValue = typeof value === 'number' && Number.isFinite(value) ? value : props.min;
  emit('update:modelValue', nextValue);
}
</script>

<style lang="scss" scoped>
.cron-number-unit {
  display: inline-grid;
  grid-template-columns: max-content max-content max-content;
  min-width: 0;
  align-items: center;
  gap: 6px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  line-height: 1;
}

.cron-number-unit__label {
  color: var(--el-text-color-regular);
  font-weight: 600;
  white-space: nowrap;
}

.cron-number-unit__unit {
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}

.cron-number-unit :deep(.el-input-number) {
  flex: none;
}

.cron-number-unit :deep(.el-input-number.is-controls-right .el-input__wrapper) {
  padding-left: 10px;
  padding-right: 31px;
}

.cron-number-unit :deep(.el-input-number.is-controls-right .el-input-number__decrease),
.cron-number-unit :deep(.el-input-number.is-controls-right .el-input-number__increase) {
  width: 30px;
}

@media (max-width: 640px) {
  .cron-number-unit {
    grid-template-columns: 68px max-content max-content;
  }
}
</style>
