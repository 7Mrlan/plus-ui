import type { Ref } from 'vue';

/** 搜索区重置配置，分页字段名由页面传入，适配不同列表查询对象。 */
interface UseSearchResetOptions<T extends Record<string, any>> {
  queryFormRef: Ref<ElFormInstance | undefined>;
  queryParams?: Ref<T>;
  pageNumKey?: keyof T;
  pageSizeKey?: keyof T;
  initialPageNum?: number;
  initialPageSize?: number;
  resetExtras?: () => void;
  afterReset?: () => void;
}

/**
 * 重置 Element Plus 搜索表单，并恢复分页相关查询字段。
 */
export function useSearchReset<T extends Record<string, any>>(options: UseSearchResetOptions<T>) {
  const {
    queryFormRef,
    queryParams,
    pageNumKey,
    pageSizeKey,
    initialPageNum = 1,
    initialPageSize,
    resetExtras,
    afterReset
  } = options;

  const resetQuery = () => {
    queryFormRef.value?.resetFields();
    // Element Plus 只重置表单字段，分页和页面自定义状态需要在这里显式恢复。
    if (queryParams?.value) {
      if (pageNumKey) {
        queryParams.value[pageNumKey] = initialPageNum as T[keyof T];
      }
      if (pageSizeKey && initialPageSize !== undefined) {
        queryParams.value[pageSizeKey] = initialPageSize as T[keyof T];
      }
    }
    resetExtras?.();
    afterReset?.();
  };

  return {
    resetQuery
  };
}
