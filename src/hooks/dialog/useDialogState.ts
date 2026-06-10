/**
 * 创建表单和详情弹窗共用的显示状态与标题状态。
 */
export function useDialogState(initialTitle = '') {
  const dialog = reactive<DialogOption>({
    visible: false,
    title: initialTitle
  });

  const openDialog = (title?: string) => {
    if (title !== undefined) {
      dialog.title = title;
    }
    dialog.visible = true;
  };

  const closeDialog = () => {
    dialog.visible = false;
  };

  const toggleDialog = () => {
    dialog.visible = !dialog.visible;
  };

  const setTitle = (title: string) => {
    dialog.title = title;
  };

  return {
    dialog,
    openDialog,
    closeDialog,
    toggleDialog,
    setTitle
  };
}
