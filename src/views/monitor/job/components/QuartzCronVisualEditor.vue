<template>
  <el-tabs v-model="activeTabModel" type="border-card" class="quartz-cron-editor">
    <el-tab-pane v-for="tab in cronTabs" :key="tab.key" :name="tab.key">
      <template #label>
        <span class="quartz-cron-editor__tab-label">
          <el-icon><Calendar /></el-icon>
          {{ tab.label }}
        </span>
      </template>

      <div v-if="tab.type === 'simple'" class="quartz-cron-editor__panel">
        <el-radio-group v-model="model[tab.key].mode" class="quartz-cron-editor__group" :disabled="disabled">
          <div v-if="tab.key === 'year'" class="quartz-cron-editor__row">
            <el-radio value="notSpecified">{{ t('quartzCron.simple.notSpecifiedYear') }}</el-radio>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="every">{{ t('quartzCron.simple.every', { unit: tab.unit }) }}</el-radio>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="interval">{{ t('quartzCron.simple.intervalPrefix') }}</el-radio>
            <div class="quartz-cron-editor__inline-controls">
              <el-input-number
                v-model="model[tab.key].intervalStep"
                :min="1"
                :max="tab.max - tab.min + 1"
                controls-position="right"
                :disabled="disabled || model[tab.key].mode !== 'interval'"
              />
              <span>{{ t('quartzCron.simple.intervalMiddle', { unit: tab.unit }) }}</span>
              <el-input-number
                v-model="model[tab.key].intervalStart"
                :min="tab.min"
                :max="tab.max"
                controls-position="right"
                :disabled="disabled || model[tab.key].mode !== 'interval'"
              />
              <span>{{ t('quartzCron.simple.intervalSuffix', { unit: tab.unit }) }}</span>
            </div>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="specific">{{ t('quartzCron.simple.specific', { unit: tab.unit }) }}</el-radio>
            <el-select
              v-model="model[tab.key].specificValues"
              multiple
              collapse-tags
              collapse-tags-tooltip
              :max-collapse-tags="1"
              :placeholder="t('common.select')"
              :disabled="disabled || model[tab.key].mode !== 'specific'"
              class="quartz-cron-editor__select"
            >
              <el-option v-for="item in tab.options" :key="item" :label="String(item)" :value="item" />
            </el-select>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="range">{{ t('quartzCron.simple.rangePrefix') }}</el-radio>
            <div class="quartz-cron-editor__inline-controls">
              <el-input-number
                v-model="model[tab.key].rangeStart"
                :min="tab.min"
                :max="tab.max"
                controls-position="right"
                :disabled="disabled || model[tab.key].mode !== 'range'"
              />
              <span>{{ t('quartzCron.simple.rangeMiddle') }}</span>
              <el-input-number
                v-model="model[tab.key].rangeEnd"
                :min="tab.min"
                :max="tab.max"
                controls-position="right"
                :disabled="disabled || model[tab.key].mode !== 'range'"
              />
              <span>{{ tab.unit }}</span>
            </div>
          </div>
        </el-radio-group>
      </div>

      <div v-else class="quartz-cron-editor__panel">
        <p class="quartz-cron-editor__hint">{{ t('quartzCron.day.weekHint') }}</p>
        <el-radio-group v-model="model.day.mode" class="quartz-cron-editor__group" :disabled="disabled">
          <div class="quartz-cron-editor__row">
            <el-radio value="every">{{ t('quartzCron.day.every') }}</el-radio>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="notSpecified">{{ t('quartzCron.day.notSpecified') }}</el-radio>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="dayInterval">{{ t('quartzCron.day.dayIntervalPrefix') }}</el-radio>
            <div class="quartz-cron-editor__inline-controls">
              <el-input-number
                v-model="model.day.dayIntervalStep"
                :min="1"
                :max="31"
                controls-position="right"
                :disabled="disabled || model.day.mode !== 'dayInterval'"
              />
              <span>{{ t('quartzCron.day.dayIntervalMiddle') }}</span>
              <el-input-number
                v-model="model.day.dayIntervalStart"
                :min="1"
                :max="31"
                controls-position="right"
                :disabled="disabled || model.day.mode !== 'dayInterval'"
              />
              <span>{{ t('quartzCron.day.dayIntervalSuffix') }}</span>
            </div>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="daySpecific">{{ t('quartzCron.day.specificDay') }}</el-radio>
            <el-select
              v-model="model.day.specificDays"
              multiple
              collapse-tags
              collapse-tags-tooltip
              :max-collapse-tags="1"
              :placeholder="t('common.select')"
              :disabled="disabled || model.day.mode !== 'daySpecific'"
              class="quartz-cron-editor__select"
            >
              <el-option
                v-for="item in dayOptions"
                :key="item"
                :label="t('quartzCron.day.dayLabel', { day: item })"
                :value="item"
              />
            </el-select>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="dayRange">{{ t('quartzCron.day.dayRangePrefix') }}</el-radio>
            <div class="quartz-cron-editor__inline-controls">
              <el-input-number
                v-model="model.day.dayRangeStart"
                :min="1"
                :max="31"
                controls-position="right"
                :disabled="disabled || model.day.mode !== 'dayRange'"
              />
              <span>{{ t('quartzCron.day.dayRangeMiddle') }}</span>
              <el-input-number
                v-model="model.day.dayRangeEnd"
                :min="1"
                :max="31"
                controls-position="right"
                :disabled="disabled || model.day.mode !== 'dayRange'"
              />
              <span>{{ t('quartzCron.day.dayRangeSuffix') }}</span>
            </div>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="lastDay">{{ t('quartzCron.day.lastDay') }}</el-radio>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="lastWorkDay">{{ t('quartzCron.day.lastWorkDay') }}</el-radio>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="nearestWorkDay">{{ t('quartzCron.day.nearestWorkDayPrefix') }}</el-radio>
            <div class="quartz-cron-editor__inline-controls">
              <el-input-number
                v-model="model.day.nearestWorkDay"
                :min="1"
                :max="31"
                controls-position="right"
                :disabled="disabled || model.day.mode !== 'nearestWorkDay'"
              />
              <span>{{ t('quartzCron.day.nearestWorkDaySuffix') }}</span>
            </div>
          </div>

          <el-divider class="quartz-cron-editor__divider" />

          <div class="quartz-cron-editor__row">
            <el-radio value="weekSpecific">{{ t('quartzCron.day.specificWeek') }}</el-radio>
            <el-select
              v-model="model.day.specificWeekdays"
              multiple
              collapse-tags
              collapse-tags-tooltip
              :max-collapse-tags="1"
              :placeholder="t('common.select')"
              :disabled="disabled || model.day.mode !== 'weekSpecific'"
              class="quartz-cron-editor__select"
            >
              <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="weekInterval">{{ t('quartzCron.day.weekIntervalPrefix') }}</el-radio>
            <div class="quartz-cron-editor__inline-controls">
              <el-select
                v-model="model.day.weekIntervalStart"
                :disabled="disabled || model.day.mode !== 'weekInterval'"
                class="quartz-cron-editor__week-select"
              >
                <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
              <span>{{ t('quartzCron.day.weekIntervalMiddle') }}</span>
              <el-input-number
                v-model="model.day.weekIntervalStep"
                :min="1"
                :max="7"
                controls-position="right"
                :disabled="disabled || model.day.mode !== 'weekInterval'"
              />
              <span>{{ t('quartzCron.day.weekIntervalSuffix') }}</span>
            </div>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="weekRange">{{ t('quartzCron.day.weekRangePrefix') }}</el-radio>
            <div class="quartz-cron-editor__inline-controls">
              <el-select
                v-model="model.day.weekRangeStart"
                :disabled="disabled || model.day.mode !== 'weekRange'"
                class="quartz-cron-editor__week-select"
              >
                <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
              <span>{{ t('quartzCron.day.weekRangeMiddle') }}</span>
              <el-select
                v-model="model.day.weekRangeEnd"
                :disabled="disabled || model.day.mode !== 'weekRange'"
                class="quartz-cron-editor__week-select"
              >
                <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </div>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="lastSpecificWeek">{{ t('quartzCron.day.lastSpecificWeekPrefix') }}</el-radio>
            <el-select
              v-model="model.day.lastSpecificWeekday"
              :disabled="disabled || model.day.mode !== 'lastSpecificWeek'"
              class="quartz-cron-editor__week-select"
            >
              <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </div>

          <div class="quartz-cron-editor__row">
            <el-radio value="nthWeek">{{ t('quartzCron.day.nthWeekPrefix') }}</el-radio>
            <div class="quartz-cron-editor__inline-controls">
              <el-input-number
                v-model="model.day.nthWeek"
                :min="1"
                :max="5"
                controls-position="right"
                :disabled="disabled || model.day.mode !== 'nthWeek'"
              />
              <span>{{ t('quartzCron.day.nthWeekMiddle') }}</span>
              <el-select
                v-model="model.day.nthWeekday"
                :disabled="disabled || model.day.mode !== 'nthWeek'"
                class="quartz-cron-editor__week-select"
              >
                <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </div>
          </div>
        </el-radio-group>
      </div>
    </el-tab-pane>
  </el-tabs>
