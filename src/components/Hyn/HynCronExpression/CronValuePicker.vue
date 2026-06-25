<template>
  <el-popover
    placement="bottom-start"
    trigger="click"
    :width="popoverWidth"
    :disabled="disabled"
    popper-class="cron-value-picker-popper"
  >
    <template #reference>
      <el-button
        class="cron-value-picker__trigger"
        :class="{ 'is-empty': !selectedOptions.length }"
        :style="triggerStyle"
        :disabled="disabled"
        :aria-label="ariaLabel"
      >
        <el-tooltip :content="selectedFullText" :disabled="!selectedOptions.length" placement="top">
          <span class="cron-value-picker__summary">{{ selectedSummary }}</span>
        </el-tooltip>
        <el-icon class="cron-value-picker__arrow"><ArrowDown /></el-icon>
      </el-button>
    </template>

    <div class="cron-value-picker__panel" :style="panelStyle">
      <div class="cron-value-picker__grid" :style="gridStyle" role="listbox" :aria-label="ariaLabel">
        <button
          v-for="option in options"
          :key="option.value"
          type="button"
          class="cron-value-picker__chip"
          :class="{ 'is-selected': isSelected(option.value) }"
          :aria-pressed="isSelected(option.value)"
          @click="toggleValue(option.value)"
        >
          {{ option.label }}
        </button>
      </div>
      <div class="cron-value-picker__footer">
        <span>{{ selectedSummary }}</span>
        <el-button link size="small" :icon="Close" :disabled="!selectedOptions.length" @click="clearValues">
          {{ t('quartzCron.picker.clear') }}
        </el-button>
      </div>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { ArrowDown, Close } from '@element-plus/icons-vue';
import { useAppI18n } from '@/utils/i18n';

export interface CronValuePickerOption {
  label: string;
  value: number;
}

interface Props {
  modelValue: number[];
  options: CronValuePickerOption[];
  placeholder: string;
  ariaLabel: string;
  disabled: boolean;
  triggerWidth: string;
  popoverWidth: number;
  columns: number;
}

interface Emits {
  'update:modelValue': [value: number[]];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();
const { t } = useAppI18n();

const triggerStyle = computed<Record<string, string>>(() => ({
  width: props.triggerWidth
}));
const panelStyle = computed<Record<string, string>>(() => ({
  '--cron-picker-columns': String(props.columns)
}));
const gridStyle = computed<Record<string, string>>(() => ({
  gridTemplateColumns: `repeat(${props.columns}, minmax(0, 1fr))`
}));
const selectedValueSet = computed<Set<number>>(() => new Set(props.modelValue));
const selectedOptions = computed<CronValuePickerOption[]>(() => props.options.filter(option => selectedValueSet.value.has(option.value)));
const selectedSummary = computed<string>(() => {
  if (!selectedOptions.value.length) {
    return props.placeholder;
  }
  if (selectedOptions.value.length === 1) {
    return selectedOptions.value[0].label;
  }
  return t('quartzCron.picker.selectedCount', { count: selectedOptions.value.length });
});
const selectedFullText = computed<string>(() => selectedOptions.value.map(option => option.label).join('、'));

/** 判断当前候选值是否已选择，用于按钮状态和辅助技术语义。 */
function isSelected(value: number): boolean {
  return selectedValueSet.value.has(value);
}

/** 切换单个候选值，并按照 options 原始顺序输出，保证 Cron 生成结果稳定。 */
function toggleValue(value: number): void {
  const nextValueSet = new Set(props.modelValue);
  if (nextValueSet.has(value)) {
    nextValueSet.delete(value);
  } else {
    nextValueSet.add(value);
  }
  emitOrderedValues(Array.from(nextValueSet));
}

/** 清空当前选择，生成层会按字段边界回退为通配语义。 */
function clearValues(): void {
  emit('update:modelValue', []);
}

/** 根据候选项顺序重新排序选中值，避免点击顺序影响表达式输出。 */
function emitOrderedValues(values: number[]): void {
  const valueSet = new Set(values);
  const orderedValues = props.options.filter(option => valueSet.has(option.value)).map(option => option.value);
  emit('update:modelValue', orderedValues);
}
</script>

<style lang="scss" scoped>
.cron-value-picker__trigger {
  display: inline-flex;
  height: var(--app-control-height);
  min-width: 0;
  justify-content: space-between;
  padding: 0 10px;
  border-color: var(--el-border-color);
  background: var(--el-bg-color);
  color: var(--el-text-color-primary);
}

.cron-value-picker__trigger.is-empty {
  color: var(--el-text-color-placeholder);
}

.cron-value-picker__summary {
  min-width: 0;
  overflow: hidden;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cron-value-picker__arrow {
  flex: none;
  margin-left: 8px;
  color: var(--el-text-color-secondary);
}

.cron-value-picker__panel {
  display: grid;
  min-width: 0;
  gap: 10px;
}

.cron-value-picker__grid {
  display: grid;
  max-height: 260px;
  min-width: 0;
  gap: 6px;
  overflow-x: hidden;
  overflow-y: auto;
  padding-right: 2px;
}

.cron-value-picker__chip {
  min-width: 0;
  height: 30px;
  border: 1px solid #d9e2dd;
  border-radius: 6px;
  background: #fbfdfc;
  color: var(--el-text-color-regular);
  cursor: pointer;
  font-size: 12px;
  line-height: 28px;
  text-align: center;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease;
}

.cron-value-picker__chip:hover {
  border-color: #b8d3c6;
  background: #f4fbf7;
}

.cron-value-picker__chip.is-selected {
  border-color: #2f7d67;
  background: #eaf7f1;
  color: #216653;
  font-weight: 700;
}

.cron-value-picker__footer {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-top: 1px solid var(--el-border-color-lighter);
  padding-top: 8px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
</style>

<style lang="scss">
.cron-value-picker-popper {
  max-width: calc(100vw - 32px);
}
</style>
