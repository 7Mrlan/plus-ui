<template>
  <hyn-dialog
    v-model="dialogVisible"
    :title="t('quartzCron.title')"
    width="900px"
    top="5vh"
    :confirm-text="t('quartzCron.actions.confirm')"
    :cancel-text="t('quartzCron.actions.cancel')"
    :close-on-click-modal="false"
    @confirm="confirmExpression"
    @cancel="closeDialog"
  >
    <div class="quartz-cron-dialog">
      <div class="quartz-cron-dialog__field">
        <label class="quartz-cron-dialog__label">{{ t('quartzCron.expression') }}</label>
        <el-input
          v-model="draftExpression"
          :placeholder="t('quartzCron.placeholder')"
          clearable
          @blur="normalizeDraftExpression"
        />
      </div>

      <el-alert
        v-if="showRawModeAlert"
        class="quartz-cron-dialog__alert"
        type="warning"
        :closable="false"
        show-icon
        :title="t('quartzCron.rawModeTitle')"
        :description="rawModeReason || t('quartzCron.rawModeMessage')"
      />

      <section class="quartz-cron-dialog__visual">
        <div class="quartz-cron-dialog__section-title">{{ t('quartzCron.visualTitle') }}</div>
        <el-tabs v-model="activeTab" type="border-card" class="quartz-cron-tabs">
          <el-tab-pane v-for="tab in cronTabs" :key="tab.key" :name="tab.key">
            <template #label>
              <span class="quartz-cron-tabs__label">
                <el-icon><Calendar /></el-icon>
                {{ tab.label }}
              </span>
            </template>

            <template v-if="tab.type === 'simple'">
              <div class="quartz-cron-panel">
              <el-radio-group
                v-model="cronModel[tab.key].mode"
                class="quartz-cron-radio-group"
                :disabled="!visualEditable"
              >
                <div v-if="tab.key === 'year'" class="quartz-cron-radio-line">
                  <el-radio value="notSpecified">{{ t('quartzCron.simple.notSpecifiedYear') }}</el-radio>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="every">{{ t('quartzCron.simple.every', { unit: tab.unit }) }}</el-radio>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="interval">
                    <span>{{ t('quartzCron.simple.intervalPrefix') }}</span>
                    <el-input-number
                      v-model="cronModel[tab.key].intervalStep"
                      :min="1"
                      :max="tab.max - tab.min + 1"
                      size="small"
                      controls-position="right"
                      :disabled="!visualEditable || cronModel[tab.key].mode !== 'interval'"
                    />
                    <span>{{ t('quartzCron.simple.intervalMiddle', { unit: tab.unit }) }}</span>
                    <el-input-number
                      v-model="cronModel[tab.key].intervalStart"
                      :min="tab.min"
                      :max="tab.max"
                      size="small"
                      controls-position="right"
                      :disabled="!visualEditable || cronModel[tab.key].mode !== 'interval'"
                    />
                    <span>{{ t('quartzCron.simple.intervalSuffix', { unit: tab.unit }) }}</span>
                  </el-radio>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="specific">{{ t('quartzCron.simple.specific', { unit: tab.unit }) }}</el-radio>
                  <el-select
                    v-model="cronModel[tab.key].specificValues"
                    multiple
                    collapse-tags
                    collapse-tags-tooltip
                    :placeholder="t('common.select')"
                    size="small"
                    :disabled="!visualEditable || cronModel[tab.key].mode !== 'specific'"
                    class="quartz-cron-select"
                  >
                    <el-option v-for="item in tab.options" :key="item" :label="String(item)" :value="item" />
                  </el-select>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="range">
                    <span>{{ t('quartzCron.simple.rangePrefix') }}</span>
                    <el-input-number
                      v-model="cronModel[tab.key].rangeStart"
                      :min="tab.min"
                      :max="tab.max"
                      size="small"
                      controls-position="right"
                      :disabled="!visualEditable || cronModel[tab.key].mode !== 'range'"
                    />
                    <span>{{ t('quartzCron.simple.rangeMiddle') }}</span>
                    <el-input-number
                      v-model="cronModel[tab.key].rangeEnd"
                      :min="tab.min"
                      :max="tab.max"
                      size="small"
                      controls-position="right"
                      :disabled="!visualEditable || cronModel[tab.key].mode !== 'range'"
                    />
                    <span>{{ tab.unit }}</span>
                  </el-radio>
                </div>
              </el-radio-group>
              </div>
            </template>

            <template v-else>
              <div class="quartz-cron-panel">
              <p class="quartz-cron-panel__hint">{{ t('quartzCron.day.weekHint') }}</p>
              <el-radio-group v-model="cronModel.day.mode" class="quartz-cron-radio-group" :disabled="!visualEditable">
                <div class="quartz-cron-radio-line">
                  <el-radio value="every">{{ t('quartzCron.day.every') }}</el-radio>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="notSpecified">{{ t('quartzCron.day.notSpecified') }}</el-radio>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="dayInterval">
                    <span>{{ t('quartzCron.day.dayIntervalPrefix') }}</span>
                    <el-input-number
                      v-model="cronModel.day.dayIntervalStep"
                      :min="1"
                      :max="31"
                      size="small"
                      controls-position="right"
                      :disabled="!visualEditable || cronModel.day.mode !== 'dayInterval'"
                    />
                    <span>{{ t('quartzCron.day.dayIntervalMiddle') }}</span>
                    <el-input-number
                      v-model="cronModel.day.dayIntervalStart"
                      :min="1"
                      :max="31"
                      size="small"
                      controls-position="right"
                      :disabled="!visualEditable || cronModel.day.mode !== 'dayInterval'"
                    />
                    <span>{{ t('quartzCron.day.dayIntervalSuffix') }}</span>
                  </el-radio>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="daySpecific">{{ t('quartzCron.day.specificDay') }}</el-radio>
                  <el-select
                    v-model="cronModel.day.specificDays"
                    multiple
                    collapse-tags
                    collapse-tags-tooltip
                    :placeholder="t('common.select')"
                    size="small"
                    :disabled="!visualEditable || cronModel.day.mode !== 'daySpecific'"
                    class="quartz-cron-select"
                  >
                    <el-option v-for="item in dayOptions" :key="item" :label="t('quartzCron.day.dayLabel', { day: item })" :value="item" />
                  </el-select>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="dayRange">
                    <span>{{ t('quartzCron.day.dayRangePrefix') }}</span>
                    <el-input-number
                      v-model="cronModel.day.dayRangeStart"
                      :min="1"
                      :max="31"
                      size="small"
                      controls-position="right"
                      :disabled="!visualEditable || cronModel.day.mode !== 'dayRange'"
                    />
                    <span>{{ t('quartzCron.day.dayRangeMiddle') }}</span>
                    <el-input-number
                      v-model="cronModel.day.dayRangeEnd"
                      :min="1"
                      :max="31"
                      size="small"
                      controls-position="right"
                      :disabled="!visualEditable || cronModel.day.mode !== 'dayRange'"
                    />
                    <span>{{ t('quartzCron.day.dayRangeSuffix') }}</span>
                  </el-radio>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="lastDay">{{ t('quartzCron.day.lastDay') }}</el-radio>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="lastWorkDay">{{ t('quartzCron.day.lastWorkDay') }}</el-radio>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="nearestWorkDay">
                    <span>{{ t('quartzCron.day.nearestWorkDayPrefix') }}</span>
                    <el-input-number
                      v-model="cronModel.day.nearestWorkDay"
                      :min="1"
                      :max="31"
                      size="small"
                      controls-position="right"
                      :disabled="!visualEditable || cronModel.day.mode !== 'nearestWorkDay'"
                    />
                    <span>{{ t('quartzCron.day.nearestWorkDaySuffix') }}</span>
                  </el-radio>
                </div>

                <el-divider class="quartz-cron-panel__divider" />

                <div class="quartz-cron-radio-line">
                  <el-radio value="weekSpecific">{{ t('quartzCron.day.specificWeek') }}</el-radio>
                  <el-select
                    v-model="cronModel.day.specificWeekdays"
                    multiple
                    collapse-tags
                    collapse-tags-tooltip
                    :placeholder="t('common.select')"
                    size="small"
                    :disabled="!visualEditable || cronModel.day.mode !== 'weekSpecific'"
                    class="quartz-cron-select"
                  >
                    <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
                  </el-select>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="weekInterval">
                    <span>{{ t('quartzCron.day.weekIntervalPrefix') }}</span>
                    <el-select
                      v-model="cronModel.day.weekIntervalStart"
                      size="small"
                      :disabled="!visualEditable || cronModel.day.mode !== 'weekInterval'"
                      class="quartz-cron-week-select"
                    >
                      <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
                    </el-select>
                    <span>{{ t('quartzCron.day.weekIntervalMiddle') }}</span>
                    <el-input-number
                      v-model="cronModel.day.weekIntervalStep"
                      :min="1"
                      :max="7"
                      size="small"
                      controls-position="right"
                      :disabled="!visualEditable || cronModel.day.mode !== 'weekInterval'"
                    />
                    <span>{{ t('quartzCron.day.weekIntervalSuffix') }}</span>
                  </el-radio>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="weekRange">
                    <span>{{ t('quartzCron.day.weekRangePrefix') }}</span>
                    <el-select
                      v-model="cronModel.day.weekRangeStart"
                      size="small"
                      :disabled="!visualEditable || cronModel.day.mode !== 'weekRange'"
                      class="quartz-cron-week-select"
                    >
                      <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
                    </el-select>
                    <span>{{ t('quartzCron.day.weekRangeMiddle') }}</span>
                    <el-select
                      v-model="cronModel.day.weekRangeEnd"
                      size="small"
                      :disabled="!visualEditable || cronModel.day.mode !== 'weekRange'"
                      class="quartz-cron-week-select"
                    >
                      <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
                    </el-select>
                  </el-radio>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="lastSpecificWeek">
                    <span>{{ t('quartzCron.day.lastSpecificWeekPrefix') }}</span>
                    <el-select
                      v-model="cronModel.day.lastSpecificWeekday"
                      size="small"
                      :disabled="!visualEditable || cronModel.day.mode !== 'lastSpecificWeek'"
                      class="quartz-cron-week-select"
                    >
                      <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
                    </el-select>
                  </el-radio>
                </div>

                <div class="quartz-cron-radio-line">
                  <el-radio value="nthWeek">
                    <span>{{ t('quartzCron.day.nthWeekPrefix') }}</span>
                    <el-input-number
                      v-model="cronModel.day.nthWeek"
                      :min="1"
                      :max="5"
                      size="small"
                      controls-position="right"
                      :disabled="!visualEditable || cronModel.day.mode !== 'nthWeek'"
                    />
                    <span>{{ t('quartzCron.day.nthWeekMiddle') }}</span>
                    <el-select
                      v-model="cronModel.day.nthWeekday"
                      size="small"
                      :disabled="!visualEditable || cronModel.day.mode !== 'nthWeek'"
                      class="quartz-cron-week-select"
                    >
                      <el-option v-for="item in weekOptions" :key="item.value" :label="item.label" :value="item.value" />
                    </el-select>
                  </el-radio>
                </div>
              </el-radio-group>
              </div>
            </template>
          </el-tab-pane>
        </el-tabs>
      </section>

      <section class="quartz-cron-dialog__summary" :class="{ 'is-error': !summary.valid }">
        <div class="quartz-cron-dialog__section-title">{{ t('quartzCron.summaryTitle') }}</div>
        <div class="quartz-cron-dialog__generated">
          <span>{{ t('quartzCron.generatedExpression') }}</span>
          <el-tag effect="plain" class="quartz-cron-dialog__tag">{{ draftExpression || '--' }}</el-tag>
        </div>

        <template v-if="summary.valid">
          <p><strong>{{ t('quartzCron.summary.zh') }}</strong>{{ summary.descriptionZh }}</p>
          <p><strong>{{ t('quartzCron.summary.en') }}</strong>{{ summary.descriptionEn }}</p>
          <el-alert
            v-if="!summary.previewSupported"
            type="warning"
            :closable="false"
            show-icon
            :title="summary.previewWarning || t('quartzCron.previewUnavailable')"
          />
          <template v-if="summary.nextRuns.length">
            <div class="quartz-cron-dialog__section-title">{{ t('quartzCron.nextRuns') }}</div>
            <ol class="quartz-cron-dialog__runs">
              <li v-for="runTime in summary.nextRuns" :key="runTime">{{ runTime }}</li>
            </ol>
          </template>
        </template>
        <p v-else>{{ summaryErrorText }}</p>
      </section>
    </div>
  </hyn-dialog>
