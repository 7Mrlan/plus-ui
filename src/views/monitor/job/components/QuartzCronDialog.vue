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
        <quartz-cron-visual-editor
          v-model:active-tab="activeTab"
          class="quartz-cron-dialog__visual-editor"
          :model="cronModel"
          :disabled="!visualEditable"
        />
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
import HynDialog from '@/components/HynDialog/index.vue';
import modal from '@/plugins/modal';
import { useAppI18n } from '@/utils/i18n';
import QuartzCronVisualEditor from './QuartzCronVisualEditor.vue';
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

.quartz-cron-dialog__visual-editor {
  margin: 10px 12px 12px;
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
