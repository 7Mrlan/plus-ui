/**
 * 管理可复用的 loading 标记，并保证异步任务结束后自动复位。
 */
export function useLoading(initialValue = false) {
  const loading = ref(initialValue);

  const setLoading = (value: boolean) => {
    loading.value = value;
  };

  const withLoading = async <T>(task: () => Promise<T>) => {
    loading.value = true;
    try {
      return await task();
    } finally {
      // 用 finally 兜住成功、失败和上层抛错，避免列表或弹窗 loading 永久停留。
      loading.value = false;
    }
  };

  return {
    loading,
    setLoading,
    withLoading
  };
}