</template>

<script setup lang="ts">
import { Calendar } from '@element-plus/icons-vue';
import HynDialog from '@/components/HynDialog/index.vue';
import modal from '@/plugins/modal';
import { useAppI18n } from '@/utils/i18n';
import type { QuartzCronModel, QuartzSimpleFieldKey } from './quartzCron';
import {
  buildQuartzCronExpression,
  createDefaultQuartzCronModel,
  getDefaultQuartzExpression,
  getQuartzCronSummary,
  normalizeQuartzExpression,
  parseQuartzExpressionToModel
} from './quartzCron';

interface Props {
  modelValue: boolean;
  expression: string;
}

interface Emits {
  'update:modelValue': [value: boolean];
  confirm: [expression: string];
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

type CronTabConfig = SimpleFieldConfig | DayFieldConfig;

interface WeekOption {
  label: string;
  value: number;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();
const { t } = useAppI18n();

const currentYear = new Date().getFullYear();
const activeTab = ref<QuartzSimpleFieldKey | 'day'>('second');
const draftExpression = ref('');
const cronModel = ref<QuartzCronModel>(createDefaultQuartzCronModel(currentYear));
const visualEditable = ref(true);
const rawModeReason = ref('');
let syncingFromRaw = false;
let syncingFromVisual = false;

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});
const secondOptions = createNumberOptions(0, 59);
const minuteOptions = createNumberOptions(0, 59);
const hourOptions = createNumberOptions(0, 23);
const dayOptions = createNumberOptions(1, 31);
const monthOptions = createNumberOptions(1, 12);
const yearOptions = createNumberOptions(1970, 2099);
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
const summary = computed(() => getQuartzCronSummary(draftExpression.value));
const showRawModeAlert = computed(() => Boolean(normalizeQuartzExpression(draftExpression.value)) && !visualEditable.value);
const summaryErrorText = computed(() => summary.value.errorMessage ?? t('quartzCron.invalidExpression'));

