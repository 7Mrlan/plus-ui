<template>
  <el-tabs v-model="activeTabModel" type="border-card" class="quartz-cron-editor">
    <el-tab-pane v-for="tab in cronTabs" :key="tab.key" :name="tab.key">
      <template #label>
        <span class="quartz-cron-editor__tab-label" :class="{ 'is-configured': isConfiguredTab(tab) }" :title="getTabTitle(tab)">
          <el-icon><Calendar /></el-icon>
          {{ tab.label }}
        </span>
      </template>

      <div v-if="tab.type === 'simple'" class="quartz-cron-editor__panel">
        <el-radio-group v-model="model[tab.key].mode" class="quartz-cron-editor__group" :disabled="disabled">
          <cron-option-row
            :value="tab.primaryMode"
            :title="tab.primaryTitle"
            :description="tab.primaryDescription"
            :active="model[tab.key].mode === tab.primaryMode"
            :disabled="disabled"
            @select="setSimpleMode(tab.key, tab.primaryMode)"
          />

          <cron-option-row
            value="interval"
            :title="t('quartzCron.simple.intervalLabel')"
            :description="tab.intervalDescription"
            :active="model[tab.key].mode === 'interval'"
            :disabled="disabled"
            @select="setSimpleMode(tab.key, 'interval')"
          >
            <cron-number-unit
              :model-value="model[tab.key].intervalStep"
              :label="t('quartzCron.simple.controls.interval')"
              :unit="tab.intervalUnit"
              :min="1"
              :max="tab.max - tab.min + 1"
              :disabled="disabled || model[tab.key].mode !== 'interval'"
              :input-width="tab.numberWidth"
              @update:model-value="value => updateSimpleField(tab.key, 'intervalStep', value)"
            />
            <cron-number-unit
              :model-value="model[tab.key].intervalStart"
              :label="tab.intervalStartLabel"
              :unit="tab.startUnit"
              :min="tab.min"
              :max="tab.max"
              :disabled="disabled || model[tab.key].mode !== 'interval'"
              :input-width="tab.numberWidth"
              @update:model-value="value => updateSimpleField(tab.key, 'intervalStart', value)"
            />
          </cron-option-row>

          <cron-option-row
            value="specific"
            :title="t('quartzCron.simple.specific', { unit: tab.controlName })"
            :description="tab.specificDescription"
            :active="model[tab.key].mode === 'specific'"
            :disabled="disabled"
            @select="setSimpleMode(tab.key, 'specific')"
          >
            <cron-value-picker
              :model-value="model[tab.key].specificValues"
              :options="tab.options"
              :placeholder="t('quartzCron.picker.placeholder')"
              :ariaLabel="t('quartzCron.simple.specific', { unit: tab.controlName })"
              :disabled="disabled || model[tab.key].mode !== 'specific'"
              :trigger-width="tab.pickerTriggerWidth"
              :popover-width="tab.pickerPopoverWidth"
              :columns="tab.pickerColumns"
              @update:model-value="value => updateSimpleField(tab.key, 'specificValues', value)"
            />
          </cron-option-row>

          <cron-option-row
            value="range"
            :title="t('quartzCron.simple.rangeLabel')"
            :description="tab.rangeDescription"
            :active="model[tab.key].mode === 'range'"
            :disabled="disabled"
            @select="setSimpleMode(tab.key, 'range')"
          >
            <cron-number-unit
              :model-value="model[tab.key].rangeStart"
              :label="t('quartzCron.simple.controls.rangeStart', { unit: tab.controlName })"
              :unit="tab.startUnit"
              :min="tab.min"
              :max="tab.max"
              :disabled="disabled || model[tab.key].mode !== 'range'"
              :input-width="tab.numberWidth"
              @update:model-value="value => updateSimpleField(tab.key, 'rangeStart', value)"
            />
            <cron-number-unit
              :model-value="model[tab.key].rangeEnd"
              :label="t('quartzCron.simple.controls.rangeEnd', { unit: tab.controlName })"
              :unit="tab.startUnit"
              :min="tab.min"
              :max="tab.max"
              :disabled="disabled || model[tab.key].mode !== 'range'"
              :input-width="tab.numberWidth"
              @update:model-value="value => updateSimpleField(tab.key, 'rangeEnd', value)"
            />
          </cron-option-row>
        </el-radio-group>
      </div>

      <div v-else class="quartz-cron-editor__panel">
        <el-radio-group v-model="model.day.mode" class="quartz-cron-editor__group" :disabled="disabled">
          <div class="quartz-cron-editor__section">{{ t('quartzCron.day.dateGroup') }}</div>

          <cron-option-row
            value="every"
            :title="t('quartzCron.day.every')"
            :description="t('quartzCron.day.descriptions.every')"
            :active="model.day.mode === 'every'"
            :disabled="disabled"
            @select="setDayMode('every')"
          />

          <cron-option-row
            value="lastDay"
            :title="t('quartzCron.day.lastDay')"
            :description="t('quartzCron.day.descriptions.lastDay')"
            :active="model.day.mode === 'lastDay'"
            :disabled="disabled"
            @select="setDayMode('lastDay')"
          />

          <cron-option-row
            value="lastWorkDay"
            :title="t('quartzCron.day.lastWorkDay')"
            :description="t('quartzCron.day.descriptions.lastWorkDay')"
            :active="model.day.mode === 'lastWorkDay'"
            :disabled="disabled"
            @select="setDayMode('lastWorkDay')"
          />

          <cron-option-row
            value="dayInterval"
            :title="t('quartzCron.day.dayIntervalLabel')"
            :description="t('quartzCron.day.descriptions.dayInterval')"
            :active="model.day.mode === 'dayInterval'"
            :disabled="disabled"
            @select="setDayMode('dayInterval')"
          >
            <cron-number-unit
              :model-value="model.day.dayIntervalStep"
              :label="t('quartzCron.day.controls.interval')"
              :unit="t('quartzCron.day.units.day')"
              :min="1"
              :max="31"
              :disabled="disabled || model.day.mode !== 'dayInterval'"
              input-width="92px"
              @update:model-value="value => updateDayField('dayIntervalStep', value)"
            />
            <cron-number-unit
              :model-value="model.day.dayIntervalStart"
              :label="t('quartzCron.day.controls.startDay')"
              :unit="t('quartzCron.day.units.dayOfMonth')"
              :min="1"
              :max="31"
              :disabled="disabled || model.day.mode !== 'dayInterval'"
              input-width="92px"
              @update:model-value="value => updateDayField('dayIntervalStart', value)"
            />
          </cron-option-row>

          <cron-option-row
            value="daySpecific"
            :title="t('quartzCron.day.specificDay')"
            :description="t('quartzCron.day.descriptions.daySpecific')"
            :active="model.day.mode === 'daySpecific'"
            :disabled="disabled"
            @select="setDayMode('daySpecific')"
          >
            <cron-value-picker
              :model-value="model.day.specificDays"
              :options="dayOptions"
              :placeholder="t('quartzCron.picker.placeholder')"
              :ariaLabel="t('quartzCron.day.specificDay')"
              :disabled="disabled || model.day.mode !== 'daySpecific'"
              trigger-width="208px"
              :popover-width="340"
              :columns="7"
              @update:model-value="value => updateDayField('specificDays', value)"
            />
          </cron-option-row>

          <cron-option-row
            value="nearestWorkDay"
            :title="t('quartzCron.day.nearestWorkDayLabel')"
            :description="t('quartzCron.day.descriptions.nearestWorkDay')"
            :active="model.day.mode === 'nearestWorkDay'"
            :disabled="disabled"
            @select="setDayMode('nearestWorkDay')"
          >
            <cron-number-unit
              :model-value="model.day.nearestWorkDay"
              :label="t('quartzCron.day.controls.nearestDay')"
              :unit="t('quartzCron.day.units.dayOfMonth')"
              :min="1"
              :max="31"
              :disabled="disabled || model.day.mode !== 'nearestWorkDay'"
              input-width="92px"
              @update:model-value="value => updateDayField('nearestWorkDay', value)"
            />
          </cron-option-row>

          <div class="quartz-cron-editor__section">{{ t('quartzCron.day.weekGroup') }}</div>

          <cron-option-row
            value="weekSpecific"
            :title="t('quartzCron.day.specificWeek')"
            :description="t('quartzCron.day.descriptions.weekSpecific')"
            :active="model.day.mode === 'weekSpecific'"
            :disabled="disabled"
            @select="setDayMode('weekSpecific')"
          >
            <cron-value-picker
              :model-value="model.day.specificWeekdays"
              :options="weekPickerOptions"
              :placeholder="t('quartzCron.picker.placeholder')"
              :ariaLabel="t('quartzCron.day.specificWeek')"
              :disabled="disabled || model.day.mode !== 'weekSpecific'"
              trigger-width="208px"
              :popover-width="280"
              :columns="1"
              @update:model-value="value => updateDayField('specificWeekdays', value)"
            />
          </cron-option-row>

          <cron-option-row
            value="weekInterval"
            :title="t('quartzCron.day.weekIntervalLabel')"
            :description="t('quartzCron.day.descriptions.weekInterval')"
            :active="model.day.mode === 'weekInterval'"
            :disabled="disabled"
            @select="setDayMode('weekInterval')"
          >
            <label class="quartz-cron-editor__select-unit">
              <span>{{ t('quartzCron.day.controls.startWeek') }}</span>
              <el-select
                :model-value="model.day.weekIntervalStart"
                :disabled="disabled || model.day.mode !== 'weekInterval'"
                class="quartz-cron-editor__week-select"
                @update:model-value="value => updateDayField('weekIntervalStart', value)"
              >
                <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </label>
            <cron-number-unit
              :model-value="model.day.weekIntervalStep"
              :label="t('quartzCron.day.controls.interval')"
              :unit="t('quartzCron.day.units.weekIndex')"
              :min="1"
              :max="7"
              :disabled="disabled || model.day.mode !== 'weekInterval'"
              input-width="92px"
              @update:model-value="value => updateDayField('weekIntervalStep', value)"
            />
          </cron-option-row>

          <cron-option-row
            value="lastSpecificWeek"
            :title="t('quartzCron.day.lastSpecificWeekLabel')"
            :description="t('quartzCron.day.descriptions.lastSpecificWeek')"
            :active="model.day.mode === 'lastSpecificWeek'"
            :disabled="disabled"
            @select="setDayMode('lastSpecificWeek')"
          >
            <label class="quartz-cron-editor__select-unit">
              <span>{{ t('quartzCron.day.controls.weekday') }}</span>
              <el-select
                :model-value="model.day.lastSpecificWeekday"
                :disabled="disabled || model.day.mode !== 'lastSpecificWeek'"
                class="quartz-cron-editor__week-select"
                @update:model-value="value => updateDayField('lastSpecificWeekday', value)"
              >
                <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </label>
          </cron-option-row>

          <cron-option-row
            value="nthWeek"
            :title="t('quartzCron.day.nthWeekLabel')"
            :description="t('quartzCron.day.descriptions.nthWeek')"
            :active="model.day.mode === 'nthWeek'"
            :disabled="disabled"
            @select="setDayMode('nthWeek')"
          >
            <cron-number-unit
              :model-value="model.day.nthWeek"
              :label="t('quartzCron.day.controls.nth')"
              :unit="t('quartzCron.day.units.ordinal')"
              :min="1"
              :max="5"
              :disabled="disabled || model.day.mode !== 'nthWeek'"
              input-width="92px"
              @update:model-value="value => updateDayField('nthWeek', value)"
            />
            <label class="quartz-cron-editor__select-unit">
              <span>{{ t('quartzCron.day.controls.weekday') }}</span>
              <el-select
                :model-value="model.day.nthWeekday"
                :disabled="disabled || model.day.mode !== 'nthWeek'"
                class="quartz-cron-editor__week-select"
                @update:model-value="value => updateDayField('nthWeekday', value)"
              >
                <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </label>
          </cron-option-row>
        </el-radio-group>
      </div>
    </el-tab-pane>
  </el-tabs>
