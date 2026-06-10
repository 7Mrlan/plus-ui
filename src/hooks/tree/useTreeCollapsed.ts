/**
 * 跟踪树形侧栏折叠状态，并暴露显式状态设置方法。
 */
export function useTreeCollapsed(initialValue = false) {
  const treeCollapsed = ref(initialValue);

  const toggleCollapsed = () => {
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