watch(
  () => props.modelValue,
  visible => {
    if (visible) {
      resetDialogState(props.expression);
    }
  },
  { immediate: true }
);

watch(draftExpression, expression => {
  if (syncingFromVisual || syncingFromRaw) {
    return;
  }
  syncVisualModelFromExpression(expression);
});

watch(
  cronModel,
  model => {
    if (syncingFromRaw || !visualEditable.value) {
      return;
    }
    const nextExpression = buildQuartzCronExpression(model);
    if (nextExpression !== draftExpression.value) {
      syncingFromVisual = true;
      draftExpression.value = nextExpression;
      nextTick(() => {
        syncingFromVisual = false;
      });
    }
  },
  { deep: true }
);

/** 创建闭区间数字选项，供多选和星期字段稳定渲染。 */
function createNumberOptions(min: number, max: number): number[] {
  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}

/** 打开弹窗时同步外部表达式；空值使用项目默认 Cron。 */
function resetDialogState(expression: string): void {
  const normalizedExpression = normalizeQuartzExpression(expression);
  const nextExpression = normalizedExpression || getDefaultQuartzExpression();
  syncingFromRaw = true;
  draftExpression.value = nextExpression;
  applyParseResult(nextExpression);
  nextTick(() => {
    syncingFromRaw = false;
  });
}