</template>

<script setup lang="ts">
import { Calendar } from '@element-plus/icons-vue';
import { useAppI18n } from '@/utils/i18n';
import type { QuartzCronModel, QuartzSimpleFieldKey } from './quartzCron';

interface Props {
  model: QuartzCronModel;
  activeTab: QuartzCronTabKey;
  disabled: boolean;
}

interface Emits {
  'update:activeTab': [value: QuartzCronTabKey];
}

interface SimpleFieldConfig {
  type: 'simple';
  key: QuartzSimpleFieldKey;
  label: string;
  unit: string;
  min: number;
  max: number;
  options: number[];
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

type QuartzCronTabKey = QuartzSimpleFieldKey | 'day';
type CronTabConfig = SimpleFieldConfig | DayFieldConfig;

const props = defineProps<Props>();
const emit = defineEmits<Emits>();
const { t } = useAppI18n();

const secondOptions = createNumberOptions(0, 59);
const minuteOptions = createNumberOptions(0, 59);
const hourOptions = createNumberOptions(0, 23);
const dayOptions = createNumberOptions(1, 31);
const monthOptions = createNumberOptions(1, 12);
const yearOptions = createNumberOptions(1970, 2099);

const activeTabModel = computed<QuartzCronTabKey>({
  get: () => props.activeTab,
  set: value => emit('update:activeTab', value)
});

const cronTabs = computed<CronTabConfig[]>(() => [
  { type: 'simple', key: 'second', label: t('quartzCron.tabs.second'), unit: t('quartzCron.units.second'), min: 0, max: 59, options: secondOptions },
  { type: 'simple', key: 'minute', label: t('quartzCron.tabs.minute'), unit: t('quartzCron.units.minute'), min: 0, max: 59, options: minuteOptions },
  { type: 'simple', key: 'hour', label: t('quartzCron.tabs.hour'), unit: t('quartzCron.units.hour'), min: 0, max: 23, options: hourOptions },
  { type: 'day', key: 'day', label: t('quartzCron.tabs.day') },
  { type: 'simple', key: 'month', label: t('quartzCron.tabs.month'), unit: t('quartzCron.units.month'), min: 1, max: 12, options: monthOptions },
  { type: 'simple', key: 'year', label: t('quartzCron.tabs.year'), unit: t('quartzCron.units.year'), min: 1970, max: 2099, options: yearOptions }
]);

const weekOptions = computed<WeekOption[]>(() => [
  { label: t('quartzCron.week.sunday'), value: 1 },
  { label: t('quartzCron.week.monday'), value: 2 },
  { label: t('quartzCron.week.tuesday'), value: 3 },
  { label: t('quartzCron.week.wednesday'), value: 4 },
  { label: t('quartzCron.week.thursday'), value: 5 },
  { label: t('quartzCron.week.friday'), value: 6 },
  { label: t('quartzCron.week.saturday'), value: 7 }
]);

/** 创建闭区间数字选项，供 Cron 各字段稳定渲染。 */
function createNumberOptions(min: number, max: number): number[] {
  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}
</script>

<style lang="scss" scoped>
.quartz-cron-editor {
  width: 100%;

  :deep(.el-tabs__content) {
    padding: 14px 16px 16px;
  }
}

.quartz-cron-editor__tab-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.quartz-cron-editor__panel {
  min-height: 0;
}

.quartz-cron-editor__hint {
  margin: 0 0 12px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  line-height: 1.6;
}

.quartz-cron-editor__group {
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}

.quartz-cron-editor__row {
  display: flex;
  min-height: var(--app-control-height);
  align-items: center;
  gap: 8px;
  color: var(--el-text-color-regular);
  line-height: var(--app-control-height);
}

.quartz-cron-editor__row :deep(.el-radio) {
  flex: none;
  height: var(--app-control-height);
  margin-right: 0;
  white-space: nowrap;
}

.quartz-cron-editor__row :deep(.el-radio__label) {
  display: inline-flex;
  align-items: center;
  line-height: var(--app-control-height);
  white-space: nowrap;
}

.quartz-cron-editor__inline-controls {
  display: inline-flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.quartz-cron-editor__inline-controls :deep(.el-input-number) {
  width: 108px;
}

.quartz-cron-editor__inline-controls :deep(.el-input-number.is-controls-right .el-input__wrapper) {
  padding-left: 11px;
  padding-right: 31px;
}

.quartz-cron-editor__inline-controls :deep(.el-input-number.is-controls-right .el-input-number__decrease),
.quartz-cron-editor__inline-controls :deep(.el-input-number.is-controls-right .el-input-number__increase) {
  width: 30px;
}

.quartz-cron-editor__select {
  width: min(340px, 100%);
}

.quartz-cron-editor__week-select {
  width: 160px;
}

.quartz-cron-editor__select,
.quartz-cron-editor__week-select {
  flex: none;
}

.quartz-cron-editor__select :deep(.el-select__wrapper),
.quartz-cron-editor__week-select :deep(.el-select__wrapper) {
  align-items: center;
  overflow: hidden;
}

.quartz-cron-editor__select :deep(.el-select__selection),
.quartz-cron-editor__week-select :deep(.el-select__selection) {
  align-items: center;
  flex-wrap: nowrap;
  margin-left: 0;
  min-width: 0;
  overflow: hidden;
}

.quartz-cron-editor__select :deep(.el-select__selected-item),
.quartz-cron-editor__week-select :deep(.el-select__selected-item) {
  align-items: center;
  min-width: 0;
}

.quartz-cron-editor__select :deep(.el-tag) {
  display: inline-flex;
  max-width: 112px;
  align-items: center;
  height: 22px;
  line-height: 22px;
}

.quartz-cron-editor__select :deep(.el-tag__content),
.quartz-cron-editor__select :deep(.el-select__tags-text) {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.quartz-cron-editor__select :deep(.el-tag__close) {
  position: static;
  display: inline-flex;
  width: 14px;
  min-width: 14px;
  height: 14px;
  align-items: center;
  justify-content: center;
  margin-left: 4px;
}

.quartz-cron-editor__divider {
  margin: 6px 0;
}

@media (max-width: 640px) {
  .quartz-cron-editor__row {
    flex-wrap: wrap;
  }

  .quartz-cron-editor__select,
  .quartz-cron-editor__week-select {
    width: 100%;
  }
}
</style>