</template>

<script setup lang="ts">
import { Calendar } from '@element-plus/icons-vue';
import { useAppI18n } from '@/utils/i18n';
import CronNumberUnit from './CronNumberUnit.vue';
import CronOptionRow from './CronOptionRow.vue';
import CronValuePicker from './CronValuePicker.vue';
import type {
  QuartzCronModel,
  QuartzCronTabKey,
  QuartzDayFieldMode,
  QuartzDayFieldModel,
  QuartzSimpleFieldKey,
  QuartzSimpleFieldModel,
  QuartzSimpleFieldMode
} from './quartzCron';
import { ensureQuartzCalendarTimeSafety } from './quartzCron';

/** Quartz Cron 可视化编辑器参数。 */
interface Props {
  /** 外层弹窗维护的完整 Cron 模型，子控件会直接写入当前激活字段。 */
  model: QuartzCronModel;
  /** 当前激活的字段页签，用于在秒、分、时、日、月、年之间切换。 */
  activeTab: QuartzCronTabKey;
  /** 是否禁用编辑，禁用时仍保留当前模型展示。 */
  disabled: boolean;
}

/** Quartz Cron 可视化编辑器向外同步的事件。 */
interface Emits {
  /** 切换页签时同步当前激活的 Cron 字段键。 */
  'update:activeTab': [value: QuartzCronTabKey];
}

