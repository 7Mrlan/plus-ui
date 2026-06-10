/**
 * 跟踪搜索面板显示状态，并暴露简单的切换辅助方法。
 */
export function useSearchToggle(initialValue = true) {
  const showSearch = ref(initialValue);

  const toggleSearch = () => {
    showSearch.value = !showSearch.value;
  };

  const setShowSearch = (value: boolean) => {
    showSearch.value = value;
  };

  return {
    showSearch,
    toggleSearch,
    setShowSearch
  };
}
