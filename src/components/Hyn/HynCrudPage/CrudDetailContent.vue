<template>
  <el-descriptions v-if="data" :column="columns" border class="crud-detail-content">
    <el-descriptions-item
      v-for="field in fields"
      :key="field.prop"
      :label="t(field.label)"
      :span="resolveSpan(field)"
    >
      <dict-tag
        v-if="field.dict && !isEmpty(data?.[field.prop])"
        :options="getOptions(field.dict)"
        :value="data?.[field.prop]"
      />
      <span v-else>{{ formatValue(field, data?.[field.prop]) }}</span>
    </el-descriptions-item>
  </el-descriptions>
  <el-empty v-else :description="t('app.common.noData')" />
</template>

<script setup name="CrudDetailContent" lang="ts">
import { parseTime } from '@/utils/platform';
import { useAppI18n } from '@/utils/i18n';
import type { HynCrudDetailField, HynCrudRow } from './types';

/** CrudDetailContent 的入参：展示字段、行数据和字典选项读取函数。 */
interface CrudDetailContentProps {
  /** 展示字段，通常由表格列推导或由 schema.detail.fields 覆盖。 */
  fields: HynCrudDetailField<HynCrudRow>[];
  /** 当前行或按主键查询后的详情数据。 */
  data?: HynCrudRow;
  /** 描述列表列数。 */
  columns: 1 | 2;
  /** 按字典编码读取选项，复用渲染器已加载的字典。 */
  getOptions: (dict?: string) => DictDataOption[];
}

const props = defineProps<CrudDetailContentProps>();
const { t } = useAppI18n();

/** 空值统一显示占位符，0 和 false 仍然展示。 */
function isEmpty(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

/** `full` 占满整行，其余按 span 或 1 列计算，并收敛到当前列数。 */
function resolveSpan(field: HynCrudDetailField<HynCrudRow>): number {
  const span = field.span === 'full' ? props.columns : (field.span ?? 1);
  return Math.min(span, props.columns);
}

/** 与 HynTable 保持同一顺序：formatter 优先，其次日期，最后原值。 */
function formatValue(field: HynCrudDetailField<HynCrudRow>, value: unknown): string {
  if (field.formatter) {
    const formatted = field.formatter({ row: props.data ?? {}, rowIndex: 0, value });
    return isEmpty(formatted) ? '-' : String(formatted);
  }
  if (field.type === 'date') {
    return parseTime(value, field.dateFormat) ?? '-';
  }
  return isEmpty(value) ? '-' : String(value);
}
</script>

<style lang="scss" scoped>
.crud-detail-content {
  :deep(.el-descriptions__label) {
    white-space: nowrap;
  }
}
</style>