interface PickerOption {
  label: string;
  value: number;
}

interface SimpleFieldConfig {
  type: 'simple';
  key: QuartzSimpleFieldKey;
  label: string;
  controlName: string;
  startUnit: string;
  intervalUnit: string;
  primaryMode: QuartzSimpleFieldMode;
  primaryTitle: string;
  primaryDescription: string;
  intervalStartLabel: string;
  intervalDescription: string;
  specificDescription: string;
  rangeDescription: string;
  min: number;
  max: number;
  numberWidth: string;
  pickerTriggerWidth: string;
  pickerPopoverWidth: number;
  pickerColumns: number;
  options: PickerOption[];
}

interface DayFieldConfig {
  type: 'day';
  key: 'day';
  label: string;
}

interface WeekOption {
  label: string;
  value: number;
}

type CronTabConfig = SimpleFieldConfig | DayFieldConfig;

const props = defineProps<Props>();
const emit = defineEmits<Emits>();
const { t } = useAppI18n();

const activeTabModel = computed<QuartzCronTabKey>({
  get: () => props.activeTab,
  set: value => emit('update:activeTab', value)
});

const cronTabs = computed<CronTabConfig[]>(() => [
  createSimpleTabConfig('second', 0, 59, '92px', '184px', 360, 6, createNumberOptions(0, 59, formatSecondValue)),
  createSimpleTabConfig('minute', 0, 59, '92px', '184px', 360, 6, createNumberOptions(0, 59, formatMinuteValue)),
  createSimpleTabConfig('hour', 0, 23, '92px', '184px', 300, 4, createNumberOptions(0, 23, formatHourValue)),
  { type: 'day', key: 'day', label: t('quartzCron.tabs.day') },
  createSimpleTabConfig('month', 1, 12, '92px', '184px', 300, 4, createNumberOptions(1, 12, formatMonthValue)),
  createSimpleTabConfig('year', 1970, 2099, '108px', '208px', 420, 5, createNumberOptions(1970, 2099, formatYearValue))
]);

