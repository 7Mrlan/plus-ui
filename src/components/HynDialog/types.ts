export interface HynDialogProps {
  modelValue: boolean;
  title: string;
  width?: string;
  top?: string;
  confirmText?: string;
  cancelText?: string;
  confirmLoading?: boolean;
  showFooter?: boolean;
  destroyOnClose?: boolean;
  closeOnClickModal?: boolean;
}

export interface HynDialogEmits {
  'update:modelValue': [value: boolean];
  confirm: [];
  cancel: [];
  close: [];
  closed: [];
}
