import { addDateRange } from '@/utils/platform';

/**
 * 保存日期范围，并按后端约定的字段名写入查询参数。
 */
export function useDateRangeQuery(propName?: string) {
  const dateRange = ref<any>(['', '']);

  const applyDateRange = <T extends Record<string, any>>(queryParams: T) => {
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