const dayOptions = computed<PickerOption[]>(() => createNumberOptions(1, 31, formatDayValue));
const weekOptions = computed<WeekOption[]>(() => [
  { label: t('quartzCron.week.sunday'), value: 1 },
  { label: t('quartzCron.week.monday'), value: 2 },
  { label: t('quartzCron.week.tuesday'), value: 3 },
  { label: t('quartzCron.week.wednesday'), value: 4 },
  { label: t('quartzCron.week.thursday'), value: 5 },
  { label: t('quartzCron.week.friday'), value: 6 },
  { label: t('quartzCron.week.saturday'), value: 7 }
]);
const weekPickerOptions = computed<PickerOption[]>(() => weekOptions.value.map(item => ({ label: item.label, value: item.value })));

/** 返回页签悬停说明，帮助用户识别组合表达式中还有其他字段参与生效。 */
function getTabTitle(tab: CronTabConfig): string {
  return isConfiguredTab(tab) ? `${tab.label} - ${t('quartzCron.tabs.configured')}` : tab.label;
}

/** 判断页签是否包含非中性规则，用绿色文字提示组合表达式并非只由当前页签决定。 */
function isConfiguredTab(tab: CronTabConfig): boolean {
  if (tab.type === 'day') {
    return props.model.day.mode !== 'every';
  }
  if (tab.key === 'second') {
    return !isFixedSpecificSimpleField(props.model.second, 0);
  }
  if (tab.key === 'minute') {
    return !isFixedSpecificSimpleField(props.model.minute, 0);
  }
  if (tab.key === 'hour') {
    return props.model.hour.mode !== 'every' && !isFixedSpecificSimpleField(props.model.hour, 0);
  }
  if (tab.key === 'month') {
    return props.model.month.mode !== 'every';
  }
  return props.model.year.mode !== 'notSpecified';
}