/** 原始输入变化时尝试回显到可视化模型，失败时切换原始表达式模式。 */
function syncVisualModelFromExpression(expression: string): void {
  syncingFromRaw = true;
  applyParseResult(expression);
  nextTick(() => {
    syncingFromRaw = false;
  });
}

/** 应用解析结果，复杂表达式不覆盖用户输入的原始值。 */
function applyParseResult(expression: string): void {
  const parseResult = parseQuartzExpressionToModel(expression, currentYear);
  visualEditable.value = parseResult.editable;
  rawModeReason.value = parseResult.reason ?? '';
  if (parseResult.editable) {
    cronModel.value = parseResult.model;
  }
}

/** 离开输入框时规范化空白，保留表达式本身的 Quartz 语义。 */
function normalizeDraftExpression(): void {
  draftExpression.value = normalizeQuartzExpression(draftExpression.value);
}

/** 校验通过后把表达式交回任务表单。 */
function confirmExpression(): void {
  const currentSummary = summary.value;
  if (!currentSummary.valid) {
    modal.msgError(currentSummary.errorMessage ?? t('quartzCron.invalidExpression'));
    return;
  }
  emit('confirm', currentSummary.expression);
  emit('update:modelValue', false);
}

/** 关闭弹窗时只改变可见性，未确认的草稿不回写任务表单。 */
function closeDialog(): void {
  emit('update:modelValue', false);
}
</script>

