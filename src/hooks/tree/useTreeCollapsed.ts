/**
 * 跟踪树形侧栏折叠状态，并暴露显式状态设置方法。
 */
export function useTreeCollapsed(initialValue = false) {
  const treeCollapsed = ref(initialValue);

  const toggleCollapsed = () => {
    // 左侧树宽度和列表区域布局都依赖这一个状态，避免页面各自维护折叠布尔值。
    treeCollapsed.value = !treeCollapsed.value;
  };

  const setCollapsed = (value: boolean) => {
    treeCollapsed.value = value;
  };

  return {
    treeCollapsed,
    toggleCollapsed,
    setCollapsed
  };
}
