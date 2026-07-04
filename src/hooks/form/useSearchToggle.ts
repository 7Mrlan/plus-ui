/**
 * 跟踪搜索面板显示状态，并暴露简单的切换辅助方法。
 */
export function useSearchToggle(initialValue = true) {
  const showSearch = ref(initialValue);

  const toggleSearch = () => {
    // 保留显式状态而不是从 DOM 读取显示情况，右侧工具栏和页面布局可以共享同一响应式来源。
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
