/**
 * 创建表单和详情弹窗共用的显示状态与标题状态。
 */
export function useDialogState(initialTitle = '') {
  const dialog = reactive<DialogOption>({
    visible: false,
    title: initialTitle
  });
  const dialogLoading = ref(false);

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

  /**
   * 执行弹窗内部异步任务，并在任务期间显示局部加载态。
   */
  const withDialogLoading = async <T>(task: () => Promise<T>): Promise<T> => {
    dialogLoading.value = true;
    try {
      return await task();
    } finally {
      dialogLoading.value = false;
    }
  };

  return {
    dialog,
    dialogLoading,
    openDialog,
    closeDialog,
    toggleDialog,
    setTitle,
    withDialogLoading
  };
}