/** 判断普通字段是否只是固定锚点值，这类值不单独作为组合规则标记。 */
function isFixedSpecificSimpleField(field: QuartzSimpleFieldModel, value: number): boolean {
  return field.mode === 'specific' && field.specificValues.length === 1 && field.specificValues[0] === value;
}

/** 创建普通 Cron 字段配置，集中约束标题、控件宽度和弹层网格规格。 */
function createSimpleTabConfig(
  key: QuartzSimpleFieldKey,
  min: number,
  max: number,
  numberWidth: string,
  pickerTriggerWidth: string,
  pickerPopoverWidth: number,
  pickerColumns: number,
  options: PickerOption[]
): SimpleFieldConfig {
  const controlName = t(`quartzCron.simple.fieldNames.${key}`);
  const primaryMode = key === 'year' ? 'notSpecified' : 'every';
  return {
    type: 'simple',
    key,
    label: t(`quartzCron.tabs.${key}`),
    controlName,
    startUnit: t(`quartzCron.simple.startUnits.${key}`),
    intervalUnit: t(`quartzCron.simple.intervalUnits.${key}`),
    primaryMode,
    primaryTitle: key === 'year' ? t('quartzCron.simple.notSpecifiedYear') : t(`quartzCron.simple.everyTitles.${key}`),
    primaryDescription: key === 'year' ? t('quartzCron.simple.descriptions.notSpecifiedYear') : t('quartzCron.simple.descriptions.every'),
    intervalStartLabel: t('quartzCron.simple.controls.intervalStart', { unit: controlName }),
    intervalDescription: t(`quartzCron.simple.descriptions.${key}.interval`),
    specificDescription: t('quartzCron.simple.descriptions.specific'),
    rangeDescription: t('quartzCron.simple.descriptions.range'),
    min,
    max,
    numberWidth,
    pickerTriggerWidth,
    pickerPopoverWidth,
    pickerColumns,
    options
  };
}

/** 创建闭区间数字选项，展示标签由调用方提供，值保持 Cron 原始数字。 */
function createNumberOptions(min: number, max: number, formatLabel: (value: number) => string): PickerOption[] {
  return Array.from({ length: max - min + 1 }, (_, index) => {
    const value = min + index;
    return {
      label: formatLabel(value),
      value
    };
  });
}

/** 秒选项按两位数字展示，便于和 Cron 字段位置对齐。 */
function formatSecondValue(value: number): string {
  return `${String(value).padStart(2, '0')} ${t('quartzCron.units.secondShort')}`;
}

/** 分钟选项按两位数字展示，避免和小时点位混淆。 */
function formatMinuteValue(value: number): string {
  return `${String(value).padStart(2, '0')} ${t('quartzCron.units.minuteShort')}`;
}

/** 小时使用点位语义，避免用户把字段误解成持续时长。 */
function formatHourValue(value: number): string {
  return `${String(value).padStart(2, '0')} ${t('quartzCron.units.hourPoint')}`;
}

/** 日期选项保留“日”单位，和星期规则区分开。 */
function formatDayValue(value: number): string {
  return t('quartzCron.day.dayLabel', { day: value });
}

/** 月份选项展示自然月份，不展示 Cron 内部英文别名。 */
function formatMonthValue(value: number): string {
  return t('quartzCron.month.monthLabel', { month: value });
}

/** 年份选项展示完整年份，避免和日期数字混淆。 */
function formatYearValue(value: number): string {
  return t('quartzCron.year.yearLabel', { year: value });
}