<style lang="scss" scoped>
.quartz-cron-dialog {
  display: flex;
  max-height: calc(100vh - 220px);
  flex-direction: column;
  gap: 14px;
  overflow: auto;
  padding-right: 2px;
}

.quartz-cron-dialog__field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.quartz-cron-dialog__label,
.quartz-cron-dialog__section-title {
  color: var(--el-text-color-primary);
  font-weight: 600;
}

.quartz-cron-dialog__alert {
  margin: 0;
}

.quartz-cron-dialog__visual {
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  background: var(--el-bg-color);
}

.quartz-cron-dialog__section-title {
  margin: 0;
  padding: 12px 14px 0;
}

.quartz-cron-tabs {
  margin: 10px 12px 12px;

  :deep(.el-tabs__content) {
    min-height: 332px;
    padding: 14px 16px;
  }
}

.quartz-cron-tabs__label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.quartz-cron-panel {
  min-height: 300px;
}

.quartz-cron-panel__hint {
  margin: 0 0 12px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  line-height: 1.6;
}

.quartz-cron-panel__divider {
  margin: 8px 0;
}

.quartz-cron-radio-group {
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
}

.quartz-cron-radio-line {
  display: flex;
  min-height: 32px;
  align-items: center;
  gap: 8px;
  line-height: 32px;
}

.quartz-cron-radio-line :deep(.el-radio) {
  width: 100%;
  height: auto;
  min-height: 32px;
  margin-right: 0;
  white-space: normal;
}

.quartz-cron-radio-line :deep(.el-radio__label) {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  line-height: 32px;
  white-space: normal;
}

.quartz-cron-radio-line :deep(.el-input-number--small) {
  width: 104px;
}

.quartz-cron-select {
  width: min(360px, 100%);
}

.quartz-cron-week-select {
  width: 132px;
}

.quartz-cron-dialog__summary {
  padding: 12px 14px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  background: var(--el-bg-color);
  color: var(--el-text-color-regular);
}

.quartz-cron-dialog__summary .quartz-cron-dialog__section-title {
  padding: 0;
}

.quartz-cron-dialog__summary p {
  margin: 8px 0 0;
  font-size: 13px;
  line-height: 1.6;
}

.quartz-cron-dialog__summary.is-error {
  color: var(--el-color-danger);
}

.quartz-cron-dialog__generated {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}

.quartz-cron-dialog__tag {
  max-width: 100%;
  height: auto;
  min-height: 24px;
  white-space: normal;
  word-break: break-all;
}

.quartz-cron-dialog__runs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 6px 18px;
  margin: 8px 0 0;
  padding-left: 20px;
  font-size: 13px;
  line-height: 1.6;
}
</style>
