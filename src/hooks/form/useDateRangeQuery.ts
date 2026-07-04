import { addDateRange } from '@/utils/platform';

/**
 * 保存日期范围，并按后端约定的字段名写入查询参数。
 */
export function useDateRangeQuery(propName?: string) {
  const dateRange = ref<any>(['', '']);

  const applyDateRange = <T extends Record<string, any>>(queryParams: T) => {
    // 复用项目原有 addDateRange 契约，保证后端仍收到 begin/end 系列字段而不是前端自定义结构。
    return addDateRange(queryParams, dateRange.value, propName);
  };

  const resetDateRange = () => {
    dateRange.value = ['', ''];
  };

  return {
    dateRange,
    applyDateRange,
    resetDateRange
  };
}