/** 普通字段行点击时显式写入模式，输入控件不再包进 radio label。 */
function setSimpleMode(key: QuartzSimpleFieldKey, mode: QuartzSimpleFieldMode): void {
  props.model[key].mode = mode;
  if (key === 'month' || key === 'year') {
    applyCalendarTimeSafety();
  }
}

/** 普通字段参数变化时集中写回；月和年属于日历规则，需要同步时间安全基线。 */
function updateSimpleField<TKey extends keyof QuartzSimpleFieldModel>(
  fieldKey: QuartzSimpleFieldKey,
  valueKey: TKey,
  value: QuartzSimpleFieldModel[TKey]
): void {
  props.model[fieldKey][valueKey] = value;
  if (fieldKey === 'month' || fieldKey === 'year') {
    applyCalendarTimeSafety();
  }
}

/** 天字段行点击时显式写入模式，保持日规则和星期规则互斥。 */
function setDayMode(mode: QuartzDayFieldMode): void {
  props.model.day.mode = mode;
  applyCalendarTimeSafety();
}

/** 日/周参数变化后同步安全规则，避免复杂行只改参数时留下每秒触发。 */
function updateDayField<TKey extends keyof QuartzDayFieldModel>(key: TKey, value: QuartzDayFieldModel[TKey]): void {
  props.model.day[key] = value;
  applyCalendarTimeSafety();
}

/** 将安全化后的模型写回当前可视化状态，保持 props.model 引用不变。 */
function applyCalendarTimeSafety(): void {
  const nextModel = ensureQuartzCalendarTimeSafety(props.model);
  if (nextModel === props.model) {
    return;
  }
  props.model.second = nextModel.second;
  props.model.minute = nextModel.minute;
  props.model.hour = nextModel.hour;
  props.model.day = nextModel.day;
  props.model.month = nextModel.month;
  props.model.year = nextModel.year;
}
</script>

<style lang="scss" scoped>
.quartz-cron-editor {
  max-width: 100%;
  width: 100%;
  min-width: 0;

  :deep(.el-tabs__content) {
    min-width: 0;
    padding: 10px 12px 12px;
    overflow-x: hidden;
  }
}

.quartz-cron-editor__tab-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition:
    color 0.16s ease;
}

.quartz-cron-editor__tab-label.is-configured {
  color: #24745f;
  font-weight: 600;
}

.quartz-cron-editor :deep(.el-tabs__item.is-active) .quartz-cron-editor__tab-label.is-configured,
.quartz-cron-editor :deep(.el-tabs__item:hover) .quartz-cron-editor__tab-label.is-configured {
  color: #1f7a62;
}

.quartz-cron-editor__panel {
  max-width: 100%;
  min-height: 0;
  min-width: 0;
}

.quartz-cron-editor__group {
  display: flex;
  width: 100%;
  min-width: 0;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
}

.quartz-cron-editor__section {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
  margin: 3px 0 1px;
  color: #2f6b5a;
  font-size: 12px;
  font-weight: 700;
  line-height: 20px;
}

.quartz-cron-editor__section::before {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: #2f7d67;
  content: "";
}

.quartz-cron-editor__select-unit {
  display: inline-grid;
  grid-template-columns: max-content max-content;
  min-width: 0;
  align-items: center;
  gap: 6px;
  color: var(--el-text-color-regular);
  font-size: 13px;
  font-weight: 600;
}

.quartz-cron-editor__week-select {
  width: 156px;
  max-width: 100%;
}

.quartz-cron-editor__week-select :deep(.el-select__wrapper) {
  min-height: var(--app-control-height);
  align-items: center;
}

.quartz-cron-editor__week-select :deep(.el-select__selection) {
  min-width: 0;
  align-items: center;
  flex-wrap: nowrap;
  overflow: hidden;
}

.quartz-cron-editor__week-select :deep(.el-select__selected-item) {
  min-width: 0;
}

@media (max-width: 640px) {
  .quartz-cron-editor {
    :deep(.el-tabs__content) {
      padding: 8px;
    }
  }

  .quartz-cron-editor__week-select {
    width: min(180px, 100%);
  }
}
</style>
