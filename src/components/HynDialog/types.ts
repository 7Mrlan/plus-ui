export interface HynDialogProps {
  modelValue: boolean;
  title: string;
  width?: string;
  confirmText?: string;
  cancelText?: string;
  confirmLoading?: boolean;
  showFooter?: boolean;
  destroyOnClose?: boolean;
}

export interface HynDialogEmits {
  'update:modelValue': [value: boolean];
  confirm: [];
  cancel: [];
  close: [];
  closed: [];
}
