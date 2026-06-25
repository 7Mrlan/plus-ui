import type { Ref } from 'vue';
import { useDialogState } from './useDialogState';

/** 支持表单弹窗重置的 Element Plus 表单最小能力。 */
export interface FormResetController {
  /** 重置字段值和校验状态，通常来自 `ElFormInstance.resetFields`。 */
  resetFields: () => void;
  /** 清理校验提示；部分轻量表单 ref 可能不提供该方法。 */
  clearValidate?: () => void;
}

interface UseFormDialogOptions<T extends object> {
  form: Ref<T>;
  formRef?: Ref<FormResetController | undefined>;
  initialFormData: T;
  initialTitle?: string;
}

/**
 * 组合弹窗状态和表单重置逻辑，用于新增和编辑流程。
 */
export function useFormDialog<T extends object>(options: UseFormDialogOptions<T>) {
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
