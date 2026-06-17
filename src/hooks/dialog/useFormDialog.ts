import type { Ref } from 'vue';
import { useDialogState } from './useDialogState';

interface UseFormDialogOptions<T extends Record<string, any>> {
  form: Ref<T>;
  formRef?: Ref<ElFormInstance | undefined>;
  initialFormData: T;
  initialTitle?: string;
}

/**
 * 组合弹窗状态和表单重置逻辑，用于新增和编辑流程。
 */
export function useFormDialog<T extends Record<string, any>>(options: UseFormDialogOptions<T>) {
  const { form, formRef, initialFormData, initialTitle } = options;
  const { dialog, dialogLoading, openDialog, closeDialog, setTitle, withDialogLoading } = useDialogState(initialTitle);

  const resetForm = () => {
    form.value = { ...initialFormData };
    formRef?.value?.resetFields();
    formRef?.value?.clearValidate?.();
  };

  const openFormDialog = (title?: string) => {
    resetForm();
    openDialog(title);
  };

  const showDialog = (title?: string) => {
    openDialog(title);
  };

  const closeFormDialog = () => {
    closeDialog();
  };

  return {
    dialog,
    dialogLoading,
    resetForm,
    openDialog: openFormDialog,
    showDialog,
    closeDialog: closeFormDialog,
    setTitle,
    withDialogLoading
  };
}
